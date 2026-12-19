import { useState } from 'react';
import { Menu, Sprout, X } from 'lucide-react';
import { ADVOCACY_NAME } from '../data/seedData';

interface NavbarProps {
  onJoinNextDrive: () => void;
}

const NAV_LINKS = [
  { label: 'Impact', href: '#impact' },
  { label: 'Events', href: '#events' },
  { label: 'Map', href: '#map' },
  { label: 'Sites', href: '#sites' },
  { label: 'About', href: '#about' },
];

export function Navbar({ onJoinNextDrive }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="inline-flex items-center gap-2 font-display text-lg sm:text-xl font-semibold tracking-tight text-[#1B4332] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-md"
        >
          <span className="w-8 h-8 rounded-lg bg-[#1B4332] text-[#D8F3DC] inline-flex items-center justify-center shrink-0">
            <Sprout className="w-4 h-4" strokeWidth={2} />
          </span>
          <span>{ADVOCACY_NAME}</span>
        </a>

        {/* Zone 2: Clean single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative py-1 hover:text-[#1B4332] transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-0 after:h-[1.5px] after:bg-[#1B4332] after:transition-all after:duration-200 hover:after:w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-sm"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary action + mobile toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onJoinNextDrive}
            className="min-h-[40px] sm:min-h-[42px] px-4 sm:px-5 py-2 rounded-lg bg-[#1B4332] hover:bg-[#122E22] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 active:scale-[0.98]"
          >
            Join Next Drive
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down menu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-white border-t border-slate-200/80 px-4 py-3 animate-modal-enter"
        >
          <div className="flex flex-col divide-y divide-slate-100">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={handleLinkClick}
                className="min-h-[44px] flex items-center text-base font-medium text-slate-800 hover:text-[#1B4332] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
