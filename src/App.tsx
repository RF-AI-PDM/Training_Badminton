import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Award,
  BarChart3,
  Bell,
  Calendar,
  Download,
  Flame,
  LayoutDashboard,
  LogOut,
  Play,
  Search,
  Share2,
  Timer,
  Users,
  Watch,
} from 'lucide-react';
import {
  CommunityBadgesPanel,
  ShareSessionModal,
} from './components/CommunityBadgesPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiveTrackerPanel } from './components/LiveTrackerPanel';
import { MonthlyCharts } from './components/MonthlyCharts';
import { RoutineReminderPanel } from './components/RoutineReminderPanel';
import { WearableSyncPanel } from './components/WearableSyncPanel';
import { WeeklyLoadChart } from './components/WeeklyLoadChart';
import { WorkoutOfTheDayPanel } from './components/WorkoutOfTheDayPanel';
import {
  ATHLETE_AVATAR_1,
  BADGE_DEFINITIONS,
  COURT_HERO_IMAGE,
  DEFAULT_PREVIEW_PROFILE,
  INITIAL_PREVIEW_ROUTINES,
  INITIAL_PREVIEW_SESSIONS,
  SAMPLE_COMMUNITY_SHOWCASE,
  computeCurrentStreakDays,
  evaluateUnlockedBadges,
  formatDateShortId,
  formatMinutesToHours,
  getMonthKey,
  getTodayDayOfWeek,
  getTodayIso,
} from './data/badgesAndDefaults';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './firebase';
import {
  CommunityPost,
  LiveBluetoothState,
  PlayingLevel,
  RoutineSchedule,
  TabKey,
  TrainingCategory,
  TrainingSession,
  UserProfile,
  WearableProvider,
} from './types/training';
import {
  connectBluetoothHeartRate,
  downloadTrainingSessionsCsv,
} from './utils/wearableSync';

const LOCAL_SESSIONS_KEY = 'kortmetrik_preview_sessions_v1';
const LOCAL_ROUTINES_KEY = 'kortmetrik_preview_routines_v1';
const LOCAL_PROFILE_KEY = 'kortmetrik_preview_profile_v1';

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function KortMetrikContent() {
  const [activeTab, setActiveTab] = useState<TabKey>('ringkasan');
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Data state (switches seamlessly between Firestore & local preview)
  const [profile, setProfile] = useState<UserProfile>(() =>
    loadLocal(LOCAL_PROFILE_KEY, DEFAULT_PREVIEW_PROFILE)
  );
  const [sessions, setSessions] = useState<TrainingSession[]>(() =>
    loadLocal(LOCAL_SESSIONS_KEY, INITIAL_PREVIEW_SESSIONS)
  );
  const [routines, setRoutines] = useState<RoutineSchedule[]>(() =>
    loadLocal(LOCAL_ROUTINES_KEY, INITIAL_PREVIEW_ROUTINES)
  );
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>(
    SAMPLE_COMMUNITY_SHOWCASE
  );
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);

  // Interactive UI states
  const [prefillSession, setPrefillSession] = useState<{
    title: string;
    category: TrainingCategory;
    targetMinutes: number;
  } | null>(null);
  const [shareSessionModal, setShareSessionModal] =
    useState<TrainingSession | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [heroImageError, setHeroImageError] = useState(false);
  const [goalEditorOpen, setGoalEditorOpen] = useState(false);
  const [goalMinutesInput, setGoalMinutesInput] = useState(
    profile.monthlyTargetMinutes
  );
  const [goalLevelInput, setGoalLevelInput] = useState<PlayingLevel>(
    profile.playingLevel
  );
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [summarySearchQuery, setSummarySearchQuery] = useState('');
  const [summaryCategoryFilter, setSummaryCategoryFilter] = useState<
    'Semua' | 'Drill' | 'Tanding' | 'Fisik' | 'Footwork'
  >('Semua');
  const [jadwalView, setJadwalView] = useState<'wod' | 'rutin'>('wod');

  // Bluetooth wearable state
  const [bluetoothState, setBluetoothState] = useState<LiveBluetoothState>({
    connected: false,
    deviceName: '',
    currentBpm: null,
    peakBpm: 0,
    bpmSamples: [],
    errorMessage: null,
  });
  const disconnectBleRef = useRef<(() => void) | null>(null);

  // Notification permission state
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  // Initial Firestore connectivity test
  useEffect(() => {
    void testConnection();
  }, []);

  // Persist local preview state when signed out
  useEffect(() => {
    if (!authUser) {
      localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
      localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(sessions));
      localStorage.setItem(LOCAL_ROUTINES_KEY, JSON.stringify(routines));
    }
  }, [authUser, profile, sessions, routines]);

  // Firebase Auth & Firestore Subscriptions
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        setProfile(loadLocal(LOCAL_PROFILE_KEY, DEFAULT_PREVIEW_PROFILE));
        setSessions(loadLocal(LOCAL_SESSIONS_KEY, INITIAL_PREVIEW_SESSIONS));
        setRoutines(loadLocal(LOCAL_ROUTINES_KEY, INITIAL_PREVIEW_ROUTINES));
        setCommunityPosts(SAMPLE_COMMUNITY_SHOWCASE);
        setLikedPostIds([]);
        return;
      }

      setLoadingCloud(true);
      const userDocRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(userDocRef);
        if (!snap.exists()) {
          const newProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> & {
            createdAt: unknown;
            updatedAt: unknown;
          } = {
            uid: user.uid,
            displayName: (user.displayName || 'Pemain Badminton').slice(0, 60),
            photoUrl: (user.photoURL || ATHLETE_AVATAR_1).slice(0, 300),
            playingLevel: 'Menengah',
            monthlyTargetMinutes: 900,
            weeklyTargetSessions: 4,
            reminderEnabled: true,
            reminderTime: '18:30',
            wearableProvider: 'Tidak Terhubung',
            wearableDeviceName: '',
            lastWearableSyncAt: '',
            unlockedBadgeIds: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userDocRef, newProfile);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      } finally {
        setLoadingCloud(false);
      }
    });

    return () => unsubAuth();
  }, []);

  // Real-time Firestore listeners for authenticated user
  useEffect(() => {
    if (!authReady || !authUser) return;
    const uid = authUser.uid;

    const unsubUser = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          setGoalMinutesInput(data.monthlyTargetMinutes);
          setGoalLevelInput(data.playingLevel);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const sessionsQuery = query(
      collection(db, 'trainingSessions'),
      where('ownerId', '==', uid)
    );
    const unsubSessions = onSnapshot(
      sessionsQuery,
      (snap) => {
        const rows: TrainingSession[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TrainingSession, 'id'>),
        }));
        rows.sort((a, b) => b.date.localeCompare(a.date));
        setSessions(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'trainingSessions')
    );

    const routinesQuery = query(
      collection(db, 'routines'),
      where('ownerId', '==', uid)
    );
    const unsubRoutines = onSnapshot(
      routinesQuery,
      (snap) => {
        const rows: RoutineSchedule[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RoutineSchedule, 'id'>),
        }));
        setRoutines(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'routines')
    );

    const communityQuery = query(
      collection(db, 'communityPosts'),
      where('visibility', '==', 'public')
    );
    const unsubCommunity = onSnapshot(
      communityQuery,
      async (snap) => {
        const rows: CommunityPost[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommunityPost, 'id'>),
        }));
        rows.sort((a, b) => {
          const ta =
            (a.createdAt as { seconds?: number } | undefined)?.seconds || 0;
          const tb =
            (b.createdAt as { seconds?: number } | undefined)?.seconds || 0;
          return tb - ta;
        });

        setCommunityPosts(
          rows.length > 0 ? rows : SAMPLE_COMMUNITY_SHOWCASE
        );

        // Check kudos markers for real posts
        const liked: string[] = [];
        await Promise.all(
          rows.map(async (p) => {
            try {
              const kudosSnap = await getDoc(
                doc(db, 'communityPosts', p.id, 'kudos', uid)
              );
              if (kudosSnap.exists()) liked.push(p.id);
            } catch {
              // ignore individual kudos read miss
            }
          })
        );
        setLikedPostIds(liked);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'communityPosts')
    );

    return () => {
      unsubUser();
      unsubSessions();
      unsubRoutines();
      unsubCommunity();
    };
  }, [authReady, authUser]);

  // Evaluate badges automatically whenever sessions or monthly target change
  useEffect(() => {
    const computedIds = evaluateUnlockedBadges(sessions, profile);
    const currentSet = new Set(profile.unlockedBadgeIds || []);
    const newlyUnlocked = computedIds.filter((id) => !currentSet.has(id));

    if (newlyUnlocked.length > 0) {
      const badgeTitle =
        BADGE_DEFINITIONS.find((b) => b.id === newlyUnlocked[0])?.title ||
        'Lencana Baru';
      setBannerMessage(
        `Target tercapai! Lencana "${badgeTitle}" baru saja terbuka.`
      );

      if (authUser) {
        updateDoc(doc(db, 'users', authUser.uid), {
          unlockedBadgeIds: computedIds.slice(0, 20),
          updatedAt: serverTimestamp(),
        }).catch((err) =>
          handleFirestoreError(err, OperationType.UPDATE, `users/${authUser.uid}`)
        );
      } else {
        setProfile((prev) => ({ ...prev, unlockedBadgeIds: computedIds }));
      }
    }
  }, [sessions, profile.monthlyTargetMinutes, authUser, profile.unlockedBadgeIds]);

  // Daily training reminder scheduler
  const triggerDailyNotification = useCallback((isTest = false) => {
    const title = isTest
      ? 'Uji Pengingat KortMetrik'
      : 'Waktunya Latihan Badminton!';
    const body = isTest
      ? 'Notifikasi pengingat harian Anda berfungsi dengan baik.'
      : 'Jadwal latihan harian Anda sudah tiba. Mulai pelacak sesi di KortMetrik sekarang.';

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      new Notification(title, { body });
    }
    setBannerMessage(`${title} — ${body}`);
  }, []);

  useEffect(() => {
    if (!profile.reminderEnabled) return;
    const interval = window.setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayIso = getTodayIso();
      const lastFired = localStorage.getItem('kortmetrik_last_reminded_date');
      if (hhmm === profile.reminderTime && lastFired !== todayIso) {
        localStorage.setItem('kortmetrik_last_reminded_date', todayIso);
        triggerDailyNotification(false);
      }
    }, 30000);
    return () => window.clearInterval(interval);
  }, [profile.reminderEnabled, profile.reminderTime, triggerDailyNotification]);

  // Derived KPIs for current month
  const currentMonthKey = getTodayIso().slice(0, 7);
  const currentMonthSessions = useMemo(
    () => sessions.filter((s) => getMonthKey(s.date) === currentMonthKey),
    [sessions, currentMonthKey]
  );
  const monthlyMinutes = useMemo(
    () => currentMonthSessions.reduce((sum, s) => sum + s.durationMinutes, 0),
    [currentMonthSessions]
  );
  const monthlyPct = Math.min(
    100,
    Math.round((monthlyMinutes / Math.max(60, profile.monthlyTargetMinutes)) * 100)
  );
  const peakSmash = useMemo(
    () => sessions.reduce((max, s) => Math.max(max, s.smashSpeedKmh), 0),
    [sessions]
  );
  const avgHrAll = useMemo(() => {
    if (sessions.length === 0) return 0;
    return Math.round(
      sessions.reduce((sum, s) => sum + s.avgHeartRate, 0) / sessions.length
    );
  }, [sessions]);
  const streakDays = useMemo(
    () => computeCurrentStreakDays(sessions),
    [sessions]
  );
  const unlockedCount = useMemo(
    () => evaluateUnlockedBadges(sessions, profile).length,
    [sessions, profile]
  );

  const todayName = getTodayDayOfWeek();
  const todaysRoutines = useMemo(
    () => routines.filter((r) => r.isActive && r.dayOfWeek === todayName),
    [routines, todayName]
  );

  const filteredRecentSessions = useMemo(() => {
    const q = summarySearchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      const cat = s.category.toLowerCase();
      const title = s.title.toLowerCase();
      const notes = s.notes.toLowerCase();

      const matchesCategoryTab =
        summaryCategoryFilter === 'Semua' ||
        (summaryCategoryFilter === 'Drill' && cat.includes('drilling')) ||
        (summaryCategoryFilter === 'Tanding' && cat.includes('sparring')) ||
        (summaryCategoryFilter === 'Fisik' &&
          (cat.includes('fisik') || cat.includes('mobilitas'))) ||
        (summaryCategoryFilter === 'Footwork' && cat.includes('footwork'));

      if (!matchesCategoryTab) return false;
      if (!q) return true;

      // Support natural Indonesian category keywords ('drill', 'tanding', 'fisik', 'footwork')
      const matchesSynonym =
        (q.includes('drill') && cat.includes('drilling')) ||
        (q.includes('tanding') && cat.includes('sparring')) ||
        (q.includes('sparring') && cat.includes('sparring')) ||
        (q.includes('fisik') &&
          (cat.includes('fisik') || cat.includes('mobilitas'))) ||
        (q.includes('footwork') && cat.includes('footwork'));

      return (
        matchesSynonym ||
        cat.includes(q) ||
        title.includes(q) ||
        notes.includes(q)
      );
    });
  }, [sessions, summarySearchQuery, summaryCategoryFilter]);

  // Handlers
  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      setBannerMessage(
        err instanceof Error
          ? `Gagal masuk: ${err.message}`
          : 'Gagal masuk dengan Google.'
      );
    }
  };

  const handleSaveSession = async (
    payload: Omit<TrainingSession, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (authUser) {
      try {
        await addDoc(collection(db, 'trainingSessions'), {
          ...payload,
          ownerId: authUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'trainingSessions');
      }
    } else {
      const created: TrainingSession = {
        ...payload,
        id: `local-${Date.now()}`,
        ownerId: 'preview-athlete',
      };
      setSessions((prev) => [created, ...prev]);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (authUser) {
      try {
        await deleteDoc(doc(db, 'trainingSessions', sessionId));
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `trainingSessions/${sessionId}`
        );
      }
    } else {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    }
  };

  const handleAddRoutine = async (
    payload: Omit<RoutineSchedule, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (authUser) {
      try {
        await addDoc(collection(db, 'routines'), {
          ...payload,
          ownerId: authUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'routines');
      }
    } else {
      const created: RoutineSchedule = {
        ...payload,
        id: `local-routine-${Date.now()}`,
        ownerId: 'preview-athlete',
      };
      setRoutines((prev) => [...prev, created]);
    }
  };

  const handleToggleRoutineActive = async (routine: RoutineSchedule) => {
    if (authUser) {
      try {
        await updateDoc(doc(db, 'routines', routine.id), {
          isActive: !routine.isActive,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `routines/${routine.id}`
        );
      }
    } else {
      setRoutines((prev) =>
        prev.map((r) =>
          r.id === routine.id ? { ...r, isActive: !r.isActive } : r
        )
      );
    }
  };

  const handleMarkRoutineDoneToday = async (routine: RoutineSchedule) => {
    const todayIso = getTodayIso();
    if (authUser) {
      try {
        await updateDoc(doc(db, 'routines', routine.id), {
          lastCompletedDate: todayIso,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `routines/${routine.id}`
        );
      }
    } else {
      setRoutines((prev) =>
        prev.map((r) =>
          r.id === routine.id ? { ...r, lastCompletedDate: todayIso } : r
        )
      );
    }
  };

  const handleDeleteRoutine = async (routineId: string) => {
    if (authUser) {
      try {
        await deleteDoc(doc(db, 'routines', routineId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `routines/${routineId}`);
      }
    } else {
      setRoutines((prev) => prev.filter((r) => r.id !== routineId));
    }
  };

  const handleUpdateReminderSettings = async (
    enabled: boolean,
    time: string
  ) => {
    if (authUser) {
      try {
        await updateDoc(doc(db, 'users', authUser.uid), {
          reminderEnabled: enabled,
          reminderTime: time,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `users/${authUser.uid}`
        );
      }
    } else {
      setProfile((prev) => ({
        ...prev,
        reminderEnabled: enabled,
        reminderTime: time,
      }));
    }
  };

  const handleRequestNotificationPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const res = await Notification.requestPermission();
      setNotificationPermission(res);
    }
  };

  const handleUpdateWearableProfile = async (
    provider: WearableProvider,
    deviceName: string,
    lastSyncAt: string
  ) => {
    if (authUser) {
      try {
        await updateDoc(doc(db, 'users', authUser.uid), {
          wearableProvider: provider,
          wearableDeviceName: deviceName.slice(0, 80),
          lastWearableSyncAt: lastSyncAt.slice(0, 40),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `users/${authUser.uid}`
        );
      }
    } else {
      setProfile((prev) => ({
        ...prev,
        wearableProvider: provider,
        wearableDeviceName: deviceName,
        lastWearableSyncAt: lastSyncAt,
      }));
    }
  };

  const handleConnectBluetooth = async () => {
    try {
      setBluetoothState((prev) => ({ ...prev, errorMessage: null }));
      const conn = await connectBluetoothHeartRate(
        (bpm) => {
          setBluetoothState((prev) => ({
            ...prev,
            connected: true,
            currentBpm: bpm,
            peakBpm: Math.max(prev.peakBpm, bpm),
            bpmSamples: [...prev.bpmSamples.slice(-120), bpm],
          }));
        },
        () => {
          setBluetoothState((prev) => ({ ...prev, connected: false }));
        }
      );
      disconnectBleRef.current = conn.disconnect;
      setBluetoothState((prev) => ({
        ...prev,
        connected: true,
        deviceName: conn.deviceName,
      }));
    } catch (err) {
      setBluetoothState((prev) => ({
        ...prev,
        connected: false,
        errorMessage:
          err instanceof Error
            ? err.message
            : 'Gagal menghubungkan perangkat Bluetooth.',
      }));
    }
  };

  const handleDisconnectBluetooth = () => {
    disconnectBleRef.current?.();
    setBluetoothState({
      connected: false,
      deviceName: '',
      currentBpm: null,
      peakBpm: 0,
      bpmSamples: [],
      errorMessage: null,
    });
  };

  const handlePublishPost = async ({
    session,
    caption,
    badgeEarned,
  }: {
    session: TrainingSession;
    caption: string;
    badgeEarned: string;
  }) => {
    if (!authUser) {
      await handleGoogleSignIn();
      return;
    }
    try {
      await addDoc(collection(db, 'communityPosts'), {
        authorId: authUser.uid,
        authorName: profile.displayName || 'Pemain Badminton',
        authorAvatar: profile.photoUrl || ATHLETE_AVATAR_1,
        authorLevel: profile.playingLevel,
        visibility: 'public',
        sessionTitle: session.title.slice(0, 100),
        caption: caption.slice(0, 400),
        durationMinutes: session.durationMinutes,
        avgHeartRate: session.avgHeartRate,
        smashSpeedKmh: session.smashSpeedKmh,
        badgeEarned: badgeEarned.slice(0, 60),
        kudosCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'communityPosts');
    }
  };

  const handleToggleKudos = async (post: CommunityPost) => {
    if (post.id.startsWith('showcase-')) {
      setLikedPostIds((prev) =>
        prev.includes(post.id)
          ? prev.filter((id) => id !== post.id)
          : [...prev, post.id]
      );
      setCommunityPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? {
                ...p,
                kudosCount: likedPostIds.includes(post.id)
                  ? Math.max(0, p.kudosCount - 1)
                  : p.kudosCount + 1,
              }
            : p
        )
      );
      return;
    }

    if (!authUser) {
      await handleGoogleSignIn();
      return;
    }

    const uid = authUser.uid;
    const postRef = doc(db, 'communityPosts', post.id);
    const kudosRef = doc(db, 'communityPosts', post.id, 'kudos', uid);
    const alreadyLiked = likedPostIds.includes(post.id);

    const batch = writeBatch(db);
    try {
      if (alreadyLiked) {
        batch.delete(kudosRef);
        batch.update(postRef, {
          kudosCount: Math.max(0, post.kudosCount - 1),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(kudosRef, {
          userId: uid,
          createdAt: serverTimestamp(),
        });
        batch.update(postRef, {
          kudosCount: post.kudosCount + 1,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setLikedPostIds((prev) =>
        alreadyLiked ? prev.filter((id) => id !== post.id) : [...prev, post.id]
      );
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `communityPosts/${post.id}/kudos/${uid}`
      );
    }
  };

  const handleSeedCloudStarterData = async () => {
    if (!authUser) return;
    setLoadingCloud(true);
    try {
      const batch = writeBatch(db);
      INITIAL_PREVIEW_SESSIONS.slice(0, 6).forEach((s) => {
        const ref = doc(collection(db, 'trainingSessions'));
        batch.set(ref, {
          ownerId: authUser.uid,
          title: s.title,
          category: s.category,
          date: s.date,
          durationMinutes: s.durationMinutes,
          setsCompleted: s.setsCompleted,
          smashCount: s.smashCount,
          footworkDrillsCompleted: s.footworkDrillsCompleted,
          caloriesBurned: s.caloriesBurned,
          avgHeartRate: s.avgHeartRate,
          maxHeartRate: s.maxHeartRate,
          smashSpeedKmh: s.smashSpeedKmh,
          footworkScore: s.footworkScore,
          rallyAccuracyPct: s.rallyAccuracyPct,
          rpeIntensity: s.rpeIntensity,
          wearableSource: s.wearableSource,
          notes: s.notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      INITIAL_PREVIEW_ROUTINES.forEach((r) => {
        const ref = doc(collection(db, 'routines'));
        batch.set(ref, {
          ownerId: authUser.uid,
          title: r.title,
          dayOfWeek: r.dayOfWeek,
          startTime: r.startTime,
          targetDurationMinutes: r.targetDurationMinutes,
          targetSets: r.targetSets,
          reminderMinutesBefore: r.reminderMinutesBefore,
          focusArea: r.focusArea,
          isActive: r.isActive,
          lastCompletedDate: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
      setBannerMessage('Contoh jadwal rutin & 6 sesi latihan awal telah dimuat.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seedStarterData');
    } finally {
      setLoadingCloud(false);
    }
  };

  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    const clampedMins = Math.max(60, Math.min(10000, Math.round(goalMinutesInput)));
    if (authUser) {
      try {
        await updateDoc(doc(db, 'users', authUser.uid), {
          monthlyTargetMinutes: clampedMins,
          playingLevel: goalLevelInput,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${authUser.uid}`);
      }
    } else {
      setProfile((prev) => ({
        ...prev,
        monthlyTargetMinutes: clampedMins,
        playingLevel: goalLevelInput,
      }));
    }
    setGoalEditorOpen(false);
  };

  const navItems: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    {
      key: 'ringkasan',
      label: 'Ringkasan',
      icon: <LayoutDashboard className="w-5 h-5" />,
    },
    {
      key: 'pelacak',
      label: 'Pelacak',
      icon: <Timer className="w-5 h-5" />,
    },
    {
      key: 'jadwal',
      label: 'Jadwal',
      icon: <Calendar className="w-5 h-5" />,
    },
    {
      key: 'performa',
      label: 'Performa',
      icon: <BarChart3 className="w-5 h-5" />,
    },
    {
      key: 'komunitas',
      label: 'Komunitas',
      icon: <Users className="w-5 h-5" />,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 md:pb-12">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('ringkasan')}
            className="text-lg font-display font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            KortMetrik
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-emerald-700 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {authUser ? (
              <button
                type="button"
                onClick={() => setActiveTab('pelacak')}
                className="min-h-[40px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Mulai Latihan
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="min-h-[40px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Masuk Google
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-8">
        {/* Contextual Banner (Notification / Cloud Preview Info) */}
        {bannerMessage && (
          <div className="bg-emerald-950 text-white rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{bannerMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="text-xs font-semibold text-emerald-300 hover:text-white whitespace-nowrap"
            >
              Tutup
            </button>
          </div>
        )}

        {!authUser && authReady && (
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
            <p className="text-slate-600">
              Mode Pratinjau Lokal aktif — masuk dengan akun Google untuk menyinkronkan riwayat latihan ke cloud dan berinteraksi di komunitas pemain.
            </p>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap self-start sm:self-center"
            >
              Sinkronkan Sekarang →
            </button>
          </div>
        )}

        {/* TAB 1: RINGKASAN */}
        {activeTab === 'ringkasan' && (
          <div className="space-y-8">
            {/* Hero 2-Column Split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={profile.photoUrl || ATHLETE_AVATAR_1}
                        alt={profile.displayName}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover bg-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs text-slate-500 flex items-center gap-1.5">
                          <span>{profile.playingLevel}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {profile.wearableProvider !== 'Tidak Terhubung'
                              ? profile.wearableDeviceName || profile.wearableProvider
                              : 'Pelacakan Manual'}
                          </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight truncate">
                          {profile.displayName}
                        </h1>
                      </div>
                    </div>

                    {authUser && (
                      <button
                        type="button"
                        onClick={signOutUser}
                        title="Keluar akun"
                        className="min-h-[40px] px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium rounded-xl inline-flex items-center gap-1.5 shrink-0"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Keluar
                      </button>
                    )}
                  </div>

                  <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                    Pantau durasi sesi di lapangan, kecepatan smash, ritme detak jantung, dan konsistensi latihan badminton bulanan Anda secara terukur.
                  </p>

                  {/* Monthly Target Progress Bar */}
                  <div className="mt-6 pt-5 border-t border-slate-100">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="font-semibold text-slate-800">
                        Kemajuan Target Bulan Ini
                      </span>
                      <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-emerald-700">
                        {monthlyMinutes} / {profile.monthlyTargetMinutes} menit ({monthlyPct}%)
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-700 rounded-full transition-all duration-300"
                        style={{ width: `${monthlyPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Primary Hero Actions */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('pelacak')}
                    className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    Mulai Pelacak Sesi
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setJadwalView('wod');
                      setActiveTab('jadwal');
                    }}
                    className="min-h-[44px] px-4 py-2.5 border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-800 text-sm font-semibold rounded-xl transition-colors"
                  >
                    Workout of the Day
                  </button>
                  <button
                    type="button"
                    onClick={() => setGoalEditorOpen((v) => !v)}
                    className="min-h-[44px] px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl transition-colors"
                  >
                    Atur Target Bulanan
                  </button>
                  {authUser && sessions.length === 0 && !loadingCloud && (
                    <button
                      type="button"
                      onClick={handleSeedCloudStarterData}
                      className="min-h-[44px] px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold rounded-xl transition-colors"
                    >
                      Muat Contoh Latihan Awal
                    </button>
                  )}
                </div>

                {goalEditorOpen && (
                  <form
                    onSubmit={handleSaveGoals}
                    className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Target Menit / Bulan
                      </label>
                      <input
                        type="number"
                        min={60}
                        max={10000}
                        value={goalMinutesInput}
                        onChange={(e) => setGoalMinutesInput(Number(e.target.value))}
                        className="w-full min-h-[40px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tingkat Bermain
                      </label>
                      <select
                        value={goalLevelInput}
                        onChange={(e) =>
                          setGoalLevelInput(e.target.value as PlayingLevel)
                        }
                        className="w-full min-h-[40px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                      >
                        <option value="Pemula">Pemula</option>
                        <option value="Menengah">Menengah</option>
                        <option value="Kompetitif">Kompetitif</option>
                        <option value="Atlet Klub">Atlet Klub</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="min-h-[40px] px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl"
                    >
                      Simpan Target
                    </button>
                  </form>
                )}
              </div>

              {/* Right Column: Court Visual Card */}
              <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 min-h-[260px] bg-emerald-950">
                {!heroImageError ? (
                  <img
                    src={COURT_HERO_IMAGE}
                    alt="Lapangan badminton indoor dengan kok di garis servis"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageError(true)}
                    className="w-full h-full lg:h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-emerald-900 to-slate-900" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent p-6 flex flex-col justify-end text-white">
                  <div className="text-xs font-semibold text-emerald-300">
                    Jadwal Hari Ini · {todayName}
                  </div>
                  {todaysRoutines.length > 0 ? (
                    <div className="mt-1">
                      <div className="text-lg font-bold leading-snug">
                        {todaysRoutines[0].title}
                      </div>
                      <div className="mt-1 text-xs text-slate-200 font-mono tabular-nums flex items-center gap-2">
                        <span>Pukul {todaysRoutines[0].startTime}</span>
                        <span aria-hidden="true">·</span>
                        <span>{todaysRoutines[0].targetDurationMinutes} mnt</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{todaysRoutines[0].focusArea}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-1">
                      <div className="text-lg font-bold">
                        Hari Pemulihan atau Latihan Bebas
                      </div>
                      <p className="text-xs text-slate-300 mt-1">
                        Tidak ada jadwal wajib hari ini. Atur jadwal rutin atau mulai sesi shadow footwork ringan.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Full-Width 4-Column KPI Strip */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="text-xs font-medium text-slate-500">
                  Durasi Bulan Ini
                </div>
                <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {formatMinutesToHours(monthlyMinutes)}
                </div>
                <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  {currentMonthSessions.length} sesi tercatat
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="text-xs font-medium text-slate-500">
                  Kecepatan Smash Puncak
                </div>
                <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {peakSmash} km/j
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Rekor terbaik sepanjang sesi
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="text-xs font-medium text-slate-500">
                  Detak Jantung Rata-rata
                </div>
                <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {avgHrAll} bpm
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Zona daya tahan aerobik
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="text-xs font-medium text-slate-500">
                  Streak & Lencana Target
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                    {streakDays} hari
                  </span>
                  <Flame className="w-4 h-4 text-amber-600" />
                </div>
                <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  {unlockedCount} / {BADGE_DEFINITIONS.length} lencana terbuka
                </div>
              </div>
            </section>

            {/* Monthly Visualization Preview + Recent Activity & Wearable Status */}
            <MonthlyCharts
              sessions={sessions}
              monthlyTargetMinutes={profile.monthlyTargetMinutes}
            />

            {/* Recent Sessions Strip + Quick Wearable / Badge Access */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Sesi Latihan Terakhir
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Cari atau saring berdasarkan kategori latihan
                    </p>
                  </div>
                  <div className="flex items-center gap-3 self-start sm:self-center">
                    <button
                      type="button"
                      onClick={() =>
                        downloadTrainingSessionsCsv(filteredRecentSessions)
                      }
                      disabled={filteredRecentSessions.length === 0}
                      className="min-h-[36px] px-3 py-1.5 border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-slate-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Ekspor CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('pelacak')}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
                    >
                      Lihat Semua →
                    </button>
                  </div>
                </div>

                {/* Category Search & Segmented Filter */}
                {sessions.length > 0 && (
                  <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={summarySearchQuery}
                        onChange={(e) => setSummarySearchQuery(e.target.value)}
                        placeholder="Cari kategori (drill, tanding, fisik)..."
                        aria-label="Cari sesi latihan berdasarkan kategori"
                        className="w-full min-h-[40px] pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>

                    <div
                      className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto"
                      role="group"
                      aria-label="Filter kategori sesi terakhir"
                    >
                      {(
                        ['Semua', 'Drill', 'Tanding', 'Fisik', 'Footwork'] as const
                      ).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setSummaryCategoryFilter(tab)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            summaryCategoryFilter === tab
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {sessions.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-slate-800">
                      Belum ada sesi latihan tercatat
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('pelacak')}
                      className="mt-3 px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-xl"
                    >
                      Catat Sesi Pertama
                    </button>
                  </div>
                ) : filteredRecentSessions.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-slate-800">
                      Tidak ada sesi yang cocok dengan filter
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSummarySearchQuery('');
                        setSummaryCategoryFilter('Semua');
                      }}
                      className="mt-3 px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl"
                    >
                      Reset Filter
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 mt-2">
                    {filteredRecentSessions.slice(0, 4).map((s) => (
                      <div
                        key={s.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {s.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>{formatDateShortId(s.date)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{s.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{s.wearableSource}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <div className="text-xs font-mono tabular-nums text-slate-700">
                            {s.durationMinutes} mnt · {s.smashSpeedKmh} km/j · {s.avgHeartRate} bpm
                          </div>
                          <button
                            type="button"
                            onClick={() => setShareSessionModal(s)}
                            title="Bagikan sesi"
                            className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-emerald-700">
                    <Watch className="w-4 h-4" />
                    <span className="text-xs font-semibold">
                      Wearable & Pengingat
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-1">
                    {profile.wearableProvider}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {profile.wearableDeviceName || 'Belum ada perangkat tertaut'}
                  </p>

                  <div className="mt-5 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Pengingat Harian</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {profile.reminderEnabled
                          ? `Aktif (${profile.reminderTime})`
                          : 'Nonaktif'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Lencana Terbuka</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {unlockedCount} / {BADGE_DEFINITIONS.length}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setJadwalView('rutin');
                      setActiveTab('jadwal');
                    }}
                    className="min-h-[40px] px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
                  >
                    Atur Jadwal
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('komunitas')}
                    className="min-h-[40px] px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Award className="w-3.5 h-3.5" />
                    Lencana
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: PELACAK */}
        {activeTab === 'pelacak' && (
          <div className="space-y-8">
            <LiveTrackerPanel
              sessions={sessions}
              bluetoothState={bluetoothState}
              prefillSession={prefillSession}
              onClearPrefill={() => setPrefillSession(null)}
              onSaveSession={handleSaveSession}
              onDeleteSession={handleDeleteSession}
              onShareSession={(s) => setShareSessionModal(s)}
              onConnectBluetooth={handleConnectBluetooth}
            />
            <WearableSyncPanel
              profile={profile}
              bluetoothState={bluetoothState}
              onConnectBluetooth={handleConnectBluetooth}
              onDisconnectBluetooth={handleDisconnectBluetooth}
              onUpdateWearableProfile={handleUpdateWearableProfile}
              onImportSession={handleSaveSession}
            />
          </div>
        )}

        {/* TAB 3: JADWAL, WORKOUT OF THE DAY & PENGINGAT */}
        {activeTab === 'jadwal' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Program Latihan & Jadwal Mingguan
                </h1>
                <p className="text-sm text-slate-600 mt-0.5">
                  Panduan Workout of the Day bergambar, evaluasi mingguan, dan pengingat rutin harian
                </p>
              </div>
              <div
                className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start sm:self-center"
                role="tablist"
                aria-label="Sub-halaman Jadwal"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={jadwalView === 'wod'}
                  onClick={() => setJadwalView('wod')}
                  className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    jadwalView === 'wod'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Workout of the Day & Evaluasi
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={jadwalView === 'rutin'}
                  onClick={() => setJadwalView('rutin')}
                  className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    jadwalView === 'rutin'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Jadwal Rutin & Pengingat
                </button>
              </div>
            </div>

            {jadwalView === 'wod' ? (
              <WorkoutOfTheDayPanel
                sessions={sessions}
                onStartDayInTracker={(payload) => {
                  setPrefillSession(payload);
                  setActiveTab('pelacak');
                }}
              />
            ) : (
              <RoutineReminderPanel
                routines={routines}
                profile={profile}
                notificationPermission={notificationPermission}
                onAddRoutine={handleAddRoutine}
                onToggleRoutineActive={handleToggleRoutineActive}
                onMarkRoutineDoneToday={handleMarkRoutineDoneToday}
                onDeleteRoutine={handleDeleteRoutine}
                onStartRoutineInTracker={(routine) => {
                  setPrefillSession({
                    title: routine.title,
                    category: routine.focusArea,
                    targetMinutes: routine.targetDurationMinutes,
                  });
                  setActiveTab('pelacak');
                }}
                onUpdateReminderSettings={handleUpdateReminderSettings}
                onRequestNotificationPermission={handleRequestNotificationPermission}
                onTestReminder={() => triggerDailyNotification(true)}
              />
            )}
          </div>
        )}

        {/* TAB 4: PERFORMA & WEARABLE */}
        {activeTab === 'performa' && (
          <div className="space-y-8">
            <WeeklyLoadChart sessions={sessions} />
            <MonthlyCharts
              sessions={sessions}
              monthlyTargetMinutes={profile.monthlyTargetMinutes}
            />
            <WearableSyncPanel
              profile={profile}
              bluetoothState={bluetoothState}
              onConnectBluetooth={handleConnectBluetooth}
              onDisconnectBluetooth={handleDisconnectBluetooth}
              onUpdateWearableProfile={handleUpdateWearableProfile}
              onImportSession={handleSaveSession}
            />
          </div>
        )}

        {/* TAB 5: KOMUNITAS & LENCANA */}
        {activeTab === 'komunitas' && (
          <CommunityBadgesPanel
            profile={profile}
            sessions={sessions}
            posts={communityPosts}
            likedPostIds={likedPostIds}
            isSignedIn={Boolean(authUser)}
            onPublishPost={handlePublishPost}
            onToggleKudos={handleToggleKudos}
            onSignInPrompt={handleGoogleSignIn}
            activeShareSession={shareSessionModal}
            onCloseShareModal={() => setShareSessionModal(null)}
            onOpenShareSession={(s) => setShareSessionModal(s)}
          />
        )}

        {/* Allow Share Modal from Ringkasan or Pelacak even if not on Komunitas tab */}
        {activeTab !== 'komunitas' && shareSessionModal && (
          <ShareSessionModal
            session={shareSessionModal}
            athleteName={profile.displayName}
            latestUnlockedTitle={
              BADGE_DEFINITIONS.find((b) =>
                evaluateUnlockedBadges(sessions, profile).includes(b.id)
              )?.title || 'Langkah Pertama'
            }
            onClose={() => setShareSessionModal(null)}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (<= 15% viewport height cap) */}
      <nav
        aria-label="Navigasi Seluler"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {navItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-emerald-700 font-semibold' : 'text-slate-500'
                }`}
              >
                {item.icon}
                <span className="text-[10px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KortMetrikContent />
    </ErrorBoundary>
  );
}
