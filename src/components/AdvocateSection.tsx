import { useEffect, useMemo, useState } from 'react';
import { Pencil } from 'lucide-react';
import { ASSETS, INITIAL_SITE_SETTINGS } from '../data/seedData';
import { isSafeImageSrc } from '../lib/supabase';
import { SiteSettings } from '../types/advocacy';
import { ImageWithFallback } from './ImageWithFallback';

interface AdvocateSectionProps {
  settings: SiteSettings;
  isAdmin?: boolean;
  onEditAbout?: () => void;
  onPartnerClick: () => void;
}

export function AdvocateSection({
  settings,
  isAdmin = false,
  onEditAbout,
  onPartnerClick,
}: AdvocateSectionProps) {
  const photos = useMemo(() => {
    const main = isSafeImageSrc(settings.advocateImageUrl)
      ? settings.advocateImageUrl
      : ASSETS.advocatePortrait;
    const extras = (settings.advocateGalleryUrls ?? []).filter(
      (url) => isSafeImageSrc(url) && url !== main
    );
    return [main, ...extras];
  }, [settings.advocateImageUrl, settings.advocateGalleryUrls]);

  const [activePhoto, setActivePhoto] = useState(photos[0]);

  useEffect(() => {
    setActivePhoto(photos[0]);
  }, [photos]);

  const pillars =
    Array.isArray(settings.aboutPillars) && settings.aboutPillars.length > 0
      ? settings.aboutPillars
      : INITIAL_SITE_SETTINGS.aboutPillars;

  return (
    <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="relative w-full aspect-[4/5] lg:aspect-auto lg:flex-1 lg:min-h-[460px] rounded-2xl overflow-hidden bg-[#1B4332]">
            <ImageWithFallback
              src={activePhoto}
              alt={`${settings.advocateName}, founder of ${settings.appName}`}
              fallbackLabel={settings.advocateName}
              className="w-full h-full object-cover object-top transition-opacity duration-300"
            />
          </div>

          {photos.length > 1 && (
            <div className="grid grid-cols-4 gap-2.5" aria-label="Advocate photo gallery">
              {photos.slice(0, 4).map((url, idx) => {
                const isSelected = activePhoto === url;
                return (
                  <button
                    key={`${url.slice(0, 48)}-${idx}`}
                    type="button"
                    onClick={() => setActivePhoto(url)}
                    aria-label={`View advocate photo ${idx + 1}`}
                    aria-pressed={isSelected}
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#1B4332] ring-2 ring-[#D8F3DC]'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <ImageWithFallback
                      src={url}
                      alt={`${settings.advocateName} gallery photo ${idx + 1}`}
                      className="w-full h-full object-cover object-top"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 flex flex-col justify-center">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <p className="text-xs sm:text-sm font-medium text-[#0F766E]">
              {settings.aboutEyebrow || 'About the Advocate'}
            </p>
            {isAdmin && onEditAbout && (
              <button
                type="button"
                onClick={onEditAbout}
                className="min-h-[34px] px-3 py-1 rounded-lg border border-[#1B4332]/20 bg-[#D8F3DC]/45 hover:bg-[#D8F3DC] text-[#1B4332] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit About Section</span>
              </button>
            )}
          </div>

          <h2
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1B4332] leading-tight"
            style={{ textWrap: 'balance' }}
          >
            {settings.aboutTitle || INITIAL_SITE_SETTINGS.aboutTitle}
          </h2>

          <p className="mt-5 text-base text-slate-700 leading-relaxed max-w-2xl">
            <strong className="font-semibold text-[#1B4332]">{settings.appName}</strong> · Led by{' '}
            <strong className="font-semibold text-slate-900">{settings.advocateName}</strong>
            {settings.advocateRole ? (
              <span className="text-slate-500"> ({settings.advocateRole})</span>
            ) : null}
            . {settings.aboutMission}
          </p>

          {(settings.aboutStory || settings.tagline) && (
            <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-2xl">
              {settings.aboutStory || INITIAL_SITE_SETTINGS.aboutStory}{' '}
              <em>{settings.tagline}</em>
            </p>
          )}

          <div className="mt-8 pt-8 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-6">
            {pillars.map((pillar, idx) => (
              <div key={`${pillar.number}-${idx}`}>
                <p className="font-display text-lg font-semibold text-[#1B4332]">
                  <span className="text-[#0F766E] mr-1.5 font-sans text-sm font-semibold tabular-nums">
                    {pillar.number || `0${idx + 1}.`}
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
