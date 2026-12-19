import { ArrowDownRight, ArrowRight } from 'lucide-react';
import { ADVOCATE_NAME, ADVOCACY_TAGLINE, ASSETS } from '../data/seedData';
import { ImageWithFallback } from './ImageWithFallback';

interface HeroSectionProps {
  onVolunteerNow: () => void;
}

export function HeroSection({ onVolunteerNow }: HeroSectionProps) {
  return (
    <section
      id="top"
      className="relative w-full min-h-[540px] sm:min-h-[600px] lg:min-h-[660px] flex items-end lg:items-center overflow-hidden bg-[#122E22]"
    >
      {/* Full-bleed photography */}
      <div className="absolute inset-0">
        <ImageWithFallback
          src={ASSETS.hero}
          alt="Volunteers planting mangrove seedlings along the calm golden-hour shore of Ilocos Sur"
          fallbackLabel="Ilocos Sur Coastal Mangrove Drive"
          className="w-full h-full object-cover object-center"
        />
        {/* Measured scrim for crisp WCAG AA contrast across viewport sizes */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0D231A]/95 via-[#1B4332]/72 to-[#122E22]/35 lg:bg-gradient-to-r lg:from-[#0D231A]/92 lg:via-[#1B4332]/74 lg:to-[#122E22]/20"
          aria-hidden="true"
        />
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-14 sm:pb-20 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-xs sm:text-sm font-medium tracking-wide text-[#D8F3DC] mb-4">
            Ilocos Sur, Philippines <span aria-hidden="true" className="mx-2 opacity-60">·</span> Coastal Cleanups &amp; Reforestation
          </p>

          <h1
            className="font-display text-white font-semibold tracking-tight leading-[1.08]"
            style={{
              fontSize: 'clamp(2.25rem, 4.5vw, 3.75rem)',
              textWrap: 'balance',
            }}
          >
            Every step leaves a root. Every root builds a future.
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-100/95 leading-relaxed max-w-xl">
            <strong className="font-semibold text-white">Ugat ng Lakbay</strong> is a grassroots environmental advocacy led by{' '}
            <span className="font-medium text-[#D8F3DC]">{ADVOCATE_NAME}</span>—turning every community journey into cleaner shorelines, thriving mangrove belts, and measurable action across Ilocos Sur.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onVolunteerNow}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#D8F3DC] hover:bg-white text-[#122E22] font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1B4332] active:scale-[0.98]"
            >
              <span>Volunteer Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <a
              href="#impact"
              className="min-h-[48px] px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm sm:text-base inline-flex items-center justify-center gap-2 border border-white/25 backdrop-blur-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>View Our Impact</span>
              <ArrowDownRight className="w-4 h-4" />
            </a>
          </div>

          <p className="mt-8 text-xs sm:text-sm text-[#D8F3DC]/80">
            {ADVOCACY_TAGLINE}
          </p>
        </div>
      </div>
    </section>
  );
}
