import { ADVOCATE_NAME, ADVOCACY_NAME, ADVOCACY_TAGLINE, ASSETS } from '../data/seedData';
import { ImageWithFallback } from './ImageWithFallback';

interface AdvocateSectionProps {
  onPartnerClick: () => void;
}

const PILLARS = [
  {
    number: '01.',
    title: 'Coastal Stewardship',
    detail:
      'Regular shoreline sweeps with full waste sorting and weigh-ins so barangays know exactly what debris reaches their coasts.',
  },
  {
    number: '02.',
    title: 'Native Roots & Mangroves',
    detail:
      'Planting climate-resilient Rhizophora propagules and native hardwood saplings suited to Ilocos Sur estuaries and ridges.',
  },
  {
    number: '03.',
    title: 'Action Beyond the Stage',
    detail:
      'Documented dates, local volunteer rosters, and transparent counts built to outlast a single pageant season.',
  },
];

export function AdvocateSection({ onPartnerClick }: AdvocateSectionProps) {
  return (
    <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
        {/* Portrait Column */}
        <div className="lg:col-span-5 flex">
          <div className="relative w-full aspect-[4/5] lg:aspect-auto lg:h-full rounded-2xl overflow-hidden bg-[#1B4332]">
            <ImageWithFallback
              src={ASSETS.advocatePortrait}
              alt={`${ADVOCATE_NAME}, founder of ${ADVOCACY_NAME}, holding a young native tree seedling in Ilocos Sur`}
              fallbackLabel={ADVOCATE_NAME}
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>

        {/* Story Column */}
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-2">
            About the Advocate
          </p>

          <h2
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1B4332] leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Rooted in service, built to last beyond the spotlight
          </h2>

          <p className="mt-5 text-base text-slate-700 leading-relaxed max-w-2xl">
            <strong className="font-semibold text-[#1B4332]">{ADVOCACY_NAME}</strong> began with a simple belief shared by{' '}
            <strong className="font-semibold text-slate-900">{ADVOCATE_NAME}</strong>: advocacy should be seen in footprints along the tide line and saplings taking hold in the soil—not only in speeches on a stage.
          </p>

          <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-2xl">
            By partnering directly with barangay leaders, SK youth councils, fisherfolk families, and local schools across Ilocos Sur, we turn environmental awareness into recurring, trackable community drives. <em>{ADVOCACY_TAGLINE}</em>
          </p>

          <div className="mt-8 pt-8 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-6">
            {PILLARS.map((pillar) => (
              <div key={pillar.number}>
                <p className="font-display text-lg font-semibold text-[#1B4332]">
                  <span className="text-[#0F766E] mr-1.5 font-sans text-sm font-semibold tabular-nums">
                    {pillar.number}
                  </span>
                  {pillar.title}
                </p>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {pillar.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onPartnerClick}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Partner With Our Movement
            </button>
            <a
              href="#events"
              className="min-h-[46px] inline-flex items-center px-2 text-sm font-semibold text-[#0F766E] hover:text-[#1B4332] transition-colors"
            >
              See Upcoming Drives →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
