import { ExternalLink, Handshake, Pencil, Plus } from 'lucide-react';
import { isSafeHttpUrl, isSafeImageSrc } from '../lib/supabase';
import { PartnerCollaborator } from '../types/advocacy';
import { ImageWithFallback } from './ImageWithFallback';

interface PartnersSectionProps {
  partners: PartnerCollaborator[];
  coverageLabel?: string;
  isAdmin?: boolean;
  onManagePartners?: () => void;
  onPartnerClick: () => void;
}

export function PartnersSection({
  partners,
  coverageLabel = 'Ilocos Sur',
  isAdmin = false,
  onManagePartners,
  onPartnerClick,
}: PartnersSectionProps) {
  const validPartners = partners.filter((p) => p.name.trim() && isSafeImageSrc(p.logoUrl));

  return (
    <section
      id="partners"
      className="bg-white border-y border-slate-200/80 py-16 sm:py-20"
      aria-labelledby="partners-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-2">
              Partnership &amp; Collaborators
            </p>
            <h2
              id="partners-heading"
              className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1B4332] leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Organizations walking with us
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Barangay councils, schools, youth organizations, NGOs, and sponsors standing behind every cleanup and planting across {coverageLabel}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isAdmin && onManagePartners && (
              <button
                type="button"
                onClick={onManagePartners}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#1B4332]/20 bg-[#ECFDF3] hover:bg-[#D8F3DC] text-[#1B4332] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-4 h-4 text-[#0F766E]" />
                <span>Manage Partners</span>
              </button>
            )}
            <button
              type="button"
              onClick={onPartnerClick}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Handshake className="w-4 h-4 text-[#D8F3DC]" />
              <span>Partner With Us</span>
            </button>
          </div>
        </div>

        {validPartners.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] px-6 py-10 sm:py-12 text-center space-y-4">
            <span className="w-12 h-12 rounded-2xl bg-[#ECFDF3] text-[#0F766E] inline-flex items-center justify-center mx-auto">
              <Handshake className="w-6 h-6" />
            </span>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="font-display text-xl font-semibold text-[#1B4332]">
                Build our {coverageLabel} partner wall
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {isAdmin
                  ? 'Upload official logos for barangay councils, schools, sponsors, and community collaborators to feature them here.'
                  : 'We welcome barangays, schools, SK youth councils, NGOs, and corporate sponsors to collaborate with us for free.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {isAdmin && onManagePartners && (
                <button
                  type="button"
                  onClick={onManagePartners}
                  className="min-h-[44px] px-5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Partner Logo</span>
                </button>
              )}
              <button
                type="button"
                onClick={onPartnerClick}
                className="min-h-[44px] px-5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Handshake className="w-4 h-4 text-[#0F766E]" />
                <span>Send Partnership Inquiry</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {validPartners.map((partner) => {
              const hasWebsite = Boolean(
                partner.websiteUrl && isSafeHttpUrl(partner.websiteUrl)
              );

              const cardContent = (
                <>
                  <div className="w-full aspect-[16/10] rounded-xl bg-[#F8FAFC] border border-slate-100 p-4 flex items-center justify-center overflow-hidden">
                    <ImageWithFallback
                      src={partner.logoUrl}
                      alt={`${partner.name} official logo`}
                      fallbackLabel={partner.name}
                      className="max-w-full max-h-full w-auto h-auto object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="pt-3.5 space-y-1 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base sm:text-lg font-semibold text-[#1B4332] leading-snug">
                        {partner.name}
                      </h3>
                      {hasWebsite && (
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0F766E] shrink-0 mt-1 transition-colors" />
                      )}
                    </div>
                    <p className="text-xs font-medium text-[#0F766E]">{partner.category}</p>
                    {partner.description && (
                      <p className="text-xs text-slate-600 leading-relaxed pt-1 line-clamp-2">
                        {partner.description}
                      </p>
                    )}
                  </div>
                </>
              );

              if (hasWebsite) {
                return (
                  <a
                    key={partner.id}
                    href={partner.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit ${partner.name}`}
                    className="group rounded-2xl border border-slate-200/90 bg-white hover:border-[#0F766E]/45 hover:shadow-sm p-4 flex flex-col transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
                  >
                    {cardContent}
                  </a>
                );
              }

              return (
                <div
                  key={partner.id}
                  className="group rounded-2xl border border-slate-200/90 bg-white p-4 flex flex-col"
                >
                  {cardContent}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
