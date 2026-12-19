import { useEffect, useRef, useState } from 'react';
import { CalendarCheck2, ChevronDown, ChevronUp, Plus, Trash2, Trees, Users } from 'lucide-react';
import { ImpactLogEntry, ImpactMetrics } from '../types/advocacy';

interface ImpactDashboardProps {
  metrics: ImpactMetrics;
  logs: ImpactLogEntry[];
  onOpenQuickLog: () => void;
}

function useAnimatedNumber(target: number, duration = 650): number {
  const [display, setDisplay] = useState(target);
  const previousRef = useRef(target);

  useEffect(() => {
    const start = previousRef.current;
    const diff = target - start;
    if (diff === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(target);
      previousRef.current = target;
      return;
    }

    const startTime = performance.now();
    let frameId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + diff * eased);
      setDisplay(current);
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        previousRef.current = target;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration]);

  return display;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function ImpactDashboard({ metrics, logs, onOpenQuickLog }: ImpactDashboardProps) {
  const [showLogs, setShowLogs] = useState(false);

  const trashKg = useAnimatedNumber(metrics.trashKg);
  const seedlings = useAnimatedNumber(metrics.seedlingsPlanted);
  const volunteers = useAnimatedNumber(metrics.activeVolunteers);
  const drives = useAnimatedNumber(metrics.drivesCompleted);

  const kpiCards = [
    {
      label: 'Trash Collected',
      value: `${trashKg.toLocaleString()}`,
      unit: 'kg',
      context: 'Sorted & diverted from coastal waters',
      icon: Trash2,
      accent: 'text-[#0F766E]',
      surface: 'bg-[#0F766E]/8',
    },
    {
      label: 'Trees & Mangroves Planted',
      value: `${seedlings.toLocaleString()}`,
      unit: 'seedlings',
      context: 'Native propagules & hardwood saplings',
      icon: Trees,
      accent: 'text-[#1B4332]',
      surface: 'bg-[#D8F3DC]/65',
    },
    {
      label: 'Active Volunteers',
      value: volunteers > 0 ? `${volunteers.toLocaleString()}+` : '0',
      unit: 'locals',
      context: 'Youth, fisherfolk & barangay partners',
      icon: Users,
      accent: 'text-[#0F766E]',
      surface: 'bg-[#0F766E]/8',
    },
    {
      label: 'Drives Completed',
      value: `${drives.toLocaleString()}`,
      unit: 'events',
      context: 'Across coastal & upland municipalities',
      icon: CalendarCheck2,
      accent: 'text-[#1B4332]',
      surface: 'bg-[#D8F3DC]/65',
    },
  ];

  return (
    <section id="impact" className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-18 lg:pt-20 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-1.5">
            Measured Progress
          </p>
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#1B4332]">
            Our Ilocos Sur impact so far
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Last updated {formatDate(metrics.lastUpdated)} <span aria-hidden="true" className="mx-1.5">·</span> Tallied from field weigh-ins and RSVP check-ins
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenQuickLog}
          className="self-start sm:self-auto min-h-[44px] px-4 py-2 rounded-xl border border-[#1B4332]/25 bg-white hover:bg-[#D8F3DC]/40 text-[#1B4332] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
        >
          <Plus className="w-4 h-4" />
          <span>Log Quick Impact</span>
        </button>
      </div>

      {/* 4-column KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 transition-transform duration-200 hover:-translate-y-0.5 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-slate-600">{card.label}</p>
                <span className={`w-9 h-9 rounded-xl ${card.surface} ${card.accent} inline-flex items-center justify-center shrink-0`}>
                  <Icon className="w-4 h-4" strokeWidth={2} />
                </span>
              </div>

              <div className="mt-5 flex items-baseline gap-2">
                <span className="font-display text-3xl sm:text-4xl font-semibold text-[#1B4332] tabular-nums tracking-tight">
                  {card.value}
                </span>
                <span className="text-sm font-medium text-slate-500">{card.unit}</span>
              </div>

              <p className="mt-2.5 text-xs sm:text-sm text-slate-500 leading-snug">
                {card.context}
              </p>
            </div>
          );
        })}
      </div>

      {/* Subtle collapsible field log */}
      <div className="mt-5 border-t border-slate-200/80 pt-4">
        <button
          type="button"
          onClick={() => setShowLogs((prev) => !prev)}
          className="min-h-[40px] inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#1B4332] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-md"
          aria-expanded={showLogs}
        >
          <span>Recent field logs ({logs.length})</span>
          {showLogs ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showLogs && (
          <div className="mt-3 divide-y divide-slate-200/70 bg-white rounded-2xl border border-slate-200/85 overflow-hidden">
            {logs.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500 text-center">
                No field logs recorded yet. Use &ldquo;Log Quick Impact&rdquo; after your first drive.
              </p>
            ) : (
              logs.slice(0, 6).map((entry) => {
              const summaryParts: string[] = [];
              if (entry.trashKgAdded > 0) summaryParts.push(`+${entry.trashKgAdded} kg trash`);
              if (entry.seedlingsAdded > 0) summaryParts.push(`+${entry.seedlingsAdded} seedlings`);
              if (entry.volunteersAdded > 0) summaryParts.push(`+${entry.volunteersAdded} volunteers`);
              if (entry.driveCompleted) summaryParts.push('+1 drive');

              return (
                <div
                  key={entry.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{entry.location}</p>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{entry.note}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#0F766E] tabular-nums sm:text-right shrink-0">
                    <span>{summaryParts.join(' · ')}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-500 font-normal">{formatDate(entry.timestamp)}</span>
                  </div>
                </div>
              );
            })
            )}
          </div>
        )}
      </div>
    </section>
  );
}
