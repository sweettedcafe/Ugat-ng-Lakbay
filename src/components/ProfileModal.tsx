import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Award, Camera, LogOut, Maximize2, MessageCircle, X } from 'lucide-react';
import { ILOCOS_SUR_MUNICIPALITIES } from '../data/seedData';
import { RsvpRecord, UserProfile } from '../types/advocacy';
import { LivingTreeCard, WaterableDriveItem } from './LivingTreeCard';

interface ProfileModalProps {
  isOpen: boolean;
  user: UserProfile | null;
  rsvps: RsvpRecord[];
  treeWateringsCount: number;
  joinedDrivesCount: number;
  waterableDrives: WaterableDriveItem[];
  onWaterForDrive: (eventId: string) => Promise<{ ok: boolean; error?: string }>;
  onClose: () => void;
  onUpdateProfile: (
    patch: Partial<Pick<UserProfile, 'fullName' | 'bio' | 'municipality' | 'barangay' | 'avatarUrl'>>
  ) => Promise<void>;
  onUploadAvatar: (bucket: 'avatars', folder: string, file: File) => Promise<string>;
  onViewBadge: (rsvp: RsvpRecord) => void;
  onOpenEventChat: (eventId: string) => void;
  onSignOut: () => void;
  onNotify: (msg: string) => void;
}

export function ProfileModal({
  isOpen,
  user,
  rsvps,
  treeWateringsCount,
  joinedDrivesCount,
  waterableDrives,
  onWaterForDrive,
  onClose,
  onUpdateProfile,
  onUploadAvatar,
  onViewBadge,
  onOpenEventChat,
  onSignOut,
  onNotify,
}: ProfileModalProps) {
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [municipality, setMunicipality] = useState('Vigan City');
  const [barangay, setBarangay] = useState('');
  const [uploading, setUploading] = useState(false);
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);

  useEffect(() => {
    if (user && isOpen) {
      setFullName(user.fullName);
      setBio(user.bio);
      setMunicipality(user.municipality || 'Vigan City');
      setBarangay(user.barangay || '');
    }
    if (!isOpen) setAvatarLightboxOpen(false);
  }, [user, isOpen]);

  useEffect(() => {
    if (!isOpen || !avatarLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAvatarLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, avatarLightboxOpen]);

  if (!isOpen || !user) return null;

  const myRsvps = rsvps.filter((r) => r.userId === user.id);

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const url = await onUploadAvatar('avatars', user.id, file);
      await onUpdateProfile({ avatarUrl: url });
      onNotify('Profile photo uploaded.');
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    await onUpdateProfile({
      fullName: fullName.trim(),
      bio: bio.trim(),
      municipality,
      barangay: barangay.trim(),
    });
    onNotify('Profile updated.');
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
              My Account
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {user.role === 'admin' ? 'Admin' : 'Volunteer / Organizer'} · {user.email}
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
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="relative self-start">
              {user.avatarUrl ? (
                <button
                  type="button"
                  onClick={() => setAvatarLightboxOpen(true)}
                  aria-label="View full profile photo"
                  className="group relative rounded-2xl block cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
                >
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="w-20 h-20 rounded-2xl object-cover object-top border border-slate-200 block"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1 w-5 h-5 rounded-md bg-slate-950/60 text-white inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                  >
                    <Maximize2 className="w-3 h-3" />
                  </span>
                </button>
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-[#1B4332] text-[#D8F3DC] font-display text-2xl font-semibold flex items-center justify-center">
                  {(user.fullName || 'U').slice(0, 1).toUpperCase()}
                </div>
              )}
              <label className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-lg bg-[#0F766E] hover:bg-[#0D5E58] text-white flex items-center justify-center cursor-pointer shadow-sm">
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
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

          {/* My Living Tree */}
          <LivingTreeCard
            ownerFirstName={(user.fullName || 'My').trim().split(/\s+/)[0] || 'My'}
            isOwnProfile
            wateringsCount={treeWateringsCount}
            joinedDrivesCount={joinedDrivesCount}
            waterableDrives={waterableDrives}
            onWaterForDrive={onWaterForDrive}
            onNotify={onNotify}
            compact
          />

          <form onSubmit={handleSave} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Short Bio</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Municipality</label>
                <select
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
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
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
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

          <div className="pt-4 border-t border-slate-100">
            <h4 className="font-display text-lg font-semibold text-[#1B4332] mb-3">
              Joined Drives &amp; Badges ({myRsvps.length})
            </h4>
            {myRsvps.length === 0 ? (
              <p className="text-sm text-slate-500">
                RSVP to any drive to unlock its digital badge and real-time group chat.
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

      {/* Full-Size Avatar Lightbox */}
      {avatarLightboxOpen && user.avatarUrl && (
        <SelfAvatarLightbox
          src={user.avatarUrl}
          alt={user.fullName}
          onClose={() => setAvatarLightboxOpen(false)}
        />
      )}
    </div>
  );
}

function getHighResAvatarUrl(url: string): string {
  if (/googleusercontent\.com/i.test(url)) {
    if (/=s\d+(-c)?/i.test(url)) {
      return url.replace(/=s\d+(-c)?/i, '=s800-c');
    }
    if (!url.includes('=')) {
      return `${url}=s800-c`;
    }
  }
  return url;
}

function SelfAvatarLightbox({
  src,
  alt,
  onClose,
}: {
  src: string;
  alt: string;
  onClose: () => void;
}) {
  const [zoomed, setZoomed] = useState(false);
  const highResSrc = getHighResAvatarUrl(src);

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-4 overflow-auto animate-modal-enter"
      role="dialog"
      aria-modal="true"
      aria-label="Profile picture preview"
      onClick={onClose}
    >
      <button
        type="button"
        aria-label="Close full profile picture"
        onClick={onClose}
        className="fixed top-4 right-4 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>
      <img
        src={highResSrc}
        alt={alt}
        onClick={(e) => {
          e.stopPropagation();
          setZoomed((prev) => !prev);
        }}
        className={`rounded-3xl object-contain shadow-2xl border border-white/10 transition-transform duration-300 ${
          zoomed
            ? 'w-[min(90vw,520px)] h-[min(80vh,520px)] scale-150 cursor-zoom-out'
            : 'w-[min(86vw,500px)] h-[min(78vh,500px)] cursor-zoom-in'
        }`}
      />
    </div>
  );
}
