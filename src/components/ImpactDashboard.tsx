import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck2,
  ChevronDown,
  ChevronUp,
  Filter,
  Plus,
  Trash2,
  Trees,
  Users,
  X,
} from 'lucide-react';
import {
  DriveEvent,
  INDIVIDUAL_VOLUNTEER_LABEL,
  ImpactLogEntry,
  ImpactMetrics,
  PublicVolunteerProfile,
} from '../types/advocacy';

const ALL_GROUPS_VALUE = '__all__';
const INDIVIDUAL_VALUE = '__individual__';

function matchesGroupFilter(raw: string | undefined, selected: string): boolean {
  if (selected === ALL_GROUPS_VALUE) return true;
  const normalized = (raw ?? '').trim().toLowerCase();
  if (selected === INDIVIDUAL_VALUE) return normalized === '';
  return normalized === selected.trim().toLowerCase();
}

interface ImpactDashboardProps {
  metrics: ImpactMetrics;
  logs: ImpactLogEntry[];
  events: DriveEvent[];
  publicProfiles: PublicVolunteerProfile[];
  availableGroups: string[];
  coverageLabel?: string;
  isCoverageRestricted?: boolean;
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

export function ImpactDashboard({
  metrics,
  logs,
  events,
  publicProfiles,
  availableGroups,
  coverageLabel = 'Ilocos Sur',
  isCoverageRestricted = false,
  onOpenQuickLog,
}: ImpactDashboardProps) {
  const [showLogs, setShowLogs] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<string>(ALL_GROUPS_VALUE);

  useEffect(() => {
    if (
      selectedGroup !== ALL_GROUPS_VALUE &&
      selectedGroup !== INDIVIDUAL_VALUE &&
      !availableGroups.some((g) => g.toLowerCase() === selectedGroup.toLowerCase())
    ) {
      setSelectedGroup(ALL_GROUPS_VALUE);
    }
  }, [availableGroups, selectedGroup]);

  const isFiltered = selectedGroup !== ALL_GROUPS_VALUE;
  const selectedLabel =
    selectedGroup === ALL_GROUPS_VALUE
      ? 'All Groups'
      : selectedGroup === INDIVIDUAL_VALUE
        ? INDIVIDUAL_VOLUNTEER_LABEL
        : selectedGroup;

  const filteredData = useMemo(() => {
    const filteredLogs = logs.filter((entry) => matchesGroupFilter(entry.groupName, selectedGroup));
    const filteredEvents = events.filter((evt) => matchesGroupFilter(evt.leadGroup, selectedGroup));
    const matchingProfilesCount = publicProfiles.filter((p) =>
      matchesGroupFilter(p.groupName, selectedGroup)
    ).length;

    if (!isFiltered && !isCoverageRestricted) {
      return {
        filteredLogs,
        filteredEvents,
        matchingProfilesCount,
        standaloneQuickDrives: 0,
        trashKg: metrics.trashKg,
        seedlingsPlanted: metrics.seedlingsPlanted,
        activeVolunteers: metrics.activeVolunteers,
        drivesCompleted: metrics.drivesCompleted,
        loggedVolunteers: 0,
      };
    }

    const trashKg = filteredLogs.reduce((sum, entry) => sum + (Number(entry.trashKgAdded) || 0), 0);
    const seedlingsPlanted = filteredLogs.reduce(
      (sum, entry) => sum + (Number(entry.seedlingsAdded) || 0),
      0
    );
    const completedEventsCount = filteredEvents.filter((evt) => evt.isCompleted).length;
    const standaloneQuickDrives = filteredLogs.filter(
      (entry) => entry.driveCompleted && !entry.note.startsWith('Completion log for ')
    ).length;
    const drivesCompleted = completedEventsCount + standaloneQuickDrives;
    const loggedVolunteers = filteredLogs.reduce(
      (sum, entry) => sum + (Number(entry.volunteersAdded) || 0),
      0
    );
    const activeVolunteers =
      matchingProfilesCount > 0 ? matchingProfilesCount : loggedVolunteers;

    return {
      filteredLogs,
      filteredEvents,
      matchingProfilesCount,
      standaloneQuickDrives,
      trashKg,
      seedlingsPlanted,
      activeVolunteers,
      drivesCompleted,
      loggedVolunteers,
    };
  }, [events, isCoverageRestricted, isFiltered, logs, metrics, publicProfiles, selectedGroup]);

  const trashKg = useAnimatedNumber(filteredData.trashKg);
  const seedlings = useAnimatedNumber(filteredData.seedlingsPlanted);
  const volunteers = useAnimatedNumber(filteredData.activeVolunteers);
  const drives = useAnimatedNumber(filteredData.drivesCompleted);

  const volunteerContext = isFiltered
    ? filteredData.matchingProfilesCount > 0
      ? `${filteredData.matchingProfilesCount} registered member${
          filteredData.matchingProfilesCount === 1 ? '' : 's'
        }${selectedGroup === INDIVIDUAL_VALUE ? ' (independent)' : ''}`
      : filteredData.loggedVolunteers > 0
        ? `Tallied from field logs`
        : selectedGroup === INDIVIDUAL_VALUE
          ? 'No individual volunteers registered yet'
          : 'No registered members in this group yet'
    : 'Youth, fisherfolk & barangay partners';

  const drivesContext = isFiltered
    ? `${filteredData.filteredEvents.length} drive${
        filteredData.filteredEvents.length === 1 ? '' : 's'
      } led${
        filteredData.standaloneQuickDrives > 0
          ? ` · ${filteredData.standaloneQuickDrives} quick log${
              filteredData.standaloneQuickDrives === 1 ? '' : 's'
            }`
          : ''
      }`
    : 'Across coastal & upland municipalities';

  const kpiCards = [
    {
      label: 'Trash Collected',
      value: `${trashKg.toLocaleString()}`,
      unit: 'kg',
      context: isFiltered
        ? `Logged under ${selectedGroup === INDIVIDUAL_VALUE ? 'individual volunteers' : selectedLabel}`
        : 'Sorted & diverted from coastal waters',
      icon: Trash2,
      accent: 'text-[#0F766E]',
      surface: 'bg-[#0F766E]/8',
    },
    {
      label: 'Trees & Mangroves Planted',
      value: `${seedlings.toLocaleString()}`,
      unit: 'seedlings',
      context: isFiltered
        ? `Planted by ${selectedGroup === INDIVIDUAL_VALUE ? 'individual volunteers' : selectedLabel}`
        : 'Native propagules & hardwood saplings',
      icon: Trees,
      accent: 'text-[#1B4332]',
      surface: 'bg-[#D8F3DC]/65',
    },
    {
      label: 'Active Volunteers',
      value: isFiltered
        ? `${volunteers.toLocaleString()}`
        : volunteers > 0
          ? `${volunteers.toLocaleString()}+`
          : '0',
      unit: isFiltered ? (volunteers === 1 ? 'member' : 'members') : 'locals',
      context: volunteerContext,
      icon: Users,
      accent: 'text-[#0F766E]',
      surface: 'bg-[#0F766E]/8',
    },
    {
      label: 'Drives Completed',
      value: `${drives.toLocaleString()}`,
      unit: drives === 1 ? 'event' : 'events',
      context: drivesContext,
      icon: CalendarCheck2,
      accent: 'text-[#1B4332]',
      surface: 'bg-[#D8F3DC]/65',
    },
  ];

  return (
    <section id="impact" className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-18 lg:pt-20 pb-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-1.5">
            Measured Progress
          </p>
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#1B4332]">
            Our {coverageLabel} impact so far
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Last updated {formatDate(metrics.lastUpdated)} <span aria-hidden="true" className="mx-1.5">·</span> Tallied from field weigh-ins and RSVP check-ins{isCoverageRestricted ? ` in ${coverageLabel}` : ''}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="relative flex items-center sm:min-w-[230px]">
            <Filter
              className="w-4 h-4 text-[#0F766E] pointer-events-none absolute left-3.5"
              aria-hidden="true"
            />
            <select
              aria-label="Filter measured progress by group"
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="w-full min-h-[44px] pl-9 pr-8 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] cursor-pointer"
            >
              <option value={ALL_GROUPS_VALUE}>All Groups</option>
              <option value={INDIVIDUAL_VALUE}>{INDIVIDUAL_VOLUNTEER_LABEL}</option>
              {availableGroups.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onOpenQuickLog}
            className="self-start sm:self-auto min-h-[44px] px-4 py-2 rounded-xl border border-[#1B4332]/25 bg-white hover:bg-[#D8F3DC]/40 text-[#1B4332] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
          >
            <Plus className="w-4 h-4" />
            <span>Log Quick Impact</span>
          </button>
        </div>
      </div>

      {isFiltered && (
        <div className="mb-5 rounded-xl border border-[#D8F3DC] bg-[#ECFDF3] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#1B4332]">
            <span className="font-medium">Showing progress for:</span>{' '}
            <strong className="font-semibold">{selectedLabel}</strong>
            <span className="mx-2 text-[#1B4332]/40" aria-hidden="true">·</span>
            <span className="text-[#1B4332]/80">
              {filteredData.matchingProfilesCount} member{filteredData.matchingProfilesCount === 1 ? '' : 's'}
              {' · '}
              {filteredData.filteredEvents.length} drive{filteredData.filteredEvents.length === 1 ? '' : 's'} led
              {' · '}
              {filteredData.filteredLogs.length} field log{filteredData.filteredLogs.length === 1 ? '' : 's'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedGroup(ALL_GROUPS_VALUE)}
            className="min-h-[34px] px-3 rounded-lg bg-white hover:bg-[#D8F3DC]/60 border border-[#1B4332]/15 text-[#1B4332] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Clear filter</span>
          </button>
        </div>
      )}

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
          <span>
            Recent field logs ({filteredData.filteredLogs.length})
            {isFiltered ? ` · ${selectedGroup === INDIVIDUAL_VALUE ? 'Individual' : selectedLabel}` : ''}
          </span>
          {showLogs ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showLogs && (
          <div className="mt-3 divide-y divide-slate-200/70 bg-white rounded-2xl border border-slate-200/85 overflow-hidden">
            {filteredData.filteredLogs.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500 text-center">
                {isFiltered
                  ? `No field logs recorded for ${selectedLabel} yet.`
                  : 'No field logs recorded yet. Use "Log Quick Impact" after your first drive.'}
              </p>
            ) : (
              filteredData.filteredLogs.slice(0, 6).map((entry) => {
                const summaryParts: string[] = [];
                if (entry.trashKgAdded > 0) summaryParts.push(`+${entry.trashKgAdded} kg trash`);
                if (entry.seedlingsAdded > 0) summaryParts.push(`+${entry.seedlingsAdded} seedlings`);
                if (entry.volunteersAdded > 0) summaryParts.push(`+${entry.volunteersAdded} volunteers`);
                if (entry.driveCompleted) summaryParts.push('+1 drive');
                const entryGroupLabel = entry.groupName?.trim() || 'Individual Volunteer';

                return (
                  <div
                    key={entry.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {entry.location}
                        {!isFiltered && (
                          <span className="font-normal text-xs text-[#0F766E] ml-2">
                            · {entryGroupLabel}
                          </span>
                        )}
                      </p>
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
