import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { ImagePlus, Leaf, Loader2, MapPin, ShieldAlert, X } from 'lucide-react';
import { ILOCOS_SUR_MUNICIPALITIES } from '../data/seedData';
import { CommunityPost, CommunityTopic } from '../types/advocacy';

export const COMMUNITY_TOPICS: CommunityTopic[] = [
  'Coastal Cleanup',
  'Tree & Mangrove',
  'Zero Waste & Recycling',
  'Wildlife & Nature',
  'Eco Tip',
  'Community Drive',
];

interface CommunityPostModalProps {
  isOpen: boolean;
  defaultLocation?: string;
  onClose: () => void;
  onSubmitPost: (input: {
    topic: CommunityTopic;
    location: string;
    body: string;
    imageFile?: File | null;
  }) => Promise<{
    ok: boolean;
    removed: boolean;
    aiChecked: boolean;
    reason?: string;
    error?: string;
    post?: CommunityPost;
  }>;
  onNotify: (msg: string) => void;
}

export function CommunityPostModal({
  isOpen,
  defaultLocation = '',
  onClose,
  onSubmitPost,
  onNotify,
}: CommunityPostModalProps) {
  const [topic, setTopic] = useState<CommunityTopic>('Coastal Cleanup');
  const [location, setLocation] = useState(defaultLocation);
  const [body, setBody] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setStatusError(null);
      setLocation((prev) => prev || defaultLocation);
    }
  }, [isOpen, defaultLocation]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!isOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setStatusError('Please select a JPG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setStatusError('Image must be smaller than 4 MB.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setStatusError(null);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl(null);
  };

  const handleClose = () => {
    if (submitting) return;
    setStatusError(null);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim() && !imageFile) {
      setStatusError('Write a short environmental update or attach a photo first.');
      return;
    }

    setSubmitting(true);
    setStatusError(null);
    try {
      const result = await onSubmitPost({
        topic,
        location,
        body,
        imageFile,
      });

      if (result.removed) {
        setStatusError(
          `Post auto-removed: ${result.reason || 'Only environmental posts are allowed here.'} Please revise your post to stay focused on nature or eco-action.`
        );
        return;
      }

      if (!result.ok) {
        setStatusError(result.error || 'Could not publish your post.');
        return;
      }

      setBody('');
      handleRemoveImage();
      setTopic('Coastal Cleanup');
      onClose();
      onNotify(
        result.aiChecked
          ? 'Post verified for environmental action and published!'
          : 'Post published to the Community feed!'
      );
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Could not publish your post.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="community-post-modal-title"
      onClick={handleClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div>
            <h3
              id="community-post-modal-title"
              className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332]"
            >
              Share an eco-update
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Show your cleanup haul, planting progress, wildlife sighting, or eco-tip.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close post composer"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-xl bg-[#ECFDF3] border border-[#D8F3DC] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#1B4332]">
            <Leaf className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Environmental posts only.</strong> Off-topic posts (ads, memes, unrelated selfies, spam) are automatically removed.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="community-topic"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Eco Topic
              </label>
              <select
                id="community-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value as CommunityTopic)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              >
                {COMMUNITY_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="community-location"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Location (optional)
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="community-location"
                  type="text"
                  list="ilocos-municipalities"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={120}
                  placeholder="e.g., Cabugao Coast"
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
                />
                <datalist id="ilocos-municipalities">
                  {ILOCOS_SUR_MUNICIPALITIES.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="community-body"
                className="block text-xs font-medium text-slate-600"
              >
                Your message
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {body.length} / 1500
              </span>
            </div>
            <textarea
              id="community-body"
              rows={4}
              maxLength={1500}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share what your team accomplished today, eco-habits you tried, or updates for fellow volunteers..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
            />
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={handleFileChange}
            />

            {previewUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={previewUrl}
                  alt="Selected post preview"
                  className="w-full max-h-64 object-cover"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  aria-label="Remove selected photo"
                  className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-slate-950/75 text-white inline-flex items-center justify-center hover:bg-red-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-dashed border-slate-300 hover:border-[#0F766E] hover:bg-[#ECFDF3]/40 text-slate-600 hover:text-[#1B4332] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ImagePlus className="w-4 h-4 text-[#0F766E]" />
                <span>Add photo (JPG, PNG, WebP · max 4 MB)</span>
              </button>
            )}
          </div>

          {statusError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-800 flex items-start gap-2.5"
            >
              <ShieldAlert className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{statusError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || (!body.trim() && !imageFile)}
            className="w-full min-h-[48px] rounded-xl bg-[#1B4332] hover:bg-[#122E22] disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Checking eco-relevance &amp; posting...</span>
              </>
            ) : (
              <>
                <Leaf className="w-4 h-4" />
                <span>Publish Post</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
