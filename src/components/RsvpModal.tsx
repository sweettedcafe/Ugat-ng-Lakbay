import { FormEvent, useEffect, useState } from 'react';
import { Calendar, MapPin, X } from 'lucide-react';
import { ILOCOS_SUR_MUNICIPALITIES } from '../data/seedData';
import { RsvpInput } from '../hooks/useAdvocacyStore';
import { DriveEvent, RsvpRecord } from '../types/advocacy';
import { VolunteerBadge } from './VolunteerBadge';

interface RsvpModalProps {
  event: DriveEvent | null;
  existingBadge: RsvpRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmitRsvp: (input: RsvpInput) => RsvpRecord | null;
  onNotify: (message: string) => void;
}

export function RsvpModal({
  event,
  existingBadge,
  isOpen,
  onClose,
  onSubmitRsvp,
  onNotify,
}: RsvpModalProps) {
  const [fullName, setFullName] = useState('');
  const [contact, setContact] = useState('');
  const [barangay, setBarangay] = useState('Vigan City');
  const [groupSize, setGroupSize] = useState('1');
  const [error, setError] = useState('');
  const [issuedBadge, setIssuedBadge] = useState<RsvpRecord | null>(existingBadge);

  useEffect(() => {
    if (isOpen) {
      setIssuedBadge(existingBadge);
      setError('');
    }
  }, [isOpen, existingBadge, event?.id]);

  if (!isOpen || (!event && !issuedBadge)) return null;

  const spotsLeft = event ? Math.max(1, event.totalSpots - event.spotsTaken) : 1;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!event) return;

    if (fullName.trim().length < 2) {
      setError('Please enter your full name for the volunteer badge.');
      return;
    }

    const trimmedContact = contact.trim();
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedContact);
    const isValidPhone = /^[+]?[\d\s\-()]{7,18}$/.test(trimmedContact);

    if (!isValidEmail && !isValidPhone) {
      setError('Enter a valid email address or mobile number so we can send reminders.');
      return;
    }

    if (!barangay.trim()) {
      setError('Please select or enter your barangay / municipality.');
      return;
    }

    const parsedGroup = Math.max(1, Math.min(spotsLeft, Number(groupSize) || 1));

    const record = onSubmitRsvp({
      eventId: event.id,
      fullName: fullName.trim(),
      contact: trimmedContact,
      barangay: barangay.trim(),
      groupSize: parsedGroup,
    });

    if (record) {
      setIssuedBadge(record);
      setFullName('');
      setContact('');
      setGroupSize('1');
      setError('');
      onNotify(`RSVP confirmed for ${record.eventTitle}!`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rsvp-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-slate-100">
          <div>
            <h3 id="rsvp-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332]">
              {issuedBadge ? 'You’re registered!' : 'One-Tap Volunteer RSVP'}
            </h3>
            {event && !issuedBadge && (
              <p className="mt-1 text-xs sm:text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-medium text-[#0F766E]">{event.title}</span>
                <span aria-hidden="true">·</span>
                <span>{event.dateLabel}</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {issuedBadge ? (
            <div className="space-y-5">
              <VolunteerBadge rsvp={issuedBadge} onNotify={onNotify} />

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-6 py-2 rounded-xl text-sm font-medium text-slate-600 hover:text-[#1B4332] hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Done &amp; Return to Site
                </button>
              </div>
            </div>
          ) : (
            event && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="rounded-xl bg-[#ECFDF3] border border-[#D8F3DC] px-4 py-3 text-xs sm:text-sm text-[#1B4332] space-y-1">
                  <p className="flex items-center gap-2 font-medium">
                    <Calendar className="w-4 h-4 text-[#0F766E] shrink-0" />
                    <span>{event.dateLabel} · {event.timeLabel}</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                    <span>Assembly: {event.assemblyPoint}</span>
                  </p>
                </div>

                {error && (
                  <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                    {error}
                  </p>
                )}

                <div>
                  <label htmlFor="rsvp-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Full Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="rsvp-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Juan Dela Cruz"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
                  />
                </div>

                <div>
                  <label htmlFor="rsvp-contact" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Email or Mobile Number <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="rsvp-contact"
                    type="text"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="0917 123 4567 or you@email.com"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="rsvp-barangay" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Barangay / Municipality <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="rsvp-barangay"
                      list="ilocos-municipalities"
                      type="text"
                      required
                      value={barangay}
                      onChange={(e) => setBarangay(e.target.value)}
                      placeholder="e.g., Brgy. Puro, Caoayan"
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
                    />
                    <datalist id="ilocos-municipalities">
                      {ILOCOS_SUR_MUNICIPALITIES.map((town) => (
                        <option key={town} value={town} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label htmlFor="rsvp-group" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Group Size
                    </label>
                    <input
                      id="rsvp-group"
                      type="number"
                      min={1}
                      max={Math.min(10, spotsLeft)}
                      value={groupSize}
                      onChange={(e) => setGroupSize(e.target.value)}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
                    />
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  Suggested items to bring: {event.bringItems}.
                </p>

                <button
                  type="submit"
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm sm:text-base font-semibold transition-colors cursor-pointer active:scale-[0.99]"
                >
                  Confirm RSVP &amp; Generate Badge
                </button>
              </form>
            )
          )}
        </div>
      </div>
    </div>
  );
}
