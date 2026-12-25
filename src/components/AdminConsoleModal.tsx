import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  CheckCircle2,
  ExternalLink,
  Handshake,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { ILOCOS_SUR_PRIORITY_AREAS } from '../data/priorityAreas';
import { ASSETS, INITIAL_SITE_SETTINGS } from '../data/seedData';
import {
  formatCoverageLocationLine,
  formatCoverageName,
  ILOCOS_SUR_LGUS,
  normalizeActiveMunicipalities,
} from '../lib/coverage';
import { isSafeImageSrc, isValidEmail } from '../lib/supabase';
import {
  BroadcastNotification,
  DriveEvent,
  PartnerCategory,
  PartnerCollaborator,
  PartnerInquiry,
  PartnerInquiryStatus,
  ResetAppDataOptions,
  SiteSettings,
  UserProfile,
  UserRole,
} from '../types/advocacy';
import { ImageWithFallback } from './ImageWithFallback';
import { EmailAudience, PartnerEmailPrefill } from './PartnerEmailModal';

export type AdminTab =
  | 'coverage'
  | 'partners'
  | 'cms'
  | 'about'
  | 'inquiries'
  | 'broadcast'
  | 'drives'
  | 'roles'
  | 'reset';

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
  onOpenPartnerEmail?: (prefill?: PartnerEmailPrefill) => void;
  onNotify: (msg: string) => void;
}

const INQUIRY_STATUS_OPTIONS: { value: PartnerInquiryStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'contacted', label: 'Contacted' },
];

const PARTNER_CATEGORY_OPTIONS: PartnerCategory[] = [
  'LGU / Barangay',
  'School / Youth',
  'Corporate Sponsor',
  'NGO / Community',
  'Media / Civic',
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
  onOpenPartnerEmail,
  onNotify,
}: AdminConsoleModalProps) {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [form, setForm] = useState<SiteSettings>(settings);
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [uploadingPortrait, setUploadingPortrait] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [saving, setSaving] = useState(false);
  const [coverageMode, setCoverageMode] = useState<'all' | 'custom'>(() =>
    settings.activeMunicipalities.length > 0 ? 'custom' : 'all'
  );
  const [coverageDraft, setCoverageDraft] = useState<string[]>(settings.activeMunicipalities);
  const [coverageSearch, setCoverageSearch] = useState('');
  const [editingPartnerId, setEditingPartnerId] = useState<string | null>(null);
  const [partnerName, setPartnerName] = useState('');
  const [partnerCategory, setPartnerCategory] = useState<PartnerCategory>('LGU / Barangay');
  const [partnerLogoUrl, setPartnerLogoUrl] = useState('');
  const [partnerDescription, setPartnerDescription] = useState('');
  const [partnerWebsiteUrl, setPartnerWebsiteUrl] = useState('');
  const [uploadingPartnerLogo, setUploadingPartnerLogo] = useState(false);
  const [confirmDeletePartnerId, setConfirmDeletePartnerId] = useState<string | null>(null);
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
  const partnerLogoInputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setForm(settings);
      setCoverageDraft(settings.activeMunicipalities);
      setCoverageMode(settings.activeMunicipalities.length > 0 ? 'custom' : 'all');
      setCoverageSearch('');
      setEditingPartnerId(null);
      setPartnerName('');
      setPartnerCategory('LGU / Barangay');
      setPartnerLogoUrl('');
      setPartnerDescription('');
      setPartnerWebsiteUrl('');
      setConfirmDeletePartnerId(null);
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

  const effectiveDraft = coverageMode === 'all' ? [] : coverageDraft;
  const previewCoverageName = formatCoverageName(effectiveDraft);
  const previewCoverageLine = formatCoverageLocationLine(effectiveDraft);
  const filteredLgus = ILOCOS_SUR_LGUS.filter((name) =>
    name.toLowerCase().includes(coverageSearch.trim().toLowerCase())
  );
  const priorityCountByMuni = new Map<string, number>();
  for (const area of ILOCOS_SUR_PRIORITY_AREAS) {
    priorityCountByMuni.set(
      area.municipality,
      (priorityCountByMuni.get(area.municipality) ?? 0) + 1
    );
  }

  const toggleCoverageMuni = (name: string) => {
    setCoverageMode('custom');
    setCoverageDraft((prev) => {
      const exists = prev.includes(name);
      const next = exists ? prev.filter((item) => item !== name) : [...prev, name];
      if (next.length >= ILOCOS_SUR_LGUS.length) {
        setCoverageMode('all');
        return [];
      }
      return next.sort((a, b) => a.localeCompare(b));
    });
  };

  const handleSaveCoverage = async (e: FormEvent) => {
    e.preventDefault();
    if (coverageMode === 'custom' && coverageDraft.length === 0) {
      onNotify('Select at least one municipality/city, or choose Select All (Whole Ilocos Sur).');
      return;
    }
    const nextList =
      coverageMode === 'all' ? [] : normalizeActiveMunicipalities(coverageDraft);
    setSaving(true);
    const ok = await onSaveSettings({ activeMunicipalities: nextList });
    setSaving(false);
    if (ok) {
      setCoverageDraft(nextList);
      setCoverageMode(nextList.length === 0 ? 'all' : 'custom');
      onNotify(
        nextList.length === 0
          ? 'Coverage updated to Whole Ilocos Sur (all 34 areas).'
          : `Coverage filtered to ${formatCoverageName(nextList)}.`
      );
    } else {
      onNotify('Could not save coverage filter. Please try again.');
    }
  };

  const resetPartnerForm = () => {
    setEditingPartnerId(null);
    setPartnerName('');
    setPartnerCategory('LGU / Barangay');
    setPartnerLogoUrl('');
    setPartnerDescription('');
    setPartnerWebsiteUrl('');
  };

  const handlePartnerLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPartnerLogo(true);
    try {
      const url = await onUploadImage('event-photos', 'partners', file);
      setPartnerLogoUrl(url);
      onNotify('Official logo uploaded. Click "Add Partner" to publish.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not upload logo.');
    } finally {
      setUploadingPartnerLogo(false);
    }
  };

  const handleSavePartner = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = partnerName.trim();
    const trimmedLogo = partnerLogoUrl.trim();
    const trimmedWebsite = partnerWebsiteUrl.trim();
    const trimmedDesc = partnerDescription.trim();

    if (!trimmedName) {
      onNotify('Please enter the partner or collaborator name.');
      return;
    }
    if (!trimmedLogo || !isSafeImageSrc(trimmedLogo)) {
      onNotify('Please upload the official logo or paste a valid https:// image URL.');
      return;
    }
    if (trimmedWebsite && !/^https?:\/\//i.test(trimmedWebsite)) {
      onNotify('Website URL must start with https:// or http://');
      return;
    }

    const currentList = settings.partners ?? [];
    let nextList: PartnerCollaborator[];
    if (editingPartnerId) {
      nextList = currentList.map((item) =>
        item.id === editingPartnerId
          ? {
              id: item.id,
              name: trimmedName,
              logoUrl: trimmedLogo,
              category: partnerCategory,
              ...(trimmedDesc ? { description: trimmedDesc } : {}),
              ...(trimmedWebsite ? { websiteUrl: trimmedWebsite } : {}),
            }
          : item
      );
    } else {
      const newEntry: PartnerCollaborator = {
        id:
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `partner-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: trimmedName,
        logoUrl: trimmedLogo,
        category: partnerCategory,
        ...(trimmedDesc ? { description: trimmedDesc } : {}),
        ...(trimmedWebsite ? { websiteUrl: trimmedWebsite } : {}),
      };
      nextList = [...currentList, newEntry];
    }

    setSaving(true);
    const ok = await onSaveSettings({ partners: nextList });
    setSaving(false);
    if (ok) {
      onNotify(
        editingPartnerId
          ? `Updated ${trimmedName}.`
          : `Added ${trimmedName} to Partnerships!`
      );
      resetPartnerForm();
    } else {
      onNotify('Could not save partner. Please try again.');
    }
  };

  const handleEditPartner = (partner: PartnerCollaborator) => {
    setEditingPartnerId(partner.id);
    setPartnerName(partner.name);
    setPartnerCategory(partner.category);
    setPartnerLogoUrl(partner.logoUrl);
    setPartnerDescription(partner.description ?? '');
    setPartnerWebsiteUrl(partner.websiteUrl ?? '');
  };

  const handleMovePartner = async (index: number, direction: -1 | 1) => {
    const list = [...(settings.partners ?? [])];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= list.length) return;
    const [item] = list.splice(index, 1);
    list.splice(targetIndex, 0, item);
    setSaving(true);
    const ok = await onSaveSettings({ partners: list });
    setSaving(false);
    if (!ok) {
      onNotify('Could not reorder partners.');
    }
  };

  const handleDeletePartner = async (partnerId: string) => {
    const nextList = (settings.partners ?? []).filter((p) => p.id !== partnerId);
    setSaving(true);
    const ok = await onSaveSettings({ partners: nextList });
    setSaving(false);
    setConfirmDeletePartnerId(null);
    if (editingPartnerId === partnerId) resetPartnerForm();
    onNotify(ok ? 'Partner removed.' : 'Could not remove partner.');
  };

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
    { key: 'coverage', label: 'Coverage Areas' },
    { key: 'partners', label: 'Partners', badge: (settings.partners ?? []).length || undefined },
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

        {tab === 'coverage' && (
          <form onSubmit={handleSaveCoverage} className="p-6 space-y-5">
            <div className="rounded-xl border border-[#D8F3DC] bg-[#ECFDF3]/75 p-4 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#1B4332] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#0F766E]" />
                    <span>Supported Area Filter</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-xl">
                    Choose one, several, or all cities and municipalities in Ilocos Sur. The entire app — including drives, measured progress, maps, priority barangays, and completed sites — automatically filters and updates its headings to match.
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#1B4332] tabular-nums whitespace-nowrap">
                  {coverageMode === 'all'
                    ? 'All 34 areas active'
                    : `${coverageDraft.length} of ${ILOCOS_SUR_LGUS.length} selected`}
                </span>
              </div>

              <div className="pt-2 border-t border-[#1B4332]/10 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-700">
                <p>
                  <span className="text-slate-500">Hero location:</span>{' '}
                  <strong className="font-semibold text-[#1B4332]">{previewCoverageLine}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Map title:</span>{' '}
                  <strong className="font-semibold text-[#1B4332]">
                    Explore {previewCoverageName} on the map
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">Completed sites:</span>{' '}
                  <strong className="font-semibold text-[#1B4332]">
                    {previewCoverageName} impact sites
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">Impact heading:</span>{' '}
                  <strong className="font-semibold text-[#1B4332]">
                    Our {previewCoverageName} impact so far
                  </strong>
                </p>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCoverageMode('custom');
                  setCoverageDraft(['Santa Maria']);
                }}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  coverageMode === 'custom' &&
                  coverageDraft.length === 1 &&
                  coverageDraft[0] === 'Santa Maria'
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-white text-[#1B4332] border-[#1B4332]/25 hover:bg-[#ECFDF3]'
                }`}
              >
                Start in Santa Maria Only
              </button>

              <button
                type="button"
                onClick={() => {
                  setCoverageMode('all');
                  setCoverageDraft([]);
                }}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  coverageMode === 'all'
                    ? 'bg-[#1B4332] text-white border-[#1B4332]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                Select All (Whole Ilocos Sur)
              </button>

              <button
                type="button"
                onClick={() => {
                  setCoverageMode('custom');
                  setCoverageDraft([]);
                }}
                className="min-h-[38px] px-3 rounded-lg text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                Clear Selection
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={coverageSearch}
                onChange={(e) => setCoverageSearch(e.target.value)}
                placeholder="Search city or municipality (e.g., Santa Maria, Narvacan, Vigan)..."
                className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>

            {/* Checkbox Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[320px] overflow-y-auto pr-1">
              {filteredLgus.map((lgu) => {
                const isChecked =
                  coverageMode === 'all' || coverageDraft.includes(lgu);
                const mappedCount = priorityCountByMuni.get(lgu) ?? 0;
                return (
                  <label
                    key={lgu}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-colors ${
                      isChecked
                        ? 'border-[#0F766E]/50 bg-[#ECFDF3]/70 text-[#1B4332]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {
                        if (coverageMode === 'all') {
                          // Unchecking one from All switches to custom selection of the remaining 33
                          setCoverageMode('custom');
                          setCoverageDraft(
                            ILOCOS_SUR_LGUS.filter((item) => item !== lgu)
                          );
                        } else {
                          toggleCoverageMuni(lgu);
                        }
                      }}
                      className="h-4 w-4 accent-[#1B4332] shrink-0"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs sm:text-sm font-medium truncate">
                        {lgu}
                      </span>
                      {mappedCount > 0 && (
                        <span className="block text-[11px] text-[#0F766E]">
                          {mappedCount} mapped barangay{mappedCount === 1 ? '' : 's'}
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>

            {coverageMode === 'custom' && coverageDraft.length > 0 && (
              <p className="text-xs text-slate-600 leading-relaxed">
                Selected:{' '}
                <strong className="font-semibold text-[#1B4332]">
                  {coverageDraft.join(', ')}
                </strong>
              </p>
            )}

            {coverageMode === 'custom' && coverageDraft.length === 0 && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                Pick at least one municipality/city above, or click Select All (Whole Ilocos Sur).
              </p>
            )}

            <button
              type="submit"
              disabled={saving || (coverageMode === 'custom' && coverageDraft.length === 0)}
              className="w-full min-h-[48px] rounded-xl bg-[#1B4332] hover:bg-[#122E22] disabled:opacity-55 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>
                {coverageMode === 'all'
                  ? 'Save Coverage: Whole Ilocos Sur'
                  : `Save Coverage: ${previewCoverageName}`}
              </span>
            </button>
          </form>
        )}

        {tab === 'partners' && (
          <div className="p-6 space-y-6">
            {onOpenPartnerEmail && (
              <div className="rounded-2xl border border-[#D8F3DC] bg-[#ECFDF3]/80 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#1B4332]">
                    Send Partnership Proposal Email
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Customize by recipient, download the PDF pitch deck, include Patrick’s signature, and launch straight in Gmail.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPartnerEmail()}
                  className="min-h-[40px] px-4 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Mail className="w-4 h-4 text-[#D8F3DC]" />
                  <span>Prepare Email</span>
                </button>
              </div>
            )}
            <form onSubmit={handleSavePartner} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#1B4332] flex items-center gap-1.5">
                    <Handshake className="w-4 h-4 text-[#0F766E]" />
                    <span>{editingPartnerId ? 'Edit Partner / Collaborator' : 'Add Official Partner / Collaborator'}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload the official logo to display it in the public Partnership area and Partner Deck.
                  </p>
                </div>
                {editingPartnerId && (
                  <button
                    type="button"
                    onClick={resetPartnerForm}
                    className="min-h-[34px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                {/* Official Logo Preview & Uploader */}
                <div className="sm:col-span-4 space-y-2">
                  <div className="w-full aspect-[16/10] rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-center overflow-hidden">
                    {partnerLogoUrl && isSafeImageSrc(partnerLogoUrl) ? (
                      <ImageWithFallback
                        src={partnerLogoUrl}
                        alt={partnerName || 'Partner logo preview'}
                        className="max-w-full max-h-full w-auto h-auto object-contain"
                      />
                    ) : (
                      <div className="text-center text-slate-400 space-y-1">
                        <ImagePlus className="w-6 h-6 mx-auto" />
                        <p className="text-[11px]">Official logo preview</p>
                      </div>
                    )}
                  </div>

                  <input
                    ref={partnerLogoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePartnerLogoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingPartnerLogo}
                    onClick={() => partnerLogoInputRef.current?.click()}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#1B4332]/25 bg-white hover:bg-[#ECFDF3] text-[#1B4332] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {uploadingPartnerLogo ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <ImagePlus className="w-3.5 h-3.5 text-[#0F766E]" />
                        <span>{partnerLogoUrl ? 'Replace Logo' : 'Upload Logo Photo'}</span>
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-slate-500 text-center">
                    PNG, JPG, WebP, or GIF (max 4 MB)
                  </p>
                </div>

                {/* Partner Details */}
                <div className="sm:col-span-8 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Partner / Organization Name
                      </label>
                      <input
                        required
                        type="text"
                        maxLength={100}
                        value={partnerName}
                        onChange={(e) => setPartnerName(e.target.value)}
                        placeholder="e.g., Municipality of Santa Maria"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Partner Type
                      </label>
                      <select
                        value={partnerCategory}
                        onChange={(e) => setPartnerCategory(e.target.value as PartnerCategory)}
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                      >
                        {PARTNER_CATEGORY_OPTIONS.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Logo Image URL <span className="text-slate-400 font-normal">(auto-filled on upload, or paste https:// link)</span>
                    </label>
                    <input
                      type="text"
                      value={partnerLogoUrl}
                      onChange={(e) => setPartnerLogoUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Short Note / Role <span className="text-slate-400 font-normal">(optional)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={partnerDescription}
                      onChange={(e) => setPartnerDescription(e.target.value)}
                      placeholder="e.g., Official host for Santa Maria coastal cleanups"
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Official Website or Facebook Page <span className="text-slate-400 font-normal">(optional)</span>
                    </label>
                    <input
                      type="url"
                      value={partnerWebsiteUrl}
                      onChange={(e) => setPartnerWebsiteUrl(e.target.value)}
                      placeholder="https://facebook.com/..."
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving || uploadingPartnerLogo}
                className="w-full min-h-[46px] rounded-xl bg-[#1B4332] hover:bg-[#122E22] disabled:opacity-55 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : editingPartnerId ? (
                  <Save className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>
                  {editingPartnerId ? 'Save Partner Changes' : 'Add Partner to Public Page'}
                </span>
              </button>
            </form>

            {/* Saved Partners List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-[#1B4332]">
                  Featured Partners ({(settings.partners ?? []).length})
                </h4>
                <span className="text-xs text-slate-500">Shown in the Partnership area</span>
              </div>

              {(settings.partners ?? []).length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8 rounded-xl border border-dashed border-slate-200">
                  No partner logos added yet. Upload your first collaborator above.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {(settings.partners ?? []).map((partner, idx, arr) => (
                    <div
                      key={partner.id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5"
                    >
                      <div className="w-24 h-16 rounded-lg bg-[#F8FAFC] border border-slate-100 p-2 flex items-center justify-center shrink-0">
                        <ImageWithFallback
                          src={partner.logoUrl}
                          alt={`${partner.name} logo`}
                          className="max-w-full max-h-full w-auto h-auto object-contain"
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-sm font-semibold text-[#1B4332] truncate">
                          {partner.name}
                        </p>
                        <p className="text-xs font-medium text-[#0F766E]">{partner.category}</p>
                        {partner.description && (
                          <p className="text-xs text-slate-500 line-clamp-1">
                            {partner.description}
                          </p>
                        )}
                        {partner.websiteUrl && (
                          <a
                            href={partner.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-[#0F766E] truncate max-w-full"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate">{partner.websiteUrl}</span>
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-center shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0 || saving}
                          onClick={() => handleMovePartner(idx, -1)}
                          aria-label={`Move ${partner.name} up`}
                          className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35 inline-flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === arr.length - 1 || saving}
                          onClick={() => handleMovePartner(idx, 1)}
                          aria-label={`Move ${partner.name} down`}
                          className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35 inline-flex items-center justify-center cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditPartner(partner)}
                          className="min-h-[36px] px-3 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        {confirmDeletePartnerId === partner.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDeletePartner(partner.id)}
                              className="min-h-[36px] px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePartnerId(null)}
                              className="min-h-[36px] px-2.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePartnerId(partner.id)}
                            aria-label={`Remove ${partner.name}`}
                            className="min-h-[36px] min-w-[36px] rounded-lg border border-red-200 text-red-700 hover:bg-red-50 inline-flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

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
                        <div className="flex flex-wrap items-center gap-2">
                          {onOpenPartnerEmail && (
                            <button
                              type="button"
                              onClick={() => {
                                const audienceMap: Record<PartnerInquiry['partnerType'], EmailAudience> = {
                                  'Barangay Council': 'lgu',
                                  'Youth / School Group': 'school_sk',
                                  'Corporate Sponsor': 'corporate',
                                  'Environmental NGO': 'ngo',
                                };
                                onOpenPartnerEmail({
                                  toEmail: hasEmail ? inq.contactInfo.trim() : '',
                                  organization: inq.organization,
                                  contactName: inq.contactName,
                                  audience: audienceMap[inq.partnerType] ?? 'custom',
                                });
                              }}
                              className="min-h-[34px] px-3 rounded-lg bg-[#1B4332] hover:bg-[#122E22] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Mail className="w-3.5 h-3.5 text-[#D8F3DC]" />
                              <span>Prepare Gmail + PDF</span>
                            </button>
                          )}
                          {hasEmail && !onOpenPartnerEmail && (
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
