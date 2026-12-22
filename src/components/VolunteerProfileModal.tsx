import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Droplets,
  Leaf,
  MapPin,
  Maximize2,
  Shield,
  Sprout,
  Trees,
  Users,
  X,
} from 'lucide-react';
import { CommunityPost, PublicVolunteerProfile } from '../types/advocacy';
import { ImageWithFallback } from './ImageWithFallback';
import { LivingTreeCard, WaterableDriveItem } from './LivingTreeCard';

interface VolunteerProfileModalProps {
  isOpen: boolean;
  profile: PublicVolunteerProfile | null;
  isOwnProfile: boolean;
  posts: CommunityPost[];
  commentsCount: number;
  ecoBoostsReceived: number;
  treeWateringsCount: number;
  joinedDrivesCount: number;
  waterableDrives: WaterableDriveItem[];
  onWaterForDrive: (eventId: string) => Promise<{ ok: boolean; error?: string }>;
  onClose: () => void;
  onViewAllPosts: (authorId: string, authorName: string) => void;
  onNotify?: (msg: string) => void;
}

function formatMemberSince(iso?: string): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  try {
    return new Intl.DateTimeFormat('en-PH', {
      month: 'short',
      year: 'numeric',
    }).format(parsed);
  } catch {
    return null;
  }
}

function formatShortDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(parsed);
  } catch {
    return '';
  }
}

export function VolunteerProfileModal({
  isOpen,
  profile,
  isOwnProfile,
  posts,
  commentsCount,
  ecoBoostsReceived,
  treeWateringsCount,
  joinedDrivesCount,
  waterableDrives,
  onWaterForDrive,
  onClose,
  onViewAllPosts,
  onNotify,
}: VolunteerProfileModalProps) {
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setAvatarLightboxOpen(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (avatarLightboxOpen) {
          setAvatarLightboxOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, avatarLightboxOpen, onClose]);

  if (!isOpen || !profile) return null;

  const firstName = (profile.fullName || 'Volunteer').trim().split(/\s+/)[0] || 'Volunteer';
  const memberSince = formatMemberSince(profile.createdAt);
  const locationParts = [profile.barangay?.trim(), profile.municipality?.trim()].filter(Boolean);
  const locationLabel = locationParts.length > 0 ? locationParts.join(', ') : 'Ilocos Sur';
  const recentPosts = posts.slice(0, 3);
  const isAdmin = profile.role === 'admin';

  return (
    <>
      <div
        className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="volunteer-profile-title"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 animate-modal-enter"
        >
          {/* Forest → Coastal Teal Banner (lower z-index so floating avatar sits fully on top) */}
          <div className="relative z-0 h-28 bg-gradient-to-br from-[#1B4332] via-[#1B4332] to-[#0F766E] overflow-hidden">
            <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#D8F3DC]/10" />
            <div className="absolute left-6 bottom-2 w-20 h-20 rounded-full bg-white/5" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close volunteer profile"
              className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-black/25 hover:bg-black/40 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Avatar + Identity (z-10 guarantees zero clipping from header banner!) */}
          <div className="relative z-10 px-6 pb-6">
            <div className="-mt-12 flex items-end justify-between gap-4">
              {profile.avatarUrl ? (
                <button
                  type="button"
                  onClick={() => setAvatarLightboxOpen(true)}
                  aria-label={`View full profile photo of ${profile.fullName}`}
                  className="group relative rounded-2xl shrink-0 cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
                >
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    className="w-24 h-24 rounded-2xl object-cover object-top border-4 border-white shadow-lg bg-slate-100 block"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-lg bg-slate-950/65 text-white inline-flex items-center justify-center opacity-85 group-hover:opacity-100 group-hover:scale-110 transition"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </span>
                </button>
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-[#1B4332] text-[#D8F3DC] border-4 border-white shadow-lg text-3xl font-display font-semibold inline-flex items-center justify-center shrink-0">
                  {(profile.fullName || 'V').slice(0, 1).toUpperCase()}
                </div>
              )}

              <div className="pb-1 flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                {isAdmin ? (
                  <>
                    <Shield className="w-3.5 h-3.5" />
                    <span>Admin</span>
                  </>
                ) : (
                  <>
                    <Leaf className="w-3.5 h-3.5" />
                    <span>Volunteer · Organizer</span>
                  </>
                )}
              </div>
            </div>

            <div className="mt-3.5">
              <h2
                id="volunteer-profile-title"
                className="font-display text-2xl font-semibold tracking-tight text-[#1B4332]"
              >
                {profile.fullName || 'Eco-Volunteer'}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#0F766E]" />
                  {profile.groupName?.trim() || 'Individual Volunteer'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#0F766E]" />
                  {locationLabel}
                </span>
                {memberSince && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#0F766E]" />
                    Member since {memberSince}
                  </span>
                )}
              </div>
            </div>

            {/* Bio */}
            <p className="mt-3.5 text-sm text-slate-600 leading-relaxed">
              {profile.bio?.trim()
                ? profile.bio
                : `${firstName} is part of the Ugat ng Lakbay community helping keep Ilocos Sur cleaner, greener, and thriving.`}
            </p>

            {/* Compact 4-Stat Strip */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 px-3 py-2.5 text-center">
                <p className="text-lg font-bold text-[#1B4332] tabular-nums">{posts.length}</p>
                <p className="text-[11px] font-medium text-slate-500">Posts</p>
              </div>
              <div className="rounded-2xl bg-[#ECFDF3] border border-[#D8F3DC] px-3 py-2.5 text-center">
                <p className="text-lg font-bold text-[#1B4332] tabular-nums inline-flex items-center justify-center gap-1">
                  <Trees className="w-3.5 h-3.5 text-[#0F766E]" />
                  {ecoBoostsReceived}
                </p>
                <p className="text-[11px] font-medium text-[#1B4332]/75">Eco-Boosts</p>
              </div>
              <div className="rounded-2xl bg-[#F0FDFA] border border-[#CCFBF1] px-3 py-2.5 text-center">
                <p className="text-lg font-bold text-[#0F766E] tabular-nums">
                  {profile.totalTrashKg}
                  <span className="text-xs font-semibold ml-0.5">kg</span>
                </p>
                <p className="text-[11px] font-medium text-[#0F766E]/80">Trash</p>
              </div>
              <div className="rounded-2xl bg-[#ECFDF3] border border-[#D8F3DC] px-3 py-2.5 text-center">
                <p className="text-lg font-bold text-[#1B4332] tabular-nums inline-flex items-center justify-center gap-1">
                  <Sprout className="w-3.5 h-3.5 text-[#1B4332]" />
                  {profile.totalSeedlingsPlanted}
                </p>
                <p className="text-[11px] font-medium text-[#1B4332]/75">Seedlings</p>
              </div>
            </div>

            <p className="mt-2 text-[11px] text-slate-400 text-center">
              {commentsCount === 1
                ? '1 community comment shared'
                : `${commentsCount} community comments shared`}{' '}
              · {joinedDrivesCount === 1 ? '1 drive joined' : `${joinedDrivesCount} drives joined`}
            </p>

            {/* Living Tree Growth Challenge */}
            <div className="mt-5">
              <LivingTreeCard
                ownerFirstName={firstName}
                isOwnProfile={isOwnProfile}
                wateringsCount={treeWateringsCount}
                joinedDrivesCount={joinedDrivesCount}
                waterableDrives={waterableDrives}
                onWaterForDrive={onWaterForDrive}
                onNotify={onNotify}
                compact
              />
            </div>

            {/* Recent Posts Preview */}
            <div className="mt-5 pt-5 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recent Posts
                </h3>
                {posts.length > 0 && (
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    Showing {recentPosts.length} of {posts.length}
                  </span>
                )}
              </div>

              {recentPosts.length === 0 ? (
                <div className="rounded-2xl bg-[#F8FAFC] border border-dashed border-slate-200 px-4 py-6 text-center">
                  <Droplets className="w-6 h-6 text-[#0F766E]/50 mx-auto mb-1.5" />
                  <p className="text-xs text-slate-500">
                    {firstName} hasn&apos;t shared a community post yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {recentPosts.map((post) => (
                    <div
                      key={post.id}
                      className="flex items-start gap-3 rounded-2xl bg-[#F8FAFC] border border-slate-200/75 p-3"
                    >
                      {post.imageUrl && (
                        <ImageWithFallback
                          src={post.imageUrl}
                          alt={post.topic}
                          fallbackLabel={post.topic}
                          className="w-14 h-14 rounded-xl object-cover shrink-0 bg-slate-200"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-[#0F766E]">
                          {post.topic}
                          {post.createdAt && (
                            <span className="font-normal text-slate-400 ml-1.5">
                              · {formatShortDate(post.createdAt)}
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-700 line-clamp-2 leading-relaxed">
                          {post.body || 'Shared a photo from the field.'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              {posts.length > 0 && (
                <button
                  type="button"
                  onClick={() => onViewAllPosts(profile.id, profile.fullName)}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>See all posts by {firstName}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className={`${
                  posts.length > 0 ? 'sm:w-28' : 'w-full'
                } min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer`}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Size Profile Picture Lightbox */}
      {avatarLightboxOpen && profile.avatarUrl && (
        <AvatarLightbox
          src={profile.avatarUrl}
          alt={profile.fullName}
          onClose={() => setAvatarLightboxOpen(false)}
        />
      )}
    </>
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

function AvatarLightbox({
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
      className="fixed inset-0 z-[80] bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-4 overflow-auto animate-modal-enter select-none"
      style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
      role="dialog"
      aria-modal="true"
      aria-label="Profile picture preview"
      onContextMenu={(e) => e.preventDefault()}
      onClick={onClose}
    >
      <button
        type="button"
        aria-label="Close full profile picture"
        onClick={onClose}
        className="fixed top-4 right-4 z-30 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>
      <div
        onClick={(e) => {
          e.stopPropagation();
          setZoomed((prev) => !prev);
        }}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className={`relative rounded-3xl overflow-hidden shadow-2xl border border-white/10 transition-transform duration-300 ${
          zoomed
            ? 'w-[min(90vw,520px)] h-[min(80vh,520px)] scale-150 cursor-zoom-out'
            : 'w-[min(86vw,500px)] h-[min(78vh,500px)] cursor-zoom-in'
        }`}
      >
        <img
          src={highResSrc}
          alt={alt}
          draggable={false}
          className="w-full h-full object-contain pointer-events-none select-none"
        />
        <span aria-hidden="true" className="absolute inset-0 z-10 bg-transparent" />
      </div>
    </div>
  );
}
