import React, { useEffect, useState } from 'react';
import { Maximize2, Pause, Play, RotateCcw, X } from 'lucide-react';

export type ExerciseVisualKey =
  | 'shadow6'
  | 'splitStep'
  | 'sideShuffle'
  | 'skipping'
  | 'sprint10m'
  | 'pushUp'
  | 'plank'
  | 'russianTwist'
  | 'externalRotation'
  | 'bandRow'
  | 'wallSit'
  | 'walk'
  | 'hipMobility'
  | 'calfStretch'
  | 'shoulderMobility'
  | 'jumpSquat'
  | 'skaterJump'
  | 'mountainClimber'
  | 'shuttleRun'
  | 'warmup'
  | 'drillPukulan'
  | 'match'
  | 'cooldown'
  | 'rest';

interface ExerciseIllustrationProps {
  visualKey: ExerciseVisualKey;
  title: string;
  prescription?: string;
  howTo?: string[];
  imageUrl?: string;
}

interface Pt {
  x: number;
  y: number;
}

interface AthletePose {
  head: Pt;
  neck: Pt;
  shoulderL: Pt;
  shoulderR: Pt;
  elbowL: Pt;
  handL: Pt;
  elbowR: Pt;
  handR: Pt;
  hipL: Pt;
  hipR: Pt;
  kneeL: Pt;
  ankleL: Pt;
  toeL: Pt;
  kneeR: Pt;
  ankleR: Pt;
  toeR: Pt;
  facing?: 'left' | 'right' | 'front';
  hasRacket?: 'right' | 'left';
  racketAngleDeg?: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPt(a: Pt, b: Pt, t: number): Pt {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

function lerpPose(a: AthletePose, b: AthletePose, t: number): AthletePose {
  return {
    head: lerpPt(a.head, b.head, t),
    neck: lerpPt(a.neck, b.neck, t),
    shoulderL: lerpPt(a.shoulderL, b.shoulderL, t),
    shoulderR: lerpPt(a.shoulderR, b.shoulderR, t),
    elbowL: lerpPt(a.elbowL, b.elbowL, t),
    handL: lerpPt(a.handL, b.handL, t),
    elbowR: lerpPt(a.elbowR, b.elbowR, t),
    handR: lerpPt(a.handR, b.handR, t),
    hipL: lerpPt(a.hipL, b.hipL, t),
    hipR: lerpPt(a.hipR, b.hipR, t),
    kneeL: lerpPt(a.kneeL, b.kneeL, t),
    ankleL: lerpPt(a.ankleL, b.ankleL, t),
    toeL: lerpPt(a.toeL, b.toeL, t),
    kneeR: lerpPt(a.kneeR, b.kneeR, t),
    ankleR: lerpPt(a.ankleR, b.ankleR, t),
    toeR: lerpPt(a.toeR, b.toeR, t),
    facing: b.facing ?? a.facing,
    hasRacket: b.hasRacket ?? a.hasRacket,
    racketAngleDeg: lerp(a.racketAngleDeg ?? -35, b.racketAngleDeg ?? -35, t),
  };
}

/**
 * Renders an anatomically proportioned athletic figure with limbs, shirt, shorts, sneakers,
 * and optional ghost overlay so movement direction is clear even when paused.
 */
const AthleteFigure: React.FC<{
  pose: AthletePose;
  ghost?: boolean;
}> = ({ pose, ghost = false }) => {
  const skin = ghost ? '#CBD5E1' : '#F2C6A0';
  const skinStroke = ghost ? '#94A3B8' : '#334155';
  const jersey = ghost ? '#E2E8F0' : '#059669';
  const shorts = ghost ? '#CBD5E1' : '#1E293B';
  const shoe = ghost ? '#CBD5E1' : '#0284C7';
  const opacity = ghost ? 0.38 : 1;

  const midShoulder = {
    x: (pose.shoulderL.x + pose.shoulderR.x) / 2,
    y: (pose.shoulderL.y + pose.shoulderR.y) / 2,
  };
  const midHip = {
    x: (pose.hipL.x + pose.hipR.x) / 2,
    y: (pose.hipL.y + pose.hipR.y) / 2,
  };

  // Build torso polygon
  const isFront = pose.facing === 'front';
  const torsoPoints = isFront
    ? `${pose.shoulderL.x},${pose.shoulderL.y} ${pose.shoulderR.x},${pose.shoulderR.y} ${pose.hipR.x},${pose.hipR.y} ${pose.hipL.x},${pose.hipL.y}`
    : `${pose.shoulderL.x - 6},${pose.shoulderL.y - 4} ${pose.shoulderR.x + 6},${pose.shoulderR.y + 4} ${pose.hipR.x + 5},${pose.hipR.y + 4} ${pose.hipL.x - 5},${pose.hipL.y - 4}`;

  const racketHand =
    pose.hasRacket === 'left'
      ? pose.handL
      : pose.hasRacket === 'right'
      ? pose.handR
      : null;

  return (
    <g opacity={opacity}>
      {/* Far / Left Arm */}
      <path
        d={`M ${pose.shoulderL.x} ${pose.shoulderL.y} L ${pose.elbowL.x} ${pose.elbowL.y} L ${pose.handL.x} ${pose.handL.y}`}
        stroke={skinStroke}
        strokeWidth="9.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d={`M ${pose.shoulderL.x} ${pose.shoulderL.y} L ${pose.elbowL.x} ${pose.elbowL.y} L ${pose.handL.x} ${pose.handL.y}`}
        stroke={skin}
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx={pose.handL.x} cy={pose.handL.y} r="3.8" fill={skin} stroke={skinStroke} strokeWidth="1.2" />

      {/* Far / Left Leg (Thigh in shorts + Calf + Sneaker) */}
      <line
        x1={pose.hipL.x}
        y1={pose.hipL.y}
        x2={pose.kneeL.x}
        y2={pose.kneeL.y}
        stroke={shorts}
        strokeWidth="12.5"
        strokeLinecap="round"
      />
      <line
        x1={pose.kneeL.x}
        y1={pose.kneeL.y}
        x2={pose.ankleL.x}
        y2={pose.ankleL.y}
        stroke={skinStroke}
        strokeWidth="10"
        strokeLinecap="round"
      />
      <line
        x1={pose.kneeL.x}
        y1={pose.kneeL.y}
        x2={pose.ankleL.x}
        y2={pose.ankleL.y}
        stroke={skin}
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* Left Sneaker */}
      <path
        d={`M ${pose.ankleL.x - 3} ${pose.ankleL.y - 2} L ${pose.toeL.x} ${pose.toeL.y} L ${pose.ankleL.x - 4} ${pose.toeL.y + 1} Z`}
        fill={shoe}
        stroke={skinStroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Torso / Athletic Jersey */}
      <line
        x1={pose.neck.x}
        y1={pose.neck.y}
        x2={midShoulder.x}
        y2={midShoulder.y}
        stroke={skin}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <polygon
        points={torsoPoints}
        fill={jersey}
        stroke={skinStroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Shorts pelvis */}
      <line
        x1={pose.hipL.x}
        y1={pose.hipL.y}
        x2={pose.hipR.x}
        y2={pose.hipR.y}
        stroke={shorts}
        strokeWidth="13"
        strokeLinecap="round"
      />
      <line
        x1={midShoulder.x}
        y1={midShoulder.y}
        x2={midHip.x}
        y2={midHip.y}
        stroke={jersey}
        strokeWidth={isFront ? '17' : '14'}
        strokeLinecap="round"
      />

      {/* Near / Right Leg */}
      <line
        x1={pose.hipR.x}
        y1={pose.hipR.y}
        x2={pose.kneeR.x}
        y2={pose.kneeR.y}
        stroke={shorts}
        strokeWidth="13"
        strokeLinecap="round"
      />
      <line
        x1={pose.kneeR.x}
        y1={pose.kneeR.y}
        x2={pose.ankleR.x}
        y2={pose.ankleR.y}
        stroke={skinStroke}
        strokeWidth="10.5"
        strokeLinecap="round"
      />
      <line
        x1={pose.kneeR.x}
        y1={pose.kneeR.y}
        x2={pose.ankleR.x}
        y2={pose.ankleR.y}
        stroke={skin}
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      {/* Right Sneaker */}
      <path
        d={`M ${pose.ankleR.x - 3} ${pose.ankleR.y - 2} L ${pose.toeR.x} ${pose.toeR.y} L ${pose.ankleR.x - 4} ${pose.toeR.y + 1} Z`}
        fill={shoe}
        stroke={skinStroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Head & Hair */}
      <circle
        cx={pose.head.x}
        cy={pose.head.y}
        r="10.5"
        fill={skin}
        stroke={skinStroke}
        strokeWidth="1.6"
      />
      {/* Hair crown */}
      <path
        d={`M ${pose.head.x - 10} ${pose.head.y - 2} A 10.5 10.5 0 0 1 ${pose.head.x + 10} ${pose.head.y - 2} Q ${pose.head.x} ${pose.head.y - 8} ${pose.head.x - 10} ${pose.head.y - 2} Z`}
        fill={ghost ? '#94A3B8' : '#0F172A'}
      />

      {/* Near / Right Arm */}
      <path
        d={`M ${pose.shoulderR.x} ${pose.shoulderR.y} L ${pose.elbowR.x} ${pose.elbowR.y} L ${pose.handR.x} ${pose.handR.y}`}
        stroke={skinStroke}
        strokeWidth="9.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d={`M ${pose.shoulderR.x} ${pose.shoulderR.y} L ${pose.elbowR.x} ${pose.elbowR.y} L ${pose.handR.x} ${pose.handR.y}`}
        stroke={skin}
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx={pose.handR.x} cy={pose.handR.y} r="4" fill={skin} stroke={skinStroke} strokeWidth="1.2" />

      {/* Optional Badminton Racket */}
      {!ghost && racketHand && (
        <g transform={`translate(${racketHand.x}, ${racketHand.y}) rotate(${pose.racketAngleDeg ?? -35})`}>
          <line x1="0" y1="0" x2="0" y2="-24" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="0" cy="-35" rx="9" ry="12" fill="rgba(236, 253, 245, 0.7)" stroke="#047857" strokeWidth="2" />
          <line x1="-6" y1="-35" x2="6" y2="-35" stroke="#94A3B8" strokeWidth="0.6" />
          <line x1="0" y1="-44" x2="0" y2="-26" stroke="#94A3B8" strokeWidth="0.6" />
        </g>
      )}
    </g>
  );
};

interface SimulationScenario {
  start: AthletePose;
  end: AthletePose;
  phaseLabels: [string, string];
  cueTop: string;
  cueBottom: string;
  renderEnvironment: (t: number, activePose: AthletePose) => React.ReactNode;
}

function getScenario(key: ExerciseVisualKey): SimulationScenario | null {
  switch (key) {
    case 'splitStep':
      return {
        start: {
          facing: 'front',
          hasRacket: 'right',
          racketAngleDeg: -20,
          head: { x: 180, y: 40 },
          neck: { x: 180, y: 52 },
          shoulderL: { x: 164, y: 60 },
          shoulderR: { x: 196, y: 60 },
          elbowL: { x: 152, y: 78 },
          handL: { x: 162, y: 92 },
          elbowR: { x: 208, y: 78 },
          handR: { x: 202, y: 92 },
          hipL: { x: 170, y: 102 },
          hipR: { x: 190, y: 102 },
          kneeL: { x: 168, y: 132 },
          ankleL: { x: 168, y: 156 },
          toeL: { x: 156, y: 160 },
          kneeR: { x: 192, y: 132 },
          ankleR: { x: 192, y: 156 },
          toeR: { x: 204, y: 160 },
        },
        end: {
          facing: 'front',
          hasRacket: 'right',
          racketAngleDeg: -15,
          head: { x: 180, y: 52 },
          neck: { x: 180, y: 64 },
          shoulderL: { x: 162, y: 72 },
          shoulderR: { x: 198, y: 72 },
          elbowL: { x: 146, y: 88 },
          handL: { x: 158, y: 102 },
          elbowR: { x: 214, y: 88 },
          handR: { x: 204, y: 102 },
          hipL: { x: 168, y: 112 },
          hipR: { x: 192, y: 112 },
          kneeL: { x: 148, y: 138 },
          ankleL: { x: 142, y: 168 },
          toeL: { x: 128, y: 171 },
          kneeR: { x: 212, y: 138 },
          ankleR: { x: 218, y: 168 },
          toeR: { x: 232, y: 171 },
        },
        phaseLabels: ['Lompat Kecil', 'Mendarat Lebar'],
        cueTop: 'Mendarat di ujung telapak kaki saat lawan memukul kok',
        cueBottom: 'Lutut lentur · Kaki dibuka lebih lebar dari bahu',
        renderEnvironment: (t) => (
          <g>
            {/* Court mat */}
            <rect x="65" y="158" width="230" height="22" rx="4" fill="#ECFDF5" stroke="#059669" strokeWidth="1.2" />
            {/* Vertical hop cue */}
            <path d="M 110 70 L 110 50" stroke="#0284C7" strokeWidth="2.2" />
            <polyline points="105,56 110,49 115,56" fill="none" stroke="#0284C7" strokeWidth="2.2" />
            <text x="110" y="84" textAnchor="middle" className="fill-sky-700 text-[9px] font-semibold">
              Lompatan 5 cm
            </text>
            {/* Outward landing arrows */}
            <g opacity={0.4 + t * 0.6}>
              <line x1="136" y1="166" x2="104" y2="166" stroke="#D97706" strokeWidth="2.5" />
              <polyline points="110,161 103,166 110,171" fill="none" stroke="#D97706" strokeWidth="2.5" />
              <line x1="224" y1="166" x2="256" y2="166" stroke="#D97706" strokeWidth="2.5" />
              <polyline points="250,161 257,166 250,171" fill="none" stroke="#D97706" strokeWidth="2.5" />
            </g>
          </g>
        ),
      };

    case 'sideShuffle':
      return {
        start: {
          facing: 'front',
          head: { x: 118, y: 54 },
          neck: { x: 118, y: 66 },
          shoulderL: { x: 100, y: 74 },
          shoulderR: { x: 136, y: 74 },
          elbowL: { x: 86, y: 92 },
          handL: { x: 96, y: 104 },
          elbowR: { x: 150, y: 92 },
          handR: { x: 140, y: 104 },
          hipL: { x: 108, y: 114 },
          hipR: { x: 128, y: 114 },
          kneeL: { x: 92, y: 140 },
          ankleL: { x: 86, y: 168 },
          toeL: { x: 74, y: 171 },
          kneeR: { x: 144, y: 140 },
          ankleR: { x: 150, y: 168 },
          toeR: { x: 162, y: 171 },
        },
        end: {
          facing: 'front',
          head: { x: 242, y: 54 },
          neck: { x: 242, y: 66 },
          shoulderL: { x: 224, y: 74 },
          shoulderR: { x: 260, y: 74 },
          elbowL: { x: 210, y: 92 },
          handL: { x: 220, y: 104 },
          elbowR: { x: 274, y: 92 },
          handR: { x: 264, y: 104 },
          hipL: { x: 232, y: 114 },
          hipR: { x: 252, y: 114 },
          kneeL: { x: 216, y: 140 },
          ankleL: { x: 210, y: 168 },
          toeL: { x: 198, y: 171 },
          kneeR: { x: 268, y: 140 },
          ankleR: { x: 274, y: 168 },
          toeR: { x: 286, y: 171 },
        },
        phaseLabels: ['Sisi Kiri', 'Geser Kanan'],
        cueTop: 'Jaga ketinggian pinggul konstan tanpa menyilangkan kaki',
        cueBottom: 'Geser cepat kanan ↔ kiri dalam posisi rendah',
        renderEnvironment: () => (
          <g>
            {/* Hip stability guide line */}
            <line x1="70" y1="114" x2="290" y2="114" stroke="#0284C7" strokeWidth="1.5" strokeDasharray="5 4" />
            <text x="180" y="32" textAnchor="middle" className="fill-sky-700 text-[9px] font-semibold">
              Tinggi Pinggul Stabil · Kaki Tidak Menyilang
            </text>
            {/* Lateral arrow */}
            <line x1="138" y1="90" x2="222" y2="90" stroke="#059669" strokeWidth="2.5" />
            <polyline points="215,85 223,90 215,95" fill="none" stroke="#059669" strokeWidth="2.5" />
            <polyline points="145,85 137,90 145,95" fill="none" stroke="#059669" strokeWidth="2.5" />
            {/* Court cones */}
            <polygon points="56,172 64,152 72,172" fill="#D97706" />
            <polygon points="288,172 296,152 304,172" fill="#D97706" />
          </g>
        ),
      };

    case 'skipping':
      return {
        start: {
          facing: 'front',
          head: { x: 180, y: 50 },
          neck: { x: 180, y: 62 },
          shoulderL: { x: 164, y: 70 },
          shoulderR: { x: 196, y: 70 },
          elbowL: { x: 152, y: 92 },
          handL: { x: 134, y: 98 },
          elbowR: { x: 208, y: 92 },
          handR: { x: 226, y: 98 },
          hipL: { x: 170, y: 112 },
          hipR: { x: 190, y: 112 },
          kneeL: { x: 170, y: 140 },
          ankleL: { x: 170, y: 168 },
          toeL: { x: 160, y: 171 },
          kneeR: { x: 190, y: 140 },
          ankleR: { x: 190, y: 168 },
          toeR: { x: 200, y: 171 },
        },
        end: {
          facing: 'front',
          head: { x: 180, y: 38 },
          neck: { x: 180, y: 50 },
          shoulderL: { x: 164, y: 58 },
          shoulderR: { x: 196, y: 58 },
          elbowL: { x: 152, y: 80 },
          handL: { x: 132, y: 86 },
          elbowR: { x: 208, y: 80 },
          handR: { x: 228, y: 86 },
          hipL: { x: 170, y: 100 },
          hipR: { x: 190, y: 100 },
          kneeL: { x: 169, y: 128 },
          ankleL: { x: 170, y: 156 },
          toeL: { x: 160, y: 160 },
          kneeR: { x: 191, y: 128 },
          ankleR: { x: 190, y: 156 },
          toeR: { x: 200, y: 160 },
        },
        phaseLabels: ['Tolak Ringan', 'Tali Lewat Bawah'],
        cueTop: 'Putar tali memakai pergelangan tangan, siku rapat di rusuk',
        cueBottom: 'Melompat ringan 2–3 cm memakai ujung kaki',
        renderEnvironment: (t, activePose) => {
          const ropeY = lerp(24, 174, t);
          return (
            <g>
              <path
                d={`M ${activePose.handL.x} ${activePose.handL.y} Q 180 ${ropeY} ${activePose.handR.x} ${activePose.handR.y}`}
                fill="none"
                stroke="#0284C7"
                strokeWidth="2.5"
              />
              <circle cx={activePose.handL.x} cy={activePose.handL.y} r="3" fill="#0F172A" />
              <circle cx={activePose.handR.x} cy={activePose.handR.y} r="3" fill="#0F172A" />
            </g>
          );
        },
      };

    case 'sprint10m':
    case 'shuttleRun':
      return {
        start: {
          facing: 'right',
          head: { x: 126, y: 64 },
          neck: { x: 120, y: 74 },
          shoulderL: { x: 112, y: 80 },
          shoulderR: { x: 118, y: 84 },
          elbowL: { x: 138, y: 86 },
          handL: { x: 150, y: 74 },
          elbowR: { x: 90, y: 94 },
          handR: { x: 80, y: 108 },
          hipL: { x: 96, y: 112 },
          hipR: { x: 102, y: 116 },
          kneeL: { x: 128, y: 128 },
          ankleL: { x: 120, y: 166 },
          toeL: { x: 134, y: 170 },
          kneeR: { x: 82, y: 142 },
          ankleR: { x: 64, y: 166 },
          toeR: { x: 76, y: 170 },
        },
        end: {
          facing: 'right',
          head: { x: 252, y: 58 },
          neck: { x: 244, y: 68 },
          shoulderL: { x: 236, y: 74 },
          shoulderR: { x: 242, y: 78 },
          elbowL: { x: 214, y: 88 },
          handL: { x: 204, y: 102 },
          elbowR: { x: 264, y: 88 },
          handR: { x: 274, y: 74 },
          hipL: { x: 224, y: 110 },
          hipR: { x: 230, y: 114 },
          kneeL: { x: 198, y: 136 },
          ankleL: { x: 178, y: 162 },
          toeL: { x: 190, y: 168 },
          kneeR: { x: 258, y: 126 },
          ankleR: { x: 266, y: 164 },
          toeR: { x: 280, y: 170 },
        },
        phaseLabels: ['Start Ledakan', 'Langkah Penuh'],
        cueTop:
          key === 'sprint10m'
            ? 'Condongkan badan 45° saat akselerasi 3 langkah awal'
            : 'Sentuh garis batas dengan posisi rendah sebelum balik cepat',
        cueBottom:
          key === 'sprint10m'
            ? 'Jarak 10 meter penuh · Fokus akselerasi'
            : 'Sprint bolak-balik 5 × 20 detik antara 2 kerucut',
        renderEnvironment: () => (
          <g>
            <polygon points="52,172 60,150 68,172" fill="#D97706" />
            <polygon points="292,172 300,150 308,172" fill="#D97706" />
            <line x1="68" y1="168" x2="292" y2="168" stroke="#059669" strokeWidth="2" strokeDasharray="6 4" />
            <text x="180" y="186" textAnchor="middle" className="fill-emerald-800 text-[9px] font-mono font-bold">
              {key === 'sprint10m' ? '0 METER ────────────────────► 10 METER' : 'BOLAK-BALIK CEPAT 5 × 20 DETIK'}
            </text>
          </g>
        ),
      };

    case 'pushUp':
      return {
        start: {
          facing: 'right',
          head: { x: 262, y: 98 },
          neck: { x: 252, y: 104 },
          shoulderL: { x: 240, y: 108 },
          shoulderR: { x: 242, y: 112 },
          elbowL: { x: 240, y: 138 },
          handL: { x: 240, y: 168 },
          elbowR: { x: 244, y: 138 },
          handR: { x: 244, y: 168 },
          hipL: { x: 160, y: 128 },
          hipR: { x: 160, y: 130 },
          kneeL: { x: 118, y: 144 },
          ankleL: { x: 78, y: 164 },
          toeL: { x: 84, y: 170 },
          kneeR: { x: 120, y: 146 },
          ankleR: { x: 80, y: 166 },
          toeR: { x: 86, y: 170 },
        },
        end: {
          facing: 'right',
          head: { x: 262, y: 138 },
          neck: { x: 252, y: 144 },
          shoulderL: { x: 240, y: 146 },
          shoulderR: { x: 242, y: 148 },
          elbowL: { x: 218, y: 142 },
          handL: { x: 240, y: 168 },
          elbowR: { x: 220, y: 144 },
          handR: { x: 244, y: 168 },
          hipL: { x: 160, y: 156 },
          hipR: { x: 160, y: 157 },
          kneeL: { x: 118, y: 162 },
          ankleL: { x: 78, y: 166 },
          toeL: { x: 84, y: 170 },
          kneeR: { x: 120, y: 163 },
          ankleR: { x: 80, y: 167 },
          toeR: { x: 86, y: 170 },
        },
        phaseLabels: ['Posisi Plank Awal', 'Turunkan Dada'],
        cueTop: 'Punggung, pinggul & kaki lurus 180° — pinggul tidak melorot',
        cueBottom: 'Siku ditekuk 45° ke belakang · Dorong kuat ke atas',
        renderEnvironment: (t) => {
          const yShoulder = lerp(108, 146, t);
          const yHip = lerp(128, 156, t);
          return (
            <g>
              <rect x="64" y="170" width="216" height="5" rx="2" fill="#CBD5E1" />
              {/* Straight alignment guide */}
              <line
                x1="78"
                y1={lerp(158, 162, t)}
                x2="246"
                y2={yShoulder - 10}
                stroke="#0284C7"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <text x="165" y={yHip - 16} textAnchor="middle" className="fill-sky-700 text-[9px] font-mono font-bold">
                GARIS PUNGGUNG LURUS 180°
              </text>
            </g>
          );
        },
      };

    case 'plank':
      return {
        start: {
          facing: 'right',
          head: { x: 262, y: 116 },
          neck: { x: 252, y: 124 },
          shoulderL: { x: 238, y: 128 },
          shoulderR: { x: 240, y: 130 },
          elbowL: { x: 236, y: 166 },
          handL: { x: 264, y: 166 },
          elbowR: { x: 238, y: 168 },
          handR: { x: 266, y: 168 },
          hipL: { x: 160, y: 136 },
          hipR: { x: 160, y: 138 },
          kneeL: { x: 118, y: 148 },
          ankleL: { x: 78, y: 166 },
          toeL: { x: 84, y: 170 },
          kneeR: { x: 120, y: 149 },
          ankleR: { x: 80, y: 167 },
          toeR: { x: 86, y: 170 },
        },
        end: {
          facing: 'right',
          head: { x: 262, y: 114 },
          neck: { x: 252, y: 122 },
          shoulderL: { x: 238, y: 126 },
          shoulderR: { x: 240, y: 128 },
          elbowL: { x: 236, y: 166 },
          handL: { x: 264, y: 166 },
          elbowR: { x: 238, y: 168 },
          handR: { x: 266, y: 168 },
          hipL: { x: 160, y: 134 },
          hipR: { x: 160, y: 136 },
          kneeL: { x: 118, y: 147 },
          ankleL: { x: 78, y: 166 },
          toeL: { x: 84, y: 170 },
          kneeR: { x: 120, y: 148 },
          ankleR: { x: 80, y: 167 },
          toeR: { x: 86, y: 170 },
        },
        phaseLabels: ['Kunci Otot Perut', 'Tahan 30 Detik'],
        cueTop: 'Bahu sejajar di atas siku · Kencangkan perut & bokong',
        cueBottom: 'Tahan stabil 30 detik dengan napas teratur',
        renderEnvironment: () => (
          <g>
            <rect x="64" y="170" width="220" height="5" rx="2" fill="#CBD5E1" />
            <line x1="78" y1="156" x2="244" y2="118" stroke="#0284C7" strokeWidth="1.5" strokeDasharray="4 3" />
            {/* Angle marker at elbow 90 deg */}
            <path d="M 238 152 L 250 152 L 250 166" fill="none" stroke="#D97706" strokeWidth="1.8" />
            <text x="255" y="156" className="fill-amber-700 text-[9px] font-mono font-bold">
              90°
            </text>
            <text x="160" y="114" textAnchor="middle" className="fill-emerald-800 text-[9px] font-mono font-bold">
              INTI PERUT AKTIF (180°)
            </text>
          </g>
        ),
      };

    case 'russianTwist':
      return {
        start: {
          facing: 'right',
          head: { x: 118, y: 74 },
          neck: { x: 124, y: 84 },
          shoulderL: { x: 126, y: 92 },
          shoulderR: { x: 134, y: 94 },
          elbowL: { x: 146, y: 112 },
          handL: { x: 168, y: 102 },
          elbowR: { x: 152, y: 116 },
          handR: { x: 170, y: 104 },
          hipL: { x: 150, y: 154 },
          hipR: { x: 154, y: 156 },
          kneeL: { x: 196, y: 128 },
          ankleL: { x: 230, y: 150 },
          toeL: { x: 242, y: 146 },
          kneeR: { x: 200, y: 132 },
          ankleR: { x: 234, y: 152 },
          toeR: { x: 246, y: 148 },
        },
        end: {
          facing: 'right',
          head: { x: 118, y: 74 },
          neck: { x: 124, y: 84 },
          shoulderL: { x: 134, y: 90 },
          shoulderR: { x: 122, y: 98 },
          elbowL: { x: 156, y: 114 },
          handL: { x: 144, y: 136 },
          elbowR: { x: 138, y: 122 },
          handR: { x: 146, y: 138 },
          hipL: { x: 150, y: 154 },
          hipR: { x: 154, y: 156 },
          kneeL: { x: 196, y: 128 },
          ankleL: { x: 230, y: 150 },
          toeL: { x: 242, y: 146 },
          kneeR: { x: 200, y: 132 },
          ankleR: { x: 234, y: 152 },
          toeR: { x: 246, y: 148 },
        },
        phaseLabels: ['Putar Kiri', 'Putar Kanan'],
        cueTop: 'Condongkan punggung rata ±45°, angkat kedua tumit dari matras',
        cueBottom: 'Putar bahu & dada penuh kiri–kanan · 20 repetisi',
        renderEnvironment: (_t, activePose) => (
          <g>
            <rect x="92" y="168" width="176" height="5" rx="2" fill="#CBD5E1" />
            <circle cx={activePose.handL.x} cy={activePose.handL.y} r="7" fill="#0284C7" stroke="#0F172A" strokeWidth="1.4" />
            <path d="M 140 94 Q 162 84 176 112" fill="none" stroke="#D97706" strokeWidth="2" strokeDasharray="3 3" />
            <text x="234" y="138" textAnchor="middle" className="fill-sky-700 text-[9px] font-semibold">
              Tumit Terangkat
            </text>
          </g>
        ),
      };

    case 'externalRotation':
      return {
        start: {
          facing: 'front',
          head: { x: 184, y: 42 },
          neck: { x: 184, y: 54 },
          shoulderL: { x: 166, y: 64 },
          shoulderR: { x: 202, y: 64 },
          elbowL: { x: 156, y: 94 },
          handL: { x: 158, y: 120 },
          elbowR: { x: 206, y: 98 },
          handR: { x: 176, y: 102 },
          hipL: { x: 174, y: 112 },
          hipR: { x: 194, y: 112 },
          kneeL: { x: 172, y: 142 },
          ankleL: { x: 170, y: 168 },
          toeL: { x: 158, y: 171 },
          kneeR: { x: 196, y: 142 },
          ankleR: { x: 198, y: 168 },
          toeR: { x: 210, y: 171 },
        },
        end: {
          facing: 'front',
          head: { x: 184, y: 42 },
          neck: { x: 184, y: 54 },
          shoulderL: { x: 166, y: 64 },
          shoulderR: { x: 202, y: 64 },
          elbowL: { x: 156, y: 94 },
          handL: { x: 158, y: 120 },
          elbowR: { x: 206, y: 98 },
          handR: { x: 244, y: 98 },
          hipL: { x: 174, y: 112 },
          hipR: { x: 194, y: 112 },
          kneeL: { x: 172, y: 142 },
          ankleL: { x: 170, y: 168 },
          toeL: { x: 158, y: 171 },
          kneeR: { x: 196, y: 142 },
          ankleR: { x: 198, y: 168 },
          toeR: { x: 210, y: 171 },
        },
        phaseLabels: ['Posisi Awal', 'Putar Keluar 90°'],
        cueTop: 'Tempelkan siku 90° rapat ke rusuk — jangan menjauh',
        cueBottom: 'Tarik band perlahan ke arah luar · 15 repetisi per bahu',
        renderEnvironment: (_t, activePose) => (
          <g>
            {/* Anchor post on left */}
            <rect x="64" y="54" width="10" height="118" rx="2" fill="#94A3B8" />
            {/* Resistance band from anchor to active right hand */}
            <line x1="74" y1="100" x2={activePose.handR.x} y2={activePose.handR.y} stroke="#059669" strokeWidth="3" />
            {/* Elbow 90 deg marker */}
            <path d="M 206 86 L 218 86 L 218 98" fill="none" stroke="#D97706" strokeWidth="2" />
            <text x="234" y="78" className="fill-amber-700 text-[9px] font-mono font-bold">
              Siku 90°
            </text>
            <path d="M 192 122 Q 218 130 242 114" fill="none" stroke="#0284C7" strokeWidth="2" />
            <polyline points="236,112 244,113 240,120" fill="none" stroke="#0284C7" strokeWidth="2" />
          </g>
        ),
      };

    case 'bandRow':
      return {
        start: {
          facing: 'left',
          head: { x: 244, y: 44 },
          neck: { x: 246, y: 56 },
          shoulderL: { x: 244, y: 64 },
          shoulderR: { x: 250, y: 66 },
          elbowL: { x: 204, y: 76 },
          handL: { x: 166, y: 84 },
          elbowR: { x: 206, y: 78 },
          handR: { x: 168, y: 86 },
          hipL: { x: 248, y: 112 },
          hipR: { x: 252, y: 114 },
          kneeL: { x: 234, y: 142 },
          ankleL: { x: 232, y: 168 },
          toeL: { x: 218, y: 171 },
          kneeR: { x: 260, y: 142 },
          ankleR: { x: 264, y: 168 },
          toeR: { x: 250, y: 171 },
        },
        end: {
          facing: 'left',
          head: { x: 244, y: 44 },
          neck: { x: 246, y: 56 },
          shoulderL: { x: 246, y: 64 },
          shoulderR: { x: 252, y: 66 },
          elbowL: { x: 274, y: 88 },
          handL: { x: 230, y: 90 },
          elbowR: { x: 276, y: 90 },
          handR: { x: 232, y: 92 },
          hipL: { x: 248, y: 112 },
          hipR: { x: 252, y: 114 },
          kneeL: { x: 234, y: 142 },
          ankleL: { x: 232, y: 168 },
          toeL: { x: 218, y: 171 },
          kneeR: { x: 260, y: 142 },
          ankleR: { x: 264, y: 168 },
          toeR: { x: 250, y: 171 },
        },
        phaseLabels: ['Lengan Lurus', 'Tarik ke Rusuk'],
        cueTop: 'Bahu rileks turun — tarik band hingga siku melewati punggung',
        cueBottom: 'Rapatkan kedua tulang belikat 1 detik di akhir tarikan',
        renderEnvironment: (_t, activePose) => (
          <g>
            <rect x="64" y="42" width="12" height="130" rx="2" fill="#94A3B8" />
            <line x1="76" y1="86" x2={activePose.handL.x} y2={activePose.handL.y} stroke="#059669" strokeWidth="3.5" />
            <line x1="176" y1="112" x2="226" y2="112" stroke="#0284C7" strokeWidth="2" />
            <polyline points="220,107 228,112 220,117" fill="none" stroke="#0284C7" strokeWidth="2" />
          </g>
        ),
      };

    case 'wallSit':
      return {
        start: {
          facing: 'right',
          head: { x: 112, y: 42 },
          neck: { x: 106, y: 54 },
          shoulderL: { x: 96, y: 62 },
          shoulderR: { x: 102, y: 64 },
          elbowL: { x: 126, y: 84 },
          handL: { x: 140, y: 78 },
          elbowR: { x: 128, y: 86 },
          handR: { x: 118, y: 80 },
          hipL: { x: 98, y: 104 },
          hipR: { x: 104, y: 106 },
          kneeL: { x: 132, y: 132 },
          ankleL: { x: 136, y: 168 },
          toeL: { x: 152, y: 171 },
          kneeR: { x: 136, y: 134 },
          ankleR: { x: 140, y: 168 },
          toeR: { x: 156, y: 171 },
        },
        end: {
          facing: 'right',
          head: { x: 112, y: 62 },
          neck: { x: 106, y: 74 },
          shoulderL: { x: 96, y: 84 },
          shoulderR: { x: 102, y: 86 },
          elbowL: { x: 128, y: 100 },
          handL: { x: 142, y: 94 },
          elbowR: { x: 130, y: 102 },
          handR: { x: 118, y: 96 },
          hipL: { x: 98, y: 124 },
          hipR: { x: 104, y: 124 },
          kneeL: { x: 160, y: 124 },
          ankleL: { x: 160, y: 168 },
          toeL: { x: 176, y: 171 },
          kneeR: { x: 164, y: 124 },
          ankleR: { x: 164, y: 168 },
          toeR: { x: 180, y: 171 },
        },
        phaseLabels: ['Sandar Dinding', 'Tahan Sudut 90°'],
        cueTop: 'Punggung rata menempel penuh pada dinding',
        cueBottom: 'Paha sejajar lantai · Lutut membentuk sudut tepat 90°',
        renderEnvironment: (t) => (
          <g>
            {/* Wall */}
            <rect x="44" y="26" width="44" height="146" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
            {t > 0.6 && (
              <g>
                <line x1="104" y1="124" x2="164" y2="124" stroke="#0284C7" strokeWidth="2" />
                <line x1="164" y1="124" x2="164" y2="168" stroke="#0284C7" strokeWidth="2" />
                <path d="M 150 124 L 150 138 L 164 138" fill="none" stroke="#D97706" strokeWidth="2" />
                <text x="196" y="138" className="fill-amber-700 text-[10px] font-mono font-bold">
                  90° Lutut
                </text>
                <text x="208" y="88" className="fill-slate-700 text-[9px] font-semibold">
                  Punggung Rata
                </text>
                <line x1="162" y1="85" x2="108" y2="85" stroke="#94A3B8" strokeWidth="1" />
              </g>
            )}
          </g>
        ),
      };

    case 'walk':
      return {
        start: {
          facing: 'right',
          head: { x: 146, y: 44 },
          neck: { x: 144, y: 56 },
          shoulderL: { x: 140, y: 64 },
          shoulderR: { x: 146, y: 66 },
          elbowL: { x: 158, y: 84 },
          handL: { x: 170, y: 98 },
          elbowR: { x: 128, y: 86 },
          handR: { x: 118, y: 102 },
          hipL: { x: 142, y: 112 },
          hipR: { x: 146, y: 112 },
          kneeL: { x: 128, y: 140 },
          ankleL: { x: 118, y: 168 },
          toeL: { x: 132, y: 171 },
          kneeR: { x: 160, y: 140 },
          ankleR: { x: 172, y: 168 },
          toeR: { x: 186, y: 171 },
        },
        end: {
          facing: 'right',
          head: { x: 214, y: 44 },
          neck: { x: 212, y: 56 },
          shoulderL: { x: 208, y: 64 },
          shoulderR: { x: 214, y: 66 },
          elbowL: { x: 196, y: 86 },
          handL: { x: 186, y: 102 },
          elbowR: { x: 226, y: 84 },
          handR: { x: 238, y: 98 },
          hipL: { x: 210, y: 112 },
          hipR: { x: 214, y: 112 },
          kneeL: { x: 228, y: 140 },
          ankleL: { x: 240, y: 168 },
          toeL: { x: 254, y: 171 },
          kneeR: { x: 196, y: 140 },
          ankleR: { x: 186, y: 168 },
          toeR: { x: 200, y: 171 },
        },
        phaseLabels: ['Langkah Kanan', 'Langkah Kiri'],
        cueTop: 'Postur tegak, ayunkan lengan santai dan atur napas dalam',
        cueBottom: 'Intensitas ringan 5 menit untuk melancarkan pemulihan',
        renderEnvironment: () => (
          <g>
            <line x1="252" y1="88" x2="298" y2="88" stroke="#059669" strokeWidth="2.5" />
            <polyline points="290,83 299,88 290,93" fill="none" stroke="#059669" strokeWidth="2.5" />
            <text x="275" y="76" textAnchor="middle" className="fill-emerald-800 text-[9px] font-semibold">
              Tempo Santai
            </text>
          </g>
        ),
      };

    case 'hipMobility':
      return {
        start: {
          facing: 'right',
          head: { x: 162, y: 54 },
          neck: { x: 158, y: 66 },
          shoulderL: { x: 152, y: 74 },
          shoulderR: { x: 158, y: 76 },
          elbowL: { x: 176, y: 96 },
          handL: { x: 190, y: 114 },
          elbowR: { x: 178, y: 98 },
          handR: { x: 192, y: 116 },
          hipL: { x: 154, y: 120 },
          hipR: { x: 160, y: 122 },
          kneeL: { x: 130, y: 164 },
          ankleL: { x: 86, y: 166 },
          toeL: { x: 82, y: 170 },
          kneeR: { x: 214, y: 126 },
          ankleR: { x: 214, y: 168 },
          toeR: { x: 230, y: 171 },
        },
        end: {
          facing: 'right',
          head: { x: 186, y: 58 },
          neck: { x: 182, y: 70 },
          shoulderL: { x: 176, y: 78 },
          shoulderR: { x: 182, y: 80 },
          elbowL: { x: 202, y: 100 },
          handL: { x: 218, y: 116 },
          elbowR: { x: 204, y: 102 },
          handR: { x: 220, y: 118 },
          hipL: { x: 180, y: 126 },
          hipR: { x: 186, y: 128 },
          kneeL: { x: 130, y: 164 },
          ankleL: { x: 86, y: 166 },
          toeL: { x: 82, y: 170 },
          kneeR: { x: 232, y: 126 },
          ankleR: { x: 214, y: 168 },
          toeR: { x: 230, y: 171 },
        },
        phaseLabels: ['Lunge Netral 90/90', 'Dorong Pinggul'],
        cueTop: 'Satu lutut di matras, dorong panggul perlahan ke depan',
        cueBottom: 'Membuka fleksor pinggul untuk langkah lunge net lebih luas',
        renderEnvironment: () => (
          <g>
            <rect x="74" y="170" width="180" height="5" rx="2" fill="#CBD5E1" />
            <line x1="154" y1="104" x2="206" y2="104" stroke="#059669" strokeWidth="2.5" />
            <polyline points="199,99 208,104 199,109" fill="none" stroke="#059669" strokeWidth="2.5" />
            <text x="180" y="96" textAnchor="middle" className="fill-emerald-800 text-[9px] font-semibold">
              Dorong Pinggul
            </text>
          </g>
        ),
      };

    case 'calfStretch':
      return {
        start: {
          facing: 'right',
          head: { x: 200, y: 48 },
          neck: { x: 204, y: 60 },
          shoulderL: { x: 206, y: 68 },
          shoulderR: { x: 212, y: 70 },
          elbowL: { x: 240, y: 74 },
          handL: { x: 274, y: 76 },
          elbowR: { x: 242, y: 76 },
          handR: { x: 274, y: 78 },
          hipL: { x: 182, y: 108 },
          hipR: { x: 188, y: 110 },
          kneeL: { x: 140, y: 138 },
          ankleL: { x: 100, y: 168 },
          toeL: { x: 114, y: 171 },
          kneeR: { x: 222, y: 132 },
          ankleR: { x: 224, y: 168 },
          toeR: { x: 238, y: 171 },
        },
        end: {
          facing: 'right',
          head: { x: 214, y: 52 },
          neck: { x: 216, y: 64 },
          shoulderL: { x: 218, y: 72 },
          shoulderR: { x: 224, y: 74 },
          elbowL: { x: 246, y: 78 },
          handL: { x: 274, y: 76 },
          elbowR: { x: 248, y: 80 },
          handR: { x: 274, y: 78 },
          hipL: { x: 196, y: 112 },
          hipR: { x: 202, y: 114 },
          kneeL: { x: 148, y: 140 },
          ankleL: { x: 100, y: 168 },
          toeL: { x: 114, y: 171 },
          kneeR: { x: 236, y: 134 },
          ankleR: { x: 224, y: 168 },
          toeR: { x: 238, y: 171 },
        },
        phaseLabels: ['Posisi Awal', 'Regang Betis'],
        cueTop: 'Tekuk lutut depan ke dinding, luruskan kaki belakang',
        cueBottom: 'Pastikan tumit belakang tetap menempel penuh di lantai',
        renderEnvironment: () => (
          <g>
            <rect x="276" y="26" width="38" height="146" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
            <circle cx="100" cy="168" r="10" fill="none" stroke="#D97706" strokeWidth="2" />
            <text x="100" y="186" textAnchor="middle" className="fill-amber-700 text-[9px] font-bold">
              Tumit Menempel Lantai
            </text>
          </g>
        ),
      };

    case 'shoulderMobility':
      return {
        start: {
          facing: 'front',
          head: { x: 180, y: 42 },
          neck: { x: 180, y: 54 },
          shoulderL: { x: 162, y: 64 },
          shoulderR: { x: 198, y: 64 },
          elbowL: { x: 134, y: 82 },
          handL: { x: 114, y: 102 },
          elbowR: { x: 226, y: 82 },
          handR: { x: 246, y: 102 },
          hipL: { x: 170, y: 112 },
          hipR: { x: 190, y: 112 },
          kneeL: { x: 170, y: 142 },
          ankleL: { x: 170, y: 168 },
          toeL: { x: 158, y: 171 },
          kneeR: { x: 190, y: 142 },
          ankleR: { x: 190, y: 168 },
          toeR: { x: 202, y: 171 },
        },
        end: {
          facing: 'front',
          head: { x: 180, y: 42 },
          neck: { x: 180, y: 54 },
          shoulderL: { x: 162, y: 64 },
          shoulderR: { x: 198, y: 64 },
          elbowL: { x: 142, y: 42 },
          handL: { x: 158, y: 22 },
          elbowR: { x: 218, y: 42 },
          handR: { x: 202, y: 22 },
          hipL: { x: 170, y: 112 },
          hipR: { x: 190, y: 112 },
          kneeL: { x: 170, y: 142 },
          ankleL: { x: 170, y: 168 },
          toeL: { x: 158, y: 171 },
          kneeR: { x: 190, y: 142 },
          ankleR: { x: 190, y: 168 },
          toeR: { x: 202, y: 171 },
        },
        phaseLabels: ['Rentang Samping', 'Putar ke Atas'],
        cueTop: 'Putar kedua lengan membentuk lingkaran lebar secara perlahan',
        cueBottom: 'Jaga leher tetap rileks tanpa mengangkat bahu',
        renderEnvironment: () => (
          <g>
            <path d="M 110 94 A 72 72 0 0 1 154 22" fill="none" stroke="#059669" strokeWidth="2" strokeDasharray="4 3" />
            <path d="M 250 94 A 72 72 0 0 0 206 22" fill="none" stroke="#059669" strokeWidth="2" strokeDasharray="4 3" />
          </g>
        ),
      };

    case 'jumpSquat':
      return {
        start: {
          facing: 'right',
          head: { x: 174, y: 64 },
          neck: { x: 168, y: 74 },
          shoulderL: { x: 162, y: 82 },
          shoulderR: { x: 168, y: 84 },
          elbowL: { x: 144, y: 102 },
          handL: { x: 128, y: 114 },
          elbowR: { x: 148, y: 104 },
          handR: { x: 132, y: 116 },
          hipL: { x: 146, y: 124 },
          hipR: { x: 152, y: 126 },
          kneeL: { x: 196, y: 126 },
          ankleL: { x: 172, y: 168 },
          toeL: { x: 188, y: 171 },
          kneeR: { x: 200, y: 128 },
          ankleR: { x: 176, y: 168 },
          toeR: { x: 192, y: 171 },
        },
        end: {
          facing: 'right',
          head: { x: 176, y: 26 },
          neck: { x: 174, y: 38 },
          shoulderL: { x: 170, y: 46 },
          shoulderR: { x: 176, y: 46 },
          elbowL: { x: 178, y: 24 },
          handL: { x: 184, y: 10 },
          elbowR: { x: 184, y: 24 },
          handR: { x: 190, y: 10 },
          hipL: { x: 170, y: 90 },
          hipR: { x: 176, y: 90 },
          kneeL: { x: 176, y: 118 },
          ankleL: { x: 170, y: 144 },
          toeL: { x: 182, y: 150 },
          kneeR: { x: 182, y: 118 },
          ankleR: { x: 176, y: 144 },
          toeR: { x: 188, y: 150 },
        },
        phaseLabels: ['Turun Squat 90°', 'Tolak Eksplosif'],
        cueTop: 'Turun hingga paha mendekati sejajar lantai, lalu tolak sekuatnya',
        cueBottom: 'Mendarat empuk dengan lutut langsung menekuk · 6 repetisi',
        renderEnvironment: () => (
          <g>
            <line x1="256" y1="146" x2="256" y2="48" stroke="#059669" strokeWidth="2.5" />
            <polyline points="250,56 256,46 262,56" fill="none" stroke="#059669" strokeWidth="2.5" />
            <text x="270" y="96" className="fill-emerald-800 text-[9px] font-bold">
              Ledakan Vertikal
            </text>
          </g>
        ),
      };

    case 'skaterJump':
      return {
        start: {
          facing: 'front',
          head: { x: 122, y: 50 },
          neck: { x: 122, y: 62 },
          shoulderL: { x: 106, y: 70 },
          shoulderR: { x: 138, y: 72 },
          elbowL: { x: 88, y: 88 },
          handL: { x: 82, y: 102 },
          elbowR: { x: 142, y: 96 },
          handR: { x: 124, y: 106 },
          hipL: { x: 114, y: 112 },
          hipR: { x: 132, y: 112 },
          kneeL: { x: 114, y: 140 },
          ankleL: { x: 118, y: 168 },
          toeL: { x: 106, y: 171 },
          kneeR: { x: 146, y: 138 },
          ankleR: { x: 158, y: 152 },
          toeR: { x: 166, y: 156 },
        },
        end: {
          facing: 'front',
          head: { x: 238, y: 50 },
          neck: { x: 238, y: 62 },
          shoulderL: { x: 222, y: 72 },
          shoulderR: { x: 254, y: 70 },
          elbowL: { x: 218, y: 96 },
          handL: { x: 236, y: 106 },
          elbowR: { x: 272, y: 88 },
          handR: { x: 278, y: 102 },
          hipL: { x: 228, y: 112 },
          hipR: { x: 246, y: 112 },
          kneeL: { x: 214, y: 138 },
          ankleL: { x: 202, y: 152 },
          toeL: { x: 194, y: 156 },
          kneeR: { x: 246, y: 140 },
          ankleR: { x: 242, y: 168 },
          toeR: { x: 254, y: 171 },
        },
        phaseLabels: ['Tumpu Kiri', 'Lompat Kanan'],
        cueTop: 'Lompat menyamping 1 kaki, tahan keseimbangan 1 detik saat mendarat',
        cueBottom: 'Kaki belakang menyilang melayang · 6 per sisi',
        renderEnvironment: () => (
          <g>
            <path d="M 122 152 Q 180 98 238 152" fill="none" stroke="#0284C7" strokeWidth="2.2" strokeDasharray="5 4" />
            <text x="180" y="106" textAnchor="middle" className="fill-sky-700 text-[9px] font-semibold">
              Lompatan Samping 1 Kaki
            </text>
          </g>
        ),
      };

    case 'mountainClimber':
      return {
        start: {
          facing: 'right',
          head: { x: 260, y: 94 },
          neck: { x: 250, y: 100 },
          shoulderL: { x: 238, y: 104 },
          shoulderR: { x: 242, y: 108 },
          elbowL: { x: 238, y: 136 },
          handL: { x: 238, y: 168 },
          elbowR: { x: 244, y: 136 },
          handR: { x: 244, y: 168 },
          hipL: { x: 158, y: 122 },
          hipR: { x: 162, y: 124 },
          kneeL: { x: 118, y: 142 },
          ankleL: { x: 78, y: 166 },
          toeL: { x: 86, y: 170 },
          kneeR: { x: 204, y: 134 },
          ankleR: { x: 184, y: 164 },
          toeR: { x: 196, y: 168 },
        },
        end: {
          facing: 'right',
          head: { x: 260, y: 94 },
          neck: { x: 250, y: 100 },
          shoulderL: { x: 238, y: 104 },
          shoulderR: { x: 242, y: 108 },
          elbowL: { x: 238, y: 136 },
          handL: { x: 238, y: 168 },
          elbowR: { x: 244, y: 136 },
          handR: { x: 244, y: 168 },
          hipL: { x: 158, y: 122 },
          hipR: { x: 162, y: 124 },
          kneeL: { x: 204, y: 134 },
          ankleL: { x: 184, y: 164 },
          toeL: { x: 196, y: 168 },
          kneeR: { x: 118, y: 142 },
          ankleR: { x: 78, y: 166 },
          toeR: { x: 86, y: 170 },
        },
        phaseLabels: ['Lutut Kanan ke Dada', 'Lutut Kiri ke Dada'],
        cueTop: 'Bahu terkunci di atas tangan · Pinggul tidak naik-turun',
        cueBottom: 'Tarik lutut bergantian cepat ke arah dada · 30 detik',
        renderEnvironment: () => (
          <g>
            <rect x="64" y="170" width="212" height="5" rx="2" fill="#CBD5E1" />
            <line x1="168" y1="146" x2="210" y2="132" stroke="#059669" strokeWidth="2.5" />
            <polyline points="203,129 212,131 206,138" fill="none" stroke="#059669" strokeWidth="2.5" />
          </g>
        ),
      };

    case 'drillPukulan':
      return {
        start: {
          facing: 'right',
          hasRacket: 'right',
          racketAngleDeg: -135,
          head: { x: 146, y: 48 },
          neck: { x: 144, y: 60 },
          shoulderL: { x: 138, y: 68 },
          shoulderR: { x: 146, y: 70 },
          elbowL: { x: 168, y: 64 },
          handL: { x: 184, y: 52 },
          elbowR: { x: 120, y: 58 },
          handR: { x: 114, y: 74 },
          hipL: { x: 140, y: 114 },
          hipR: { x: 146, y: 114 },
          kneeL: { x: 162, y: 140 },
          ankleL: { x: 168, y: 168 },
          toeL: { x: 182, y: 171 },
          kneeR: { x: 126, y: 140 },
          ankleR: { x: 116, y: 168 },
          toeR: { x: 130, y: 171 },
        },
        end: {
          facing: 'right',
          hasRacket: 'right',
          racketAngleDeg: 18,
          head: { x: 158, y: 46 },
          neck: { x: 154, y: 58 },
          shoulderL: { x: 146, y: 66 },
          shoulderR: { x: 154, y: 68 },
          elbowL: { x: 134, y: 88 },
          handL: { x: 124, y: 102 },
          elbowR: { x: 168, y: 44 },
          handR: { x: 184, y: 30 },
          hipL: { x: 146, y: 112 },
          hipR: { x: 152, y: 112 },
          kneeL: { x: 136, y: 140 },
          ankleL: { x: 126, y: 168 },
          toeL: { x: 140, y: 171 },
          kneeR: { x: 168, y: 140 },
          ankleR: { x: 176, y: 168 },
          toeR: { x: 190, y: 171 },
        },
        phaseLabels: ['Persiapan Ayunan', 'Titik Kontak Tertinggi'],
        cueTop: 'Putar pinggul & bahu · Pukul kok pada jangkauan lengan tertinggi',
        cueBottom: 'Latih variasi lob, dropshot silang, netting & smash',
        renderEnvironment: (t) => {
          const sx = lerp(196, 304, t);
          const sy = lerp(24, 58, t);
          return (
            <g>
              <path d="M 196 24 Q 252 16 304 58" fill="none" stroke="#0284C7" strokeWidth="1.8" strokeDasharray="4 4" />
              <g transform={`translate(${sx}, ${sy})`}>
                <circle cx="0" cy="0" r="4" fill="#0F172A" />
                <polygon points="2,-2 13,-8 10,6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
              </g>
            </g>
          );
        },
      };

    default:
      return null;
  }
}

export const ExerciseIllustration: React.FC<ExerciseIllustrationProps> = ({
  visualKey,
  title,
  prescription,
  howTo,
  imageUrl,
}) => {
  const scenario = getScenario(visualKey);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [phaseT, setPhaseT] = useState<number>(1); // Default to Peak Execution Pose (1)
  const [showInteractiveWallSit, setShowInteractiveWallSit] = useState<boolean>(false);
  const [modalOpen, setModalOpen] = useState<boolean>(false);

  // Smooth RAF simulation loop when playing
  useEffect(() => {
    if (!isPlaying) return;
    let frameId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsedSec = (now - start) / 1000;
      // Smooth 1.8s round-trip sine ease between Phase 0 and Phase 1
      const raw = 0.5 - 0.5 * Math.cos(elapsedSec * Math.PI * 1.15);
      setPhaseT(raw);
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying]);

  const useUploadedPhoto = Boolean(imageUrl) && !showInteractiveWallSit;

  const renderCanvas = (large = false) => {
    const heightClass = large ? 'h-[320px] sm:h-[380px]' : 'h-56 sm:h-60';

    if (useUploadedPhoto && imageUrl) {
      return (
        <div
          className={`w-full ${heightClass} bg-white flex items-center justify-center p-2`}
        >
          <img
            src={imageUrl}
            alt={`Contoh gerakan ${title}`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain object-center"
          />
        </div>
      );
    }

    if (scenario) {
      const activePose = lerpPose(scenario.start, scenario.end, phaseT);
      return (
        <div
          className={`w-full ${heightClass} bg-gradient-to-b from-slate-50 to-sky-50/50 flex items-center justify-center p-2`}
        >
          <svg
            viewBox="0 0 360 200"
            className="w-full h-full"
            role="img"
            aria-label={`Simulasi gerakan ${title}`}
          >
            {/* Floor line */}
            <line x1="22" y1="172" x2="338" y2="172" stroke="#94A3B8" strokeWidth="1.8" />

            {/* Top coaching cue */}
            <text
              x="180"
              y="16"
              textAnchor="middle"
              className="fill-slate-700 text-[9.5px] font-semibold"
            >
              {scenario.cueTop}
            </text>

            {/* Environment & guides */}
            {scenario.renderEnvironment(phaseT, activePose)}

            {/* Start Ghost Silhouette (so start-to-end travel is unmistakable even when paused) */}
            {!isPlaying && phaseT > 0.35 && (
              <AthleteFigure pose={scenario.start} ghost />
            )}

            {/* Active Anatomical Athlete */}
            <AthleteFigure pose={activePose} />

            {/* Bottom execution cue */}
            <text
              x="180"
              y="194"
              textAnchor="middle"
              className="fill-slate-600 text-[9px] font-mono"
            >
              {scenario.cueBottom}
            </text>
          </svg>
        </div>
      );
    }

    // Specialized tactical/diagram canvases (shadow6, warmup, match, cooldown, rest)
    return (
      <div
        className={`w-full ${heightClass} bg-gradient-to-b from-slate-50 to-emerald-50/40 flex items-center justify-center p-2`}
      >
        <svg
          viewBox="0 0 360 200"
          className="w-full h-full"
          role="img"
          aria-label={`Ilustrasi gerakan ${title}`}
        >
          {visualKey === 'shadow6' && (
            <g>
              <text x="180" y="16" textAnchor="middle" className="fill-slate-800 text-[10px] font-bold">
                Pola Langkah 6 Sudut Lapangan (Kembali ke Titik Tengah C)
              </text>
              {/* Half court */}
              <rect x="76" y="26" width="208" height="142" rx="4" fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
              <line x1="76" y1="60" x2="284" y2="60" stroke="#059669" strokeWidth="1.2" />
              <line x1="180" y1="26" x2="180" y2="168" stroke="#059669" strokeWidth="1.2" strokeDasharray="4 3" />
              {/* Net label */}
              <line x1="70" y1="26" x2="290" y2="26" stroke="#0F172A" strokeWidth="3" />
              <text x="180" y="38" textAnchor="middle" className="fill-emerald-800 text-[8px] font-mono font-bold">
                AREA NET DEPAN
              </text>
              {/* 6 corners */}
              {[
                { x: 98, y: 44, label: '1 · Depan Kiri' },
                { x: 262, y: 44, label: '2 · Depan Kanan' },
                { x: 96, y: 102, label: '3 · Tengah Kiri' },
                { x: 264, y: 102, label: '4 · Tengah Kanan' },
                { x: 98, y: 152, label: '5 · Belakang Kiri' },
                { x: 262, y: 152, label: '6 · Belakang Kanan' },
              ].map((pt, idx) => {
                const isFocus = idx === Math.floor(phaseT * 5.99);
                return (
                  <g key={idx}>
                    <line
                      x1="180"
                      y1="102"
                      x2={pt.x}
                      y2={pt.y}
                      stroke={isFocus ? '#D97706' : '#0284C7'}
                      strokeWidth={isFocus ? '2.5' : '1.4'}
                      strokeDasharray={isFocus ? undefined : '4 3'}
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isFocus ? '10' : '8'}
                      fill={isFocus ? '#D97706' : '#047857'}
                    />
                    <text
                      x={pt.x}
                      y={pt.y + 3}
                      textAnchor="middle"
                      className="fill-white text-[9px] font-mono font-bold"
                    >
                      {idx + 1}
                    </text>
                  </g>
                );
              })}
              {/* Moving player marker */}
              {(() => {
                const targets = [
                  { x: 98, y: 44 },
                  { x: 262, y: 44 },
                  { x: 96, y: 102 },
                  { x: 264, y: 102 },
                  { x: 98, y: 152 },
                  { x: 262, y: 152 },
                ];
                const activeIdx = Math.min(5, Math.floor(phaseT * 5.99));
                const subT = (phaseT * 6) % 1;
                const px = lerp(180, targets[activeIdx].x, subT);
                const py = lerp(102, targets[activeIdx].y, subT);
                return (
                  <g>
                    <circle cx="180" cy="102" r="11" fill="#0F172A" />
                    <text x="180" y="105" textAnchor="middle" className="fill-white text-[8px] font-bold">
                      C
                    </text>
                    {isPlaying && (
                      <circle cx={px} cy={py} r="7" fill="#D97706" stroke="#FFFFFF" strokeWidth="2" />
                    )}
                  </g>
                );
              })()}
              <text x="180" y="188" textAnchor="middle" className="fill-slate-600 text-[9px] font-mono">
                C → Sudut 1–6 → Kembali C (Split Step) · 5 × 45 detik
              </text>
            </g>
          )}

          {visualKey === 'warmup' && (
            <g>
              <text x="180" y="16" textAnchor="middle" className="fill-slate-800 text-[10px] font-bold">
                Urutan Pemanasan 10 Menit Sebelum Lapangan
              </text>
              {[
                { x: 64, step: '1. Jogging', sub: '3 Menit' },
                { x: 180, step: '2. Dinamis Sendi', sub: '4 Menit' },
                { x: 296, step: '3. Lob Santai', sub: '3 Menit' },
              ].map((item, i) => (
                <g key={i}>
                  <rect
                    x={item.x - 46}
                    y="44"
                    width="92"
                    height="98"
                    rx="10"
                    fill="#FFFFFF"
                    stroke={i === 1 ? '#059669' : '#CBD5E1'}
                    strokeWidth="1.8"
                  />
                  <circle cx={item.x} cy="72" r="13" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
                  <text x={item.x} y="76" textAnchor="middle" className="fill-emerald-800 text-[11px] font-mono font-bold">
                    {i + 1}
                  </text>
                  <text x={item.x} y="106" textAnchor="middle" className="fill-slate-900 text-[10px] font-bold">
                    {item.step.slice(3)}
                  </text>
                  <text x={item.x} y="124" textAnchor="middle" className="fill-emerald-700 text-[9px] font-mono font-semibold">
                    {item.sub}
                  </text>
                </g>
              ))}
              <line x1="112" y1="92" x2="132" y2="92" stroke="#059669" strokeWidth="2" />
              <line x1="228" y1="92" x2="248" y2="92" stroke="#059669" strokeWidth="2" />
              <text x="180" y="182" textAnchor="middle" className="fill-slate-600 text-[9px] font-mono">
                Naikkan detak jantung & siapkan bahu, pinggul serta pergelangan kaki
              </text>
            </g>
          )}

          {visualKey === 'match' && (
            <g>
              <text x="180" y="16" textAnchor="middle" className="fill-slate-800 text-[10px] font-bold">
                Simulasi Pertandingan 45–60 Menit (Skor 21 Poin)
              </text>
              {/* Side-view net & court */}
              <line x1="36" y1="168" x2="324" y2="168" stroke="#059669" strokeWidth="2.5" />
              <line x1="180" y1="92" x2="180" y2="168" stroke="#0F172A" strokeWidth="2.5" />
              <rect x="176" y="92" width="8" height="24" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1" />
              {/* Shuttlecock arc across net */}
              <path d="M 76 62 Q 180 28 286 108" fill="none" stroke="#0284C7" strokeWidth="2" strokeDasharray="5 4" />
              <circle cx={lerp(76, 286, phaseT)} cy={lerp(62, 108, phaseT) - Math.sin(phaseT * Math.PI) * 38} r="5" fill="#0F172A" />
              <text x="96" y="148" textAnchor="middle" className="fill-slate-800 text-[9px] font-bold">
                Posisi Siap Tengah
              </text>
              <text x="268" y="148" textAnchor="middle" className="fill-emerald-800 text-[9px] font-bold">
                Target Serangan
              </text>
              <text x="180" y="188" textAnchor="middle" className="fill-slate-600 text-[9px] font-mono">
                Atur tempo reli, variasi dropshot & pemulihan ke tengah
              </text>
            </g>
          )}

          {visualKey === 'cooldown' && (
            <g>
              <text x="180" y="16" textAnchor="middle" className="fill-slate-800 text-[10px] font-bold">
                Pendinginan 10 Menit · Peregangan Statis & Napas
              </text>
              <line x1="36" y1="170" x2="324" y2="170" stroke="#94A3B8" strokeWidth="1.8" />
              {/* Seated hamstring stretch */}
              <AthleteFigure
                pose={{
                  facing: 'right',
                  head: { x: lerp(128, 152, phaseT), y: lerp(72, 92, phaseT) },
                  neck: { x: lerp(126, 146, phaseT), y: lerp(84, 102, phaseT) },
                  shoulderL: { x: lerp(122, 142, phaseT), y: lerp(92, 108, phaseT) },
                  shoulderR: { x: lerp(128, 148, phaseT), y: lerp(94, 110, phaseT) },
                  elbowL: { x: lerp(146, 178, phaseT), y: lerp(114, 126, phaseT) },
                  handL: { x: lerp(164, 212, phaseT), y: lerp(136, 152, phaseT) },
                  elbowR: { x: lerp(148, 180, phaseT), y: lerp(116, 128, phaseT) },
                  handR: { x: lerp(166, 214, phaseT), y: lerp(138, 154, phaseT) },
                  hipL: { x: 118, y: 158 },
                  hipR: { x: 122, y: 158 },
                  kneeL: { x: 170, y: 162 },
                  ankleL: { x: 220, y: 162 },
                  toeL: { x: 224, y: 146 },
                  kneeR: { x: 174, y: 162 },
                  ankleR: { x: 224, y: 162 },
                  toeR: { x: 228, y: 146 },
                }}
              />
              <text x="180" y="188" textAnchor="middle" className="fill-slate-600 text-[9px] font-mono">
                Tahan setiap peregangan 20–30 detik tanpa memantul-mantul
              </text>
            </g>
          )}

          {visualKey === 'rest' && (
            <g>
              <text x="180" y="18" textAnchor="middle" className="fill-slate-800 text-[10px] font-bold">
                Hari Istirahat Total · Pemulihan Otot & Evaluasi
              </text>
              {[
                { x: 68, title: 'Tidur Cukup', desc: '7–9 Jam / Malam' },
                { x: 180, title: 'Hidrasi & Nutrisi', desc: 'Air & Protein' },
                { x: 292, title: 'Tanpa Beban Berat', desc: 'Evaluasi Mingguan' },
              ].map((card, i) => (
                <g key={i}>
                  <rect
                    x={card.x - 46}
                    y="46"
                    width="92"
                    height="96"
                    rx="10"
                    fill="#FFFFFF"
                    stroke="#059669"
                    strokeWidth="1.6"
                  />
                  <text x={card.x} y="82" textAnchor="middle" className="fill-slate-900 text-[10px] font-bold">
                    {card.title}
                  </text>
                  <text x={card.x} y="106" textAnchor="middle" className="fill-emerald-700 text-[9px] font-mono font-semibold">
                    {card.desc}
                  </text>
                </g>
              ))}
              <text x="180" y="182" textAnchor="middle" className="fill-slate-600 text-[9px] font-mono">
                Jaringan otot & sistem saraf beradaptasi paling kuat saat beristirahat
              </text>
            </g>
          )}
        </svg>
      </div>
    );
  };

  return (
    <>
      <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
        {renderCanvas(false)}

        {/* Simulation & Zoom Controls Bar */}
        <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {imageUrl ? (
              <button
                type="button"
                onClick={() => {
                  setShowInteractiveWallSit((v) => !v);
                  setIsPlaying(false);
                  setPhaseT(1);
                }}
                className="min-h-[32px] px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                {showInteractiveWallSit ? 'Lihat Gambar Referensi' : 'Buka Simulasi 90°'}
              </button>
            ) : null}

            {(!imageUrl || showInteractiveWallSit) && (
              <>
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    isPlaying
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      Jeda
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      Putar Simulasi
                    </>
                  )}
                </button>

                {scenario && (
                  <div className="hidden sm:flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setPhaseT(0);
                      }}
                      className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                        !isPlaying && phaseT < 0.5
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      1. {scenario.phaseLabels[0]}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setPhaseT(1);
                      }}
                      className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                        !isPlaying && phaseT >= 0.5
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      2. {scenario.phaseLabels[1]}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="min-h-[32px] px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1 transition-colors whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Perbesar
          </button>
        </div>
      </div>

      {/* Lightbox Modal for Larger Inspection */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Simulasi ${title}`}
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {title}
                  {prescription ? (
                    <span className="ml-2 font-mono text-sm font-semibold text-emerald-700">
                      — {prescription}
                    </span>
                  ) : null}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup pratinjau"
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4">
              <div className="rounded-xl overflow-hidden border border-slate-200">
                {renderCanvas(true)}
              </div>

              {(!imageUrl || showInteractiveWallSit) && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="min-h-[40px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="w-4 h-4" />
                          Jeda Simulasi
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" />
                          Putar Simulasi Gerakan
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setPhaseT(0);
                      }}
                      className="min-h-[40px] px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Posisi Awal
                    </button>
                  </div>

                  {scenario && (
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <span>Fase Gerakan:</span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        value={phaseT}
                        onChange={(e) => {
                          setIsPlaying(false);
                          setPhaseT(Number(e.target.value));
                        }}
                        aria-label="Kontrol fase gerakan"
                        className="w-32 accent-emerald-700"
                      />
                    </div>
                  )}
                </div>
              )}

              {howTo && howTo.length > 0 && (
                <div className="pt-3 border-t border-slate-100">
                  <div className="text-xs font-bold text-slate-900">
                    Cara melakukan:
                  </div>
                  <ul className="mt-1.5 space-y-1 text-sm text-slate-600 list-disc pl-5">
                    {howTo.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
