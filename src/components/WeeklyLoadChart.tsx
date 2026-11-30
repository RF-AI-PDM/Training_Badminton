import React, { useMemo, useState } from 'react';
import { formatMinutesToHours } from '../data/badgesAndDefaults';
import { TrainingSession } from '../types/training';

interface WeeklyLoadChartProps {
  sessions: TrainingSession[];
}

interface WeekBucket {
  index: number;
  shortLabel: string;
  rangeLabel: string;
  totalMinutes: number;
  avgRpe: number;
  sessionCount: number;
  trainingLoadAu: number;
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function formatShortDayMonth(d: Date): string {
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
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

export const WeeklyLoadChart: React.FC<WeeklyLoadChartProps> = ({ sessions }) => {
  const [selectedWeekIdx, setSelectedWeekIdx] = useState<number>(3);

  const weeklyBuckets = useMemo<WeekBucket[]>(() => {
    const now = new Date();
    // Start of current week (Monday = 1 ... Sunday = 0 -> 7)
    const day = now.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const currentMonday = new Date(now);
    currentMonday.setHours(0, 0, 0, 0);
    currentMonday.setDate(now.getDate() + diffToMonday);

    const labels = ['3 Minggu Lalu', '2 Minggu Lalu', 'Minggu Lalu', 'Minggu Ini'];
    const buckets: WeekBucket[] = [];

    for (let i = 0; i < 4; i++) {
      const offsetWeeks = i - 3; // -3, -2, -1, 0
      const start = new Date(currentMonday);
      start.setDate(currentMonday.getDate() + offsetWeeks * 7);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);

      const startIso = toIsoDate(start);
      const endIso = toIsoDate(end);

      const matched = sessions.filter(
        (s) => s.date >= startIso && s.date <= endIso
      );
      const totalMinutes = matched.reduce((sum, s) => sum + s.durationMinutes, 0);
      const avgRpe =
        matched.length > 0
          ? Number(
              (
                matched.reduce((sum, s) => sum + s.rpeIntensity, 0) /
                matched.length
              ).toFixed(1)
            )
          : 0;
      const trainingLoadAu = matched.reduce(
        (sum, s) => sum + s.durationMinutes * s.rpeIntensity,
        0
      );

      buckets.push({
        index: i,
        shortLabel: labels[i],
        rangeLabel: `${formatShortDayMonth(start)} – ${formatShortDayMonth(end)}`,
        totalMinutes,
        avgRpe,
        sessionCount: matched.length,
        trainingLoadAu,
      });
    }
    return buckets;
  }, [sessions]);

  const maxMinutes = useMemo(() => {
    const peak = Math.max(...weeklyBuckets.map((w) => w.totalMinutes), 120);
    return Math.ceil(peak / 60) * 60;
  }, [weeklyBuckets]);

  const activeWeek = weeklyBuckets[selectedWeekIdx] || weeklyBuckets[3];

  const chartWidth = 640;
  const chartHeight = 235;
  const padLeft = 46;
  const padRight = 40;
  const padTop = 24;
  const padBottom = 42;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Ringkasan Beban Latihan Mingguan (4 Minggu Terakhir)
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Perbandingan total durasi latihan dan rata-rata intensitas sesi (RPE 1–10) per minggu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 shrink-0">
          <div className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm bg-emerald-600 inline-block" />
            <span>Durasi (Menit)</span>
          </div>
          <div className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" />
            <span>Rata-rata RPE (/10)</span>
          </div>
        </div>
      </div>

      {/* Selected Week Readout Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-sm">
        <div className="flex flex-wrap items-center gap-2.5 text-slate-600">
          <span className="font-semibold text-slate-900">
            {activeWeek.shortLabel}
          </span>
          <span className="text-xs text-slate-500">({activeWeek.rangeLabel})</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums font-medium text-emerald-800">
            {formatMinutesToHours(activeWeek.totalMinutes)}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums font-medium text-amber-700">
            RPE {activeWeek.avgRpe}/10
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{activeWeek.sessionCount} sesi</span>
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          Beban Sesi: {activeWeek.trainingLoadAu} AU
        </div>
      </div>

      {/* Grouped Bar Chart SVG */}
      <div className="mt-4 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full min-w-[460px] h-auto"
          role="img"
          aria-label="Grafik batang ringkasan durasi dan intensitas RPE 4 minggu terakhir"
        >
          {/* Grid lines (Left axis: Minutes, Right axis: RPE 0-10) */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padTop + plotH - ratio * plotH;
            const minTick = Math.round(ratio * maxMinutes);
            const rpeTick = (ratio * 10).toFixed(1).replace(/\.0$/, '');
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
                  {minTick}m
                </text>
                <text
                  x={chartWidth - padRight + 8}
                  y={y + 4}
                  textAnchor="start"
                  className="fill-amber-600 text-[10px] font-mono"
                >
                  {rpeTick}
                </text>
              </g>
            );
          })}

          {weeklyBuckets.map((week, idx) => {
            const slotW = plotW / weeklyBuckets.length;
            const barW = Math.min(34, slotW * 0.26);
            const gap = 8;
            const centerX = padLeft + idx * slotW + slotW / 2;

            const durH =
              week.totalMinutes > 0
                ? Math.max(4, (week.totalMinutes / maxMinutes) * plotH)
                : 2;
            const durX = centerX - barW - gap / 2;
            const durY = padTop + plotH - durH;

            const rpeH =
              week.avgRpe > 0 ? Math.max(4, (week.avgRpe / 10) * plotH) : 2;
            const rpeX = centerX + gap / 2;
            const rpeY = padTop + plotH - rpeH;

            const isSelected = selectedWeekIdx === idx;

            return (
              <g
                key={week.shortLabel}
                onMouseEnter={() => setSelectedWeekIdx(idx)}
                onClick={() => setSelectedWeekIdx(idx)}
                className="cursor-pointer"
              >
                {/* Duration Bar */}
                <rect
                  x={durX}
                  y={durY}
                  width={barW}
                  height={durH}
                  rx="5"
                  fill={isSelected ? '#047857' : '#10B981'}
                  opacity={isSelected ? 1 : 0.8}
                />
                <text
                  x={durX + barW / 2}
                  y={durY - 6}
                  textAnchor="middle"
                  className="fill-slate-700 text-[10px] font-mono font-semibold"
                >
                  {week.totalMinutes > 0 ? `${week.totalMinutes}m` : '0m'}
                </text>

                {/* RPE Bar */}
                <rect
                  x={rpeX}
                  y={rpeY}
                  width={barW}
                  height={rpeH}
                  rx="5"
                  fill={isSelected ? '#B45309' : '#F59E0B'}
                  opacity={isSelected ? 1 : 0.8}
                />
                <text
                  x={rpeX + barW / 2}
                  y={rpeY - 6}
                  textAnchor="middle"
                  className="fill-amber-800 text-[10px] font-mono font-semibold"
                >
                  {week.avgRpe > 0 ? week.avgRpe.toFixed(1) : '0'}
                </text>

                {/* X-axis Labels */}
                <text
                  x={centerX}
                  y={chartHeight - 20}
                  textAnchor="middle"
                  className={`text-[11px] font-medium ${
                    isSelected ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                  }`}
                >
                  {week.shortLabel}
                </text>
                <text
                  x={centerX}
                  y={chartHeight - 6}
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px]"
                >
                  {week.rangeLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
};
