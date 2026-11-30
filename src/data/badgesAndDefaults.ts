import {
  BadgeDefinition,
  CommunityPost,
  DayOfWeek,
  RoutineSchedule,
  TrainingCategory,
  TrainingSession,
  UserProfile,
} from '../types/training';

export const COURT_HERO_IMAGE = '/src/assets/images/badminton_court_hero_1796065204301.jpg';
export const ATHLETE_AVATAR_1 = '/src/assets/images/athlete_avatar_1_1796065204064.jpg';
export const ATHLETE_AVATAR_2 = '/src/assets/images/athlete_avatar_2_1796065204580.jpg';
export const BADGE_EMBLEM_IMAGE = '/src/assets/images/badge_showcase_emblem_1796065204427.jpg';

export const TRAINING_CATEGORIES: TrainingCategory[] = [
  'Footwork',
  'Kelincahan & Fisik',
  'Drilling Pukulan',
  'Sparring Match',
  'Pendinginan & Mobilitas',
];

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
];

export const CATEGORY_COLORS: Record<TrainingCategory, string> = {
  Footwork: '#059669',
  'Kelincahan & Fisik': '#0284C7',
  'Drilling Pukulan': '#D97706',
  'Sparring Match': '#DC2626',
  'Pendinginan & Mobilitas': '#64748B',
};

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // YYYY-MM
}

export function getTodayDayOfWeek(): DayOfWeek {
  const idx = new Date().getDay(); // 0 = Sunday
  const map: DayOfWeek[] = [
    'Minggu',
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
    'Sabtu',
  ];
  return map[idx];
}

export function formatMinutesToHours(minutes: number): string {
  if (minutes < 60) return `${minutes} mnt`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}j ${mins}m` : `${hrs} jam`;
}

export function formatDateShortId(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  const monthIdx = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${months[monthIdx] || parts[1]} ${parts[0]}`;
}

export function computeCurrentStreakDays(sessions: TrainingSession[]): number {
  if (sessions.length === 0) return 0;
  const dateSet = new Set(sessions.map((s) => s.date));
  const today = new Date();
  let streak = 0;

  for (let offset = 0; offset < 60; offset++) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (dateSet.has(iso)) {
      streak += 1;
    } else if (offset > 0) {
      break;
    }
  }
  return streak;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-court-step',
    title: 'Langkah Pertama',
    tier: 'Perunggu',
    criteriaLabel: '1 Sesi Tercatat',
    description: 'Menyelesaikan sesi latihan badminton terukur pertama Anda.',
    evaluateProgress: (sessions) => ({
      unlocked: sessions.length >= 1,
      current: Math.min(sessions.length, 1),
      target: 1,
      unit: 'sesi',
    }),
  },
  {
    id: 'streak-disciplined',
    title: 'Ritme Konsisten',
    tier: 'Perak',
    criteriaLabel: '5 Sesi Total',
    description: 'Menjaga konsistensi hingga 5 sesi latihan terdata.',
    evaluateProgress: (sessions) => ({
      unlocked: sessions.length >= 5,
      current: Math.min(sessions.length, 5),
      target: 5,
      unit: 'sesi',
    }),
  },
  {
    id: 'footwork-engine',
    title: 'Mesin Footwork',
    tier: 'Perak',
    criteriaLabel: '180 Mnt Footwork',
    description: 'Mengumpulkan minimal 180 menit latihan khusus Footwork 6 sudut.',
    evaluateProgress: (sessions) => {
      const mins = sessions
        .filter((s) => s.category === 'Footwork')
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      return {
        unlocked: mins >= 180,
        current: Math.min(mins, 180),
        target: 180,
        unit: 'mnt',
      };
    },
  },
  {
    id: 'thunder-smash',
    title: 'Smash Petir',
    tier: 'Emas',
    criteriaLabel: 'Smash >= 260 km/jam',
    description: 'Mencatat kecepatan smash puncak minimal 260 km/jam dalam sesi latihan.',
    evaluateProgress: (sessions) => {
      const peak = sessions.reduce((max, s) => Math.max(max, s.smashSpeedKmh), 0);
      return {
        unlocked: peak >= 260,
        current: Math.min(peak, 260),
        target: 260,
        unit: 'km/j',
      };
    },
  },
  {
    id: 'monthly-target-100',
    title: 'Target Bulanan 100%',
    tier: 'Emas',
    criteriaLabel: '100% Target Bulan Ini',
    description: 'Mencapai seluruh kuota target menit latihan bulanan pribadi.',
    evaluateProgress: (sessions, profile) => {
      const currentMonth = getTodayIso().slice(0, 7);
      const mins = sessions
        .filter((s) => getMonthKey(s.date) === currentMonth)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      const target = Math.max(60, profile.monthlyTargetMinutes || 600);
      return {
        unlocked: mins >= target,
        current: Math.min(mins, target),
        target,
        unit: 'mnt',
      };
    },
  },
  {
    id: 'sparring-warrior',
    title: 'Pejuang Sparring',
    tier: 'Emas',
    criteriaLabel: '4 Sesi Sparring',
    description: 'Menyelesaikan 4 sesi Sparring Match kompetitif dengan pelacakan intensitas.',
    evaluateProgress: (sessions) => {
      const count = sessions.filter((s) => s.category === 'Sparring Match').length;
      return {
        unlocked: count >= 4,
        current: Math.min(count, 4),
        target: 4,
        unit: 'sesi',
      };
    },
  },
  {
    id: 'wearable-synced',
    title: 'Atlet Terhubung',
    tier: 'Perak',
    criteriaLabel: '1 Sesi Wearable',
    description: 'Menyinkronkan minimal 1 sesi latihan dari sensor wearable atau file TCX/GPX.',
    evaluateProgress: (sessions) => {
      const synced = sessions.filter((s) => s.wearableSource !== 'Manual').length;
      return {
        unlocked: synced >= 1,
        current: Math.min(synced, 1),
        target: 1,
        unit: 'sinkron',
      };
    },
  },
  {
    id: 'court-centurion',
    title: 'Centurion Lapangan',
    tier: 'Platinum',
    criteriaLabel: '1.200 Menit Total',
    description: 'Mencapai akumulasi 1.200 menit (20 jam) latihan terukur sepanjang program.',
    evaluateProgress: (sessions) => {
      const total = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
      return {
        unlocked: total >= 1200,
        current: Math.min(total, 1200),
        target: 1200,
        unit: 'mnt',
      };
    },
  },
];

export function evaluateUnlockedBadges(
  sessions: TrainingSession[],
  profile: UserProfile
): string[] {
  return BADGE_DEFINITIONS.filter(
    (badge) => badge.evaluateProgress(sessions, profile).unlocked
  ).map((b) => b.id);
}

function daysAgoIso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const DEFAULT_PREVIEW_PROFILE: UserProfile = {
  uid: 'preview-athlete',
  displayName: 'Rizki Firmansyah',
  photoUrl: ATHLETE_AVATAR_1,
  playingLevel: 'Kompetitif',
  monthlyTargetMinutes: 900,
  weeklyTargetSessions: 4,
  reminderEnabled: true,
  reminderTime: '18:30',
  wearableProvider: 'Garmin Connect',
  wearableDeviceName: 'Garmin Forerunner 265',
  lastWearableSyncAt: `${daysAgoIso(0)} 08:15`,
  unlockedBadgeIds: [
    'first-court-step',
    'streak-disciplined',
    'footwork-engine',
    'thunder-smash',
    'wearable-synced',
  ],
};

export const INITIAL_PREVIEW_SESSIONS: TrainingSession[] = [
  {
    id: 'demo-1',
    ownerId: 'preview-athlete',
    title: 'Shadow Footwork 6 Sudut & Split Step',
    category: 'Footwork',
    date: daysAgoIso(0),
    durationMinutes: 65,
    setsCompleted: 8,
    smashCount: 45,
    footworkDrillsCompleted: 18,
    caloriesBurned: 540,
    avgHeartRate: 152,
    maxHeartRate: 178,
    smashSpeedKmh: 248,
    footworkScore: 89,
    rallyAccuracyPct: 84,
    rpeIntensity: 8,
    wearableSource: 'Garmin Connect',
    notes: 'Fokus reaksi split-step lebih cepat saat kembali ke titik tengah lapangan.',
  },
  {
    id: 'demo-2',
    ownerId: 'preview-athlete',
    title: 'Drilling Jump Smash & Net Kill',
    category: 'Drilling Pukulan',
    date: daysAgoIso(2),
    durationMinutes: 80,
    setsCompleted: 10,
    smashCount: 165,
    footworkDrillsCompleted: 12,
    caloriesBurned: 690,
    avgHeartRate: 158,
    maxHeartRate: 186,
    smashSpeedKmh: 274,
    footworkScore: 85,
    rallyAccuracyPct: 87,
    rpeIntensity: 9,
    wearableSource: 'Garmin Connect',
    notes: 'Multi-shuttle 3 set x 25 kok. Konsistensi sudut pukulan silang meningkat.',
  },
  {
    id: 'demo-3',
    ownerId: 'preview-athlete',
    title: 'Sparring Tunggal Putra 3 Gim',
    category: 'Sparring Match',
    date: daysAgoIso(4),
    durationMinutes: 95,
    setsCompleted: 3,
    smashCount: 112,
    footworkDrillsCompleted: 6,
    caloriesBurned: 820,
    avgHeartRate: 164,
    maxHeartRate: 192,
    smashSpeedKmh: 268,
    footworkScore: 87,
    rallyAccuracyPct: 82,
    rpeIntensity: 9,
    wearableSource: 'Web Bluetooth HR',
    notes: 'Menang 21-18, 19-21, 21-15. Stamina di gim ketiga terjaga baik.',
  },
  {
    id: 'demo-4',
    ownerId: 'preview-athlete',
    title: 'Interval Shuttle Run & Ladder Agility',
    category: 'Kelincahan & Fisik',
    date: daysAgoIso(6),
    durationMinutes: 55,
    setsCompleted: 6,
    smashCount: 20,
    footworkDrillsCompleted: 22,
    caloriesBurned: 495,
    avgHeartRate: 161,
    maxHeartRate: 185,
    smashSpeedKmh: 220,
    footworkScore: 91,
    rallyAccuracyPct: 80,
    rpeIntensity: 8,
    wearableSource: 'Manual',
    notes: 'Kelincahan lateral meningkat signifikan pada set keempat.',
  },
  {
    id: 'demo-5',
    ownerId: 'preview-athlete',
    title: 'Footwork Defensif & Lob Jauh',
    category: 'Footwork',
    date: daysAgoIso(10),
    durationMinutes: 70,
    setsCompleted: 7,
    smashCount: 55,
    footworkDrillsCompleted: 16,
    caloriesBurned: 575,
    avgHeartRate: 149,
    maxHeartRate: 174,
    smashSpeedKmh: 251,
    footworkScore: 86,
    rallyAccuracyPct: 85,
    rpeIntensity: 7,
    wearableSource: 'Garmin Connect',
    notes: 'Transisi defense ke counter-attack lebih rapi.',
  },
  {
    id: 'demo-6',
    ownerId: 'preview-athlete',
    title: 'Drilling Servis Pendek & Drive Cepat',
    category: 'Drilling Pukulan',
    date: daysAgoIso(14),
    durationMinutes: 60,
    setsCompleted: 6,
    smashCount: 84,
    footworkDrillsCompleted: 10,
    caloriesBurned: 460,
    avgHeartRate: 144,
    maxHeartRate: 170,
    smashSpeedKmh: 259,
    footworkScore: 84,
    rallyAccuracyPct: 90,
    rpeIntensity: 7,
    wearableSource: 'Manual',
    notes: 'Akurasi servis tipis di atas net mencapai 90%.',
  },
  {
    id: 'demo-7',
    ownerId: 'preview-athlete',
    title: 'Sparring Ganda Cepat & Rotasi',
    category: 'Sparring Match',
    date: daysAgoIso(32),
    durationMinutes: 105,
    setsCompleted: 4,
    smashCount: 138,
    footworkDrillsCompleted: 8,
    caloriesBurned: 890,
    avgHeartRate: 160,
    maxHeartRate: 188,
    smashSpeedKmh: 263,
    footworkScore: 83,
    rallyAccuracyPct: 81,
    rpeIntensity: 9,
    wearableSource: 'Strava',
    notes: 'Rotasi depan-belakang berjalan mulus saat rally panjang.',
  },
  {
    id: 'demo-8',
    ownerId: 'preview-athlete',
    title: 'Shadow Footwork & Mobilitas Pinggul',
    category: 'Footwork',
    date: daysAgoIso(37),
    durationMinutes: 75,
    setsCompleted: 8,
    smashCount: 30,
    footworkDrillsCompleted: 20,
    caloriesBurned: 590,
    avgHeartRate: 147,
    maxHeartRate: 173,
    smashSpeedKmh: 245,
    footworkScore: 82,
    rallyAccuracyPct: 79,
    rpeIntensity: 7,
    wearableSource: 'Garmin Connect',
    notes: 'Peningkatan jangkauan lunge depan kanan.',
  },
  {
    id: 'demo-9',
    ownerId: 'preview-athlete',
    title: 'Drilling Smash & Dropshot Kombinasi',
    category: 'Drilling Pukulan',
    date: daysAgoIso(64),
    durationMinutes: 85,
    setsCompleted: 9,
    smashCount: 140,
    footworkDrillsCompleted: 11,
    caloriesBurned: 680,
    avgHeartRate: 153,
    maxHeartRate: 181,
    smashSpeedKmh: 256,
    footworkScore: 80,
    rallyAccuracyPct: 82,
    rpeIntensity: 8,
    wearableSource: 'Garmin Connect',
    notes: 'Timing pukulan dropshot makin konsisten.',
  },
  {
    id: 'demo-10',
    ownerId: 'preview-athlete',
    title: 'Interval VO2 Max Lapangan',
    category: 'Kelincahan & Fisik',
    date: daysAgoIso(95),
    durationMinutes: 60,
    setsCompleted: 5,
    smashCount: 15,
    footworkDrillsCompleted: 15,
    caloriesBurned: 520,
    avgHeartRate: 162,
    maxHeartRate: 187,
    smashSpeedKmh: 235,
    footworkScore: 78,
    rallyAccuracyPct: 77,
    rpeIntensity: 8,
    wearableSource: 'Manual',
    notes: 'Fondasi daya tahan aerobik awal siklus latihan.',
  },
];

export const INITIAL_PREVIEW_ROUTINES: RoutineSchedule[] = [
  {
    id: 'routine-1',
    ownerId: 'preview-athlete',
    title: 'Shadow Footwork & Split-Step Pagi',
    dayOfWeek: 'Senin',
    startTime: '18:30',
    targetDurationMinutes: 60,
    targetSets: 8,
    reminderMinutesBefore: 30,
    focusArea: 'Footwork',
    isActive: true,
    lastCompletedDate: '',
  },
  {
    id: 'routine-2',
    ownerId: 'preview-athlete',
    title: 'Drilling Multi-Shuttle Smash & Netting',
    dayOfWeek: 'Rabu',
    startTime: '19:00',
    targetDurationMinutes: 75,
    targetSets: 10,
    reminderMinutesBefore: 30,
    focusArea: 'Drilling Pukulan',
    isActive: true,
    lastCompletedDate: '',
  },
  {
    id: 'routine-3',
    ownerId: 'preview-athlete',
    title: 'Kelincahan Ladder & Interval VO2 Max',
    dayOfWeek: 'Jumat',
    startTime: '18:00',
    targetDurationMinutes: 55,
    targetSets: 6,
    reminderMinutesBefore: 15,
    focusArea: 'Kelincahan & Fisik',
    isActive: true,
    lastCompletedDate: '',
  },
  {
    id: 'routine-4',
    ownerId: 'preview-athlete',
    title: 'Sparring Match Klub & Evaluasi Taktik',
    dayOfWeek: 'Minggu',
    startTime: '08:00',
    targetDurationMinutes: 90,
    targetSets: 4,
    reminderMinutesBefore: 45,
    focusArea: 'Sparring Match',
    isActive: true,
    lastCompletedDate: '',
  },
];

export const SAMPLE_COMMUNITY_SHOWCASE: CommunityPost[] = [
  {
    id: 'showcase-1',
    authorId: 'community-nadia',
    authorName: 'Nadia Kusuma',
    authorAvatar: ATHLETE_AVATAR_2,
    authorLevel: 'Atlet Klub',
    visibility: 'public',
    sessionTitle: 'Drilling Jump Smash & Pertahanan Silang',
    caption: 'Berhasil memecahkan rekor kecepatan smash pribadi di sesi multi-shuttle pagi ini. Fokus rotasi pinggul sangat membantu!',
    durationMinutes: 85,
    avgHeartRate: 159,
    smashSpeedKmh: 281,
    badgeEarned: 'Smash Petir',
    kudosCount: 14,
    createdAtLabel: '2 jam lalu',
  },
  {
    id: 'showcase-2',
    authorId: 'community-bagas',
    authorName: 'Bagas Pratama',
    authorAvatar: ATHLETE_AVATAR_1,
    authorLevel: 'Kompetitif',
    visibility: 'public',
    sessionTitle: 'Shadow Footwork 6 Sudut Beruntun',
    caption: 'Menyelesaikan 12 set interval tanpa penurunan tempo. Target 900 menit bulan ini hampir tercapai!',
    durationMinutes: 70,
    avgHeartRate: 154,
    smashSpeedKmh: 258,
    badgeEarned: 'Mesin Footwork',
    kudosCount: 9,
    createdAtLabel: '5 jam lalu',
  },
];
