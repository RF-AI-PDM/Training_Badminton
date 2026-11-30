import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  Download,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  DAYS_OF_WEEK,
  TRAINING_CATEGORIES,
  getTodayDayOfWeek,
  getTodayIso,
} from '../data/badgesAndDefaults';
import {
  DayOfWeek,
  RoutineSchedule,
  TrainingCategory,
  UserProfile,
} from '../types/training';
import { downloadRoutineCalendarIcs } from '../utils/wearableSync';

interface RoutineReminderPanelProps {
  routines: RoutineSchedule[];
  profile: UserProfile;
  notificationPermission: NotificationPermission | 'unsupported';
  onAddRoutine: (
    payload: Omit<RoutineSchedule, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onToggleRoutineActive: (routine: RoutineSchedule) => Promise<void>;
  onMarkRoutineDoneToday: (routine: RoutineSchedule) => Promise<void>;
  onDeleteRoutine: (routineId: string) => Promise<void>;
  onStartRoutineInTracker: (routine: RoutineSchedule) => void;
  onUpdateReminderSettings: (enabled: boolean, time: string) => Promise<void>;
  onRequestNotificationPermission: () => Promise<void>;
  onTestReminder: () => void;
}

export const RoutineReminderPanel: React.FC<RoutineReminderPanelProps> = ({
  routines,
  profile,
  notificationPermission,
  onAddRoutine,
  onToggleRoutineActive,
  onMarkRoutineDoneToday,
  onDeleteRoutine,
  onStartRoutineInTracker,
  onUpdateReminderSettings,
  onRequestNotificationPermission,
  onTestReminder,
}) => {
  const [title, setTitle] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>('Selasa');
  const [startTime, setStartTime] = useState('18:30');
  const [targetDurationMinutes, setTargetDurationMinutes] = useState(60);
  const [targetSets, setTargetSets] = useState(6);
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState(30);
  const [focusArea, setFocusArea] = useState<TrainingCategory>('Footwork');
  const [saving, setSaving] = useState(false);

  const [reminderEnabled, setReminderEnabled] = useState(profile.reminderEnabled);
  const [reminderTime, setReminderTime] = useState(profile.reminderTime);
  const [reminderSavedMsg, setReminderSavedMsg] = useState<string | null>(null);

  const todayName = getTodayDayOfWeek();
  const todayIso = getTodayIso();

  const sortedRoutines = [...routines].sort((a, b) => {
    const dayDiff = DAYS_OF_WEEK.indexOf(a.dayOfWeek) - DAYS_OF_WEEK.indexOf(b.dayOfWeek);
    if (dayDiff !== 0) return dayDiff;
    return a.startTime.localeCompare(b.startTime);
  });

  const handleCreateRoutine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onAddRoutine({
        title: title.trim().slice(0, 100),
        dayOfWeek,
        startTime,
        targetDurationMinutes: Math.max(5, Math.min(300, Math.round(targetDurationMinutes))),
        targetSets: Math.max(1, Math.min(50, Math.round(targetSets))),
        reminderMinutesBefore: Math.max(
          0,
          Math.min(180, Math.round(reminderMinutesBefore))
        ),
        focusArea,
        isActive: true,
        lastCompletedDate: '',
      });
      setTitle('');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReminder = async () => {
    await onUpdateReminderSettings(reminderEnabled, reminderTime);
    setReminderSavedMsg(
      reminderEnabled
        ? `Pengingat harian aktif pukul ${reminderTime}.`
        : 'Pengingat harian dinonaktifkan.'
    );
    window.setTimeout(() => setReminderSavedMsg(null), 4000);
  };

  return (
    <div className="space-y-8">
      {/* Daily Reminder Configuration */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="flex items-center gap-2.5">
              <Bell className="w-5 h-5 text-emerald-700" />
              <h2 className="text-lg font-bold text-slate-900">
                Pengingat Latihan Harian
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Atur jam pengingat rutin agar jadwal latihan badminton Anda tidak pernah terlewat.
            </p>
            <div className="mt-2 text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span>
                Status Izin Notifikasi Browser:{' '}
                <strong className="text-slate-800">
                  {notificationPermission === 'granted'
                    ? 'Diizinkan'
                    : notificationPermission === 'denied'
                    ? 'Diblokir Browser'
                    : notificationPermission === 'unsupported'
                    ? 'Tidak Didukung'
                    : 'Belum Diminta'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>Hari ini: {todayName}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2.5 min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="w-4 h-4 accent-emerald-700"
              />
              <span className="text-sm font-medium text-slate-800 whitespace-nowrap">
                Aktifkan Pengingat
              </span>
            </label>

            <input
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              className="min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900"
            />

            <button
              type="button"
              onClick={handleSaveReminder}
              className="min-h-[44px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              Simpan Jadwal
            </button>

            {notificationPermission !== 'granted' &&
              notificationPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={onRequestNotificationPermission}
                  className="min-h-[44px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap"
                >
                  Izinkan Notifikasi
                </button>
              )}

            <button
              type="button"
              onClick={onTestReminder}
              className="min-h-[44px] px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-xl transition-colors whitespace-nowrap"
            >
              Uji Pengingat
            </button>
          </div>
        </div>
        {reminderSavedMsg && (
          <p className="mt-3 text-xs font-medium text-emerald-700">{reminderSavedMsg}</p>
        )}
      </div>

      {/* Add Routine + Weekly Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCreateRoutine}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6"
        >
          <h3 className="text-base font-bold text-slate-900">
            Tambah Jadwal Rutin
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Susun program mingguan untuk menjaga porsi latihan fisik & teknik
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Program Latihan
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Mis. Drilling Netting & Drop"
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Hari
                </label>
                <select
                  value={dayOfWeek}
                  onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)}
                  className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Jam Mulai
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target (Menit)
                </label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  required
                  value={targetDurationMinutes}
                  onChange={(e) => setTargetDurationMinutes(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target Set
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={targetSets}
                  onChange={(e) => setTargetSets(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pengingat (Mnt Sblm)
                </label>
                <input
                  type="number"
                  min={0}
                  max={180}
                  required
                  value={reminderMinutesBefore}
                  onChange={(e) => setReminderMinutesBefore(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Fokus Area
                </label>
                <select
                  value={focusArea}
                  onChange={(e) => setFocusArea(e.target.value as TrainingCategory)}
                  className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                >
                  {TRAINING_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[44px] px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Menambahkan...' : 'Simpan Jadwal Rutin'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Jadwal Latihan Mingguan
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {routines.filter((r) => r.isActive).length} jadwal aktif · Hari ini {todayName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadRoutineCalendarIcs(routines)}
              disabled={routines.length === 0}
              className="min-h-[40px] px-4 py-2 border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-slate-700 text-xs font-semibold rounded-xl inline-flex items-center gap-2 transition-colors self-start"
            >
              <Download className="w-4 h-4" />
              Ekspor Kalender (.ics)
            </button>
          </div>

          {sortedRoutines.length === 0 ? (
            <div className="py-12 text-center">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="mt-3 text-sm font-semibold text-slate-800">
                Belum ada jadwal latihan rutin
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Tambahkan jadwal rutin mingguan di sebelah kiri agar latihan lebih disiplin.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 mt-2">
              {sortedRoutines.map((routine) => {
                const isToday = routine.dayOfWeek === todayName;
                const doneToday = routine.lastCompletedDate === todayIso;
                return (
                  <div
                    key={routine.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {routine.title}
                        </span>
                        {isToday && (
                          <span className="text-xs font-semibold text-emerald-700">
                            · Jadwal Hari Ini
                          </span>
                        )}
                        {doneToday && (
                          <span className="text-xs font-semibold text-emerald-700">
                            · Selesai
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-slate-500 flex flex-wrap items-center gap-2 font-mono tabular-nums">
                        <span className="font-sans font-medium text-slate-700">
                          {routine.dayOfWeek}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{routine.startTime}</span>
                        <span aria-hidden="true">·</span>
                        <span>{routine.targetDurationMinutes} mnt</span>
                        <span aria-hidden="true">·</span>
                        <span>{routine.targetSets ?? 6} set</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{routine.focusArea}</span>
                        <span aria-hidden="true">·</span>
                        <span>H-{routine.reminderMinutesBefore ?? 30}m</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">
                          {routine.isActive ? 'Aktif' : 'Dijeda'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onStartRoutineInTracker(routine)}
                        className="min-h-[38px] px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Mulai
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkRoutineDoneToday(routine)}
                        disabled={doneToday}
                        className="min-h-[38px] px-3 py-1.5 border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {doneToday ? 'Selesai' : 'Tandai Selesai'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleRoutineActive(routine)}
                        className="min-h-[38px] px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
                      >
                        {routine.isActive ? 'Jeda' : 'Aktifkan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRoutine(routine.id)}
                        title="Hapus jadwal"
                        className="min-h-[38px] min-w-[38px] p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
