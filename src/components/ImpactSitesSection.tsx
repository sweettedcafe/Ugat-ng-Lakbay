import { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { DriveCategory, ImpactSite } from '../types/advocacy';
import { ImageWithFallback } from './ImageWithFallback';

type FilterOption = 'All' | DriveCategory;

interface ImpactSitesSectionProps {
  sites: ImpactSite[];
  coverageLabel?: string;
}

const FILTER_OPTIONS: { label: string; value: FilterOption }[] = [
  { label: 'All Sites', value: 'All' },
  { label: 'Coastal Cleanup', value: 'Coastal Cleanup' },
  { label: 'Tree/Mangrove Planting', value: 'Tree/Mangrove Planting' },
];

function BeforeAfterCardMedia({ site }: { site: ImpactSite }) {
  const [splitPercent, setSplitPercent] = useState(50);

  return (
    <div className="space-y-2.5">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-200 select-none">
        {/* AFTER image (full base layer) */}
        <ImageWithFallback
          src={site.afterImageUrl}
          alt={`After restoration at ${site.name}`}
          fallbackLabel={`${site.name} — After`}
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* BEFORE image (clipped overlay layer) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
        >
          <ImageWithFallback
            src={site.beforeImageUrl}
            alt={`Before restoration at ${site.name}`}
            fallbackLabel={`${site.name} — Before`}
            className="w-full h-full object-cover"
            imgClassName={
              site.beforeTreatment === 'desaturated-before'
                ? 'grayscale contrast-90 brightness-90 sepia-[0.22]'
                : ''
            }
          />
        </div>

        {/* Vertical divider handle */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-white shadow-[0_0_8px_rgba(0,0,0,0.4)]"
          style={{ left: `${splitPercent}%` }}
          aria-hidden="true"
        >
          <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white text-[#1B4332] shadow-md flex items-center justify-center">
            <MoveHorizontal className="w-4 h-4" />
          </span>
        </div>

        {/* Subtle corner labels */}
        <span className="pointer-events-none absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-md bg-slate-950/70 text-white text-[11px] font-medium backdrop-blur-sm">
          Before
        </span>
        <span className="pointer-events-none absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-md bg-[#1B4332]/85 text-white text-[11px] font-medium backdrop-blur-sm">
          After
        </span>

        {/* Accessible range slider for mouse & touch scrubbing */}
        <input
          type="range"
          min={0}
          max={100}
          value={splitPercent}
          onChange={(e) => setSplitPercent(Number(e.target.value))}
          aria-label={`Compare before and after photos for ${site.name}`}
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
        />
      </div>

      {/* Quick switch buttons & captions for clarity on mobile */}
      <div className="flex items-center justify-between gap-2 text-xs text-slate-600 px-0.5">
        <button
          type="button"
          onClick={() => setSplitPercent(100)}
          className={`min-h-[32px] px-2.5 rounded-md transition-colors cursor-pointer ${
            splitPercent >= 80
              ? 'bg-slate-200 text-slate-900 font-semibold'
              : 'hover:bg-slate-100 text-slate-600'
          }`}
        >
          Show Before
        </button>
        <span className="text-[11px] text-slate-400 truncate hidden sm:inline">
          Drag slider to compare
        </span>
        <button
          type="button"
          onClick={() => setSplitPercent(0)}
          className={`min-h-[32px] px-2.5 rounded-md transition-colors cursor-pointer ${
            splitPercent <= 20
              ? 'bg-[#D8F3DC] text-[#1B4332] font-semibold'
              : 'hover:bg-slate-100 text-slate-600'
          }`}
        >
          Show After
        </button>
      </div>
    </div>
  );
}

export function ImpactSitesSection({
  sites,
  coverageLabel = 'Ilocos Sur',
}: ImpactSitesSectionProps) {
  const [activeFilter, setActiveFilter] = useState<FilterOption>('All');

  const filteredSites =
    activeFilter === 'All'
      ? sites
      : sites.filter((site) => site.category === activeFilter);

  return (
    <section
      id="sites"
      className="bg-white border-y border-slate-200/80 py-14 sm:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-1.5">
              Completed Locations
            </p>
            <h2
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#1B4332]"
              style={{ textWrap: 'balance' }}
            >
              {coverageLabel} impact sites
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
              Every drive is documented from initial site condition to final tally. Drag across any photo to compare before and after restoration.
            </p>
          </div>

          {/* Interactive segmented filter control */}
          {sites.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter impact sites by category"
              className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-xl bg-slate-100 self-start"
            >
              {FILTER_OPTIONS.map((option) => {
                const isActive = activeFilter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(option.value)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                      isActive
                        ? 'bg-[#1B4332] text-white shadow-xs'
                        : 'text-slate-600 hover:text-[#1B4332]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {sites.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] px-6 py-12 text-center">
            <h3 className="font-display text-lg font-semibold text-[#1B4332]">
              No completed sites documented in {coverageLabel} yet
            </h3>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
              Once upcoming drives in {coverageLabel} wrap up, before-and-after restoration photos and impact counts will be published here.
            </p>
          </div>
        ) : filteredSites.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] px-6 py-10 text-center">
            <p className="text-sm text-slate-500">
              No completed sites match this category yet.
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {filteredSites.map((site) => (
            <article
              key={site.id}
              className="rounded-2xl border border-slate-200/85 bg-[#F8FAFC] p-4 sm:p-5 flex flex-col"
            >
              <BeforeAfterCardMedia site={site} />

              <div className="pt-5 flex flex-col flex-1">
                <p className="text-xs font-medium text-[#0F766E] mb-1.5">
                  <span>{site.category}</span>
                  <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                  <span className="text-slate-600">{site.municipality}</span>
                  <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                  <span className="text-slate-500">{site.completedDate}</span>
                </p>

                <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332]">
                  {site.name}
                </h3>

                <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">
                  {site.story}
                </p>

                <div className="mt-5 pt-4 border-t border-slate-200/80 grid grid-cols-3 gap-3 text-left">
                  <div>
                    <p className="text-xs text-slate-500">Recorded</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#1B4332] tabular-nums">
                      {site.summaryMetric}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Outcome</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#0F766E] tabular-nums">
                      {site.secondaryMetric}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Volunteers</p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                      {site.volunteersCount} locals
                    </p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
        )}
      </div>
    </section>
  );
}
