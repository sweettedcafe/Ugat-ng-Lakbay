import { FormEvent, useState } from 'react';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { PartnerInput, PartnerSubmitResult } from '../hooks/useAdvocacyStore';
import { PartnerInquiry } from '../types/advocacy';

interface PartnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: PartnerInput) => Promise<PartnerSubmitResult>;
  onOpenPrivacy?: () => void;
  onOpenPartnerDeck?: () => void;
  onNotify: (message: string) => void;
}

const PARTNER_TYPES: PartnerInquiry['partnerType'][] = [
  'Barangay Council',
  'Youth / School Group',
  'Corporate Sponsor',
  'Environmental NGO',
];

export function PartnerModal({
  isOpen,
  onClose,
  onSubmit,
  onOpenPrivacy,
  onOpenPartnerDeck,
  onNotify,
}: PartnerModalProps) {
  const [organization, setOrganization] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [partnerType, setPartnerType] = useState<PartnerInquiry['partnerType']>('Barangay Council');
  const [message, setMessage] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<PartnerSubmitResult | null>(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleClose = () => {
    if (submitting) return;
    setResult(null);
    setError('');
    setConsentAccepted(false);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!organization.trim() || !contactName.trim() || !contactInfo.trim()) {
      setError('Please complete organization, contact name, and email or phone.');
      return;
    }

    if (!consentAccepted) {
      setError('Please agree to the Data Privacy notice before sending your inquiry.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const saved = await onSubmit({
        organization,
        contactName,
        contactInfo,
        partnerType,
        message,
      });

      setOrganization('');
      setContactName('');
      setContactInfo('');
      setMessage('');
      setConsentAccepted(false);
      setResult(saved);
      onNotify(
        saved.emailSent
          ? 'Partnership inquiry saved and admins notified by email!'
          : 'Partnership inquiry saved! Admins will see it right away.'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save your inquiry right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="partner-modal-title"
      onClick={handleClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div>
            <h3 id="partner-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332]">
              Host or Sponsor a Drive
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              For barangays, youth groups, schools, and local sponsors in Ilocos Sur — 100% free.
            </p>
            {onOpenPartnerDeck && (
              <button
                type="button"
                onClick={onOpenPartnerDeck}
                className="mt-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#1B4332] underline underline-offset-2 cursor-pointer"
              >
                View Partner Pitch Slides
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {result ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#D8F3DC] text-[#1B4332] inline-flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-display text-2xl font-semibold text-[#1B4332]">
                Thank you for partnering!
              </h4>
              <p className="text-sm text-slate-600 max-w-sm mx-auto leading-relaxed">
                {result.emailSent
                  ? 'Your inquiry has been saved and an email alert was sent to our admin team.'
                  : 'Your inquiry has been saved to our Admin Inbox. Our coordination team will contact you to plan site surveys, seedling supply, or volunteer logistics.'}
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold cursor-pointer"
              >
                Close Window
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                  {error}
                </p>
              )}

              <div>
                <label htmlFor="partner-type" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Organization Type
                </label>
                <select
                  id="partner-type"
                  value={partnerType}
                  onChange={(e) => setPartnerType(e.target.value as PartnerInquiry['partnerType'])}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
                >
                  {PARTNER_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="partner-org" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Barangay, School, or Organization <span className="text-red-600">*</span>
                </label>
                <input
                  id="partner-org"
                  type="text"
                  required
                  maxLength={160}
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="e.g., SK Council of Brgy. Salomague"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="partner-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Contact Person <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="partner-name"
                    type="text"
                    required
                    maxLength={120}
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Full name"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
                  />
                </div>
                <div>
                  <label htmlFor="partner-info" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Email or Phone <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="partner-info"
                    type="text"
                    required
                    maxLength={160}
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder="0917... or email"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="partner-msg" className="block text-sm font-medium text-slate-700 mb-1.5">
                  How would you like to collaborate?
                </label>
                <textarea
                  id="partner-msg"
                  rows={3}
                  maxLength={2000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share proposed site, preferred month, or seedling/sack sponsorship details..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 resize-none"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 px-3.5 py-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#1B4332] focus:ring-[#0F766E] shrink-0"
                />
                <span className="text-xs text-slate-600 leading-relaxed">
                  I consent to Ugat ng Lakbay processing our organization and contact details solely to respond to this partnership inquiry, under the Philippine Data Privacy Act (RA 10173).{' '}
                  {onOpenPrivacy && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenPrivacy();
                      }}
                      className="font-semibold text-[#0F766E] underline hover:text-[#1B4332] cursor-pointer"
                    >
                      Read Privacy Policy
                    </button>
                  )}
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting || !consentAccepted}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#1B4332] hover:bg-[#122E22] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Saving & Notifying Admins...' : 'Send Partnership Inquiry'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
