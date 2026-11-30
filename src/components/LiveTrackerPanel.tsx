import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Download,
  Flag,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import {
  TRAINING_CATEGORIES,
  formatDateShortId,
  formatMinutesToHours,
  getTodayIso,
} from '../data/badgesAndDefaults';
import { LiveBluetoothState, TrainingCategory, TrainingSession } from '../types/training';
import { downloadTrainingSessionsCsv } from '../utils/wearableSync';

interface LiveTrackerPanelProps {
  sessions: TrainingSession[];
  bluetoothState: LiveBluetoothState;
  prefillSession?: {
    title: string;
    category: TrainingCategory;
    targetMinutes: number;
  } | null;
  onClearPrefill: () => void;
  onSaveSession: (
    payload: Omit<TrainingSession, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeleteSession: (sessionId: string) => Promise<void>;
  onShareSession: (session: TrainingSession) => void;
  onConnectBluetooth: () => Promise<void>;
}

export const LiveTrackerPanel: React.FC<LiveTrackerPanelProps> = ({
  sessions,
  bluetoothState,
  prefillSession,
  onClearPrefill,
  onSaveSession,
  onDeleteSession,
  onShareSession,
  onConnectBluetooth,
}) => {
  // Stopwatch state
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [drillLaps, setDrillLaps] = useState<{ lap: number; timeSec: number; note: string }[]>([]);
  const timerRef = useRef<number | null>(null);

  // Session form state
  const [title, setTitle] = useState('Latihan Footwork & Netting Pribadi');
  const [category, setCategory] = useState<TrainingCategory>('Footwork');
  const [date, setDate] = useState(getTodayIso());
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [setsCompleted, setSetsCompleted] = useState(6);
  const [smashCount, setSmashCount] = useState(80);
  const [footworkDrillsCompleted, setFootworkDrillsCompleted] = useState(14);
  const [avgHeartRate, setAvgHeartRate] = useState(152);
  const [maxHeartRate, setMaxHeartRate] = useState(178);
  const [smashSpeedKmh, setSmashSpeedKmh] = useState(255);
  const [footworkScore, setFootworkScore] = useState(86);
  const [rallyAccuracyPct, setRallyAccuracyPct] = useState(84);
  const [rpeIntensity, setRpeIntensity] = useState(8);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // History filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat] = useState<string>('Semua');

  useEffect(() => {
    if (prefillSession) {
      setTitle(prefillSession.title);
      setCategory(prefillSession.category);
      setDurationMinutes(prefillSession.targetMinutes);
      onClearPrefill();
    }
  }, [prefillSession, onClearPrefill]);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
    };
  }, [isRunning]);

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const applyTimerToForm = () => {
    setIsRunning(false);
    const computedMins = Math.max(1, Math.round(elapsedSeconds / 60));
    setDurationMinutes(computedMins);
    if (bluetoothState.bpmSamples.length > 0) {
      const avg = Math.round(
        bluetoothState.bpmSamples.reduce((a, b) => a + b, 0) /
          bluetoothState.bpmSamples.length
      );
      setAvgHeartRate(avg);
      setMaxHeartRate(Math.max(avg, bluetoothState.peakBpm));
    }
    setFeedback(
      `Durasi ${computedMins} menit dari pelacak langsung telah diisikan ke formulir.`
    );
  };

  const handleAddLap = () => {
    setDrillLaps((prev) => [
      {
        lap: prev.length + 1,
        timeSec: elapsedSeconds,
        note: `Set Drill #${prev.length + 1}`,
      },
      ...prev,
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const estimatedCalories = Math.round(durationMinutes * (5.2 + rpeIntensity * 0.45));
      const source = bluetoothState.connected
        ? `Web Bluetooth (${bluetoothState.deviceName})`
        : 'Manual';
      await onSaveSession({
        title: title.trim().slice(0, 100),
        category,
        date,
        durationMinutes: Math.max(1, Math.min(480, Math.round(durationMinutes))),
        setsCompleted: Math.max(0, Math.min(100, Math.round(setsCompleted))),
        smashCount: Math.max(0, Math.min(2000, Math.round(smashCount))),
        footworkDrillsCompleted: Math.max(
          0,
          Math.min(500, Math.round(footworkDrillsCompleted))
        ),
        caloriesBurned: Math.min(5000, estimatedCalories),
        avgHeartRate: Math.max(40, Math.min(230, Math.round(avgHeartRate))),
        maxHeartRate: Math.max(40, Math.min(240, Math.round(maxHeartRate))),
        smashSpeedKmh: Math.max(0, Math.min(450, Math.round(smashSpeedKmh))),
        footworkScore: Math.max(0, Math.min(100, Math.round(footworkScore))),
        rallyAccuracyPct: Math.max(0, Math.min(100, Math.round(rallyAccuracyPct))),
        rpeIntensity: Math.max(1, Math.min(10, Math.round(rpeIntensity))),
        wearableSource: source,
        notes: notes.trim().slice(0, 500),
      });
      setNotes('');
      setElapsedSeconds(0);
      setDrillLaps([]);
      setFeedback('Sesi latihan berhasil disimpan dan lencana dievaluasi.');
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Gagal menyimpan sesi latihan.'
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const matchesCat = filterCat === 'Semua' || s.category === filterCat;
      const matchesQuery =
        !searchQuery.trim() ||
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.notes.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesQuery;
    });
  }, [sessions, filterCat, searchQuery]);

  return (
    <div className="space-y-8">
      {/* Top Grid: Live Stopwatch + Manual/Form Entry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Stopwatch Card */}
        <div className="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-6 border border-slate-800">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold tracking-tight">
              Pelacak Durasi Langsung
            </h2>
            {isRunning && (
              <span className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Berjalan
              </span>
            )}
          </div>

          <div className="mt-6 py-6 px-4 bg-slate-950/70 border border-slate-800 rounded-xl text-center">
            <div className="text-4xl sm:text-5xl font-mono font-bold tracking-tight tabular-nums text-white">
              {formatTimer(elapsedSeconds)}
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {drillLaps.length} penanda set drill tercatat
            </p>
          </div>

          {/* Live Wearable HR readout */}
          <div className="mt-4 flex items-center justify-between px-4 py-3 bg-slate-800/70 rounded-xl border border-slate-700/70">
            <div className="flex items-center gap-2.5 text-sm">
              <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-slate-200 font-medium">
                {bluetoothState.connected
                  ? bluetoothState.deviceName
                  : 'Sensor Detak Jantung BLE'}
              </span>
            </div>
            {bluetoothState.connected && bluetoothState.currentBpm ? (
              <span className="font-mono font-bold text-emerald-400 tabular-nums">
                {bluetoothState.currentBpm} bpm
              </span>
            ) : (
              <button
                type="button"
                onClick={onConnectBluetooth}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 whitespace-nowrap"
              >
                Hubungkan
              </button>
            )}
          </div>

          {/* Stopwatch Buttons */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className={`min-h-[44px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                isRunning
                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? 'Jeda' : elapsedSeconds > 0 ? 'Lanjut' : 'Mulai'}
            </button>

            <button
              type="button"
              onClick={handleAddLap}
              disabled={elapsedSeconds === 0}
              className="min-h-[44px] px-4 py-2.5 rounded-xl font-semibold text-sm bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 flex items-center justify-center gap-2 transition-colors"
            >
              <Flag className="w-4 h-4" />
              Tandai Set
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={applyTimerToForm}
              disabled={elapsedSeconds === 0}
              className="min-h-[44px] px-4 py-2 rounded-xl font-medium text-xs bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              Salin ke Formulir
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setElapsedSeconds(0);
                setDrillLaps([]);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl font-medium text-xs bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Timer
            </button>
          </div>

          {drillLaps.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-800 max-h-36 overflow-y-auto space-y-2">
              {drillLaps.map((lap) => (
                <div
                  key={lap.lap}
                  className="flex items-center justify-between text-xs text-slate-300 font-mono tabular-nums"
                >
                  <span>{lap.note}</span>
                  <span>{formatTimer(lap.timeSec)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Performance Stats Log Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Catat Statistik Performa Latihan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Simpan metrik fisik dan teknis setiap selesai sesi latihan di lapangan
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Judul Sesi Latihan
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Shadow Footwork 6 Sudut"
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kategori Latihan
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TrainingCategory)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {TRAINING_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Sesi
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Durasi (Menit)
              </label>
              <input
                type="number"
                min={1}
                max={480}
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kecepatan Smash Puncak (km/jam)
              </label>
              <input
                type="number"
                min={0}
                max={450}
                required
                value={smashSpeedKmh}
                onChange={(e) => setSmashSpeedKmh(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Detak Jantung Rata-rata (bpm)
              </label>
              <input
                type="number"
                min={40}
                max={230}
                required
                value={avgHeartRate}
                onChange={(e) => setAvgHeartRate(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Detak Jantung Maksimal (bpm)
              </label>
              <input
                type="number"
                min={40}
                max={240}
                required
                value={maxHeartRate}
                onChange={(e) => setMaxHeartRate(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jumlah Set / Gim
              </label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={setsCompleted}
                onChange={(e) => setSetsCompleted(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jumlah Pukulan Smash
              </label>
              <input
                type="number"
                min={0}
                max={2000}
                required
                value={smashCount}
                onChange={(e) => setSmashCount(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jumlah Drill Footwork
              </label>
              <input
                type="number"
                min={0}
                max={500}
                required
                value={footworkDrillsCompleted}
                onChange={(e) => setFootworkDrillsCompleted(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Skor Footwork (0–100)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={footworkScore}
                onChange={(e) => setFootworkScore(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Akurasi Pukulan / Rally (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={rallyAccuracyPct}
                onChange={(e) => setRallyAccuracyPct(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Intensitas Latihan / RPE (1–10)
                </label>
                <span className="text-xs font-mono font-bold text-emerald-700 tabular-nums">
                  {rpeIntensity} / 10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={rpeIntensity}
                onChange={(e) => setRpeIntensity(Number(e.target.value))}
                className="w-full accent-emerald-700"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Catatan Evaluasi Teknik & Fisik
              </label>
              <textarea
                rows={2}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catat fokus perbaikan footwork, konsistensi servis, atau kondisi stamina..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          {feedback && (
            <p className="mt-4 text-sm font-medium text-emerald-700">{feedback}</p>
          )}

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold rounded-xl flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Sesi Latihan'}
            </button>
          </div>
        </form>
      </div>

      {/* Recorded Performance Stats Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Riwayat Catatan Performa
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {filteredSessions.length} sesi tersimpan dengan metrik lengkap
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari sesi atau catatan..."
                className="min-h-[40px] pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="Semua">Semua Kategori</option>
              {TRAINING_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => downloadTrainingSessionsCsv(filteredSessions)}
              disabled={filteredSessions.length === 0}
              className="min-h-[40px] px-3.5 py-1.5 border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-slate-700 text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              Ekspor CSV
            </button>
          </div>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              Belum ada catatan latihan untuk filter ini
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Catat sesi baru melalui formulir di atas atau sinkronkan perangkat wearable Anda.
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-4">Sesi & Fokus</th>
                  <th className="py-3 px-3 text-right">Durasi</th>
                  <th className="py-3 px-3 text-right">Set / Drill</th>
                  <th className="py-3 px-3 text-right">Smash</th>
                  <th className="py-3 px-3 text-right">Footwork</th>
                  <th className="py-3 px-3 text-right">Detak Jantung</th>
                  <th className="py-3 pl-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 pr-4">
                      <div className="font-semibold text-slate-900">{s.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span>{formatDateShortId(s.date)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{s.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{s.wearableSource}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                      {formatMinutesToHours(s.durationMinutes)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {s.setsCompleted ?? 0} set · {s.footworkDrillsCompleted ?? 0} drill
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {s.smashSpeedKmh} km/j ({s.smashCount ?? 0}x)
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {s.footworkScore}/100
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {s.avgHeartRate} bpm
                    </td>
                    <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onShareSession(s)}
                          title="Bagikan pencapaian sesi"
                          className="min-w-[36px] min-h-[36px] p-2 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSession(s.id)}
                          title="Hapus sesi"
                          className="min-w-[36px] min-h-[36px] p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
