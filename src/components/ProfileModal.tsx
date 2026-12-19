import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Award, Camera, LogOut, MessageCircle, X } from 'lucide-react';
import { ILOCOS_SUR_MUNICIPALITIES } from '../data/seedData';
import { RsvpRecord, UserProfile } from '../types/advocacy';

interface ProfileModalProps {
  isOpen: boolean;
  user: UserProfile | null;
  rsvps: RsvpRecord[];
  onClose: () => void;
  onUpdateProfile: (
    patch: Partial<Pick<UserProfile, 'fullName' | 'bio' | 'municipality' | 'barangay' | 'avatarUrl'>>
  ) => void;
  onViewBadge: (rsvp: RsvpRecord) => void;
  onOpenEventChat: (eventId: string) => void;
  onSignOut: () => void;
  onNotify: (msg: string) => void;
}

export function ProfileModal({
  isOpen,
  user,
  rsvps,
  onClose,
  onUpdateProfile,
  onViewBadge,
  onOpenEventChat,
  onSignOut,
  onNotify,
}: ProfileModalProps) {
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [municipality, setMunicipality] = useState('Vigan City');
  const [barangay, setBarangay] = useState('');

  useEffect(() => {
    if (user && isOpen) {
      setFullName(user.fullName);
      setBio(user.bio);
      setMunicipality(user.municipality || 'Vigan City');
      setBarangay(user.barangay || '');
    }
  }, [user, isOpen]);

  if (!isOpen || !user) return null;

  const myRsvps = rsvps.filter(
    (r) => r.userId === user.id || r.contact.toLowerCase() === user.email.toLowerCase()
  );

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select an image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      onNotify('Please choose an image smaller than 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateProfile({ avatarUrl: reader.result });
        onNotify('Profile photo updated.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    onUpdateProfile({
      fullName: fullName.trim(),
      bio: bio.trim(),
      municipality,
      barangay: barangay.trim(),
    });
    onNotify('Volunteer profile saved.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div>
            <h3 id="profile-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332]">
              Volunteer Profile
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 capitalize">
              Role: {user.role === 'admin' ? 'Super Admin' : user.role} · {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Avatar + Personal Impact Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="relative self-start">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  className="w-20 h-20 rounded-2xl object-cover border border-slate-200"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-[#1B4332] text-[#D8F3DC] font-display text-2xl font-semibold flex items-center justify-center">
                  {(user.fullName || 'V').slice(0, 1).toUpperCase()}
                </div>
              )}
              <label className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-lg bg-[#0F766E] hover:bg-[#0D5E58] text-white flex items-center justify-center cursor-pointer shadow-sm">
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                  aria-label="Upload profile photo"
                />
              </label>
            </div>

            <div className="flex-1 grid grid-cols-3 gap-3 bg-[#F8FAFC] border border-slate-200/80 rounded-2xl p-4">
              <div>
                <p className="text-[11px] text-slate-500">Drives</p>
                <p className="font-display text-xl font-semibold text-[#1B4332] tabular-nums">
                  {myRsvps.length}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Trash Est.</p>
                <p className="font-display text-xl font-semibold text-[#0F766E] tabular-nums">
                  {user.totalTrashKg} kg
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Seedlings</p>
                <p className="font-display text-xl font-semibold text-[#1B4332] tabular-nums">
                  {user.totalSeedlingsPlanted}
                </p>
              </div>
            </div>
          </div>

          {/* Editable Profile Form */}
          <form onSubmit={handleSave} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Short Bio</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F766E] resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Municipality</label>
                <select
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0F766E]"
                >
                  {ILOCOS_SUR_MUNICIPALITIES.map((town) => (
                    <option key={town} value={town}>
                      {town}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Barangay</label>
                <input
                  type="text"
                  value={barangay}
                  onChange={(e) => setBarangay(e.target.value)}
                  placeholder="e.g., Brgy. Puro"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F766E]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[44px] px-3.5 rounded-xl text-sm font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 inline-flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>

              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold cursor-pointer"
              >
                Save Profile
              </button>
            </div>
          </form>

          {/* Joined Drives History */}
          <div className="pt-4 border-t border-slate-100">
            <h4 className="font-display text-lg font-semibold text-[#1B4332] mb-3">
              Joined Drives &amp; Badges ({myRsvps.length})
            </h4>
            {myRsvps.length === 0 ? (
              <p className="text-sm text-slate-500">
                RSVP to any upcoming drive to unlock your digital badge and community group chat here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {myRsvps.map((rsvp) => (
                  <div
                    key={rsvp.id}
                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1B4332]">{rsvp.eventTitle}</p>
                      <p className="text-xs text-slate-500">
                        {rsvp.eventDate} · {rsvp.badgeCode}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onViewBadge(rsvp);
                        }}
                        className="min-h-[38px] px-3 rounded-lg bg-[#D8F3DC] text-[#1B4332] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Badge</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenEventChat(rsvp.eventId);
                        }}
                        className="min-h-[38px] px-3 rounded-lg bg-[#0F766E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Chat</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
