import { Mail, RotateCcw, Sprout } from 'lucide-react';
import { ADVOCACY_NAME, ADVOCACY_TAGLINE, CONTACT_EMAIL } from '../data/seedData';

interface FooterProps {
  onPartnerClick: () => void;
  onResetDemo: () => void;
}

export function Footer({ onPartnerClick, onResetDemo }: FooterProps) {
  return (
    <footer className="bg-[#122E22] text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        {/* Top collaboration banner */}
        <div className="pb-12 border-b border-white/15 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              Bring a cleanup or planting drive to your barangay
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#D8F3DC]/85">
              We welcome barangay councils, SK youth groups, schools, and local businesses across Ilocos Sur ready to co-host our next drive.
            </p>
          </div>
          <button
            type="button"
            onClick={onPartnerClick}
            className="self-start lg:self-auto min-h-[48px] px-6 py-3 rounded-xl bg-[#D8F3DC] hover:bg-white text-[#122E22] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Collaborate With Us
          </button>
        </div>

        {/* Footer links grid */}
        <div className="pt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-2">
            <div className="inline-flex items-center gap-2 font-display text-xl font-semibold text-white">
              <span className="w-8 h-8 rounded-lg bg-[#D8F3DC] text-[#122E22] inline-flex items-center justify-center shrink-0">
                <Sprout className="w-4 h-4" strokeWidth={2} />
              </span>
              <span>{ADVOCACY_NAME}</span>
            </div>
            <p className="mt-3 text-sm text-[#D8F3DC]/80 max-w-sm leading-relaxed">
              {ADVOCACY_TAGLINE} Grassroots coastal cleanups and tree/mangrove planting across Ilocos Sur, Philippines.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-4 inline-flex items-center gap-2 text-sm text-white hover:text-[#D8F3DC] transition-colors"
            >
              <Mail className="w-4 h-4 text-[#D8F3DC]" />
              <span>{CONTACT_EMAIL}</span>
            </a>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Explore</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <a href="#impact" className="hover:text-white transition-colors">
                  Live Impact
                </a>
              </li>
              <li>
                <a href="#events" className="hover:text-white transition-colors">
                  Upcoming Drives
                </a>
              </li>
              <li>
                <a href="#sites" className="hover:text-white transition-colors">
                  Ilocos Sur Sites
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-white transition-colors">
                  About the Advocate
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Connect</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Facebook Page
                </a>
              </li>
              <li>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Instagram Stories
                </a>
              </li>
              <li>
                <a
                  href="https://tiktok.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors"
                >
                  TikTok Field Logs
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} {ADVOCACY_NAME} · Ilocos Sur, Philippines.</p>
          <button
            type="button"
            onClick={onResetDemo}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-slate-400 hover:text-[#D8F3DC] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset sample data</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
