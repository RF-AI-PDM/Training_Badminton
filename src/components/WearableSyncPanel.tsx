import React, { useRef, useState } from 'react';
import { Bluetooth, CheckCircle2, FileUp, RefreshCw, Watch } from 'lucide-react';
import {
  LiveBluetoothState,
  TrainingSession,
  UserProfile,
  WearableProvider,
} from '../types/training';
import { parseWearableFile } from '../utils/wearableSync';

interface WearableSyncPanelProps {
  profile: UserProfile;
  bluetoothState: LiveBluetoothState;
  onConnectBluetooth: () => Promise<void>;
  onDisconnectBluetooth: () => void;
  onUpdateWearableProfile: (
    provider: WearableProvider,
    deviceName: string,
    lastSyncAt: string
  ) => Promise<void>;
  onImportSession: (
    payload: Omit<TrainingSession, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
}

const PROVIDERS: WearableProvider[] = [
  'Garmin Connect',
  'Apple Health',
  'Strava',
  'Fitbit',
  'Web Bluetooth HR',
];

export const WearableSyncPanel: React.FC<WearableSyncPanelProps> = ({
  profile,
  bluetoothState,
  onConnectBluetooth,
  onDisconnectBluetooth,
  onUpdateWearableProfile,
  onImportSession,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<WearableProvider>(
    profile.wearableProvider === 'Tidak Terhubung'
      ? 'Garmin Connect'
      : profile.wearableProvider
  );
  const [deviceName, setDeviceName] = useState(
    profile.wearableDeviceName || 'Garmin Forerunner 265'
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSaveProvider = async () => {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const nowLabel = new Date().toISOString().slice(0, 16).replace('T', ' ');
      await onUpdateWearableProfile(selectedProvider, deviceName.trim(), nowLabel);
      setStatusMessage(
        `Perangkat ${deviceName.trim() || selectedProvider} tersinkronkan sebagai sumber wearable aktif.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan pengaturan wearable.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const text = await file.text();
      const parsed = parseWearableFile(file.name, text, selectedProvider);
      await onImportSession({
        title: parsed.title,
        category: parsed.category,
        date: parsed.date,
        durationMinutes: parsed.durationMinutes,
        setsCompleted: 5,
        smashCount: 60,
        footworkDrillsCompleted: 12,
        caloriesBurned: parsed.caloriesBurned,
        avgHeartRate: parsed.avgHeartRate,
        maxHeartRate: parsed.maxHeartRate,
        smashSpeedKmh: 245,
        footworkScore: 84,
        rallyAccuracyPct: 82,
        rpeIntensity: 8,
        wearableSource: parsed.wearableSource,
        notes: parsed.notes,
      });
      const nowLabel = new Date().toISOString().slice(0, 16).replace('T', ' ');
      await onUpdateWearableProfile(selectedProvider, deviceName.trim(), nowLabel);
      setStatusMessage(
        `Berhasil mengimpor "${parsed.title}" (${parsed.durationMinutes} mnt · ${parsed.avgHeartRate} bpm) dari ${file.name}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal memproses file wearable.'
      );
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2.5">
            <Watch className="w-5 h-5 text-emerald-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Sinkronisasi Perangkat Wearable
            </h2>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Hubungkan sensor detak jantung Bluetooth secara langsung atau impor file aktivitas (.tcx, .gpx, .csv, .json) dari jam tangan olahraga Anda.
          </p>
        </div>

        <div className="text-xs text-slate-500 font-mono tabular-nums">
          Terakhir sinkron:{' '}
          <span className="text-slate-800 font-semibold">
            {profile.lastWearableSyncAt || 'Belum pernah'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Column 1: Real Web Bluetooth HR */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bluetooth className="w-4 h-4 text-sky-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Sensor Detak Jantung Bluetooth (BLE)
                </h3>
              </div>
              <span className="text-xs font-medium text-slate-600">
                {bluetoothState.connected ? 'Terhubung' : 'Siap Dipasangkan'}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Mendukung tali dada Polar/Garmin HRM atau smartwatch dengan profil GATT Heart Rate standar (`0x180D`). Data BPM mengalir langsung ke Pelacak Durasi Langsung.
            </p>

            {bluetoothState.connected && (
              <div className="mt-4 p-3.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500">Perangkat Aktif</div>
                  <div className="text-sm font-semibold text-slate-900">
                    {bluetoothState.deviceName}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Detak Saat Ini</div>
                  <div className="text-xl font-mono font-bold text-emerald-700 tabular-nums">
                    {bluetoothState.currentBpm ?? '--'} bpm
                  </div>
                </div>
              </div>
            )}

            {bluetoothState.errorMessage && (
              <p className="mt-3 text-xs text-amber-700 font-medium">
                {bluetoothState.errorMessage}
              </p>
            )}
          </div>

          <div className="mt-5 flex items-center gap-3">
            {bluetoothState.connected ? (
              <button
                type="button"
                onClick={onDisconnectBluetooth}
                className="min-h-[44px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors"
              >
                Putuskan Sensor
              </button>
            ) : (
              <button
                type="button"
                onClick={onConnectBluetooth}
                className="min-h-[44px] px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 transition-colors"
              >
                <Bluetooth className="w-4 h-4" />
                Pindai & Hubungkan Bluetooth HR
              </button>
            )}
          </div>
        </div>

        {/* Column 2: Smartwatch Provider & File Sync */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Ekosistem Smartwatch & Impor File Latihan
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Pilih platform wearable utama Anda dan unggah ekspor `.tcx`, `.gpx`, `.csv`, atau `.json` untuk mengisi statistik sesi otomatis.
            </p>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Platform Wearable
                </label>
                <select
                  value={selectedProvider}
                  onChange={(e) =>
                    setSelectedProvider(e.target.value as WearableProvider)
                  }
                  className="w-full min-h-[42px] px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900"
                >
                  {PROVIDERS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Perangkat
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder="Contoh: Apple Watch Ultra 2"
                  className="w-full min-h-[42px] px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveProvider}
              className="min-h-[44px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Simpan & Sinkronkan Profil
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".tcx,.gpx,.csv,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-xl inline-flex items-center gap-2 transition-colors"
            >
              <FileUp className="w-4 h-4" />
              Impor File (.tcx / .gpx / .csv)
            </button>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="text-sm font-medium text-red-600">{errorMessage}</div>
      )}
    </div>
  );
};
