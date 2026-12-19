import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Link2, RotateCcw, Share2, X } from 'lucide-react';
import { DriveEvent } from '../types/advocacy';
import { ImageWithFallback } from './ImageWithFallback';

interface ShareDriveModalProps {
  event: DriveEvent | null;
  appName: string;
  tagline: string;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

function buildDefaultCaption(event: DriveEvent, appName: string, tagline: string, shareUrl: string): string {
  const hashtagCategory =
    event.category === 'Coastal Cleanup'
      ? '#CoastalCleanup #CleanShores'
      : '#TreePlanting #MangroveRestoration';

  const statusLine = event.isCompleted
    ? `We completed ${event.title} in ${event.municipality}!`
    : `Join us for ${event.title} in ${event.municipality}!`;

  const impactLine = event.isCompleted
    ? `Impact: ${event.trashCollectedKg ?? 0} kg trash collected · ${event.seedlingsPlanted ?? 0} seedlings planted.`
    : `Assembly: ${event.assemblyPoint || event.location}\nWhat to bring: ${event.bringItems || 'Reusable water bottle, sun hat, and sturdy footwear'}`;

  return [
    `${statusLine}`,
    ``,
    `Category: ${event.category}`,
    `Date: ${event.dateLabel}`,
    `Time: ${event.timeLabel}`,
    `Location: ${event.location}, ${event.municipality}, Ilocos Sur`,
    impactLine,
    ``,
    `${tagline}`,
    `Reserve a slot & join our group chat: ${shareUrl}`,
    ``,
    `#${appName.replace(/\s+/g, '')} #IlocosSur ${hashtagCategory}`,
  ].join('\n');
}

export function ShareDriveModal({
  event,
  appName,
  tagline,
  onClose,
  onNotify,
}: ShareDriveModalProps) {
  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://ugatnglakbay.ph/#events';
    return `${window.location.origin}/#events`;
  }, []);

  const defaultCaption = useMemo(
    () => (event ? buildDefaultCaption(event, appName, tagline, shareUrl) : ''),
    [event, appName, tagline, shareUrl]
  );

  const [caption, setCaption] = useState(defaultCaption);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setCaption(defaultCaption);
    setCopiedCaption(false);
    setCopiedLink(false);
  }, [defaultCaption]);

  if (!event) return null;

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copyCaption = async (toastMessage?: string) => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopiedCaption(true);
      window.setTimeout(() => setCopiedCaption(false), 2200);
      if (toastMessage) onNotify(toastMessage);
    } catch {
      if (toastMessage) onNotify('Ready to share — select and copy the caption text.');
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
      onNotify('Drive link copied!');
    } catch {
      onNotify('Could not copy link automatically.');
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: `${event.title} — ${appName}`,
        text: caption,
        url: shareUrl,
      });
    } catch {
      // User cancelled share sheet
    }
  };

  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl
  )}&quote=${encodeURIComponent(caption)}`;
  const instagramHref = 'https://www.instagram.com/';
  const tiktokHref = 'https://www.tiktok.com/upload';
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    caption.slice(0, 260)
  )}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(caption)}`;

  return (
    <div
      className="fixed inset-0 z-[55] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-drive-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#D8F3DC] text-[#1B4332] inline-flex items-center justify-center shrink-0">
              <Share2 className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h3
                id="share-drive-title"
                className="font-display text-xl font-semibold text-[#1B4332] truncate"
              >
                Share Drive
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {event.title} · {event.municipality}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Drive Preview Card */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200">
            <div className="w-16 h-16 rounded-lg overflow-hidden bg-slate-200 shrink-0">
              <ImageWithFallback
                src={event.afterImageUrl || event.imageUrl}
                alt={event.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-[#0F766E]">{event.category}</p>
              <p className="text-sm font-semibold text-[#1B4332] truncate">{event.title}</p>
              <p className="text-xs text-slate-500 truncate">
                {event.dateLabel} · {event.location}
              </p>
            </div>
          </div>

          {/* Editable Auto-Generated Caption */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="share-caption-box"
                className="text-xs font-semibold text-slate-700"
              >
                Auto-Generated Caption (editable)
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCaption(defaultCaption)}
                  className="px-2 py-1 rounded-md text-[11px] font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => copyCaption('Caption copied!')}
                  className="px-2.5 py-1 rounded-md bg-[#ECFDF3] border border-[#D8F3DC] text-[#1B4332] text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#D8F3DC] cursor-pointer"
                >
                  {copiedCaption ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedCaption ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
            <textarea
              id="share-caption-box"
              rows={6}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm leading-relaxed focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 resize-y"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">
              Choosing any social platform automatically copies your caption so you can paste it right into your new post.
            </p>
          </div>

          {/* Social Platform Choices */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-700">Choose where to share</p>
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={facebookHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => copyCaption('Caption copied! Opening Facebook — paste it into your post.')}
                className="min-h-[46px] px-4 rounded-xl bg-[#1877F2] hover:bg-[#1465CE] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M22 12.06C22 6.504 17.523 2 12 2S2 6.504 2 12.06c0 5.022 3.657 9.184 8.438 9.94v-7.03H7.898v-2.91h2.54V9.845c0-2.522 1.492-3.915 3.777-3.915 1.094 0 2.238.197 2.238.197v2.476h-1.26c-1.243 0-1.63.775-1.63 1.57v1.887h2.773l-.443 2.91h-2.33V22C18.343 21.244 22 17.082 22 12.06z" />
                </svg>
                <span>Facebook</span>
              </a>

              <a
                href={instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  copyCaption('Caption copied! Opening Instagram — tap + to create your post and paste.')
                }
                className="min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] hover:opacity-95 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-opacity"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
                <span>Instagram</span>
              </a>

              <a
                href={tiktokHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  copyCaption('Caption copied! Opening TikTok — paste it into your post caption.')
                }
                className="min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>TikTok</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => copyCaption('Opening WhatsApp with your caption!')}
                className="min-h-[44px] px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={xHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => copyCaption('Opening X with your drive details!')}
                className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <span>Share on X</span>
                <ExternalLink className="w-3 h-3" />
              </a>

              <button
                type="button"
                onClick={copyLink}
                className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Link2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Link Copied' : 'Copy Link'}</span>
              </button>
            </div>

            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Share via Phone Apps</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
