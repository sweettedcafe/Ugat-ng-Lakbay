import { useEffect, useState } from 'react';
import { Check, Droplets, Lock, Sparkles, Sprout, Trees } from 'lucide-react';
import { DriveEvent } from '../types/advocacy';

export interface TreeStageInfo {
  stage: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  tagline: string;
  minWaters: number;
  nextThreshold: number | null;
  nextName: string | null;
  progressPct: number;
}

export const TREE_STAGES: Array<{
  stage: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
  min: number;
}> = [
  { stage: 1, label: 'Seed', min: 0 },
  { stage: 2, label: 'Sprout', min: 2 },
  { stage: 3, label: 'Sapling', min: 4 },
  { stage: 4, label: 'Tree', min: 7 },
  { stage: 5, label: 'Bloom', min: 11 },
  { stage: 6, label: 'Fruit', min: 15 },
];

export function getTreeStageInfo(wateringsCount: number, joinedDrivesCount: number): TreeStageInfo {
  if (wateringsCount === 0 && joinedDrivesCount === 0) {
    return {
      stage: 0,
      name: 'Empty Soil Plot',
      tagline: 'Join a drive or event to plant your first seed.',
      minWaters: 0,
      nextThreshold: 1,
      nextName: 'Planted Seed',
      progressPct: 0,
    };
  }
  if (wateringsCount < 2) {
    return {
      stage: 1,
      name: 'Planted Seed',
      tagline: 'Tucked warm in the soil — ready for water!',
      minWaters: 0,
      nextThreshold: 2,
      nextName: 'Tiny Sprout',
      progressPct: Math.min(100, Math.round(((wateringsCount + 0.35) / 2) * 100)),
    };
  }
  if (wateringsCount < 4) {
    return {
      stage: 2,
      name: 'Tiny Sprout',
      tagline: 'First green leaves reaching for Ilocos Sur sun.',
      minWaters: 2,
      nextThreshold: 4,
      nextName: 'Young Sapling',
      progressPct: Math.round(((wateringsCount - 2) / 2) * 100),
    };
  }
  if (wateringsCount < 7) {
    return {
      stage: 3,
      name: 'Young Sapling',
      tagline: 'Roots taking hold strong after every drive.',
      minWaters: 4,
      nextThreshold: 7,
      nextName: 'Growing Tree',
      progressPct: Math.round(((wateringsCount - 4) / 3) * 100),
    };
  }
  if (wateringsCount < 11) {
    return {
      stage: 4,
      name: 'Growing Tree',
      tagline: 'A lush canopy giving shade to the coast.',
      minWaters: 7,
      nextThreshold: 11,
      nextName: 'Blossoming Tree',
      progressPct: Math.round(((wateringsCount - 7) / 4) * 100),
    };
  }
  if (wateringsCount < 15) {
    return {
      stage: 5,
      name: 'Blossoming Tree',
      tagline: 'Sweet flowers opening — fruit is almost here!',
      minWaters: 11,
      nextThreshold: 15,
      nextName: 'Fruiting Tree',
      progressPct: Math.round(((wateringsCount - 11) / 4) * 100),
    };
  }
  return {
    stage: 6,
    name: 'Fruiting Tree',
    tagline: 'Fully grown & bearing golden fruit for the community!',
    minWaters: 15,
    nextThreshold: null,
    nextName: null,
    progressPct: 100,
  };
}

interface LivingTreeSvgProps {
  stage: TreeStageInfo['stage'];
  splashId: number;
}

function LivingTreeSvg({ stage, splashId }: LivingTreeSvgProps) {
  return (
    <svg
      viewBox="0 0 240 190"
      className="w-full max-w-[260px] h-auto mx-auto select-none"
      role="img"
      aria-label={`Tree growth stage ${stage}`}
    >
      <defs>
        <linearGradient id="treeSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="65%" stopColor="#ECFDF3" />
          <stop offset="100%" stopColor="#FEFCE8" />
        </linearGradient>
        <linearGradient id="soilTopGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7C5438" />
          <stop offset="100%" stopColor="#5C3B24" />
        </linearGradient>
        <linearGradient id="soilDeepGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4B2E1B" />
          <stop offset="100%" stopColor="#321E11" />
        </linearGradient>
        <linearGradient id="trunkGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5C3A21" />
          <stop offset="50%" stopColor="#7A4F2E" />
          <stop offset="100%" stopColor="#4D2F1A" />
        </linearGradient>
        <linearGradient id="canopyDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2D6A4F" />
          <stop offset="100%" stopColor="#1B4332" />
        </linearGradient>
        <linearGradient id="canopyMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#40916C" />
          <stop offset="100%" stopColor="#1B4332" />
        </linearGradient>
        <linearGradient id="canopyLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#74C69D" />
          <stop offset="100%" stopColor="#2D6A4F" />
        </linearGradient>
        <linearGradient id="fruitGrad" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Soft Sky Backdrop */}
      <rect x="0" y="0" width="240" height="190" rx="22" fill="url(#treeSkyGrad)" />

      {/* Warm Sun */}
      <circle
        cx="192"
        cy="38"
        r={stage >= 5 ? 20 : 16}
        fill={stage >= 6 ? '#FDE047' : '#FEF08A'}
        opacity={stage >= 5 ? 0.85 : 0.65}
      />
      {stage >= 6 && (
        <circle cx="192" cy="38" r="30" fill="#FDE047" opacity="0.2" />
      )}

      {/* Subtle Clouds */}
      <g opacity="0.55" fill="#FFFFFF">
        <ellipse cx="52" cy="36" rx="18" ry="8" />
        <ellipse cx="66" cy="33" rx="14" ry="7" />
        <ellipse cx="42" cy="38" rx="12" ry="6" />
      </g>

      {/* Rolling Distant Grass */}
      <path d="M0 150 Q65 136 125 148 T240 144 L240 190 L0 190 Z" fill="#B7E4C7" opacity="0.65" />

      {/* Planted Soil Mound */}
      <ellipse cx="120" cy="158" rx="74" ry="20" fill="url(#soilDeepGrad)" />
      <ellipse cx="120" cy="152" rx="68" ry="15" fill="url(#soilTopGrad)" />
      {/* Tiny soil pebbles */}
      <circle cx="88" cy="154" r="2.2" fill="#3B2415" opacity="0.55" />
      <circle cx="152" cy="156" r="2.6" fill="#3B2415" opacity="0.45" />
      <circle cx="106" cy="160" r="1.8" fill="#8B5E3C" opacity="0.7" />
      <circle cx="138" cy="150" r="1.8" fill="#8B5E3C" opacity="0.6" />

      {/* Ground shadow under tree */}
      <ellipse
        cx="120"
        cy="148"
        rx={stage === 0 ? 10 : stage <= 2 ? 16 : stage === 3 ? 28 : stage === 4 ? 42 : 52}
        ry={stage <= 2 ? 4 : 7}
        fill="#2A1A0E"
        opacity="0.28"
      />

      {/* STAGE 0: Empty Plot */}
      {stage === 0 && (
        <g>
          <ellipse
            cx="120"
            cy="147"
            rx="10"
            ry="6"
            fill="none"
            stroke="#D8F3DC"
            strokeWidth="2"
            strokeDasharray="3 3"
          />
          <text
            x="120"
            y="122"
            textAnchor="middle"
            fontSize="11"
            fontWeight="600"
            fill="#1B4332"
            opacity="0.7"
          >
            Waiting for first seed
          </text>
        </g>
      )}

      {/* Main animated plant group */}
      <g key={splashId > 0 ? `grow-${splashId}` : `stage-${stage}`} className={splashId > 0 ? 'animate-tree-pop' : ''}>
        {/* STAGE 1: Seed nestled in soil */}
        {stage === 1 && (
          <g>
            {/* Subtle soil crack + plump seed */}
            <path
              d="M120 150 C110 148, 108 138, 120 132 C132 138, 130 148, 120 150 Z"
              fill="#D9A05B"
              stroke="#7A4F2E"
              strokeWidth="1.5"
            />
            <path d="M120 135 Q122 142 120 148" stroke="#9C6635" strokeWidth="1.2" fill="none" />
            {/* Tiny dew glint */}
            <circle cx="115" cy="139" r="2" fill="#FEF9C3" opacity="0.9" />
            <ellipse cx="120" cy="151" rx="18" ry="4" fill="#634129" opacity="0.5" />
          </g>
        )}

        {/* STAGE 2: Tiny Sprout */}
        {stage === 2 && (
          <g className="animate-tree-sway">
            <path d="M120 150 Q119 130 121 114" stroke="#2D6A4F" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            {/* Left cotyledon */}
            <path
              d="M120 121 C102 118, 95 104, 102 97 C112 96, 120 107, 120 121 Z"
              fill="url(#canopyLight)"
              stroke="#1B4332"
              strokeWidth="1.2"
            />
            {/* Right cotyledon */}
            <path
              d="M121 116 C137 112, 145 100, 139 93 C129 93, 122 103, 121 116 Z"
              fill="url(#canopyMid)"
              stroke="#1B4332"
              strokeWidth="1.2"
            />
            {/* Tiny center bud */}
            <ellipse cx="121" cy="110" rx="4" ry="6" fill="#95D5B2" />
          </g>
        )}

        {/* STAGE 3: Young Sapling */}
        {stage === 3 && (
          <g className="animate-tree-sway">
            <path
              d="M116 151 Q118 118 120 82 L124 82 Q123 118 126 151 Z"
              fill="url(#trunkGrad)"
            />
            {/* Small branches */}
            <path d="M119 120 L98 103" stroke="#5C3A21" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M122 112 L144 96" stroke="#5C3A21" strokeWidth="3.5" strokeLinecap="round" />
            {/* Leaf clusters */}
            <g>
              <ellipse cx="95" cy="100" rx="18" ry="13" fill="url(#canopyMid)" />
              <ellipse cx="147" cy="94" rx="19" ry="13" fill="url(#canopyDark)" />
              <ellipse cx="121" cy="76" rx="26" ry="20" fill="url(#canopyMid)" />
              <ellipse cx="114" cy="68" rx="14" ry="11" fill="url(#canopyLight)" opacity="0.85" />
              <ellipse cx="136" cy="89" rx="11" ry="8" fill="url(#canopyLight)" opacity="0.65" />
            </g>
          </g>
        )}

        {/* STAGE 4, 5, 6: Full Mature Tree (+ Blossoms at 5+, + Golden Fruits at 6!) */}
        {stage >= 4 && (
          <g className="animate-tree-sway">
            {/* Roots gripping the soil */}
            <path
              d="M112 146 Q102 150 92 152 M128 146 Q139 150 150 152"
              stroke="#4D2F1A"
              strokeWidth="5"
              strokeLinecap="round"
              fill="none"
            />
            {/* Thick Trunk */}
            <path
              d="M108 150 Q113 116 113 78 L128 78 Q128 116 134 150 Z"
              fill="url(#trunkGrad)"
            />
            {/* Bark lines */}
            <path d="M118 136 Q116 122 119 108" stroke="#3B2415" strokeWidth="1.2" opacity="0.45" fill="none" />
            <path d="M125 140 Q126 125 123 114" stroke="#3B2415" strokeWidth="1.1" opacity="0.4" fill="none" />

            {/* Canopy Base Shadows */}
            <ellipse cx="82" cy="86" rx={stage >= 5 ? 34 : 29} ry={stage >= 5 ? 25 : 22} fill="url(#canopyDark)" />
            <ellipse cx="158" cy="86" rx={stage >= 5 ? 34 : 29} ry={stage >= 5 ? 25 : 22} fill="url(#canopyDark)" />
            <ellipse cx="120" cy="90" rx={stage >= 5 ? 42 : 35} ry={stage >= 5 ? 24 : 21} fill="url(#canopyDark)" />

            {/* Canopy Mid Layers */}
            <ellipse cx="94" cy="68" rx={stage >= 5 ? 34 : 29} ry={stage >= 5 ? 25 : 22} fill="url(#canopyMid)" />
            <ellipse cx="146" cy="68" rx={stage >= 5 ? 34 : 29} ry={stage >= 5 ? 25 : 22} fill="url(#canopyMid)" />
            <ellipse cx="120" cy="54" rx={stage >= 5 ? 38 : 32} ry={stage >= 5 ? 28 : 24} fill="url(#canopyMid)" />

            {/* Sunlit Crown Highlights */}
            <ellipse cx="106" cy="48" rx="22" ry="15" fill="url(#canopyLight)" opacity="0.72" />
            <ellipse cx="140" cy="60" rx="18" ry="12" fill="url(#canopyLight)" opacity="0.58" />
            <ellipse cx="84" cy="77" rx="15" ry="10" fill="url(#canopyLight)" opacity="0.45" />

            {/* STAGE 5+: Blossoms */}
            {stage >= 5 && (
              <g>
                {[
                  [90, 62],
                  [118, 39],
                  [148, 56],
                  [108, 76],
                  [135, 82],
                  [74, 84],
                  [164, 80],
                ].map(([cx, cy], idx) => (
                  <g key={idx}>
                    <circle cx={cx} cy={cy} r="5.5" fill="#FEF9C3" opacity={stage === 6 ? 0.55 : 0.95} />
                    <circle cx={cx} cy={cy} r="2.2" fill="#F59E0B" />
                  </g>
                ))}
              </g>
            )}

            {/* STAGE 6: Golden Ripened Fruits */}
            {stage >= 6 && (
              <g>
                {[
                  [94, 78, -12],
                  [126, 62, 14],
                  [150, 74, -8],
                  [76, 94, 10],
                  [112, 92, -10],
                  [162, 92, 12],
                  [136, 46, -6],
                ].map(([cx, cy, rot], idx) => (
                  <g
                    key={idx}
                    className="animate-fruit-glow"
                    style={{ animationDelay: `${idx * 240}ms` }}
                  >
                    <path
                      d={`M${cx} ${cy - 7} L${cx} ${cy - 11}`}
                      stroke="#5C3A21"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <ellipse
                      cx={cx}
                      cy={cy}
                      rx="6.2"
                      ry="7.4"
                      transform={`rotate(${rot} ${cx} ${cy})`}
                      fill="url(#fruitGrad)"
                      stroke="#B45309"
                      strokeWidth="0.9"
                    />
                    <circle
                      cx={cx - 1.8}
                      cy={cy - 2.2}
                      r="1.7"
                      fill="#FEF9C3"
                      opacity="0.85"
                    />
                  </g>
                ))}
              </g>
            )}
          </g>
        )}
      </g>

      {/* Watering Droplet Splash Animation when freshly watered */}
      {splashId > 0 && (
        <g key={`splash-${splashId}`}>
          {[
            [92, 48, 0],
            [110, 36, 80],
            [128, 42, 130],
            [144, 52, 180],
            [102, 70, 220],
            [136, 74, 260],
          ].map(([x, y, delay], idx) => (
            <path
              key={idx}
              d={`M${x} ${y} C${x - 4} ${y + 6}, ${x - 4} ${y + 11}, ${x} ${y + 11} C${x + 4} ${y + 11}, ${x + 4} ${y + 6}, ${x} ${y} Z`}
              fill="#0F766E"
              opacity="0.88"
              className="animate-tree-water-drop"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </g>
      )}
    </svg>
  );
}

export interface WaterableDriveItem {
  event: DriveEvent;
  alreadyWatered: boolean;
}

interface LivingTreeCardProps {
  ownerFirstName: string;
  isOwnProfile: boolean;
  wateringsCount: number;
  joinedDrivesCount: number;
  waterableDrives: WaterableDriveItem[];
  onWaterForDrive: (eventId: string) => Promise<{ ok: boolean; error?: string }>;
  onNotify?: (msg: string) => void;
  compact?: boolean;
}

export function LivingTreeCard({
  ownerFirstName,
  isOwnProfile,
  wateringsCount,
  joinedDrivesCount,
  waterableDrives,
  onWaterForDrive,
  onNotify,
  compact = false,
}: LivingTreeCardProps) {
  const [wateringEventId, setWateringEventId] = useState<string | null>(null);
  const [splashId, setSplashId] = useState(0);

  useEffect(() => {
    if (splashId === 0) return;
    const t = window.setTimeout(() => setSplashId(0), 1150);
    return () => window.clearTimeout(t);
  }, [splashId]);

  const stageInfo = getTreeStageInfo(wateringsCount, joinedDrivesCount);
  const unwateredDrives = waterableDrives.filter((d) => !d.alreadyWatered);

  const handleWater = async (eventId: string, eventTitle: string) => {
    if (wateringEventId) return;
    setWateringEventId(eventId);
    const res = await onWaterForDrive(eventId);
    setWateringEventId(null);

    if (res.ok) {
      setSplashId(Date.now());
      onNotify?.(
        isOwnProfile
          ? `You watered your tree for "${eventTitle}"!`
          : `You watered ${ownerFirstName}'s tree for "${eventTitle}"!`
      );
    } else if (res.error) {
      onNotify?.(res.error);
    }
  };

  return (
    <div className="rounded-3xl bg-gradient-to-b from-[#ECFDF3]/70 to-white border border-[#1B4332]/15 overflow-hidden">
      {/* Header Row */}
      <div className={`${compact ? 'px-4 pt-4' : 'px-5 pt-5'} flex items-center justify-between gap-2`}>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E] inline-flex items-center gap-1">
            {stageInfo.stage >= 6 ? (
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            ) : stageInfo.stage >= 4 ? (
              <Trees className="w-3.5 h-3.5 text-[#1B4332]" />
            ) : (
              <Sprout className="w-3.5 h-3.5 text-[#0F766E]" />
            )}
            <span>{isOwnProfile ? 'My Living Tree' : `${ownerFirstName}'s Living Tree`}</span>
          </p>
          <h3 className="font-display text-lg font-semibold text-[#1B4332] leading-tight">
            {stageInfo.name}
          </h3>
        </div>

        <span className="px-2.5 py-1 rounded-full bg-white border border-[#0F766E]/20 text-xs font-bold text-[#0F766E] inline-flex items-center gap-1 tabular-nums shrink-0 shadow-2xs">
          <Droplets className="w-3.5 h-3.5 fill-[#99F6E4]" />
          {wateringsCount}
        </span>
      </div>

      {/* Visual Tree Stage Illustration */}
      <div className={`${compact ? 'px-4 py-2' : 'px-5 py-3'}`}>
        <LivingTreeSvg stage={stageInfo.stage} splashId={splashId} />
        <p className="mt-2 text-center text-xs text-slate-600">{stageInfo.tagline}</p>
      </div>

      {/* Growth Stage Bar & Milestones */}
      <div className={`${compact ? 'px-4 pb-4' : 'px-5 pb-4'} space-y-2`}>
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
          <span>
            {stageInfo.nextThreshold !== null
              ? `${wateringsCount} / ${stageInfo.nextThreshold} waters to ${stageInfo.nextName}`
              : 'Max stage reached — keep watering!'}
          </span>
          <span className="tabular-nums font-semibold text-[#1B4332]">{stageInfo.progressPct}%</span>
        </div>
        <div className="h-2 rounded-full bg-slate-200/80 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#2D6A4F] via-[#0F766E] to-amber-400 transition-all duration-700"
            style={{ width: `${stageInfo.progressPct}%` }}
          />
        </div>
        <div className="grid grid-cols-6 gap-1 pt-0.5">
          {TREE_STAGES.map((m) => {
            const reached =
              m.stage === 1 ? joinedDrivesCount > 0 || wateringsCount > 0 : wateringsCount >= m.min;
            return (
              <div key={m.stage} className="text-center">
                <span
                  className={`block h-1 rounded-full mb-1 ${
                    reached ? (m.stage === 6 ? 'bg-amber-400' : 'bg-[#0F766E]') : 'bg-slate-200'
                  }`}
                />
                <span
                  className={`text-[10px] font-medium ${
                    reached ? 'text-[#1B4332]' : 'text-slate-400'
                  }`}
                >
                  {m.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Watering Actions (Strictly once per joined / shared drive!) */}
      <div className={`${compact ? 'px-4 pb-4' : 'px-5 pb-5'} pt-3 border-t border-slate-100 bg-white/75`}>
        {waterableDrives.length === 0 ? (
          <div className="flex items-start gap-2 text-xs text-slate-500 leading-relaxed">
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <p>
              {isOwnProfile
                ? 'RSVP to or organize a drive to unlock your seed and start watering it once per drive.'
                : `Join a drive or event together with ${ownerFirstName} to water their tree (once per shared drive).`}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-slate-600">
              {unwateredDrives.length > 0
                ? isOwnProfile
                  ? `Water your tree (${unwateredDrives.length} drive${unwateredDrives.length === 1 ? '' : 's'} ready)`
                  : `Shared drives — water ${ownerFirstName}'s tree once per drive`
                : isOwnProfile
                  ? 'All joined drives watered! Join more drives to keep growing.'
                  : `You already watered ${ownerFirstName}'s tree for all shared drives!`}
            </p>
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-0.5">
              {waterableDrives.map(({ event, alreadyWatered }) => (
                <div
                  key={event.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] border border-slate-200/80 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1B4332] truncate">{event.title}</p>
                    <p className="text-[10px] text-slate-400 truncate">{event.dateLabel}</p>
                  </div>
                  {alreadyWatered ? (
                    <span className="px-2.5 py-1.5 rounded-lg bg-[#D8F3DC] text-[#1B4332] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0">
                      <Check className="w-3 h-3" strokeWidth={2.5} />
                      <span>Watered</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={wateringEventId !== null}
                      onClick={() => handleWater(event.id, event.title)}
                      className="min-h-[32px] px-3 rounded-lg bg-[#0F766E] hover:bg-[#0D5E58] disabled:opacity-50 text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-transform active:scale-95 cursor-pointer"
                    >
                      <Droplets className="w-3.5 h-3.5" />
                      <span>{wateringEventId === event.id ? 'Watering…' : 'Water'}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
