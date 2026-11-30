import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, ClipboardCheck, Play, TrendingUp } from 'lucide-react';
import { formatMinutesToHours, getTodayIso } from '../data/badgesAndDefaults';
import { TrainingCategory, TrainingSession } from '../types/training';
import { ExerciseIllustration, ExerciseVisualKey } from './ExerciseIllustration';

interface ExerciseItem {
  id: string;
  name: string;
  prescription: string;
  visualKey: ExerciseVisualKey;
  imageUrl?: string;
  howTo: string[];
  badmintonCue: string;
}

interface WorkoutDayPlan {
  id: string;
  dayTag: string;
  title: string;
  durationMinutes: number;
  focusCategory: TrainingCategory;
  note: string;
  exercises: ExerciseItem[];
}

const WOD_PLANS: WorkoutDayPlan[] = [
  {
    id: 'day-1',
    dayTag: 'Hari 1 · Workout of the Day',
    title: 'Kecepatan dan Perubahan Arah',
    durationMinutes: 30,
    focusCategory: 'Footwork',
    note: 'Target 2 set untuk gerakan repetisi tunggal. Pemanasan 8–10 menit sebelum latihan.',
    exercises: [
      {
        id: 'd1-shadow',
        name: 'Shadow 6 titik',
        prescription: '5 × 45 detik',
        visualKey: 'shadow6',
        howTo: [
          'Berdiri di titik tengah lapangan dengan posisi siap (lutut sedikit ditekuk).',
          'Bergerak cepat menyentuh 6 sudut lapangan secara acak atau berurutan, lalu kembali ke tengah setiap selesai menjangkau sudut.',
        ],
        badmintonCue: 'Jaga pusat gravitasi tetap rendah dan akhiri jangkauan depan dengan lunge stabil.',
      },
      {
        id: 'd1-split',
        name: 'Split step',
        prescription: '20 repetisi · Target 2 set',
        visualKey: 'splitStep',
        howTo: [
          'Lakukan lompatan kecil selebar bahu tepat saat membayangkan lawan memukul kok.',
          'Mendarat di ujung depan telapak kaki dengan lutut lentur agar siap melesat ke segala arah.',
        ],
        badmintonCue: 'Sinkronkan waktu pendaratan sepersekian detik sebelum arah kok terlihat.',
      },
      {
        id: 'd1-shuffle',
        name: 'Side shuffle',
        prescription: '20 detik · Target 2 set',
        visualKey: 'sideShuffle',
        howTo: [
          'Tekuk lutut dan pinggul dalam posisi atletik rendah.',
          'Geser langkah ke kiri dan kanan dengan cepat tanpa menyilangkan kedua kaki.',
        ],
        badmintonCue: 'Melatih transisi bertahan sisi forehand dan backhand dengan cepat.',
      },
      {
        id: 'd1-skipping',
        name: 'Skipping',
        prescription: '1 menit',
        visualKey: 'skipping',
        howTo: [
          'Putar tali menggunakan pergelangan tangan (bukan bahu).',
          'Melompat rendah setinggi 2–3 cm secara konsisten menggunakan ujung telapak kaki.',
        ],
        badmintonCue: 'Membangun kelenturan pergelangan kaki untuk langkah cepat sepanjang gim.',
      },
      {
        id: 'd1-sprint',
        name: 'Sprint 10 meter',
        prescription: '2 set × 10 meter',
        visualKey: 'sprint10m',
        howTo: [
          'Ambil start rendah, dorong lantai sekuat mungkin pada 3 langkah pertama.',
          'Berlari penuh sepanjang 10 meter lalu perlambat secara terkontrol setelah melewati garis.',
        ],
        badmintonCue: 'Meningkatkan akselerasi awal saat mengejar bola dropshot atau lob jauh.',
      },
    ],
  },
  {
    id: 'day-2',
    dayTag: 'Hari 2 · Kekuatan Inti & Bahu',
    title: 'Stabilitas Inti, Bahu & Daya Tahan Kaki',
    durationMinutes: 35,
    focusCategory: 'Kelincahan & Fisik',
    note: 'Target 2 set untuk gerakan repetisi tunggal. Jaga kontrol napas dan postur tubuh tetap lurus.',
    exercises: [
      {
        id: 'd2-pushup',
        name: 'Push-up',
        prescription: '10–15 repetisi · Target 2 set',
        visualKey: 'pushUp',
        howTo: [
          'Posisikan tangan sedikit lebih lebar dari bahu, tubuh lurus dari kepala hingga tumit.',
          'Turunkan dada mendekati lantai dengan siku membentuk sudut 45°, lalu dorong ke atas.',
        ],
        badmintonCue: 'Memperkuat dorongan bahu dan dada untuk pukulan smash serta drive.',
      },
      {
        id: 'd2-plank',
        name: 'Plank',
        prescription: '30 detik',
        visualKey: 'plank',
        howTo: [
          'Tumpu berat badan pada lengan bawah dan ujung jari kaki.',
          'Kencangkan otot perut dan bokong agar pinggul tidak turun selama 30 detik.',
        ],
        badmintonCue: 'Menstabilkan tulang belakang saat melakukan jump smash maupun lunge dalam.',
      },
      {
        id: 'd2-twist',
        name: 'Russian twist',
        prescription: '20 repetisi · Target 2 set',
        visualKey: 'russianTwist',
        howTo: [
          'Duduk dengan lutut ditekuk, condongkan badan sedikit ke belakang sambil menjaga punggung rata.',
          'Putar batang tubuh ke kiri dan kanan secara bergantian dengan kontrol otot perut samping.',
        ],
        badmintonCue: 'Melatih rotasi pinggul dan torso yang menghasilkan tenaga tambahan pada pukulan overhead.',
      },
      {
        id: 'd2-extrot',
        name: 'External rotation',
        prescription: '15 repetisi · Target 2 set',
        visualKey: 'externalRotation',
        howTo: [
          'Tekuk siku 90° dan tempelkan sisi lengan atas ke rusuk.',
          'Putar lengan bawah menjauhi tubuh ke arah luar menggunakan resistance band ringan.',
        ],
        badmintonCue: 'Melindungi otot rotator cuff bahu dari cedera akibat repetisi smash tinggi.',
      },
      {
        id: 'd2-bandrow',
        name: 'Band row',
        prescription: '12 repetisi · Target 2 set',
        visualKey: 'bandRow',
        howTo: [
          'Pegang ujung resistance band di depan dada dengan lengan lurus.',
          'Tarik ke belakang ke arah tulang rusuk sambil merapatkan kedua tulang belikat.',
        ],
        badmintonCue: 'Menyeimbangkan otot punggung atas untuk kontrol raket yang lebih mantap.',
      },
      {
        id: 'd2-wallsit',
        name: 'Wall sit (Contoh Referensi Postur)',
        prescription: '30 detik',
        visualKey: 'wallSit',
        imageUrl: '/assets/aistudio/image_c1fe8753.png',
        howTo: [
          'Sandarkan punggung rata ke dinding dengan kaki melangkah maju selebar bahu.',
          'Turunkan pinggul hingga paha sejajar lantai dan lutut membentuk sudut tepat 90°.',
        ],
        badmintonCue: 'Membangun ketahanan otot paha depan agar tetap kokoh dalam posisi rendah saat rally panjang.',
      },
    ],
  },
  {
    id: 'day-3',
    dayTag: 'Hari 3 · Pemulihan Aktif',
    title: 'Mobilitas Sendi & Peregangan',
    durationMinutes: 20,
    focusCategory: 'Pendinginan & Mobilitas',
    note: 'Lakukan dengan tempo santai dan tanpa memaksakan rentang gerak hingga nyeri.',
    exercises: [
      {
        id: 'd3-walk',
        name: 'Jalan santai',
        prescription: '5 menit',
        visualKey: 'walk',
        howTo: [
          'Berjalan dengan langkah santai sambil mengayunkan lengan secara alami.',
          'Atur napas dalam untuk melancarkan aliran darah pemulihan.',
        ],
        badmintonCue: 'Mengurangi kekakuan otot kaki setelah sesi intensitas tinggi.',
      },
      {
        id: 'd3-hip',
        name: 'Hip mobility',
        prescription: '3 menit',
        visualKey: 'hipMobility',
        howTo: [
          'Masuk ke posisi lunge rendah (satu lutut di matras, satu kaki di depan 90°).',
          'Dorong pinggul perlahan ke depan dan putar lembut untuk membuka sendi panggul.',
        ],
        badmintonCue: 'Membuka jangkauan langkah lunge depan saat mengambil net shot tipis.',
      },
      {
        id: 'd3-calf',
        name: 'Calf stretch',
        prescription: '30 detik per sisi',
        visualKey: 'calfStretch',
        howTo: [
          'Tekan kedua tangan ke dinding dengan satu kaki diluruskan ke belakang.',
          'Pastikan tumit kaki belakang tetap menempel di lantai hingga terasa regangan pada betis.',
        ],
        badmintonCue: 'Mencegah kram betis dan menjaga kelenturan tendon Achilles.',
      },
      {
        id: 'd3-shoulder',
        name: 'Shoulder mobility',
        prescription: '3 menit',
        visualKey: 'shoulderMobility',
        howTo: [
          'Lakukan putaran bahu besar ke depan dan belakang secara perlahan.',
          'Lanjutkan dengan ayunan lengan menyilang dan ke atas kepala secara terkontrol.',
        ],
        badmintonCue: 'Menjaga kelancaran ayunan raket penuh saat melakukan clear dan smash.',
      },
    ],
  },
  {
    id: 'day-4',
    dayTag: 'Hari 4 · Daya Ledak & Kelincahan',
    title: 'Power Kaki & Reaksi Lapangan',
    durationMinutes: 30,
    focusCategory: 'Kelincahan & Fisik',
    note: 'Target 2 set untuk gerakan repetisi tunggal. Fokus pada kualitas pendaratan yang senyap dan stabil.',
    exercises: [
      {
        id: 'd4-jumpsquat',
        name: 'Jump squat',
        prescription: '6 repetisi · Target 2 set',
        visualKey: 'jumpSquat',
        howTo: [
          'Turun ke posisi half-squat dengan punggung tegak.',
          'Tolak lantai sekuat mungkin ke atas dan mendarat lembut dengan lutut langsung menekuk.',
        ],
        badmintonCue: 'Melatih daya ledak lompatan vertikal untuk jump smash.',
      },
      {
        id: 'd4-skater',
        name: 'Skater jump',
        prescription: '6 per sisi · Target 2 set',
        visualKey: 'skaterJump',
        howTo: [
          'Lompat ke samping bertumpu dari satu kaki ke kaki lainnya seperti gerakan seluncur.',
          'Tahan keseimbangan 1 detik di setiap pendaratan sebelum melompat balik.',
        ],
        badmintonCue: 'Memperkuat stabilitas lutut saat mengubah arah mendadak di lapangan.',
      },
      {
        id: 'd4-climber',
        name: 'Mountain climber',
        prescription: '30 detik',
        visualKey: 'mountainClimber',
        howTo: [
          'Mulai dari posisi push-up penuh dengan bahu tepat di atas pergelangan tangan.',
          'Tarik lutut kanan dan kiri bergantian ke arah dada dengan tempo cepat.',
        ],
        badmintonCue: 'Menggabungkan ketahanan inti perut dengan kecepatan gerak kaki.',
      },
      {
        id: 'd4-shuttle',
        name: 'Shuttle run',
        prescription: '5 × 20 detik',
        visualKey: 'shuttleRun',
        howTo: [
          'Letakkan 2 penanda berjarak 5–10 meter.',
          'Lari bolak-balik secepat mungkin selama 20 detik, sentuh garis di setiap ujung dengan kaki rendah.',
        ],
        badmintonCue: 'Meniru pola pengereman dan percepatan berulang saat reli panjang.',
      },
    ],
  },
  {
    id: 'day-5',
    dayTag: 'Hari 5 · Lapangan & Pertandingan',
    title: 'Drill Pukulan & Simulasi Pertandingan',
    durationMinutes: 70,
    focusCategory: 'Sparring Match',
    note: 'Terapkan seluruh hasil latihan footwork dan power ke dalam pola permainan nyata.',
    exercises: [
      {
        id: 'd5-warmup',
        name: 'Pemanasan',
        prescription: '10 menit',
        visualKey: 'warmup',
        howTo: [
          'Lakukan jogging ringan keliling lapangan diikuti peregangan dinamis lengan dan tungkai.',
          'Akhiri dengan rally pukulan lob santai sebelum masuk ke intensitas penuh.',
        ],
        badmintonCue: 'Menaikkan suhu otot inti dan kesiapan koordinasi mata–tangan.',
      },
      {
        id: 'd5-drill',
        name: 'Drill pukulan',
        prescription: '10 menit',
        visualKey: 'drillPukulan',
        howTo: [
          'Latih rangkaian pukulan spesifik: servis pendek, net kill, dropshot silang, dan smash.',
          'Pertahankan kualitas penempatan kok di dekat garis batas.',
        ],
        badmintonCue: 'Membangun memori otot pukulan di bawah tekanan ritme cepat.',
      },
      {
        id: 'd5-match',
        name: 'Pertandingan',
        prescription: '45–60 menit',
        visualKey: 'match',
        howTo: [
          'Mainkan 2–3 gim penuh (skor 21) baik tunggal maupun ganda.',
          'Fokus pada pemulihan posisi ke tengah lapangan setiap selesai memukul.',
        ],
        badmintonCue: 'Menguji manajemen stamina, variasi tempo, dan ketenangan pengambilan keputusan.',
      },
      {
        id: 'd5-cool',
        name: 'Pendinginan',
        prescription: '10 menit',
        visualKey: 'cooldown',
        howTo: [
          'Turunkan detak jantung dengan berjalan perlahan selama 3 menit.',
          'Lakukan peregangan statis pada betis, paha, punggung bawah, dan bahu dominan.',
        ],
        badmintonCue: 'Mempercepat pemulihan otot dan mencegah nyeri keesokan harinya.',
      },
    ],
  },
  {
    id: 'day-6',
    dayTag: 'Hari 6–7 · Istirahat & Evaluasi',
    title: 'Tanpa Latihan Berat & Evaluasi Mingguan',
    durationMinutes: 15,
    focusCategory: 'Pendinginan & Mobilitas',
    note: 'Istirahat penuh tanpa latihan berat agar jaringan otot pulih optimal sebelum siklus minggu baru.',
    exercises: [
      {
        id: 'd6-rest',
        name: 'Istirahat Total (Tanpa Latihan Berat)',
        prescription: 'Sepanjang hari',
        visualKey: 'rest',
        howTo: [
          'Hindari latihan beban berat atau sparring intensitas tinggi.',
          'Pastikan tidur cukup 7–9 jam, hidrasi terjaga, dan lakukan evaluasi catatan latihan minggu ini.',
        ],
        badmintonCue: 'Adaptasi kekuatan dan kecepatan justru terbentuk optimal saat fase pemulihan.',
      },
    ],
  },
];

interface WorkoutOfTheDayPanelProps {
  sessions: TrainingSession[];
  onStartDayInTracker: (payload: {
    title: string;
    category: TrainingCategory;
    targetMinutes: number;
  }) => void;
}

const COMPLETED_EXERCISES_KEY = 'kortmetrik_wod_completed_v1';
const WEEKLY_EVAL_NOTES_KEY = 'kortmetrik_weekly_eval_notes_v1';

export const WorkoutOfTheDayPanel: React.FC<WorkoutOfTheDayPanelProps> = ({
  sessions,
  onStartDayInTracker,
}) => {
  const [selectedDayId, setSelectedDayId] = useState<string>('day-1');
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(COMPLETED_EXERCISES_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [weeklyEvalNote, setWeeklyEvalNote] = useState<string>(() => {
    try {
      return (
        localStorage.getItem(WEEKLY_EVAL_NOTES_KEY) ||
        'Kecepatan split step dan transisi ke depan net membaik. Minggu depan tingkatkan konsistensi smash pada gim ketiga.'
      );
    } catch {
      return '';
    }
  });
  const [evalSavedMsg, setEvalSavedMsg] = useState<string | null>(null);

  const selectedDay =
    WOD_PLANS.find((d) => d.id === selectedDayId) || WOD_PLANS[0];

  const toggleExerciseDone = (exerciseId: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(exerciseId)
        ? prev.filter((id) => id !== exerciseId)
        : [...prev, exerciseId];
      localStorage.setItem(COMPLETED_EXERCISES_KEY, JSON.stringify(next));
      return next;
    });
  };

  // Compute weekly evaluation metrics (last 7 days)
  const weeklyEvalStats = useMemo(() => {
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 6);
    const cutoffIso = `${sevenDaysAgo.getFullYear()}-${String(
      sevenDaysAgo.getMonth() + 1
    ).padStart(2, '0')}-${String(sevenDaysAgo.getDate()).padStart(2, '0')}`;
    const todayIso = getTodayIso();

    const weekSessions = sessions.filter(
      (s) => s.date >= cutoffIso && s.date <= todayIso
    );
    const totalMinutes = weekSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const totalSets = weekSessions.reduce(
      (sum, s) => sum + (s.setsCompleted ?? 0),
      0
    );
    const totalSmashes = weekSessions.reduce(
      (sum, s) => sum + (s.smashCount ?? 0),
      0
    );
    const totalDrills = weekSessions.reduce(
      (sum, s) => sum + (s.footworkDrillsCompleted ?? 0),
      0
    );
    const avgRpe =
      weekSessions.length > 0
        ? (
            weekSessions.reduce((sum, s) => sum + s.rpeIntensity, 0) /
            weekSessions.length
          ).toFixed(1)
        : '0.0';
    const avgFootwork =
      weekSessions.length > 0
        ? Math.round(
            weekSessions.reduce((sum, s) => sum + s.footworkScore, 0) /
              weekSessions.length
          )
        : 0;

    let recommendation =
      'Belum ada sesi tercatat dalam 7 hari terakhir. Mulai dari Hari 1 (Kecepatan & Perubahan Arah) selama 30 menit.';
    if (weekSessions.length > 0 && Number(avgRpe) >= 8.5) {
      recommendation =
        'Beban latihan minggu ini tinggi (RPE ≥ 8.5). Pastikan Hari 3 (Pemulihan Aktif) dan Hari Istirahat dijalani tanpa latihan berat.';
    } else if (weekSessions.length >= 3) {
      recommendation =
        'Konsistensi latihan minggu ini sangat baik! Pertahankan ritme pemanasan 8–10 menit dan tingkatkan akurasi pukulan di sesi sparing berikutnya.';
    } else if (weekSessions.length > 0) {
      recommendation =
        'Fondasi minggu ini sudah berjalan. Tambahkan 1–2 sesi lagi (Footwork atau Daya Ledak) agar target mingguan tercapai.';
    }

    return {
      sessionCount: weekSessions.length,
      totalMinutes,
      totalSets,
      totalSmashes,
      totalDrills,
      avgRpe,
      avgFootwork,
      recommendation,
    };
  }, [sessions]);

  const handleSaveWeeklyEval = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(WEEKLY_EVAL_NOTES_KEY, weeklyEvalNote);
    setEvalSavedMsg('Catatan evaluasi mingguan tersimpan.');
    window.setTimeout(() => setEvalSavedMsg(null), 3500);
  };

  return (
    <div className="space-y-8">
      {/* Workout of the Day Selector Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="text-xs font-semibold text-emerald-700">
              Program Terstruktur & Panduan Gerakan
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">
              Workout of the Day & Contoh Gerakan
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Pilih hari latihan untuk melihat daftar gerakan, ilustrasi postur contoh, dan langkah pelaksanaannya.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onStartDayInTracker({
                title: `${selectedDay.dayTag}: ${selectedDay.title}`,
                category: selectedDay.focusCategory,
                targetMinutes: selectedDay.durationMinutes,
              })
            }
            className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start lg:self-center"
          >
            <Play className="w-4 h-4" />
            Mulai Sesi Ini di Pelacak ({selectedDay.durationMinutes} mnt)
          </button>
        </div>

        {/* Day Selector Tabs */}
        <div className="mt-5 flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
          {WOD_PLANS.map((day, index) => {
            const active = day.id === selectedDay.id;
            const labels = [
              'Hari 1 · WOD 30m',
              'Hari 2 · Inti & Bahu',
              'Hari 3 · Mobilitas',
              'Hari 4 · Daya Ledak',
              'Hari 5 · Tanding',
              'Hari 6–7 · Istirahat',
            ];
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => setSelectedDayId(day.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {labels[index]}
              </button>
            );
          })}
        </div>

        {/* Active Day Overview */}
        <div className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-emerald-700">{selectedDay.dayTag}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{selectedDay.durationMinutes} menit</span>
              <span aria-hidden="true">·</span>
              <span>{selectedDay.focusCategory}</span>
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-1">
              {selectedDay.title}
            </h3>
            <p className="text-xs text-slate-600 mt-1">{selectedDay.note}</p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
            {
              selectedDay.exercises.filter((ex) => completedIds.includes(ex.id))
                .length
            }{' '}
            / {selectedDay.exercises.length} gerakan selesai
          </div>
        </div>

        {/* Exercise Grid with Illustrated Visuals + Cara Melakukan */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {selectedDay.exercises.map((ex, idx) => {
            const done = completedIds.includes(ex.id);
            return (
              <article
                key={ex.id}
                className={`border rounded-2xl p-5 flex flex-col justify-between transition-colors ${
                  done
                    ? 'bg-emerald-50/35 border-emerald-200'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <h4 className="text-base font-bold text-slate-900">
                        {idx + 1}. {ex.name} —{' '}
                        <span className="font-mono font-semibold text-emerald-800">
                          {ex.prescription}
                        </span>
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleExerciseDone(ex.id)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                        done
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Circle className="w-3.5 h-3.5" />
                      )}
                      {done ? 'Selesai' : 'Tandai'}
                    </button>
                  </div>

                  {/* Example Illustration / Uploaded Image */}
                  <ExerciseIllustration
                    visualKey={ex.visualKey}
                    title={ex.name}
                    prescription={ex.prescription}
                    howTo={ex.howTo}
                    imageUrl={ex.imageUrl}
                  />

                  <div className="mt-4">
                    <div className="text-xs font-bold text-slate-900">
                      Cara melakukan:
                    </div>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-600 leading-relaxed list-disc pl-4">
                      {ex.howTo.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Fokus badminton:</span>{' '}
                  {ex.badmintonCue}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Evaluasi Mingguan (Bahasa Indonesia) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="w-5 h-5 text-emerald-700" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Evaluasi Mingguan (7 Hari Terakhir)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Rekap otomatis pencapaian latihan dan catatan refleksi sebelum memasuki minggu berikutnya
              </p>
            </div>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {weeklyEvalStats.sessionCount} sesi minggu ini
          </span>
        </div>

        {/* 4 Summary Metrics */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="text-xs text-slate-500">Total Durasi Mingguan</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              {formatMinutesToHours(weeklyEvalStats.totalMinutes)}
            </div>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="text-xs text-slate-500">Total Set & Drill Footwork</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              {weeklyEvalStats.totalSets} set · {weeklyEvalStats.totalDrills} drill
            </div>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="text-xs text-slate-500">Akumulasi Smash</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              {weeklyEvalStats.totalSmashes} pukulan
            </div>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="text-xs text-slate-500">Rata-rata RPE & Footwork</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              {weeklyEvalStats.avgRpe}/10 · {weeklyEvalStats.avgFootwork}/100
            </div>
          </div>
        </div>

        <div className="mt-5 p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl flex items-start gap-3">
          <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-sm text-slate-800 leading-relaxed">
            <span className="font-semibold text-emerald-900">
              Rekomendasi Evaluasi Mingguan:
            </span>{' '}
            {weeklyEvalStats.recommendation}
          </div>
        </div>

        <form onSubmit={handleSaveWeeklyEval} className="mt-5">
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Catatan Evaluasi Pribadi Minggu Ini
          </label>
          <textarea
            rows={2}
            value={weeklyEvalNote}
            onChange={(e) => setWeeklyEvalNote(e.target.value)}
            placeholder="Tuliskan hal yang sudah meningkat (stamina, split step, akurasi smash) dan target minggu depan..."
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            {evalSavedMsg ? (
              <span className="text-xs font-medium text-emerald-700">
                {evalSavedMsg}
              </span>
            ) : (
              <span className="text-xs text-slate-400">
                Disarankan diisi setiap hari Minggu saat fase istirahat tanpa latihan berat.
              </span>
            )}
            <button
              type="submit"
              className="min-h-[40px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              Simpan Evaluasi Mingguan
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
