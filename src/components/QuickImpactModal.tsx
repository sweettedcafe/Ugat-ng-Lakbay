import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { QuickImpactInput } from '../hooks/useAdvocacyStore';
import { INDIVIDUAL_VOLUNTEER_LABEL } from '../types/advocacy';

interface QuickImpactModalProps {
  isOpen: boolean;
  availableGroups: string[];
  defaultGroupName?: string;
  coverageLabel?: string;
  onClose: () => void;
  onSave: (input: QuickImpactInput) => void;
}

export function QuickImpactModal({
  isOpen,
  availableGroups,
  defaultGroupName = '',
  coverageLabel = 'Ilocos Sur',
  onClose,
  onSave,
}: QuickImpactModalProps) {
  const [location, setLocation] = useState('');
  const [groupChoice, setGroupChoice] = useState(defaultGroupName);
  const [customGroup, setCustomGroup] = useState('');
  const [trashKg, setTrashKg] = useState('25');
  const [seedlings, setSeedlings] = useState('0');
  const [volunteers, setVolunteers] = useState('12');
  const [driveCompleted, setDriveCompleted] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setGroupChoice(defaultGroupName || '');
      setCustomGroup('');
    }
  }, [isOpen, defaultGroupName]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trashNum = Number(trashKg) || 0;
    const seedlingsNum = Number(seedlings) || 0;
    const volunteersNum = Number(volunteers) || 0;

    if (trashNum <= 0 && seedlingsNum <= 0 && volunteersNum <= 0 && !driveCompleted) {
      setError('Enter at least one impact count greater than zero.');
      return;
    }

    const resolvedGroup =
      groupChoice === '__custom__' ? customGroup.trim() : groupChoice.trim();

    onSave({
      location: location.trim() || `${coverageLabel} Community Drive`,
      trashKgAdded: trashNum,
      seedlingsAdded: seedlingsNum,
      volunteersAdded: volunteersNum,
      driveCompleted,
      note,
      groupName: resolvedGroup,
    });

    setLocation('');
    setGroupChoice(defaultGroupName || '');
    setCustomGroup('');
    setTrashKg('25');
    setSeedlings('0');
    setVolunteers('12');
    setDriveCompleted(false);
    setNote('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-log-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div>
            <h3 id="quick-log-title" className="font-display text-xl font-semibold text-[#1B4332]">
              Log Quick Impact
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Update live totals immediately after a field weigh-in or planting count.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="log-location" className="block text-sm font-medium text-slate-700 mb-1.5">
              Site or Barangay
            </label>
            <input
              id="log-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={
                coverageLabel === 'Ilocos Sur'
                  ? 'e.g., Brgy. Salomague Shore, Cabugao'
                  : `e.g., Brgy. Bia-o, ${coverageLabel}`
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
            />
          </div>

          <div>
            <label htmlFor="log-group" className="block text-sm font-medium text-slate-700 mb-1.5">
              Group / Organization
            </label>
            <select
              id="log-group"
              value={groupChoice}
              onChange={(e) => setGroupChoice(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
            >
              <option value="">{INDIVIDUAL_VOLUNTEER_LABEL}</option>
              {availableGroups.map((grp) => (
                <option key={grp} value={grp}>
                  {grp}
                </option>
              ))}
              <option value="__custom__">+ Add another group name</option>
            </select>
            {groupChoice === '__custom__' && (
              <input
                type="text"
                maxLength={120}
                value={customGroup}
                onChange={(e) => setCustomGroup(e.target.value)}
                placeholder="Type group or organization name"
                className="mt-2 w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
              />
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="log-trash" className="block text-xs sm:text-sm font-medium text-slate-700 mb-1.5">
                Trash (kg)
              </label>
              <input
                id="log-trash"
                type="number"
                min={0}
                value={trashKg}
                onChange={(e) => setTrashKg(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
              />
            </div>

            <div>
              <label htmlFor="log-seedlings" className="block text-xs sm:text-sm font-medium text-slate-700 mb-1.5">
                Seedlings
              </label>
              <input
                id="log-seedlings"
                type="number"
                min={0}
                value={seedlings}
                onChange={(e) => setSeedlings(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
              />
            </div>

            <div>
              <label htmlFor="log-volunteers" className="block text-xs sm:text-sm font-medium text-slate-700 mb-1.5">
                Volunteers
              </label>
              <input
                id="log-volunteers"
                type="number"
                min={0}
                value={volunteers}
                onChange={(e) => setVolunteers(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={driveCompleted}
              onChange={(e) => setDriveCompleted(e.target.checked)}
              className="w-4 h-4 accent-[#1B4332] rounded"
            />
            <span className="text-sm text-slate-800">Count this as a completed drive (+1 event)</span>
          </label>

          <div>
            <label htmlFor="log-note" className="block text-sm font-medium text-slate-700 mb-1.5">
              Field Note <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="log-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Plastics sorted and delivered to Barangay MRF."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 resize-none"
            />
          </div>

          <p className="text-xs text-slate-500">
            Stored locally in this browser for instant live demonstrations.
          </p>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Save to Counters
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
