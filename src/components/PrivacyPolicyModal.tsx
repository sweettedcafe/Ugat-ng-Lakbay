import { ShieldCheck, Lock, FileText, Trash2, Mail, X, ExternalLink } from 'lucide-react';
import { SiteSettings } from '../types/advocacy';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  settings: SiteSettings;
  onClose: () => void;
}

export function PrivacyPolicyModal({ isOpen, settings, onClose }: PrivacyPolicyModalProps) {
  if (!isOpen) return null;

  const appName = settings.appName || 'Ugat ng Lakbay';
  const contactEmail = settings.contactEmail || 'hello@ugatnglakbay.ph';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-policy-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#122E22] to-[#0F766E] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/15 inline-flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#D8F3DC]" />
            </span>
            <div className="min-w-0">
              <h2 id="privacy-policy-title" className="font-display text-lg sm:text-xl font-semibold truncate">
                Privacy Policy &amp; Data Privacy Notice
              </h2>
              <p className="text-xs text-[#D8F3DC]/90 truncate">
                Republic Act No. 10173 · Philippine Data Privacy Act of 2012
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy policy"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Legal Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm text-slate-700 leading-relaxed">
          <p className="text-xs text-slate-500">
            Effective Date: December 2026 · Personal Information Controller: {appName} Advocacy Team, Ilocos Sur, Philippines
          </p>

          <section className="space-y-2">
            <h3 className="font-display text-base font-semibold text-[#1B4332]">
              1. Our Commitment (Transparency, Legitimate Purpose &amp; Proportionality)
            </h3>
            <p>
              {appName} respects and protects your personal data in accordance with the{' '}
              <strong>Philippine Data Privacy Act of 2012 (Republic Act No. 10173)</strong> and its
              Implementing Rules and Regulations. We collect only the minimum information needed to
              coordinate environmental cleanup and tree-planting drives across Ilocos Sur.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-base font-semibold text-[#1B4332]">
              2. Personal Information We Collect
            </h3>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Account Profile (Google Sign-In):</strong> Your name, email address (kept private
                and never shown on public profiles), and profile photo, plus optional municipality,
                barangay, and short bio.
              </li>
              <li>
                <strong>Drive RSVPs:</strong> Full name, contact email or mobile number, barangay, and
                group size strictly for attendance coordination, safety, and issuing your volunteer badge.
              </li>
              <li>
                <strong>Community &amp; Group Chat Content:</strong> Posts, photos, comments, reactions,
                and messages you choose to share. Group chats are strictly restricted to members of that
                specific drive.
              </li>
              <li>
                <strong>Partnership Inquiries:</strong> Organization name, contact person, contact
                details, and collaboration message, accessible only to authorized administrators.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-base font-semibold text-[#1B4332] flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-[#0F766E]" />
              <span>3. Security &amp; Photo Protection Measures</span>
            </h3>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>All connections are encrypted over HTTPS/TLS with strict Row-Level Security (RLS).</li>
              <li>
                Public volunteer directories never expose private email addresses or phone numbers.
              </li>
              <li>
                Only you can read your private RSVP contact details (alongside the drive organizer and
                authorized admins) and only you can delete your own group chat messages or comments.
              </li>
              <li>
                Community photos and avatars include download-deterrent protections (right-click,
                drag, and mobile long-press save disabled with subtle watermarks). Note: no web browser
                can technically block operating-system screenshots.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-base font-semibold text-[#1B4332] flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#0F766E]" />
              <span>4. Your Rights Under RA 10173 (Data Subject Rights)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {[
                { title: 'Right to Be Informed', desc: 'Know why and how your data is collected and processed.' },
                { title: 'Right to Access', desc: 'Download a copy of your account data anytime from your Profile.' },
                { title: 'Right to Rectification', desc: 'Edit or correct your name, location, and bio in your Profile.' },
                { title: 'Right to Erasure / Blocking', desc: 'Delete your messages, comments, posts, or request full account deletion.' },
                { title: 'Right to Object', desc: 'Withdraw consent or opt out of optional data sharing at any time.' },
                { title: 'Right to Data Portability', desc: 'Export your personal records in structured JSON format.' },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3"
                >
                  <p className="font-semibold text-[#1B4332]">{item.title}</p>
                  <p className="text-slate-600 mt-0.5">{item.desc}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-600 pt-1">
              You also have the right to damages and the right to file a complaint with the{' '}
              <a
                href="https://privacy.gov.ph"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0F766E] font-semibold hover:underline inline-flex items-center gap-0.5"
              >
                National Privacy Commission (privacy.gov.ph)
                <ExternalLink className="w-3 h-3" />
              </a>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-base font-semibold text-[#1B4332] flex items-center gap-1.5">
              <Trash2 className="w-4 h-4 text-[#0F766E]" />
              <span>5. Retention &amp; Local Storage</span>
            </h3>
            <p>
              We retain account, RSVP, and community records only while your account stays active or as
              needed for documented environmental impact records. Deleting your account removes your
              profile, private contact details, and personal messages. The app stores minimal browser
              session data solely to keep you signed in and support offline viewing of public drive info.
              We <strong>never sell or rent</strong> your personal information to third parties.
            </p>
          </section>

          <section className="rounded-2xl bg-[#ECFDF3] border border-[#D8F3DC] p-4 flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm">
              <p className="font-semibold text-[#1B4332]">Data Protection Contact</p>
              <p className="text-slate-700 mt-0.5">
                For privacy inquiries, data correction, or deletion requests, email{' '}
                <a
                  href={`mailto:${contactEmail}?subject=Data%20Privacy%20Request`}
                  className="font-semibold text-[#0F766E] hover:underline"
                >
                  {contactEmail}
                </a>
                .
              </p>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
