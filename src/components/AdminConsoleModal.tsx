import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Mail,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { ASSETS, INITIAL_SITE_SETTINGS } from '../data/seedData';
import { isSafeImageSrc, isValidEmail } from '../lib/supabase';
import {
  BroadcastNotification,
  DriveEvent,
  PartnerInquiry,
  PartnerInquiryStatus,
  ResetAppDataOptions,
  SiteSettings,
  UserProfile,
  UserRole,
} from '../types/advocacy';
import { ImageWithFallback } from './ImageWithFallback';

export type AdminTab = 'cms' | 'about' | 'inquiries' | 'broadcast' | 'drives' | 'roles' | 'reset';

interface AdminConsoleModalProps {
  isOpen: boolean;
  initialTab?: AdminTab;
  settings: SiteSettings;
  users: UserProfile[];
  events: DriveEvent[];
  notifications: BroadcastNotification[];
  partnerInquiries: PartnerInquiry[];
  newInquiriesCount: number;
  currentUser: UserProfile | null;
  onClose: () => void;
  onSaveSettings: (patch: Partial<SiteSettings>) => Promise<boolean>;
  onUploadImage: (
    bucket: 'avatars' | 'event-photos' | 'chat-photos',
    folder: string,
    file: File
  ) => Promise<string>;
  onSendBroadcast: (title: string, body: string) => Promise<BroadcastNotification | null>;
  onUpdateUserRole: (userId: string, role: UserRole) => Promise<boolean>;
  onDeleteEvent: (eventId: string) => Promise<boolean>;
  onUpdateInquiryStatus: (inquiryId: string, status: PartnerInquiryStatus) => Promise<boolean>;
  onDeleteInquiry: (inquiryId: string) => Promise<boolean>;
  onResetAppData: (
    options: ResetAppDataOptions
  ) => Promise<{ ok: boolean; syncedToCloud: boolean; error?: string }>;
  onNotify: (msg: string) => void;
}

const INQUIRY_STATUS_OPTIONS: { value: PartnerInquiryStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'contacted', label: 'Contacted' },
];

export function AdminConsoleModal({
  isOpen,
  initialTab = 'cms',
  settings,
  users,
  events,
  notifications,
  partnerInquiries,
  newInquiriesCount,
  currentUser,
  onClose,
  onSaveSettings,
  onUploadImage,
  onSendBroadcast,
  onUpdateUserRole,
  onDeleteEvent,
  onUpdateInquiryStatus,
  onDeleteInquiry,
  onResetAppData,
  onNotify,
}: AdminConsoleModalProps) {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [form, setForm] = useState<SiteSettings>(settings);
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [uploadingPortrait, setUploadingPortrait] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pushTitle, setPushTitle] = useState('');
  const [pushBody, setPushBody] = useState('');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteInquiryId, setConfirmDeleteInquiryId] = useState<string | null>(null);
  const [resetOptions, setResetOptions] = useState<ResetAppDataOptions>({
    resetImpact: true,
    clearSites: true,
    clearEvents: true,
    clearNotifications: true,
    clearInquiries: false,
  });
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const portraitInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setForm(settings);
      setTab(initialTab);
      setResetConfirmText('');
      setResetError(null);
      setResetOptions({
        resetImpact: true,
        clearSites: true,
        clearEvents: true,
        clearNotifications: true,
        clearInquiries: false,
      });
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, settings, initialTab]);

  if (!isOpen || currentUser?.role !== 'admin') return null;

  const filteredUsers = users.filter(
    (u) =>
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.fullName.toLowerCase().includes(search.toLowerCase())
  );

  const validateUrl = (url: string, label: string): boolean => {
    if (!url.trim()) return true;
    if (!/^https?:\/\//i.test(url.trim())) {
      onNotify(`${label} must start with https://`);
      return false;
    }
    return true;
  };

  const handleSaveCms = async (e: FormEvent) => {
    e.preventDefault();
    if (
      !validateUrl(form.facebookUrl, 'Facebook URL') ||
      !validateUrl(form.instagramUrl, 'Instagram URL') ||
      !validateUrl(form.tiktokUrl, 'TikTok URL')
    ) {
      return;
    }
    setSaving(true);
    const ok = await onSaveSettings({
      heroHeadline: form.heroHeadline,
      heroSubtext: form.heroSubtext,
      tagline: form.tagline,
      facebookUrl: form.facebookUrl,
      instagramUrl: form.instagramUrl,
      tiktokUrl: form.tiktokUrl,
      contactEmail: form.contactEmail,
      footerText: form.footerText,
    });
    setSaving(false);
    onNotify(ok ? 'Live site content & social links updated!' : 'Could not save changes.');
  };

  const handleSaveAbout = async (e: FormEvent) => {
    e.preventDefault();
    if (form.advocateImageUrl.trim() && !isSafeImageSrc(form.advocateImageUrl)) {
      onNotify('Portrait image URL must start with https:// or be an uploaded photo.');
      return;
    }
    setSaving(true);
    const ok = await onSaveSettings({
      aboutEyebrow: form.aboutEyebrow.trim() || INITIAL_SITE_SETTINGS.aboutEyebrow,
      aboutTitle: form.aboutTitle.trim() || INITIAL_SITE_SETTINGS.aboutTitle,
      advocateName: form.advocateName.trim() || INITIAL_SITE_SETTINGS.advocateName,
      advocateRole: form.advocateRole.trim(),
      aboutMission: form.aboutMission.trim(),
      aboutStory: form.aboutStory.trim(),
      advocateImageUrl: form.advocateImageUrl.trim() || ASSETS.advocatePortrait,
      advocateGalleryUrls: form.advocateGalleryUrls.filter((u) => isSafeImageSrc(u)).slice(0, 4),
      aboutPillars: form.aboutPillars,
    });
    setSaving(false);
    onNotify(ok ? 'About the Advocate updated!' : 'Could not save About section.');
  };

  const handlePortraitUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPortrait(true);
    try {
      const url = await onUploadImage('event-photos', 'advocate', file);
      setForm((prev) => ({ ...prev, advocateImageUrl: url }));
      onNotify('Portrait uploaded. Click "Save About Section" to publish.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not upload portrait.');
    } finally {
      setUploadingPortrait(false);
    }
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (form.advocateGalleryUrls.length >= 4) {
      onNotify('You can add up to 4 extra gallery pictures.');
      return;
    }
    setUploadingGallery(true);
    try {
      const url = await onUploadImage('event-photos', 'advocate', file);
      setForm((prev) => ({
        ...prev,
        advocateGalleryUrls: [...prev.advocateGalleryUrls, url].slice(0, 4),
      }));
      onNotify('Gallery picture added. Click "Save About Section" to publish.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not upload picture.');
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleAddGalleryUrl = () => {
    const trimmed = galleryUrlInput.trim();
    if (!trimmed) return;
    if (!isSafeImageSrc(trimmed)) {
      onNotify('Image URL must start with https://');
      return;
    }
    if (form.advocateGalleryUrls.length >= 4) {
      onNotify('You can add up to 4 extra gallery pictures.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      advocateGalleryUrls: [...prev.advocateGalleryUrls, trimmed].slice(0, 4),
    }));
    setGalleryUrlInput('');
  };

  const handleRemoveGalleryUrl = (index: number) => {
    setForm((prev) => ({
      ...prev,
      advocateGalleryUrls: prev.advocateGalleryUrls.filter((_, i) => i !== index),
    }));
  };

  const handleUpdatePillar = (index: number, field: 'title' | 'detail', value: string) => {
    setForm((prev) => ({
      ...prev,
      aboutPillars: prev.aboutPillars.map((pillar, i) =>
        i === index ? { ...pillar, [field]: value } : pillar
      ),
    }));
  };

  const handleBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    if (!pushTitle.trim() || !pushBody.trim()) return;
    const sent = await onSendBroadcast(pushTitle, pushBody);
    if (sent) {
      setPushTitle('');
      setPushBody('');
      onNotify('Alert broadcast sent to all active volunteers.');
    }
  };

  const handleDeleteDrive = async (eventId: string) => {
    const ok = await onDeleteEvent(eventId);
    setConfirmDeleteId(null);
    onNotify(ok ? 'Drive removed.' : 'Could not remove drive.');
  };

  const handleDeleteInquiry = async (inquiryId: string) => {
    const ok = await onDeleteInquiry(inquiryId);
    setConfirmDeleteInquiryId(null);
    onNotify(ok ? 'Inquiry deleted.' : 'Could not delete inquiry.');
  };

  const hasAnyResetSelected =
    resetOptions.resetImpact ||
    resetOptions.clearSites ||
    resetOptions.clearEvents ||
    resetOptions.clearNotifications ||
    resetOptions.clearInquiries;

  const handleResetAll = async (e: FormEvent) => {
    e.preventDefault();
    if (!hasAnyResetSelected || resetConfirmText.trim() !== 'RESET' || resetting) return;
    setResetting(true);
    setResetError(null);
    try {
      const result = await onResetAppData(resetOptions);
      if (result.ok) {
        setResetConfirmText('');
        onNotify(
          result.syncedToCloud
            ? 'Selected data reset to zero and synced live.'
            : 'Selected data reset to zero locally.'
        );
      } else {
        setResetError(result.error ?? 'Could not complete reset.');
      }
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Could not complete reset.');
    } finally {
      setResetting(false);
    }
  };

  const handleToggleSampleSites = async (hide: boolean) => {
    setSaving(true);
    setResetError(null);
    const ok = await onSaveSettings({ hideSampleSites: hide });
    setSaving(false);
    if (ok) {
      onNotify(
        hide
          ? 'Sample completed locations hidden.'
          : 'Sample completed sites are visible again.'
      );
    } else {
      const msg =
        'Could not update Completed Locations in Supabase yet. Re-run the updated supabase/schema.sql in Supabase SQL Editor and try again.';
      setResetError(msg);
      onNotify(msg);
    }
  };

  const tabs: { key: AdminTab; label: string; badge?: number; danger?: boolean }[] = [
    { key: 'cms', label: 'CMS & Social' },
    { key: 'about', label: 'About Advocate' },
    { key: 'inquiries', label: 'Inquiries', badge: newInquiriesCount },
    { key: 'broadcast', label: 'Send Alert' },
    { key: 'drives', label: 'Remove Drives' },
    { key: 'roles', label: 'Roles' },
    { key: 'reset', label: 'Reset Data', danger: true },
  ];

  const adminEmailList = users
    .filter((u) => u.role === 'admin' && isValidEmail(u.email))
    .map((u) => u.email);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div>
            <h3 id="admin-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332]">
              Admin Console
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Edit live content, About the Advocate photos & details, partnership inquiries, alerts, drives, and roles.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin console"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-100 gap-1">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  tab === t.key
                    ? t.danger
                      ? 'bg-red-700 text-white'
                      : 'bg-[#1B4332] text-white'
                    : t.danger
                      ? 'text-red-700 hover:bg-red-50'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{t.label}</span>
                {typeof t.badge === 'number' && t.badge > 0 && (
                  <span
                    className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold inline-flex items-center justify-center ${
                      tab === t.key ? 'bg-[#D8F3DC] text-[#1B4332]' : 'bg-[#0F766E] text-white'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {tab === 'cms' && (
          <form onSubmit={handleSaveCms} className="p-6 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Hero Headline</label>
              <input
                type="text"
                value={form.heroHeadline}
                onChange={(e) => setForm((f) => ({ ...f, heroHeadline: e.target.value }))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Hero Subtext</label>
              <textarea
                rows={2}
                value={form.heroSubtext}
                onChange={(e) => setForm((f) => ({ ...f, heroSubtext: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Advocacy Tagline</label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Facebook URL</label>
                <input
                  type="url"
                  placeholder="https://facebook.com/..."
                  value={form.facebookUrl}
                  onChange={(e) => setForm((f) => ({ ...f, facebookUrl: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Instagram URL</label>
                <input
                  type="url"
                  placeholder="https://instagram.com/..."
                  value={form.instagramUrl}
                  onChange={(e) => setForm((f) => ({ ...f, instagramUrl: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">TikTok URL</label>
                <input
                  type="url"
                  placeholder="https://tiktok.com/@..."
                  value={form.tiktokUrl}
                  onChange={(e) => setForm((f) => ({ ...f, tiktokUrl: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Contact Email (also receives inquiry alerts)
                </label>
                <input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Footer Text</label>
              <input
                type="text"
                value={form.footerText}
                onChange={(e) => setForm((f) => ({ ...f, footerText: e.target.value }))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] rounded-xl bg-[#1B4332] hover:bg-[#122E22] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Publish Live Changes</span>
            </button>
          </form>
        )}

        {tab === 'about' && (
          <form onSubmit={handleSaveAbout} className="p-6 space-y-5">
            {/* Main Portrait */}
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <div className="w-28 aspect-[4/5] rounded-xl overflow-hidden bg-[#1B4332] shrink-0 border border-slate-200">
                  <ImageWithFallback
                    src={form.advocateImageUrl || ASSETS.advocatePortrait}
                    alt="Advocate portrait preview"
                    fallbackLabel={form.advocateName}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="flex-1 space-y-2.5 w-full">
                  <div>
                    <p className="text-sm font-semibold text-[#1B4332]">Main Advocate Portrait</p>
                    <p className="text-xs text-slate-500">
                      Upload a photo (JPG, PNG, WebP, max 4 MB) or paste an image link.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={portraitInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={handlePortraitUpload}
                    />
                    <button
                      type="button"
                      disabled={uploadingPortrait}
                      onClick={() => portraitInputRef.current?.click()}
                      className="min-h-[38px] px-3.5 rounded-lg bg-[#1B4332] hover:bg-[#122E22] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {uploadingPortrait ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="w-3.5 h-3.5" />
                      )}
                      <span>{uploadingPortrait ? 'Uploading...' : 'Upload Portrait'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({ ...f, advocateImageUrl: ASSETS.advocatePortrait }))
                      }
                      className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Default</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={form.advocateImageUrl.startsWith('data:') ? '' : form.advocateImageUrl}
                    onChange={(e) => setForm((f) => ({ ...f, advocateImageUrl: e.target.value }))}
                    placeholder={
                      form.advocateImageUrl.startsWith('data:')
                        ? 'Uploaded image ready — click Save About Section'
                        : 'Or paste image URL (https://...)'
                    }
                    className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Extra Gallery Pictures */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#1B4332]">
                    Extra Gallery Pictures ({form.advocateGalleryUrls.length}/4)
                  </p>
                  <p className="text-xs text-slate-500">
                    Optional photos visitors can tap to view under the main portrait.
                  </p>
                </div>
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={handleGalleryUpload}
                />
                <button
                  type="button"
                  disabled={uploadingGallery || form.advocateGalleryUrls.length >= 4}
                  onClick={() => galleryInputRef.current?.click()}
                  className="min-h-[36px] px-3 rounded-lg bg-[#0F766E] hover:bg-[#0D5E58] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {uploadingGallery ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  <span>Add Photo</span>
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  value={galleryUrlInput}
                  onChange={(e) => setGalleryUrlInput(e.target.value)}
                  placeholder="Or paste gallery photo URL (https://...)"
                  className="flex-1 min-h-[38px] px-3 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddGalleryUrl}
                  className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              {form.advocateGalleryUrls.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {form.advocateGalleryUrls.map((url, idx) => (
                    <div
                      key={`${url.slice(0, 32)}-${idx}`}
                      className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group"
                    >
                      <ImageWithFallback
                        src={url}
                        alt={`Gallery preview ${idx + 1}`}
                        className="w-full h-full object-cover object-top"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveGalleryUrl(idx)}
                        aria-label={`Remove gallery picture ${idx + 1}`}
                        className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-slate-950/75 text-white inline-flex items-center justify-center hover:bg-red-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Text Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Section Label</label>
                <input
                  type="text"
                  value={form.aboutEyebrow}
                  onChange={(e) => setForm((f) => ({ ...f, aboutEyebrow: e.target.value }))}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Advocate Name</label>
                <input
                  type="text"
                  value={form.advocateName}
                  onChange={(e) => setForm((f) => ({ ...f, advocateName: e.target.value }))}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Role / Subtitle (optional)
                </label>
                <input
                  type="text"
                  value={form.advocateRole}
                  onChange={(e) => setForm((f) => ({ ...f, advocateRole: e.target.value }))}
                  placeholder="e.g., Miss Ilocos Sur · Environmental Advocate"
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Section Heading</label>
                <input
                  type="text"
                  value={form.aboutTitle}
                  onChange={(e) => setForm((f) => ({ ...f, aboutTitle: e.target.value }))}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Main Mission Paragraph
              </label>
              <textarea
                rows={3}
                value={form.aboutMission}
                onChange={(e) => setForm((f) => ({ ...f, aboutMission: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Second Story Paragraph
              </label>
              <textarea
                rows={3}
                value={form.aboutStory}
                onChange={(e) => setForm((f) => ({ ...f, aboutStory: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm resize-none"
              />
            </div>

            {/* 3 Focus Pillars */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <p className="text-sm font-semibold text-[#1B4332]">Advocacy Pillars</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {form.aboutPillars.map((pillar, idx) => (
                  <div
                    key={`${pillar.number}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 space-y-2"
                  >
                    <p className="text-xs font-semibold text-[#0F766E]">{pillar.number}</p>
                    <input
                      type="text"
                      value={pillar.title}
                      onChange={(e) => handleUpdatePillar(idx, 'title', e.target.value)}
                      placeholder="Pillar title"
                      className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium"
                    />
                    <textarea
                      rows={3}
                      value={pillar.detail}
                      onChange={(e) => handleUpdatePillar(idx, 'detail', e.target.value)}
                      placeholder="Short description"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs resize-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] rounded-xl bg-[#1B4332] hover:bg-[#122E22] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save About Section</span>
            </button>
          </form>
        )}

        {tab === 'inquiries' && (
          <div className="p-6 space-y-4">
            <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
              <p>
                New <strong>Host or Sponsor a Drive</strong> submissions are saved here and notify all
                admin emails{adminEmailList.length > 0 ? ` (${adminEmailList.join(', ')})` : ''}
                {settings.contactEmail ? ` plus ${settings.contactEmail}` : ''}.
              </p>
            </div>

            {partnerInquiries.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">
                No partnership inquiries yet. Submissions from &ldquo;Host or Sponsor a Drive&rdquo; will appear here.
              </p>
            ) : (
              <div className="space-y-3">
                {partnerInquiries.map((inq) => {
                  const hasEmail = isValidEmail(inq.contactInfo);
                  return (
                    <div
                      key={inq.id}
                      className={`rounded-xl border p-4 space-y-3 ${
                        inq.status === 'new'
                          ? 'border-[#0F766E]/40 bg-[#D8F3DC]/15'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-[#1B4332]">
                              {inq.organization}
                            </p>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              {inq.partnerType}
                            </span>
                            {inq.emailNotificationSent && (
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#D8F3DC] text-[#1B4332] inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                Email sent
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-1">
                            <strong>{inq.contactName}</strong> · {inq.contactInfo}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {new Date(inq.createdAt).toLocaleString()}
                          </p>
                        </div>

                        <select
                          aria-label={`Status for ${inq.organization}`}
                          value={inq.status}
                          onChange={async (e) => {
                            const next = e.target.value as PartnerInquiryStatus;
                            const ok = await onUpdateInquiryStatus(inq.id, next);
                            onNotify(ok ? `Marked as ${next}.` : 'Could not update status.');
                          }}
                          className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 self-start"
                        >
                          {INQUIRY_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {inq.message && (
                        <p className="text-sm text-slate-700 bg-white border border-slate-200/80 rounded-lg px-3 py-2 leading-relaxed">
                          {inq.message}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div>
                          {hasEmail && (
                            <a
                              href={`mailto:${encodeURIComponent(inq.contactInfo.trim())}?subject=${encodeURIComponent(`Re: ${settings.appName} Partnership Inquiry`)}`}
                              className="min-h-[34px] px-3 rounded-lg bg-[#1B4332] hover:bg-[#122E22] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              <span>Reply via Email</span>
                            </a>
                          )}
                        </div>

                        {confirmDeleteInquiryId === inq.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDeleteInquiry(inq.id)}
                              className="min-h-[34px] px-3 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteInquiryId(null)}
                              className="min-h-[34px] px-3 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteInquiryId(inq.id)}
                            className="min-h-[34px] px-3 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'broadcast' && (
          <div className="p-6 space-y-5">
            <form onSubmit={handleBroadcast} className="space-y-3">
              <input
                required
                type="text"
                value={pushTitle}
                onChange={(e) => setPushTitle(e.target.value)}
                placeholder="Alert title (e.g., Cabugao Drive Moved to 6:30 AM)"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
              <textarea
                required
                rows={3}
                value={pushBody}
                onChange={(e) => setPushBody(e.target.value)}
                placeholder="Message to alert all active volunteers in real time..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm resize-none"
              />
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span>Send Real-Time Alert</span>
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <p className="text-xs font-semibold text-slate-500">Sent Alerts ({notifications.length})</p>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-400">No alerts sent yet.</p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5">
                    <p className="text-sm font-semibold text-[#1B4332]">{n.title}</p>
                    <p className="text-xs text-slate-600 mt-1">{n.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'drives' && (
          <div className="p-6 space-y-3">
            {events.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">No drives posted.</p>
            ) : (
              events.map((evt) => (
                <div
                  key={evt.id}
                  className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1B4332]">{evt.title}</p>
                    <p className="text-xs text-slate-500">
                      {evt.dateLabel} · {evt.municipality}
                    </p>
                  </div>
                  {confirmDeleteId === evt.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDeleteDrive(evt.id)}
                        className="min-h-[38px] px-3 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Confirm Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[38px] px-3 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(evt.id)}
                      className="min-h-[38px] px-3 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'roles' && (
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <ShieldCheck className="w-4 h-4 text-[#1B4332]" />
              <span>Assign roles: Volunteer / Organizer or Admin</span>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member by name or email..."
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
            />
            {filteredUsers.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Members will appear here after signing in with Google.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <div key={u.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          ['volunteer_organizer', 'Volunteer / Organizer'],
                          ['admin', 'Admin'],
                        ] as const
                      ).map(([role, label]) => (
                        <button
                          key={role}
                          type="button"
                          onClick={async () => {
                            const ok = await onUpdateUserRole(u.id, role);
                            onNotify(ok ? `${u.fullName} updated to ${label}.` : 'Role update failed.');
                          }}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            u.role === role
                              ? 'bg-[#1B4332] text-white border-[#1B4332]'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'reset' && (
          <div className="p-6 space-y-5">
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-red-900 space-y-1">
                <p className="font-semibold">Fresh Start / Launch Reset</p>
                <p className="text-red-800 leading-relaxed">
                  Use this before launching to clear sample activity back to zero. Your{' '}
                  <strong>Admin account, user profiles, CMS text, About Advocate photos, and social links</strong>{' '}
                  are always preserved.
                </p>
              </div>
            </div>

            {settings.hideSampleSites ? (
              <div className="rounded-xl border border-[#D8F3DC] bg-[#ECFDF3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-[#1B4332]">
                  Sample completed locations are currently hidden for a clean launch.
                </p>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleToggleSampleSites(false)}
                  className="min-h-[38px] px-3.5 rounded-lg bg-white border border-[#1B4332]/25 hover:bg-slate-50 text-[#1B4332] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-start sm:self-auto"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore Sample Sites</span>
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-amber-900">
                  Built-in sample completed locations (photos &amp; pins) are still visible.
                </p>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleToggleSampleSites(true)}
                  className="min-h-[38px] px-3.5 rounded-lg bg-amber-700 hover:bg-amber-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-start sm:self-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hide Sample Sites Now</span>
                </button>
              </div>
            )}

            <form onSubmit={handleResetAll} className="space-y-4">
              <fieldset className="space-y-2.5">
                <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Choose what to reset
                </legend>

                <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={resetOptions.resetImpact}
                    onChange={(e) =>
                      setResetOptions((prev) => ({ ...prev, resetImpact: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 accent-red-700"
                  />
                  <span className="text-sm">
                    <span className="font-semibold text-slate-900 block">
                      Impact numbers &amp; field logs &rarr; 0
                    </span>
                    <span className="text-xs text-slate-500">
                      Resets trash collected, seedlings planted, volunteers, drives completed, and clears field logs.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={resetOptions.clearSites}
                    onChange={(e) =>
                      setResetOptions((prev) => ({ ...prev, clearSites: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 accent-red-700"
                  />
                  <span className="text-sm">
                    <span className="font-semibold text-slate-900 block">
                      Hide sample completed locations
                    </span>
                    <span className="text-xs text-slate-500">
                      Removes the built-in Before &amp; After sample sites from the Completed Locations section and map.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={resetOptions.clearEvents}
                    onChange={(e) =>
                      setResetOptions((prev) => ({ ...prev, clearEvents: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 accent-red-700"
                  />
                  <span className="text-sm">
                    <span className="font-semibold text-slate-900 block">
                      Delete all drives, RSVPs &amp; group chats ({events.length})
                    </span>
                    <span className="text-xs text-slate-500">
                      Removes all posted drives along with their RSVPs, event photos, and chat messages.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={resetOptions.clearNotifications}
                    onChange={(e) =>
                      setResetOptions((prev) => ({ ...prev, clearNotifications: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 accent-red-700"
                  />
                  <span className="text-sm">
                    <span className="font-semibold text-slate-900 block">
                      Clear sent broadcast alerts ({notifications.length})
                    </span>
                    <span className="text-xs text-slate-500">
                      Removes previous announcement banners and notification history.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={resetOptions.clearInquiries}
                    onChange={(e) =>
                      setResetOptions((prev) => ({ ...prev, clearInquiries: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 accent-red-700"
                  />
                  <span className="text-sm">
                    <span className="font-semibold text-slate-900 block">
                      Delete partnership inquiries ({partnerInquiries.length})
                    </span>
                    <span className="text-xs text-slate-500">
                      Leave unchecked to keep real partner &amp; sponsor leads.
                    </span>
                  </span>
                </label>
              </fieldset>

              <div>
                <label
                  htmlFor="reset-confirm-input"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Type <strong className="font-mono text-red-700">RESET</strong> to confirm
                </label>
                <input
                  id="reset-confirm-input"
                  type="text"
                  autoComplete="off"
                  value={resetConfirmText}
                  onChange={(e) => setResetConfirmText(e.target.value)}
                  placeholder="RESET"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-red-600/30 focus:border-red-600"
                />
              </div>

              {resetError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-800"
                >
                  {resetError}
                </div>
              )}

              <button
                type="submit"
                disabled={!hasAnyResetSelected || resetConfirmText.trim() !== 'RESET' || resetting}
                className="w-full min-h-[48px] rounded-xl bg-red-700 hover:bg-red-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {resetting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RotateCcw className="w-4 h-4" />
                )}
                <span>{resetting ? 'Resetting data...' : 'Reset Selected Data to Zero'}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
