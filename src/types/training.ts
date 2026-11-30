export type TrainingCategory =
  | 'Footwork'
  | 'Kelincahan & Fisik'
  | 'Drilling Pukulan'
  | 'Sparring Match'
  | 'Pendinginan & Mobilitas';

export type DayOfWeek =
  | 'Senin'
  | 'Selasa'
  | 'Rabu'
  | 'Kamis'
  | 'Jumat'
  | 'Sabtu'
  | 'Minggu';

export type PlayingLevel = 'Pemula' | 'Menengah' | 'Kompetitif' | 'Atlet Klub';

export type WearableProvider =
  | 'Tidak Terhubung'
  | 'Web Bluetooth HR'
  | 'Garmin Connect'
  | 'Apple Health'
  | 'Strava'
  | 'Fitbit';

export type TabKey = 'ringkasan' | 'pelacak' | 'jadwal' | 'performa' | 'komunitas';

export interface UserProfile {
  uid: string;
  displayName: string;
  photoUrl: string;
  playingLevel: PlayingLevel;
  monthlyTargetMinutes: number;
  weeklyTargetSessions: number;
  reminderEnabled: boolean;
  reminderTime: string;
  wearableProvider: WearableProvider;
  wearableDeviceName: string;
  lastWearableSyncAt: string;
  unlockedBadgeIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TrainingSession {
  id: string;
  ownerId: string;
  title: string;
  category: TrainingCategory;
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  setsCompleted: number;
  smashCount: number;
  footworkDrillsCompleted: number;
  caloriesBurned: number;
  avgHeartRate: number;
  maxHeartRate: number;
  smashSpeedKmh: number;
  footworkScore: number;
  rallyAccuracyPct: number;
  rpeIntensity: number; // 1-10
  wearableSource: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoutineSchedule {
  id: string;
  ownerId: string;
  title: string;
  dayOfWeek: DayOfWeek;
  startTime: string; // HH:MM
  targetDurationMinutes: number;
  targetSets: number;
  reminderMinutesBefore: number;
  focusArea: TrainingCategory;
  isActive: boolean;
  lastCompletedDate: string; // '' or YYYY-MM-DD
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorLevel: string;
  visibility: 'public';
  sessionTitle: string;
  caption: string;
  durationMinutes: number;
  avgHeartRate: number;
  smashSpeedKmh: number;
  badgeEarned: string;
  kudosCount: number;
  createdAtLabel?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  tier: 'Perunggu' | 'Perak' | 'Emas' | 'Platinum';
  criteriaLabel: string;
  description: string;
  evaluateProgress: (sessions: TrainingSession[], profile: UserProfile) => {
    unlocked: boolean;
    current: number;
    target: number;
    unit: string;
  };
}

export interface LiveBluetoothState {
  connected: boolean;
  deviceName: string;
  currentBpm: number | null;
  peakBpm: number;
  bpmSamples: number[];
  errorMessage: string | null;
}
