import { Mail, Sprout } from 'lucide-react';
import { isSafeHttpUrl } from '../lib/supabase';
import { SiteSettings } from '../types/advocacy';

interface FooterProps {
  settings: SiteSettings;
  onPartnerClick: () => void;
  onOpenPresentation?: () => void;
  onOpenPartnerDeck?: () => void;
  onOpenPrivacy?: () => void;
}

export function Footer({
  settings,
  onPartnerClick,
  onOpenPresentation,
  onOpenPartnerDeck,
  onOpenPrivacy,
}: FooterProps) {
  const safeFacebook = isSafeHttpUrl(settings.facebookUrl)
    ? settings.facebookUrl
    : 'https://facebook.com';
  const safeInstagram = isSafeHttpUrl(settings.instagramUrl)
    ? settings.instagramUrl
    : 'https://instagram.com';
  const safeTiktok = isSafeHttpUrl(settings.tiktokUrl)
    ? settings.tiktokUrl
    : 'https://tiktok.com';

  return (
    <footer className="bg-[#122E22] text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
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

        <div className="pt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-2">
            <div className="inline-flex items-center gap-2 font-display text-xl font-semibold text-white">
              <span className="w-8 h-8 rounded-lg bg-[#D8F3DC] text-[#122E22] inline-flex items-center justify-center shrink-0">
                <Sprout className="w-4 h-4" strokeWidth={2} />
              </span>
              <span>{settings.appName}</span>
            </div>
            <p className="mt-3 text-sm text-[#D8F3DC]/80 max-w-sm leading-relaxed">
              {settings.tagline} Grassroots coastal cleanups and tree/mangrove planting across Ilocos Sur, Philippines.
            </p>
            <a
              href={`mailto:${settings.contactEmail}`}
              className="mt-4 inline-flex items-center gap-2 text-sm text-white hover:text-[#D8F3DC] transition-colors"
            >
              <Mail className="w-4 h-4 text-[#D8F3DC]" />
              <span>{settings.contactEmail}</span>
            </a>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Explore</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li><a href="#impact" className="hover:text-white transition-colors">Live Impact</a></li>
              <li><a href="#events" className="hover:text-white transition-colors">Upcoming Drives</a></li>
              <li><a href="#map" className="hover:text-white transition-colors">Impact Map</a></li>
              <li><a href="#sites" className="hover:text-white transition-colors">Ilocos Sur Sites</a></li>
              <li><a href="#about" className="hover:text-white transition-colors">About the Advocate</a></li>
              {onOpenPresentation && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenPresentation}
                    className="hover:text-white text-[#D8F3DC] font-medium transition-colors cursor-pointer"
                  >
                    Advocacy Overview
                  </button>
                </li>
              )}
              {onOpenPartnerDeck && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenPartnerDeck}
                    className="hover:text-white text-[#D8F3DC] font-medium transition-colors cursor-pointer"
                  >
                    Partner Pitch Deck
                  </button>
                </li>
              )}
              {onOpenPrivacy && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenPrivacy}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Privacy Policy (RA 10173)
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Connect</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li><a href={safeFacebook} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">Facebook</a></li>
              <li><a href={safeInstagram} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">Instagram</a></li>
              <li><a href={safeTiktok} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">TikTok</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 text-xs text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} {settings.footerText}</p>
          {onOpenPrivacy && (
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="text-left sm:text-right text-slate-300 hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
            >
              Data Privacy Notice (RA 10173)
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
