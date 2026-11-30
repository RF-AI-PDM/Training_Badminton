import React, { useMemo, useState } from 'react';
import { CATEGORY_COLORS, TRAINING_CATEGORIES, formatMinutesToHours } from '../data/badgesAndDefaults';
import { TrainingSession } from '../types/training';

interface MonthlyChartsProps {
  sessions: TrainingSession[];
  monthlyTargetMinutes: number;
}

type ChartMetric = 'duration' | 'smash' | 'footwork';

interface MonthBucket {
  key: string; // YYYY-MM
  label: string; // Jun 26
  totalMinutes: number;
  sessionCount: number;
  avgSmash: number;
  avgFootwork: number;
  avgHr: number;
}

export const MonthlyCharts: React.FC<MonthlyChartsProps> = ({
  sessions,
  monthlyTargetMinutes,
}) => {
  const [metric, setMetric] = useState<ChartMetric>('duration');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const monthlyData = useMemo<MonthBucket[]>(() => {
    const monthNames = [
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
    const now = new Date();
    const buckets: MonthBucket[] = [];

    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const key = `${y}-${String(m).padStart(2, '0')}`;
      const matched = sessions.filter((s) => s.date.startsWith(key));
      const totalMinutes = matched.reduce((sum, s) => sum + s.durationMinutes, 0);
      const avgSmash =
        matched.length > 0
          ? Math.round(matched.reduce((sum, s) => sum + s.smashSpeedKmh, 0) / matched.length)
          : 0;
      const avgFootwork =
        matched.length > 0
          ? Math.round(matched.reduce((sum, s) => sum + s.footworkScore, 0) / matched.length)
          : 0;
      const avgHr =
        matched.length > 0
          ? Math.round(matched.reduce((sum, s) => sum + s.avgHeartRate, 0) / matched.length)
          : 0;

      buckets.push({
        key,
        label: `${monthNames[d.getMonth()]} ${String(y).slice(2)}`,
        totalMinutes,
        sessionCount: matched.length,
        avgSmash,
        avgFootwork,
        avgHr,
      });
    }
    return buckets;
  }, [sessions]);

  const categoryBreakdown = useMemo(() => {
    const total = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    return TRAINING_CATEGORIES.map((cat) => {
      const mins = sessions
        .filter((s) => s.category === cat)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      const pct = total > 0 ? Math.round((mins / total) * 100) : 0;
      return { category: cat, minutes: mins, pct, color: CATEGORY_COLORS[cat] };
    }).sort((a, b) => b.minutes - a.minutes);
  }, [sessions]);

  const heatmapDays = useMemo(() => {
    const byDate = new Map<string, number>();
    sessions.forEach((s) => {
      byDate.set(s.date, (byDate.get(s.date) || 0) + s.durationMinutes);
    });

    const today = new Date();
    const list: { date: string; minutes: number; dayNum: number }[] = [];
    for (let offset = 27; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      list.push({
        date: iso,
        minutes: byDate.get(iso) || 0,
        dayNum: d.getDate(),
      });
    }
    return list;
  }, [sessions]);

  const maxMetricVal = useMemo(() => {
    if (metric === 'duration') {
      const maxBucket = Math.max(...monthlyData.map((b) => b.totalMinutes), monthlyTargetMinutes);
      return Math.max(120, Math.ceil(maxBucket / 100) * 100);
    }
    if (metric === 'smash') {
      return Math.max(300, ...monthlyData.map((b) => b.avgSmash + 20));
    }
    return 100;
  }, [metric, monthlyData, monthlyTargetMinutes]);

  const chartWidth = 640;
  const chartHeight = 230;
  const padLeft = 46;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const getValue = (b: MonthBucket) => {
    if (metric === 'duration') return b.totalMinutes;
    if (metric === 'smash') return b.avgSmash;
    return b.avgFootwork;
  };

  const activeBucket =
    hoveredIdx !== null ? monthlyData[hoveredIdx] : monthlyData[monthlyData.length - 1];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Grafik Kemajuan Bulanan (6 Bulan)
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Pantau akumulasi durasi latihan dan peningkatan performa teknis dari bulan ke bulan
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setMetric('duration')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                metric === 'duration'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Durasi (Mnt)
            </button>
            <button
              type="button"
              onClick={() => setMetric('smash')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                metric === 'smash'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Smash (km/j)
            </button>
            <button
              type="button"
              onClick={() => setMetric('footwork')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                metric === 'footwork'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Footwork (/100)
            </button>
          </div>
        </div>

        {/* Highlight readout row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-3 text-slate-600">
            <span className="font-semibold text-slate-900">{activeBucket.label}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatMinutesToHours(activeBucket.totalMinutes)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{activeBucket.sessionCount} sesi</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Smash {activeBucket.avgSmash} km/j
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Footwork {activeBucket.avgFootwork}/100
            </span>
          </div>
          {metric === 'duration' && (
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              Target Bulanan: {monthlyTargetMinutes} mnt
            </div>
          )}
        </div>

        {/* Responsive SVG Chart */}
        <div className="mt-4 w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full min-w-[460px] h-auto"
            role="img"
            aria-label="Grafik kemajuan bulanan latihan badminton"
          >
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padTop + plotH - ratio * plotH;
              const tickVal = Math.round(ratio * maxMetricVal);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={chartWidth - padRight}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-mono"
                  >
                    {tickVal}
                  </text>
                </g>
              );
            })}

            {/* Target line for duration */}
            {metric === 'duration' && monthlyTargetMinutes <= maxMetricVal && (
              <g>
                <line
                  x1={padLeft}
                  y1={padTop + plotH - (monthlyTargetMinutes / maxMetricVal) * plotH}
                  x2={chartWidth - padRight}
                  y2={padTop + plotH - (monthlyTargetMinutes / maxMetricVal) * plotH}
                  stroke="#D97706"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                />
              </g>
            )}

            {/* Bars */}
            {monthlyData.map((b, idx) => {
              const slotW = plotW / monthlyData.length;
              const barW = Math.min(48, slotW * 0.52);
              const x = padLeft + idx * slotW + (slotW - barW) / 2;
              const val = getValue(b);
              const barH = Math.max(2, (val / maxMetricVal) * plotH);
              const y = padTop + plotH - barH;
              const isSelected = hoveredIdx === idx || (hoveredIdx === null && idx === monthlyData.length - 1);

              return (
                <g
                  key={b.key}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => setHoveredIdx(idx)}
                  className="cursor-pointer"
                >
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx="6"
                    fill={
                      metric === 'duration'
                        ? isSelected
                          ? '#047857'
                          : '#10B981'
                        : metric === 'smash'
                        ? isSelected
                          ? '#B45309'
                          : '#F59E0B'
                        : isSelected
                        ? '#0369A1'
                        : '#38BDF8'
                    }
                    opacity={isSelected ? 1 : 0.78}
                  />
                  <text
                    x={x + barW / 2}
                    y={y - 6}
                    textAnchor="middle"
                    className="fill-slate-700 text-[10px] font-mono font-semibold"
                  >
                    {val > 0 ? val : ''}
                  </text>
                  <text
                    x={x + barW / 2}
                    y={chartHeight - 10}
                    textAnchor="middle"
                    className={`text-[11px] font-medium ${
                      isSelected ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                    }`}
                  >
                    {b.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Category Distribution + 28-Day Consistency Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h3 className="text-base font-bold text-slate-900">
            Distribusi Fokus Latihan
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Proporsi waktu latihan berdasarkan jenis program fisik & teknik
          </p>
          <div className="mt-5 space-y-4">
            {categoryBreakdown.map((item) => (
              <div key={item.category}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-800">{item.category}</span>
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    {formatMinutesToHours(item.minutes)} · {item.pct}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${item.pct}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Konsistensi 28 Hari Terakhir
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Intensitas menit latihan harian selama 4 minggu terakhir
              </p>
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              {heatmapDays.filter((d) => d.minutes > 0).length}/28 hari aktif
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-2">
            {heatmapDays.map((day) => {
              let tone = 'bg-slate-100 text-slate-400 border-slate-200/70';
              if (day.minutes > 0 && day.minutes < 45) {
                tone = 'bg-emerald-100 text-emerald-900 border-emerald-200';
              } else if (day.minutes >= 45 && day.minutes < 80) {
                tone = 'bg-emerald-500 text-white border-emerald-600';
              } else if (day.minutes >= 80) {
                tone = 'bg-emerald-800 text-white border-emerald-900';
              }
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.minutes} menit`}
                  className={`h-11 rounded-lg border flex flex-col items-center justify-center ${tone}`}
                >
                  <span className="text-xs font-mono font-semibold tabular-nums leading-none">
                    {day.dayNum}
                  </span>
                  {day.minutes > 0 && (
                    <span className="text-[10px] font-mono tabular-nums mt-0.5 opacity-90 leading-none">
                      {day.minutes}m
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex items-center justify-end gap-3 text-xs text-slate-500">
            <span>Istirahat</span>
            <span className="w-3 h-3 rounded bg-slate-100 border border-slate-200" />
            <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-200" />
            <span className="w-3 h-3 rounded bg-emerald-500" />
            <span className="w-3 h-3 rounded bg-emerald-800" />
            <span>Tinggi</span>
          </div>
        </div>
      </div>
    </div>
  );
};
