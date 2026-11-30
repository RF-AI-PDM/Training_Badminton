import { RoutineSchedule, TrainingCategory, TrainingSession } from '../types/training';

export interface ParsedWearableWorkout {
  title: string;
  category: TrainingCategory;
  date: string;
  durationMinutes: number;
  caloriesBurned: number;
  avgHeartRate: number;
  maxHeartRate: number;
  wearableSource: string;
  notes: string;
}

export async function connectBluetoothHeartRate(
  onBpm: (bpm: number) => void,
  onDisconnect: () => void
): Promise<{ deviceName: string; disconnect: () => void }> {
  const nav = navigator as Navigator & {
    bluetooth?: {
      requestDevice: (options: { filters: { services: string[] }[] }) => Promise<{
        name?: string;
        gatt?: {
          connected: boolean;
          connect: () => Promise<{
            getPrimaryService: (uuid: string) => Promise<{
              getCharacteristic: (uuid: string) => Promise<{
                startNotifications: () => Promise<void>;
                addEventListener: (
                  event: string,
                  cb: (ev: Event & { target: { value?: DataView } }) => void
                ) => void;
              }>;
            }>;
          }>;
          disconnect: () => void;
        };
        addEventListener: (event: string, cb: () => void) => void;
      }>;
    };
  };

  if (!nav.bluetooth) {
    throw new Error(
      'Browser Anda tidak mendukung Web Bluetooth API. Gunakan Chrome/Edge desktop atau Android, atau impor file TCX/GPX/CSV dari jam tangan Anda.'
    );
  }

  const device = await nav.bluetooth.requestDevice({
    filters: [{ services: ['heart_rate'] }],
  });

  if (!device.gatt) {
    throw new Error('Perangkat tidak menyediakan layanan GATT Heart Rate.');
  }

  device.addEventListener('gattserverdisconnected', onDisconnect);
  const server = await device.gatt.connect();
  const service = await server.getPrimaryService('heart_rate');
  const characteristic = await service.getCharacteristic('heart_rate_measurement');

  await characteristic.startNotifications();
  characteristic.addEventListener('characteristicvaluechanged', (event) => {
    const value = event.target?.value;
    if (!value) return;
    const flags = value.getUint8(0);
    const is16Bit = (flags & 0x01) !== 0;
    const hr = is16Bit ? value.getUint16(1, true) : value.getUint8(1);
    if (hr > 30 && hr < 245) {
      onBpm(hr);
    }
  });

  return {
    deviceName: device.name || 'Sensor Detak Jantung BLE',
    disconnect: () => {
      if (device.gatt?.connected) {
        device.gatt.disconnect();
      }
    },
  };
}

export function parseWearableFile(
  fileName: string,
  content: string,
  providerLabel: string
): ParsedWearableWorkout {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const today = new Date().toISOString().slice(0, 10);

  if (ext === 'json') {
    const parsed = JSON.parse(content) as Record<string, unknown>;
    return {
      title: String(parsed.title || parsed.activityName || 'Sesi Impor Wearable').slice(0, 100),
      category: 'Sparring Match',
      date:
        typeof parsed.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
          ? parsed.date
          : today,
      durationMinutes: Math.max(
        1,
        Math.min(480, Math.round(Number(parsed.durationMinutes || parsed.duration || 60)))
      ),
      caloriesBurned: Math.max(
        0,
        Math.min(5000, Math.round(Number(parsed.caloriesBurned || parsed.calories || 480)))
      ),
      avgHeartRate: Math.max(
        40,
        Math.min(230, Math.round(Number(parsed.avgHeartRate || parsed.avgHr || 150)))
      ),
      maxHeartRate: Math.max(
        40,
        Math.min(240, Math.round(Number(parsed.maxHeartRate || parsed.maxHr || 178)))
      ),
      wearableSource: providerLabel,
      notes: `Diimpor dari file ${fileName}`,
    };
  }

  if (ext === 'tcx' || ext === 'gpx') {
    const durationMatches = [...content.matchAll(/<TotalTimeSeconds>([\d.]+)<\/TotalTimeSeconds>/g)];
    const totalSeconds = durationMatches.reduce((sum, m) => sum + Number(m[1] || 0), 0);
    const calorieMatches = [...content.matchAll(/<Calories>([\d.]+)<\/Calories>/g)];
    const totalCalories = calorieMatches.reduce((sum, m) => sum + Number(m[1] || 0), 0);
    const hrMatches = [...content.matchAll(/<Value>(\d+)<\/Value>/g)].map((m) => Number(m[1]));
    const gpxHrMatches = [...content.matchAll(/<gpxtpx:hr>(\d+)<\/gpxtpx:hr>/g)].map((m) =>
      Number(m[1])
    );
    const hrs = hrMatches.length > 0 ? hrMatches : gpxHrMatches;
    const avgHr =
      hrs.length > 0 ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : 152;
    const maxHr = hrs.length > 0 ? Math.max(...hrs) : 180;
    const dateMatch = content.match(/<Time>(\d{4}-\d{2}-\d{2})/);

    const durationMins = totalSeconds > 0 ? Math.max(1, Math.round(totalSeconds / 60)) : 60;
    return {
      title: `Latihan Badminton (${fileName.replace(/\.[^.]+$/, '')})`.slice(0, 100),
      category: 'Sparring Match',
      date: dateMatch ? dateMatch[1] : today,
      durationMinutes: Math.min(480, durationMins),
      caloriesBurned: totalCalories > 0 ? Math.min(5000, Math.round(totalCalories)) : Math.round(durationMins * 8.2),
      avgHeartRate: Math.max(40, Math.min(230, avgHr)),
      maxHeartRate: Math.max(40, Math.min(240, maxHr)),
      wearableSource: providerLabel,
      notes: `Telemetri diekstrak otomatis dari file ${fileName.toUpperCase()} (${hrs.length} sampel detak jantung).`,
    };
  }

  // Fallback CSV parser (e.g. Date,Duration,Calories,AvgHR,MaxHR)
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length >= 2) {
    const cols = lines[1].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const maybeDate = /^\d{4}-\d{2}-\d{2}$/.test(cols[0]) ? cols[0] : today;
    const dur = Math.max(1, Math.min(480, Math.round(Number(cols[1]) || 60)));
    const cal = Math.max(0, Math.min(5000, Math.round(Number(cols[2]) || dur * 8)));
    const avgHr = Math.max(40, Math.min(230, Math.round(Number(cols[3]) || 150)));
    const maxHr = Math.max(40, Math.min(240, Math.round(Number(cols[4]) || 176)));
    return {
      title: `Impor CSV Wearable (${fileName})`.slice(0, 100),
      category: 'Kelincahan & Fisik',
      date: maybeDate,
      durationMinutes: dur,
      caloriesBurned: cal,
      avgHeartRate: avgHr,
      maxHeartRate: maxHr,
      wearableSource: providerLabel,
      notes: `Diimpor dari CSV ${fileName}.`,
    };
  }

  throw new Error('Format file tidak dikenali. Gunakan file .tcx, .gpx, .csv, atau .json.');
}

export function downloadRoutineCalendarIcs(routines: RoutineSchedule[]) {
  const active = routines.filter((r) => r.isActive);
  const dayToByDay: Record<string, string> = {
    Senin: 'MO',
    Selasa: 'TU',
    Rabu: 'WE',
    Kamis: 'TH',
    Jumat: 'FR',
    Sabtu: 'SA',
    Minggu: 'SU',
  };

  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const d = String(today.getDate()).padStart(2, '0');

  const events = active
    .map((r, i) => {
      const [hh, mm] = r.startTime.split(':');
      const startMinutes = Number(hh) * 60 + Number(mm);
      const endMinutes = startMinutes + r.targetDurationMinutes;
      const endH = String(Math.floor(endMinutes / 60) % 24).padStart(2, '0');
      const endM = String(endMinutes % 60).padStart(2, '0');
      return [
        'BEGIN:VEVENT',
        `UID:kortmetrik-${r.id || i}@kortmetrik.app`,
        `DTSTAMP:${y}${m}${d}T000000Z`,
        `DTSTART:${y}${m}${d}T${hh}${mm}00`,
        `DTEND:${y}${m}${d}T${endH}${endM}00`,
        `RRULE:FREQ=WEEKLY;BYDAY=${dayToByDay[r.dayOfWeek] || 'MO'}`,
        `SUMMARY:Latihan Badminton - ${r.title}`,
        `DESCRIPTION:Fokus: ${r.focusArea} | Target Durasi: ${r.targetDurationMinutes} menit`,
        'BEGIN:VALARM',
        'TRIGGER:-PT30M',
        'ACTION:DISPLAY',
        'DESCRIPTION:Pengingat latihan badminton 30 menit lagi',
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n');
    })
    .join('\r\n');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KortMetrik//Jadwal Badminton//ID',
    events,
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'jadwal-latihan-badminton.ics';
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadSessionShareCardPng(
  session: TrainingSession,
  athleteName: string,
  badgeTitle: string
) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep court emerald background
  ctx.fillStyle = '#064E3B';
  ctx.fillRect(0, 0, 1080, 1080);

  // Badminton court line accents
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(56, 56, 968, 968);
  ctx.beginPath();
  ctx.moveTo(56, 540);
  ctx.lineTo(1024, 540);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(540, 56);
  ctx.lineTo(540, 1024);
  ctx.stroke();

  // Header brand
  ctx.fillStyle = '#A7F3D0';
  ctx.font = '600 28px sans-serif';
  ctx.fillText('KORTMETRIK · LAPORAN LATIHAN BADMINTON', 96, 128);

  // Athlete & Date
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 54px sans-serif';
  ctx.fillText(athleteName, 96, 220);

  ctx.fillStyle = '#D1FAE5';
  ctx.font = '400 28px sans-serif';
  ctx.fillText(`${session.category} · ${session.date}`, 96, 272);

  // Session Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 42px sans-serif';
  ctx.fillText(session.title.slice(0, 38), 96, 365);

  // Stat blocks
  const stats = [
    { label: 'DURASI LATIHAN', val: `${session.durationMinutes} mnt` },
    { label: 'SMASH PUNCAK', val: `${session.smashSpeedKmh} km/j` },
    { label: 'DETAK JANTUNG', val: `${session.avgHeartRate} bpm` },
    { label: 'SKOR FOOTWORK', val: `${session.footworkScore}/100` },
  ];

  stats.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 96 + col * 460;
    const y = 470 + row * 210;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.fillRect(x, y, 420, 170);
    ctx.strokeStyle = 'rgba(167, 243, 208, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 420, 170);

    ctx.fillStyle = '#A7F3D0';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(st.label, x + 28, y + 52);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 54px monospace';
    ctx.fillText(st.val, x + 28, y + 128);
  });

  // Footer badge & tagline
  ctx.fillStyle = '#FCD34D';
  ctx.font = '600 28px sans-serif';
  ctx.fillText(`Lencana Aktif: ${badgeTitle}`, 96, 948);

  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '400 22px sans-serif';
  ctx.fillText(`Sumber Data: ${session.wearableSource}`, 96, 990);

  const link = document.createElement('a');
  link.download = `kortmetrik-${session.date}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function downloadTrainingSessionsCsv(
  sessions: TrainingSession[],
  filenamePrefix = 'riwayat-latihan-badminton'
) {
  const escapeCell = (value: string | number | undefined) => {
    const str = String(value ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'Tanggal',
    'Judul Sesi',
    'Kategori',
    'Durasi (Menit)',
    'Set Selesai',
    'Jumlah Smash',
    'Drill Footwork',
    'Kecepatan Smash (km/j)',
    'Skor Footwork (/100)',
    'Akurasi Rally (%)',
    'Detak Jantung Rata-rata (bpm)',
    'Detak Jantung Maks (bpm)',
    'Kalori (kkal)',
    'Intensitas RPE (1-10)',
    'Sumber Wearable',
    'Catatan',
  ];

  const rows = sessions.map((s) => [
    s.date,
    s.title,
    s.category,
    s.durationMinutes,
    s.setsCompleted ?? 0,
    s.smashCount ?? 0,
    s.footworkDrillsCompleted ?? 0,
    s.smashSpeedKmh,
    s.footworkScore,
    s.rallyAccuracyPct,
    s.avgHeartRate,
    s.maxHeartRate,
    s.caloriesBurned,
    s.rpeIntensity,
    s.wearableSource,
    s.notes,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map((cell) => escapeCell(cell)).join(','))
      .join('\r\n');

  const todayIso = new Date().toISOString().slice(0, 10);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenamePrefix}-${todayIso}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
