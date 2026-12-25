import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ASSETS,
  INITIAL_EVENTS,
  INITIAL_LOGS,
  INITIAL_METRICS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SITE_SETTINGS,
} from '../data/seedData';
import { normalizeActiveMunicipalities } from '../lib/coverage';
import { isSafeHttpUrl, isSafeImageSrc, isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AdvocatePillar,
  BroadcastNotification,
  ChatMessage,
  ChatRoom,
  CommunityComment,
  CommunityCommentReaction,
  CommunityPost,
  CommunityReaction,
  CommunityReactionType,
  CommunityTopic,
  DriveCategory,
  DriveEvent,
  ImpactLogEntry,
  ImpactMetrics,
  PartnerCategory,
  PartnerCollaborator,
  PartnerInquiry,
  PartnerInquiryStatus,
  PublicVolunteerProfile,
  ResetAppDataOptions,
  RsvpRecord,
  SiteSettings,
  TreeWateringRecord,
  UserProfile,
  UserRole,
} from '../types/advocacy';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const STORAGE_KEYS = {
  metrics: 'ugat_metrics_v3',
  events: 'ugat_events_v3',
  logs: 'ugat_logs_v3',
  rsvps: 'ugat_rsvps_v3',
  settings: 'ugat_settings_v3',
  chatRooms: 'ugat_chat_rooms_v3',
  chatMessages: 'ugat_chat_messages_v3',
  notifications: 'ugat_notifications_v3',
  lastReadNotifAt: 'ugat_last_read_notif_v3',
  partnerInquiries: 'ugat_partner_inquiries_v3',
  communityPosts: 'ugat_community_posts_v1',
  communityReactions: 'ugat_community_reactions_v1',
  communityComments: 'ugat_community_comments_v1',
  communityCommentReactions: 'ugat_community_comment_reactions_v1',
  treeWaterings: 'ugat_tree_waterings_v1',
  volunteerGroups: 'ugat_volunteer_groups_v1',
} as const;

function isMissingColumnError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    /column .* does not exist|schema cache/i.test(error.message ?? '')
  );
}

function cleanGroupName(value: string | null | undefined): string {
  return (value ?? '').trim().slice(0, 120);
}

function mergeGroupNames(...lists: Array<Array<string | null | undefined>>): string[] {
  const seen = new Map<string, string>();
  for (const list of lists) {
    for (const raw of list) {
      const trimmed = cleanGroupName(raw);
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) seen.set(key, trimmed);
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function dbCategoryToUi(cat: string): DriveCategory {
  return cat === 'coastal_cleanup' ? 'Coastal Cleanup' : 'Tree/Mangrove Planting';
}

function uiCategoryToDb(cat: DriveCategory): 'coastal_cleanup' | 'tree_mangrove_planting' {
  return cat === 'Coastal Cleanup' ? 'coastal_cleanup' : 'tree_mangrove_planting';
}

function formatDateLabel(isoDate: string): string {
  const parsed = new Date(`${isoDate}T06:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

function generateBadgeCode(eventId: string): string {
  const suffix = eventId.slice(-4).toUpperCase().replace(/[^A-Z0-9]/g, 'X');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `UNL-${suffix}-${rand}`;
}

export interface QuickImpactInput {
  location: string;
  trashKgAdded: number;
  seedlingsAdded: number;
  volunteersAdded: number;
  driveCompleted: boolean;
  note: string;
  groupName?: string;
}

export interface RsvpInput {
  eventId: string;
  fullName: string;
  contact: string;
  barangay: string;
  groupSize: number;
}

export interface PartnerInput {
  organization: string;
  contactName: string;
  contactInfo: string;
  partnerType: PartnerInquiry['partnerType'];
  message: string;
}

export interface PartnerSubmitResult {
  inquiry: PartnerInquiry;
  emailSent: boolean;
  savedToCloud: boolean;
}

function generateInquiryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `inq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizePillars(raw: unknown): AdvocatePillar[] {
  if (!Array.isArray(raw) || raw.length === 0) return INITIAL_SITE_SETTINGS.aboutPillars;
  const cleaned = raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      number: typeof item.number === 'string' && item.number.trim() ? item.number.trim() : `0${idx + 1}.`,
      title: typeof item.title === 'string' ? item.title : '',
      detail: typeof item.detail === 'string' ? item.detail : '',
    }))
    .slice(0, 6);
  return cleaned.length > 0 ? cleaned : INITIAL_SITE_SETTINGS.aboutPillars;
}

function normalizeGalleryUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string' && isSafeImageSrc(item))
    .slice(0, 6);
}

const ALLOWED_PARTNER_CATEGORIES: PartnerCategory[] = [
  'LGU / Barangay',
  'School / Youth',
  'Corporate Sponsor',
  'NGO / Community',
  'Media / Civic',
];

function normalizePartners(raw: unknown): PartnerCollaborator[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: PartnerCollaborator[] = [];
  for (let idx = 0; idx < raw.length && cleaned.length < 40; idx += 1) {
    const item = raw[idx];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = typeof rec.name === 'string' ? rec.name.trim().slice(0, 100) : '';
    const logoUrl = typeof rec.logoUrl === 'string' ? rec.logoUrl.trim() : '';
    if (!name || !isSafeImageSrc(logoUrl)) continue;
    const rawCat = typeof rec.category === 'string' ? rec.category : '';
    const category: PartnerCategory = ALLOWED_PARTNER_CATEGORIES.includes(
      rawCat as PartnerCategory
    )
      ? (rawCat as PartnerCategory)
      : 'NGO / Community';
    const description =
      typeof rec.description === 'string' ? rec.description.trim().slice(0, 220) : '';
    const rawWebsite = typeof rec.websiteUrl === 'string' ? rec.websiteUrl.trim() : '';
    const websiteUrl = rawWebsite && isSafeHttpUrl(rawWebsite) ? rawWebsite : '';
    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 80)
        : `partner-${idx}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`;
    cleaned.push({
      id,
      name,
      logoUrl,
      category,
      ...(description ? { description } : {}),
      ...(websiteUrl ? { websiteUrl } : {}),
    });
  }
  return cleaned;
}

function normalizeSettings(raw: Partial<SiteSettings>): SiteSettings {
  return {
    ...INITIAL_SITE_SETTINGS,
    ...raw,
    advocateImageUrl: isSafeImageSrc(raw.advocateImageUrl)
      ? raw.advocateImageUrl!
      : ASSETS.advocatePortrait,
    advocateGalleryUrls: normalizeGalleryUrls(raw.advocateGalleryUrls),
    aboutPillars: normalizePillars(raw.aboutPillars),
    hideSampleSites: Boolean(raw.hideSampleSites),
    activeMunicipalities: normalizeActiveMunicipalities(raw.activeMunicipalities),
    partners: normalizePartners(raw.partners),
  };
}

export interface CreateEventInput {
  title: string;
  category: DriveCategory;
  dateLabel: string;
  isoDate: string;
  timeLabel: string;
  location: string;
  municipality: string;
  latitude: number;
  longitude: number;
  totalSpots: number;
  description: string;
  assemblyPoint: string;
  bringItems: string;
  leadGroup?: string;
  imageUrl?: string;
}

function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Please choose a JPG, PNG, WebP, or GIF image.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image must be smaller than 4 MB.';
  }
  return null;
}

export function useAdvocacyStore(
  onRealtimeAlert?: (notif: BroadcastNotification) => void,
  onNewPartnerInquiry?: (inquiry: PartnerInquiry) => void
) {
  const [metrics, setMetrics] = useState<ImpactMetrics>(() =>
    readStorage(STORAGE_KEYS.metrics, INITIAL_METRICS)
  );
  const [events, setEvents] = useState<DriveEvent[]>(() =>
    readStorage(STORAGE_KEYS.events, INITIAL_EVENTS)
  );
  const [logs, setLogs] = useState<ImpactLogEntry[]>(() =>
    readStorage(STORAGE_KEYS.logs, INITIAL_LOGS)
  );
  const [rsvps, setRsvps] = useState<RsvpRecord[]>(() =>
    readStorage(STORAGE_KEYS.rsvps, [])
  );
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() =>
    normalizeSettings(readStorage<Partial<SiteSettings>>(STORAGE_KEYS.settings, INITIAL_SITE_SETTINGS))
  );
  const [partnerInquiries, setPartnerInquiries] = useState<PartnerInquiry[]>(() =>
    readStorage(STORAGE_KEYS.partnerInquiries, [])
  );
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>(() =>
    readStorage(STORAGE_KEYS.chatRooms, [])
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    readStorage(STORAGE_KEYS.chatMessages, [])
  );
  const [notifications, setNotifications] = useState<BroadcastNotification[]>(() =>
    readStorage(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );
  const [lastReadNotifAt, setLastReadNotifAt] = useState<string>(() =>
    readStorage(STORAGE_KEYS.lastReadNotifAt, '')
  );
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>(() =>
    readStorage(STORAGE_KEYS.communityPosts, [])
  );
  const [communityReactions, setCommunityReactions] = useState<CommunityReaction[]>(() =>
    readStorage(STORAGE_KEYS.communityReactions, [])
  );
  const [communityComments, setCommunityComments] = useState<CommunityComment[]>(() =>
    readStorage(STORAGE_KEYS.communityComments, [])
  );
  const [communityCommentReactions, setCommunityCommentReactions] = useState<
    CommunityCommentReaction[]
  >(() => readStorage(STORAGE_KEYS.communityCommentReactions, []));
  const [treeWaterings, setTreeWaterings] = useState<TreeWateringRecord[]>(() =>
    readStorage(STORAGE_KEYS.treeWaterings, [])
  );
  const [volunteerGroups, setVolunteerGroups] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.volunteerGroups, [])
  );
  const [publicProfiles, setPublicProfiles] = useState<PublicVolunteerProfile[]>([]);

  const alertCallbackRef = useRef(onRealtimeAlert);
  alertCallbackRef.current = onRealtimeAlert;
  const inquiryCallbackRef = useRef(onNewPartnerInquiry);
  inquiryCallbackRef.current = onNewPartnerInquiry;

  // Persist local cache
  useEffect(() => writeStorage(STORAGE_KEYS.metrics, metrics), [metrics]);
  useEffect(() => writeStorage(STORAGE_KEYS.events, events), [events]);
  useEffect(() => writeStorage(STORAGE_KEYS.logs, logs), [logs]);
  useEffect(() => writeStorage(STORAGE_KEYS.rsvps, rsvps), [rsvps]);
  useEffect(() => writeStorage(STORAGE_KEYS.settings, siteSettings), [siteSettings]);
  useEffect(() => writeStorage(STORAGE_KEYS.partnerInquiries, partnerInquiries), [partnerInquiries]);
  useEffect(() => writeStorage(STORAGE_KEYS.chatRooms, chatRooms), [chatRooms]);
  useEffect(() => writeStorage(STORAGE_KEYS.chatMessages, chatMessages), [chatMessages]);
  useEffect(() => writeStorage(STORAGE_KEYS.notifications, notifications), [notifications]);
  useEffect(() => writeStorage(STORAGE_KEYS.lastReadNotifAt, lastReadNotifAt), [lastReadNotifAt]);
  useEffect(() => writeStorage(STORAGE_KEYS.communityPosts, communityPosts), [communityPosts]);
  useEffect(() => writeStorage(STORAGE_KEYS.communityReactions, communityReactions), [communityReactions]);
  useEffect(() => writeStorage(STORAGE_KEYS.communityComments, communityComments), [communityComments]);
  useEffect(
    () => writeStorage(STORAGE_KEYS.communityCommentReactions, communityCommentReactions),
    [communityCommentReactions]
  );
  useEffect(() => writeStorage(STORAGE_KEYS.treeWaterings, treeWaterings), [treeWaterings]);
  useEffect(() => writeStorage(STORAGE_KEYS.volunteerGroups, volunteerGroups), [volunteerGroups]);

  const mapProfile = (row: Record<string, any>): UserProfile => ({
    id: row.id,
    email: row.email ?? '',
    fullName: row.full_name ?? '',
    bio: row.bio ?? '',
    municipality: row.municipality ?? 'Vigan City',
    barangay: row.barangay ?? '',
    groupName: cleanGroupName(row.group_name),
    avatarUrl: row.avatar_url ?? null,
    role: row.role === 'admin' ? 'admin' : 'volunteer_organizer',
    totalTrashKg: Number(row.total_trash_kg ?? 0),
    totalSeedlingsPlanted: Number(row.total_seedlings_planted ?? 0),
  });

  const loadSupabaseData = useCallback(async (activeUserId: string | null) => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) return;

    const [
      settingsRes,
      eventsRes,
      rsvpsRes,
      logsRes,
      notifsRes,
      cPostsRes,
      cReactsRes,
      cCommentsRes,
      cCommentReactsRes,
      publicProfilesRes,
      treeWateringsRes,
      groupsRes,
    ] = await Promise.all([
      client.from('site_settings').select('*').eq('id', 1).maybeSingle(),
      client.from('events').select('*').order('event_date', { ascending: true }),
      activeUserId
        ? client.from('rsvps').select('*').order('created_at', { ascending: false })
        : Promise.resolve({ data: [] as Record<string, any>[], error: null }),
      client.from('impact_logs').select('*').order('created_at', { ascending: false }).limit(200),
      client.from('notifications').select('*').order('created_at', { ascending: false }).limit(30),
      client.from('community_posts').select('*').order('created_at', { ascending: false }).limit(200),
      client.from('community_post_reactions').select('*'),
      client.from('community_comments').select('*').order('created_at', { ascending: true }).limit(1000),
      client.from('community_comment_reactions').select('*'),
      client.rpc('get_public_profiles'),
      client.from('volunteer_tree_waterings').select('*').order('created_at', { ascending: false }),
      client.from('volunteer_groups').select('name').order('name', { ascending: true }),
    ]);

    if (settingsRes.data) {
      const d = settingsRes.data;
      setSiteSettings((prev) => ({
        appName: d.app_name || INITIAL_SITE_SETTINGS.appName,
        tagline: d.tagline || INITIAL_SITE_SETTINGS.tagline,
        heroHeadline: d.hero_headline || INITIAL_SITE_SETTINGS.heroHeadline,
        heroSubtext: d.hero_subtext || INITIAL_SITE_SETTINGS.heroSubtext,
        aboutEyebrow: d.about_eyebrow || INITIAL_SITE_SETTINGS.aboutEyebrow,
        aboutTitle: d.about_title || INITIAL_SITE_SETTINGS.aboutTitle,
        aboutMission: d.about_mission || INITIAL_SITE_SETTINGS.aboutMission,
        aboutStory: d.about_story || INITIAL_SITE_SETTINGS.aboutStory,
        advocateName: d.advocate_name || INITIAL_SITE_SETTINGS.advocateName,
        advocateRole: d.advocate_role ?? INITIAL_SITE_SETTINGS.advocateRole,
        advocateImageUrl: isSafeImageSrc(d.advocate_image_url)
          ? d.advocate_image_url
          : INITIAL_SITE_SETTINGS.advocateImageUrl,
        advocateGalleryUrls: normalizeGalleryUrls(d.advocate_gallery_urls),
        aboutPillars: normalizePillars(d.about_pillars),
        facebookUrl: isSafeHttpUrl(d.facebook_url) ? d.facebook_url : 'https://facebook.com',
        instagramUrl: isSafeHttpUrl(d.instagram_url) ? d.instagram_url : 'https://instagram.com',
        tiktokUrl: isSafeHttpUrl(d.tiktok_url) ? d.tiktok_url : 'https://tiktok.com',
        contactEmail: d.contact_email || INITIAL_SITE_SETTINGS.contactEmail,
        footerText: d.footer_text || INITIAL_SITE_SETTINGS.footerText,
        hideSampleSites:
          typeof d.hide_sample_sites === 'boolean'
            ? d.hide_sample_sites
            : prev.hideSampleSites,
        activeMunicipalities: Array.isArray(d.active_municipalities)
          ? normalizeActiveMunicipalities(d.active_municipalities)
          : prev.activeMunicipalities,
        partners: Array.isArray(d.partners) ? normalizePartners(d.partners) : prev.partners,
      }));
    }

    const rsvpRows = rsvpsRes.data ?? [];
    const mappedEvents: DriveEvent[] = (eventsRes.data ?? []).map((e: Record<string, any>) => {
      const spotsTaken = rsvpRows
        .filter((r: Record<string, any>) => r.event_id === e.id && r.status !== 'cancelled')
        .reduce((sum: number, r: Record<string, any>) => sum + Number(r.group_size || 1), 0);

      return {
        id: e.id,
        title: e.title,
        category: dbCategoryToUi(e.category),
        isoDate: e.event_date,
        dateLabel: formatDateLabel(e.event_date),
        timeLabel: e.end_time || '6:00 AM – 9:30 AM',
        location: e.location_name,
        municipality: e.municipality,
        latitude: Number(e.latitude),
        longitude: Number(e.longitude),
        totalSpots: Number(e.max_volunteers),
        spotsTaken,
        imageUrl:
          e.after_image_url ||
          e.cover_image_url ||
          (e.category === 'coastal_cleanup'
            ? '/src/assets/images/vigan_coastal_clean_1797655222247.jpg'
            : '/src/assets/images/cabugao_mangrove_site_1797655221338.jpg'),
        description: e.description || '',
        assemblyPoint: e.assembly_point || e.location_name,
        bringItems: e.bring_items || 'Reusable water bottle, sun hat, and sturdy footwear',
        createdBy: e.created_by,
        leadGroup: cleanGroupName(e.lead_group),
        isCompleted: Boolean(e.is_completed),
        trashCollectedKg: Number(e.trash_collected_kg ?? 0),
        seedlingsPlanted: Number(e.seedlings_planted ?? 0),
        beforeImageUrl: e.before_image_url ?? undefined,
        afterImageUrl: e.after_image_url ?? undefined,
      };
    });
    if (eventsRes.data) setEvents(mappedEvents);

    if (rsvpsRes.data) {
      setRsvps(
        rsvpsRes.data.map((r: Record<string, any>) => {
          const evt = mappedEvents.find((e) => e.id === r.event_id);
          return {
            id: r.id,
            badgeCode: r.badge_code,
            eventId: r.event_id,
            eventTitle: evt?.title ?? 'Ugat ng Lakbay Drive',
            eventDate: evt?.dateLabel ?? '',
            eventLocation: evt ? `${evt.location}, ${evt.municipality}` : 'Ilocos Sur',
            eventCategory: evt?.category ?? 'Coastal Cleanup',
            userId: r.user_id,
            fullName: r.full_name || 'Eco-Volunteer',
            contact: r.contact || '',
            barangay: r.barangay || '',
            groupSize: Number(r.group_size || 1),
            createdAt: r.created_at,
          };
        })
      );
    }

    if (logsRes.data) {
      const mappedLogs: ImpactLogEntry[] = logsRes.data.map((l: Record<string, any>) => ({
        id: l.id,
        timestamp: l.created_at,
        location: l.location,
        trashKgAdded: Number(l.trash_kg_added || 0),
        seedlingsAdded: Number(l.seedlings_added || 0),
        volunteersAdded: Number(l.volunteers_added || 0),
        driveCompleted: Boolean(l.drive_completed),
        note: l.note || '',
        groupName: cleanGroupName(l.group_name),
      }));
      setLogs(mappedLogs);

      if (eventsRes.data) {
        const trashSum = mappedLogs.reduce((s, l) => s + l.trashKgAdded, 0);
        const seedSum = mappedLogs.reduce((s, l) => s + l.seedlingsAdded, 0);
        const volSum = rsvpRows
          .filter((r: Record<string, any>) => r.status !== 'cancelled')
          .reduce((s: number, r: Record<string, any>) => s + Number(r.group_size || 1), 0);
        const drivesSum = mappedEvents.filter((e) => e.isCompleted).length;
        setMetrics({
          trashKg: trashSum,
          seedlingsPlanted: seedSum,
          activeVolunteers: volSum,
          drivesCompleted: drivesSum,
          lastUpdated: new Date().toISOString(),
        });
      }
    }

    if (notifsRes.data) {
      setNotifications(
        notifsRes.data.map((n: Record<string, any>) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          sentByName: n.sent_by_name || 'Admin',
          recipientCount: Number(n.recipient_count || 0),
          createdAt: n.created_at,
        }))
      );
    }

    if (cPostsRes.data && !cPostsRes.error) {
      setCommunityPosts(
        cPostsRes.data
          .filter((p: Record<string, any>) => p.moderation_status !== 'rejected')
          .map((p: Record<string, any>) => ({
            id: p.id,
            authorId: p.author_id,
            authorName: p.author_name || 'Eco-Volunteer',
            authorAvatarUrl: p.author_avatar_url ?? null,
            authorRole: p.author_role === 'admin' ? 'admin' : 'volunteer_organizer',
            topic: (p.topic || 'Coastal Cleanup') as CommunityTopic,
            location: p.location || '',
            body: p.body || '',
            imageUrl: isSafeImageSrc(p.image_url) ? p.image_url : null,
            moderationStatus:
              p.moderation_status === 'approved' || p.moderation_status === 'rejected'
                ? p.moderation_status
                : 'pending_review',
            moderationReason: p.moderation_reason || '',
            createdAt: p.created_at,
          }))
      );
    }

    if (cReactsRes.data && !cReactsRes.error) {
      setCommunityReactions(
        cReactsRes.data
          .filter((r: Record<string, any>) => r.reaction_type === 'tree' || r.reaction_type === 'water')
          .map((r: Record<string, any>) => ({
            id: r.id,
            postId: r.post_id,
            userId: r.user_id,
            reactionType: r.reaction_type as CommunityReactionType,
            createdAt: r.created_at,
          }))
      );
    }

    if (cCommentsRes.data && !cCommentsRes.error) {
      setCommunityComments(
        cCommentsRes.data.map((c: Record<string, any>) => ({
          id: c.id,
          postId: c.post_id,
          parentCommentId: c.parent_comment_id ?? null,
          authorId: c.author_id,
          authorName: c.author_name || 'Eco-Volunteer',
          authorAvatarUrl: c.author_avatar_url ?? null,
          authorRole: c.author_role === 'admin' ? 'admin' : 'volunteer_organizer',
          body: c.body || '',
          createdAt: c.created_at,
        }))
      );
    }

    if (cCommentReactsRes.data && !cCommentReactsRes.error) {
      setCommunityCommentReactions(
        cCommentReactsRes.data
          .filter((r: Record<string, any>) => r.reaction_type === 'tree' || r.reaction_type === 'water')
          .map((r: Record<string, any>) => ({
            id: r.id,
            commentId: r.comment_id,
            userId: r.user_id,
            reactionType: r.reaction_type as CommunityReactionType,
            createdAt: r.created_at,
          }))
      );
    }

    if (Array.isArray(publicProfilesRes.data) && !publicProfilesRes.error) {
      setPublicProfiles(
        publicProfilesRes.data.map((p: Record<string, any>) => ({
          id: p.id,
          fullName: p.full_name || 'Eco-Volunteer',
          bio: p.bio || '',
          municipality: p.municipality || 'Ilocos Sur',
          barangay: p.barangay || '',
          groupName: cleanGroupName(p.group_name),
          avatarUrl: isSafeImageSrc(p.avatar_url) ? p.avatar_url : null,
          role: p.role === 'admin' ? 'admin' : 'volunteer_organizer',
          totalTrashKg: Number(p.total_trash_kg ?? 0),
          totalSeedlingsPlanted: Number(p.total_seedlings_planted ?? 0),
          createdAt: p.created_at || undefined,
        }))
      );
    }

    if (groupsRes.data && !groupsRes.error) {
      const dbGroups = (groupsRes.data as Array<{ name?: string }>).map((g) => g.name ?? '');
      setVolunteerGroups((prev) =>
        mergeGroupNames(
          dbGroups,
          prev,
          mappedEvents.map((e) => e.leadGroup)
        )
      );
    } else if (mappedEvents.length > 0) {
      setVolunteerGroups((prev) =>
        mergeGroupNames(
          prev,
          mappedEvents.map((e) => e.leadGroup)
        )
      );
    }

    if (treeWateringsRes.data && !treeWateringsRes.error) {
      setTreeWaterings(
        treeWateringsRes.data.map((w: Record<string, any>) => ({
          id: w.id,
          ownerId: w.owner_id,
          watererId: w.waterer_id,
          eventId: w.event_id,
          createdAt: w.created_at,
        }))
      );
    }

    // Load auth-protected chat rooms, messages, profiles, and (for admins) partner inquiries
    if (activeUserId) {
      const [roomsRes, membersRes, msgsRes, profilesRes, inquiriesRes] = await Promise.all([
        client.from('chat_rooms').select('*').order('created_at', { ascending: false }),
        client.from('chat_room_members').select('*'),
        client.from('chat_messages').select('*').order('created_at', { ascending: true }).limit(400),
        client.from('profiles').select('*').order('full_name', { ascending: true }),
        client.from('partner_inquiries').select('*').order('created_at', { ascending: false }).limit(100),
      ]);

      if (profilesRes.data) {
        setUsers(profilesRes.data.map(mapProfile));
        const mine = profilesRes.data.find((p: Record<string, any>) => p.id === activeUserId);
        if (mine) setCurrentUser(mapProfile(mine));
      }

      if (inquiriesRes.data && !inquiriesRes.error) {
        setPartnerInquiries(
          inquiriesRes.data.map((row: Record<string, any>) => ({
            id: row.id,
            organization: row.organization || '',
            contactName: row.contact_name || '',
            contactInfo: row.contact_info || '',
            partnerType: (row.partner_type || 'Barangay Council') as PartnerInquiry['partnerType'],
            message: row.message || '',
            status:
              row.status === 'reviewed' || row.status === 'contacted'
                ? row.status
                : 'new',
            emailNotificationSent: Boolean(row.email_notification_sent),
            notifiedEmails: Array.isArray(row.notified_emails) ? row.notified_emails : [],
            createdAt: row.created_at,
          }))
        );
      }

      if (roomsRes.data) {
        const members = membersRes.data ?? [];
        setChatRooms(
          roomsRes.data.map((rm: Record<string, any>) => ({
            id: rm.id,
            eventId: rm.event_id,
            name: rm.name,
            memberIds: members
              .filter((m: Record<string, any>) => m.room_id === rm.id)
              .map((m: Record<string, any>) => m.user_id),
            createdAt: rm.created_at,
          }))
        );
      }

      if (msgsRes.data) {
        setChatMessages(
          msgsRes.data.map((m: Record<string, any>) => ({
            id: m.id,
            roomId: m.room_id,
            senderId: m.sender_id,
            senderName: m.sender_name || 'Eco-Volunteer',
            senderRole: m.sender_role === 'admin' ? 'admin' : 'volunteer_organizer',
            body: m.body || '',
            imageUrl: m.image_url ?? null,
            createdAt: m.created_at,
          }))
        );
      }
    } else {
      setRsvps([]);
      setChatRooms([]);
      setChatMessages([]);
      setUsers([]);
      setPartnerInquiries([]);
    }
  }, []);

  // Auth & Realtime Subscriptions
  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    const init = async () => {
      const { data: { session } } = await client.auth.getSession();
      if (!mounted) return;
      const uid = session?.user?.id ?? null;
      if (uid) {
        const { data: prof } = await client.from('profiles').select('*').eq('id', uid).maybeSingle();
        if (mounted && prof) setCurrentUser(mapProfile(prof));
      }
      await loadSupabaseData(uid);
      if (mounted) setAuthLoading(false);
    };
    init();

    const { data: authSub } = client.auth.onAuthStateChange(async (_event, session) => {
      const uid = session?.user?.id ?? null;
      if (!uid) {
        setCurrentUser(null);
      } else {
        const { data: prof } = await client.from('profiles').select('*').eq('id', uid).maybeSingle();
        if (prof) setCurrentUser(mapProfile(prof));
      }
      await loadSupabaseData(uid);
    });

    // Realtime channels
    const rtChannel = client
      .channel('ugat-live-sync')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const m = payload.new as Record<string, any>;
          const incoming: ChatMessage = {
            id: m.id,
            roomId: m.room_id,
            senderId: m.sender_id,
            senderName: m.sender_name || 'Eco-Volunteer',
            senderRole: m.sender_role === 'admin' ? 'admin' : 'volunteer_organizer',
            body: m.body || '',
            imageUrl: m.image_url ?? null,
            createdAt: m.created_at,
          };
          setChatMessages((prev) =>
            prev.some((x) => x.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const oldId = (payload.old as Record<string, any>)?.id;
          if (!oldId) return;
          setChatMessages((prev) => prev.filter((x) => x.id !== oldId));
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        (payload) => {
          const n = payload.new as Record<string, any>;
          const incoming: BroadcastNotification = {
            id: n.id,
            title: n.title,
            body: n.body,
            sentByName: n.sent_by_name || 'Admin',
            recipientCount: Number(n.recipient_count || 0),
            createdAt: n.created_at,
          };
          setNotifications((prev) =>
            prev.some((x) => x.id === incoming.id) ? prev : [incoming, ...prev]
          );
          alertCallbackRef.current?.(incoming);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'site_settings' },
        (payload) => {
          const d = payload.new as Record<string, any>;
          setSiteSettings((prev) => ({
            ...prev,
            heroHeadline: d.hero_headline ?? prev.heroHeadline,
            heroSubtext: d.hero_subtext ?? prev.heroSubtext,
            aboutEyebrow: d.about_eyebrow ?? prev.aboutEyebrow,
            aboutTitle: d.about_title ?? prev.aboutTitle,
            aboutMission: d.about_mission ?? prev.aboutMission,
            aboutStory: d.about_story ?? prev.aboutStory,
            advocateName: d.advocate_name ?? prev.advocateName,
            advocateRole: d.advocate_role ?? prev.advocateRole,
            advocateImageUrl: isSafeImageSrc(d.advocate_image_url)
              ? d.advocate_image_url
              : prev.advocateImageUrl,
            advocateGalleryUrls: Array.isArray(d.advocate_gallery_urls)
              ? normalizeGalleryUrls(d.advocate_gallery_urls)
              : prev.advocateGalleryUrls,
            aboutPillars: Array.isArray(d.about_pillars)
              ? normalizePillars(d.about_pillars)
              : prev.aboutPillars,
            facebookUrl: d.facebook_url && isSafeHttpUrl(d.facebook_url) ? d.facebook_url : prev.facebookUrl,
            instagramUrl: d.instagram_url && isSafeHttpUrl(d.instagram_url) ? d.instagram_url : prev.instagramUrl,
            tiktokUrl: d.tiktok_url && isSafeHttpUrl(d.tiktok_url) ? d.tiktok_url : prev.tiktokUrl,
            contactEmail: d.contact_email ?? prev.contactEmail,
            footerText: d.footer_text ?? prev.footerText,
            hideSampleSites:
              typeof d.hide_sample_sites === 'boolean'
                ? d.hide_sample_sites
                : prev.hideSampleSites,
            activeMunicipalities: Array.isArray(d.active_municipalities)
              ? normalizeActiveMunicipalities(d.active_municipalities)
              : prev.activeMunicipalities,
            partners: Array.isArray(d.partners) ? normalizePartners(d.partners) : prev.partners,
          }));
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'partner_inquiries' },
        (payload) => {
          const row = payload.new as Record<string, any>;
          const incoming: PartnerInquiry = {
            id: row.id,
            organization: row.organization || '',
            contactName: row.contact_name || '',
            contactInfo: row.contact_info || '',
            partnerType: (row.partner_type || 'Barangay Council') as PartnerInquiry['partnerType'],
            message: row.message || '',
            status:
              row.status === 'reviewed' || row.status === 'contacted'
                ? row.status
                : 'new',
            emailNotificationSent: Boolean(row.email_notification_sent),
            notifiedEmails: Array.isArray(row.notified_emails) ? row.notified_emails : [],
            createdAt: row.created_at,
          };
          setPartnerInquiries((prev) =>
            prev.some((x) => x.id === incoming.id) ? prev : [incoming, ...prev]
          );
          inquiryCallbackRef.current?.(incoming);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'events' },
        () => {
          client.auth.getSession().then(({ data }) => {
            loadSupabaseData(data.session?.user?.id ?? null);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_rooms' },
        () => {
          client.auth.getSession().then(({ data }) => {
            loadSupabaseData(data.session?.user?.id ?? null);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_room_members' },
        () => {
          client.auth.getSession().then(({ data }) => {
            loadSupabaseData(data.session?.user?.id ?? null);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'impact_logs' },
        () => {
          client.auth.getSession().then(({ data }) => {
            loadSupabaseData(data.session?.user?.id ?? null);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'notifications' },
        () => {
          client.auth.getSession().then(({ data }) => {
            loadSupabaseData(data.session?.user?.id ?? null);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'community_posts' },
        () => {
          client.auth.getSession().then(({ data }) => {
            loadSupabaseData(data.session?.user?.id ?? null);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'community_post_reactions' },
        () => {
          client.auth.getSession().then(({ data }) => {
            loadSupabaseData(data.session?.user?.id ?? null);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'community_comments' },
        () => {
          client.auth.getSession().then(({ data }) => {
            loadSupabaseData(data.session?.user?.id ?? null);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'community_comment_reactions' },
        () => {
          client.auth.getSession().then(({ data }) => {
            loadSupabaseData(data.session?.user?.id ?? null);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'volunteer_tree_waterings' },
        () => {
          client.auth.getSession().then(({ data }) => {
            loadSupabaseData(data.session?.user?.id ?? null);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'volunteer_groups' },
        () => {
          client.auth.getSession().then(({ data }) => {
            loadSupabaseData(data.session?.user?.id ?? null);
          });
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
      client.removeChannel(rtChannel);
    };
  }, [loadSupabaseData]);

  // STRICT CHAT FILTER: User ONLY sees chat rooms for drives they joined (RSVPed to or created), unless Admin!
  const myChatRooms = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return chatRooms;

    const joinedEventIds = new Set<string>([
      ...rsvps.filter((r) => r.userId === currentUser.id).map((r) => r.eventId),
      ...events.filter((e) => e.createdBy === currentUser.id).map((e) => e.id),
    ]);

    return chatRooms.filter(
      (room) =>
        room.memberIds.includes(currentUser.id) || joinedEventIds.has(room.eventId)
    );
  }, [currentUser, chatRooms, rsvps, events]);

  const unreadNotificationsCount = useMemo(() => {
    if (!lastReadNotifAt) return notifications.length;
    const cutoff = new Date(lastReadNotifAt).getTime();
    return notifications.filter((n) => new Date(n.createdAt).getTime() > cutoff).length;
  }, [notifications, lastReadNotifAt]);

  const markNotificationsRead = useCallback(() => {
    setLastReadNotifAt(new Date().toISOString());
  }, []);

  // REAL Google Sign-In / Sign-Up (no sample accounts!)
  const signInWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error(
        'Google Sign-In is temporarily unavailable right now. Please check back shortly.'
      );
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
  }, []);

  const uploadImageToBucket = useCallback(
    async (
      bucket: 'avatars' | 'event-photos' | 'chat-photos' | 'community-photos',
      folder: string,
      file: File
    ): Promise<string> => {
      const validationError = validateImageFile(file);
      if (validationError) throw new Error(validationError);

      if (isSupabaseConfigured && supabase) {
        const ext = (file.name.split('.').pop() || 'jpg').replace(/[^a-z0-9]/gi, '').toLowerCase();
        const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await supabase.storage.from(bucket).upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });
        if (error) throw error;
        const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
        return data.publicUrl;
      }

      // Fallback local DataURL preview when Supabase Storage isn't configured yet
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === 'string'
            ? resolve(reader.result)
            : reject(new Error('Could not read image.'));
        reader.onerror = () => reject(new Error('Could not read image.'));
        reader.readAsDataURL(file);
      });
    },
    []
  );

  const updateCurrentProfile = useCallback(
    async (
      patch: Partial<
        Pick<UserProfile, 'fullName' | 'bio' | 'municipality' | 'barangay' | 'groupName' | 'avatarUrl'>
      >
    ) => {
      if (!currentUser) return;
      const cleanPatch = {
        ...patch,
        ...(patch.groupName !== undefined ? { groupName: cleanGroupName(patch.groupName) } : {}),
      };
      setCurrentUser((prev) => (prev ? { ...prev, ...cleanPatch } : prev));
      setUsers((prev) =>
        prev.map((u) => (u.id === currentUser.id ? { ...u, ...cleanPatch } : u))
      );
      setPublicProfiles((prev) =>
        prev.map((p) => (p.id === currentUser.id ? { ...p, ...cleanPatch } : p))
      );
      if (cleanPatch.groupName) {
        setVolunteerGroups((prev) => mergeGroupNames(prev, [cleanPatch.groupName]));
      }

      if (isSupabaseConfigured && supabase) {
        const updatePayload: Record<string, unknown> = {
          full_name: cleanPatch.fullName,
          bio: cleanPatch.bio,
          municipality: cleanPatch.municipality,
          barangay: cleanPatch.barangay,
          avatar_url: cleanPatch.avatarUrl,
          updated_at: new Date().toISOString(),
        };
        if (cleanPatch.groupName !== undefined) {
          updatePayload.group_name = cleanPatch.groupName;
        }
        const { error } = await supabase
          .from('profiles')
          .update(updatePayload)
          .eq('id', currentUser.id);
        if (error && isMissingColumnError(error)) {
          delete updatePayload.group_name;
          await supabase.from('profiles').update(updatePayload).eq('id', currentUser.id);
        }
      }
    },
    [currentUser]
  );

  const updateUserRole = useCallback(
    async (userId: string, nextRole: UserRole) => {
      if (currentUser?.role !== 'admin') return false;
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: nextRole } : u))
      );
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('profiles').update({ role: nextRole }).eq('id', userId);
        if (error) return false;
      }
      return true;
    },
    [currentUser?.role]
  );

  const logQuickImpact = useCallback(
    async (input: QuickImpactInput) => {
      const cleanedGroup = cleanGroupName(input.groupName);
      const entry: ImpactLogEntry = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        location: input.location.trim() || 'Ilocos Sur Field Drive',
        trashKgAdded: Math.max(0, input.trashKgAdded),
        seedlingsAdded: Math.max(0, input.seedlingsAdded),
        volunteersAdded: Math.max(0, input.volunteersAdded),
        driveCompleted: input.driveCompleted,
        note: input.note.trim() || 'Live impact tally logged on site.',
        groupName: cleanedGroup,
      };

      setMetrics((prev) => ({
        trashKg: prev.trashKg + entry.trashKgAdded,
        seedlingsPlanted: prev.seedlingsPlanted + entry.seedlingsAdded,
        activeVolunteers: prev.activeVolunteers + entry.volunteersAdded,
        drivesCompleted: prev.drivesCompleted + (entry.driveCompleted ? 1 : 0),
        lastUpdated: entry.timestamp,
      }));
      setLogs((prev) => [entry, ...prev].slice(0, 200));
      if (cleanedGroup) {
        setVolunteerGroups((prev) => mergeGroupNames(prev, [cleanedGroup]));
      }

      if (isSupabaseConfigured && supabase && currentUser) {
        const insertPayload: Record<string, unknown> = {
          location: entry.location,
          trash_kg_added: entry.trashKgAdded,
          seedlings_added: entry.seedlingsAdded,
          volunteers_added: entry.volunteersAdded,
          drive_completed: entry.driveCompleted,
          note: entry.note,
          logged_by: currentUser.id,
          group_name: cleanedGroup,
        };
        const { error } = await supabase.from('impact_logs').insert(insertPayload);
        if (error && isMissingColumnError(error)) {
          delete insertPayload.group_name;
          await supabase.from('impact_logs').insert(insertPayload);
        }
      }
      return entry;
    },
    [currentUser]
  );

  const submitRsvp = useCallback(
    async (input: RsvpInput): Promise<RsvpRecord | null> => {
      const targetEvent = events.find((e) => e.id === input.eventId);
      if (!targetEvent) return null;

      const spotsLeft = Math.max(0, targetEvent.totalSpots - targetEvent.spotsTaken);
      const seatsBooked = Math.min(Math.max(1, input.groupSize), Math.max(1, spotsLeft));

      if (isSupabaseConfigured && supabase && currentUser) {
        const { data, error } = await supabase
          .from('rsvps')
          .upsert(
            {
              event_id: targetEvent.id,
              user_id: currentUser.id,
              full_name: input.fullName.trim(),
              contact: input.contact.trim(),
              barangay: input.barangay.trim(),
              group_size: seatsBooked,
              status: 'confirmed',
            },
            { onConflict: 'event_id,user_id' }
          )
          .select('*')
          .single();

        if (error || !data) throw error ?? new Error('Unable to save RSVP.');

        const record: RsvpRecord = {
          id: data.id,
          badgeCode: data.badge_code,
          eventId: targetEvent.id,
          eventTitle: targetEvent.title,
          eventDate: targetEvent.dateLabel,
          eventLocation: `${targetEvent.location}, ${targetEvent.municipality}`,
          eventCategory: targetEvent.category,
          userId: currentUser.id,
          fullName: data.full_name,
          contact: data.contact,
          barangay: data.barangay,
          groupSize: Number(data.group_size || seatsBooked),
          createdAt: data.created_at,
        };
        await loadSupabaseData(currentUser.id);
        return record;
      }

      const record: RsvpRecord = {
        id: `rsvp-${Date.now()}`,
        badgeCode: generateBadgeCode(targetEvent.id),
        eventId: targetEvent.id,
        eventTitle: targetEvent.title,
        eventDate: targetEvent.dateLabel,
        eventLocation: `${targetEvent.location}, ${targetEvent.municipality}`,
        eventCategory: targetEvent.category,
        userId: currentUser?.id,
        fullName: input.fullName.trim(),
        contact: input.contact.trim(),
        barangay: input.barangay.trim(),
        groupSize: seatsBooked,
        createdAt: new Date().toISOString(),
      };

      setEvents((prev) =>
        prev.map((evt) =>
          evt.id === targetEvent.id
            ? { ...evt, spotsTaken: Math.min(evt.totalSpots, evt.spotsTaken + seatsBooked) }
            : evt
        )
      );
      setMetrics((prev) => ({
        ...prev,
        activeVolunteers: prev.activeVolunteers + seatsBooked,
        lastUpdated: record.createdAt,
      }));
      setRsvps((prev) => [record, ...prev]);

      if (currentUser) {
        setChatRooms((prev) => {
          const exists = prev.some((room) => room.eventId === targetEvent.id);
          if (!exists) {
            return [
              {
                id: `room-${targetEvent.id}`,
                eventId: targetEvent.id,
                name: `${targetEvent.title} — Group Chat`,
                memberIds: [currentUser.id],
                createdAt: record.createdAt,
              },
              ...prev,
            ];
          }
          return prev.map((room) =>
            room.eventId === targetEvent.id && !room.memberIds.includes(currentUser.id)
              ? { ...room, memberIds: [...room.memberIds, currentUser.id] }
              : room
          );
        });
      }

      return record;
    },
    [events, currentUser, loadSupabaseData]
  );

  // ANY signed-in Volunteer/Organizer or Admin can create a drive
  const createEvent = useCallback(
    async (input: CreateEventInput): Promise<DriveEvent | null> => {
      if (!currentUser) return null;
      const cleanedLeadGroup = cleanGroupName(input.leadGroup);
      if (cleanedLeadGroup) {
        setVolunteerGroups((prev) => mergeGroupNames(prev, [cleanedLeadGroup]));
      }

      if (isSupabaseConfigured && supabase) {
        const insertPayload: Record<string, unknown> = {
          title: input.title.trim(),
          category: uiCategoryToDb(input.category),
          event_date: input.isoDate,
          end_time: input.timeLabel.trim() || '6:00 AM – 9:30 AM',
          location_name: input.location.trim(),
          municipality: input.municipality.trim(),
          assembly_point: input.assemblyPoint.trim() || input.location.trim(),
          bring_items: input.bringItems.trim() || 'Reusable water bottle, sun hat, and sturdy footwear',
          latitude: input.latitude,
          longitude: input.longitude,
          max_volunteers: Math.max(5, input.totalSpots),
          description: input.description.trim(),
          created_by: currentUser.id,
          lead_group: cleanedLeadGroup,
        };

        let { data, error } = await supabase
          .from('events')
          .insert(insertPayload)
          .select('*')
          .single();

        if (error && isMissingColumnError(error)) {
          delete insertPayload.lead_group;
          const retry = await supabase.from('events').insert(insertPayload).select('*').single();
          data = retry.data;
          error = retry.error;
        }

        if (error || !data) throw error ?? new Error('Unable to create drive.');
        if (cleanedLeadGroup) {
          // Safe best-effort registration in case DB trigger isn't installed yet
          await supabase
            .from('volunteer_groups')
            .insert({ name: cleanedLeadGroup, created_by: currentUser.id })
            .then(() => undefined, () => undefined);
        }
        await loadSupabaseData(currentUser.id);
        return {
          id: data.id,
          title: data.title,
          category: dbCategoryToUi(data.category),
          dateLabel: formatDateLabel(data.event_date),
          isoDate: data.event_date,
          timeLabel: data.end_time,
          location: data.location_name,
          municipality: data.municipality,
          latitude: Number(data.latitude),
          longitude: Number(data.longitude),
          totalSpots: Number(data.max_volunteers),
          spotsTaken: 0,
          imageUrl:
            data.cover_image_url ||
            (data.category === 'coastal_cleanup'
              ? '/src/assets/images/vigan_coastal_clean_1797655222247.jpg'
              : '/src/assets/images/cabugao_mangrove_site_1797655221338.jpg'),
          description: data.description,
          assemblyPoint: data.assembly_point,
          bringItems: data.bring_items,
          createdBy: data.created_by,
          leadGroup: cleanGroupName(data.lead_group) || cleanedLeadGroup,
        };
      }

      const id = `evt-${Date.now()}`;
      const newEvent: DriveEvent = {
        id,
        title: input.title.trim(),
        category: input.category,
        dateLabel: input.dateLabel,
        isoDate: input.isoDate,
        timeLabel: input.timeLabel.trim() || '6:00 AM – 9:30 AM',
        location: input.location.trim(),
        municipality: input.municipality.trim(),
        latitude: input.latitude,
        longitude: input.longitude,
        totalSpots: Math.max(5, input.totalSpots),
        spotsTaken: 1,
        imageUrl:
          input.imageUrl ||
          (input.category === 'Coastal Cleanup'
            ? '/src/assets/images/vigan_coastal_clean_1797655222247.jpg'
            : '/src/assets/images/cabugao_mangrove_site_1797655221338.jpg'),
        description: input.description.trim(),
        assemblyPoint: input.assemblyPoint.trim() || input.location.trim(),
        bringItems: input.bringItems.trim() || 'Reusable water bottle, sun hat, and sturdy footwear',
        createdBy: currentUser.id,
        leadGroup: cleanedLeadGroup,
        isCompleted: false,
        trashCollectedKg: 0,
        seedlingsPlanted: 0,
      };
      setEvents((prev) => [newEvent, ...prev]);

      setChatRooms((prev) => [
        {
          id: `room-${id}`,
          eventId: id,
          name: `${newEvent.title} — Group Chat`,
          memberIds: [currentUser.id],
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      return newEvent;
    },
    [currentUser, loadSupabaseData]
  );

  // Creator/Organizer or Admin can delete a drive
  const deleteEvent = useCallback(
    async (eventId: string): Promise<boolean> => {
      if (!currentUser) return false;
      const target = events.find((e) => e.id === eventId);
      if (!target) return false;

      const canDelete =
        currentUser.role === 'admin' || target.createdBy === currentUser.id;
      if (!canDelete) return false;

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('events').delete().eq('id', eventId);
        if (error) return false;
        await loadSupabaseData(currentUser.id);
        return true;
      }

      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      setChatRooms((prev) => prev.filter((r) => r.eventId !== eventId));
      setRsvps((prev) => prev.filter((r) => r.eventId !== eventId));
      return true;
    },
    [currentUser, events, loadSupabaseData]
  );

  const completeEventWithImpact = useCallback(
    async (
      eventId: string,
      payload: {
        trashKg: number;
        seedlings: number;
        beforeImageUrl?: string;
        afterImageUrl?: string;
      }
    ) => {
      if (!currentUser) return false;
      const target = events.find((e) => e.id === eventId);
      if (!target) return false;

      if (isSupabaseConfigured && supabase) {
        await supabase
          .from('events')
          .update({
            is_completed: true,
            trash_collected_kg: (target.trashCollectedKg ?? 0) + Math.max(0, payload.trashKg),
            seedlings_planted: (target.seedlingsPlanted ?? 0) + Math.max(0, payload.seedlings),
            before_image_url: payload.beforeImageUrl ?? target.beforeImageUrl ?? null,
            after_image_url: payload.afterImageUrl ?? target.afterImageUrl ?? null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', eventId);
      }

      setEvents((prev) =>
        prev.map((evt) =>
          evt.id === eventId
            ? {
                ...evt,
                isCompleted: true,
                trashCollectedKg: (evt.trashCollectedKg ?? 0) + Math.max(0, payload.trashKg),
                seedlingsPlanted: (evt.seedlingsPlanted ?? 0) + Math.max(0, payload.seedlings),
                beforeImageUrl: payload.beforeImageUrl ?? evt.beforeImageUrl,
                afterImageUrl: payload.afterImageUrl ?? evt.afterImageUrl,
                imageUrl: payload.afterImageUrl ?? evt.imageUrl,
              }
            : evt
        )
      );

      await logQuickImpact({
        location: `${target.location}, ${target.municipality}`,
        trashKgAdded: Math.max(0, payload.trashKg),
        seedlingsAdded: Math.max(0, payload.seedlings),
        volunteersAdded: 0,
        driveCompleted: !target.isCompleted,
        note: `Completion log for ${target.title}.`,
        groupName: cleanGroupName(target.leadGroup),
      });
      return true;
    },
    [currentUser, events, logQuickImpact]
  );

  const sendChatMessage = useCallback(
    async (roomId: string, body: string, imageFile?: File | null) => {
      if (!currentUser) return null;
      const trimmed = body.trim();
      if (!trimmed && !imageFile) return null;

      let uploadedImageUrl: string | null = null;
      if (imageFile) {
        uploadedImageUrl = await uploadImageToBucket('chat-photos', roomId, imageFile);
      }

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('chat_messages')
          .insert({
            room_id: roomId,
            sender_id: currentUser.id,
            sender_name: currentUser.fullName || currentUser.email,
            sender_role: currentUser.role,
            body: trimmed.slice(0, 2000),
            image_url: uploadedImageUrl,
          })
          .select('*')
          .single();

        if (error || !data) throw error ?? new Error('Unable to send message.');

        const saved: ChatMessage = {
          id: data.id,
          roomId: data.room_id,
          senderId: data.sender_id,
          senderName: data.sender_name,
          senderRole: data.sender_role === 'admin' ? 'admin' : 'volunteer_organizer',
          body: data.body || '',
          imageUrl: data.image_url ?? null,
          createdAt: data.created_at,
        };
        setChatMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
        return saved;
      }

      const msg: ChatMessage = {
        id: `msg-${Date.now()}`,
        roomId,
        senderId: currentUser.id,
        senderName: currentUser.fullName,
        senderRole: currentUser.role,
        body: trimmed.slice(0, 2000),
        imageUrl: uploadedImageUrl,
        createdAt: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, msg]);
      return msg;
    },
    [currentUser, uploadImageToBucket]
  );

  // Strict: users can delete ONLY their own group chat message (removed for everyone)
  const deleteChatMessage = useCallback(
    async (messageId: string): Promise<boolean> => {
      if (!currentUser) return false;
      const target = chatMessages.find((m) => m.id === messageId);
      if (!target || target.senderId !== currentUser.id) return false;

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from('chat_messages')
          .delete()
          .eq('id', messageId)
          .eq('sender_id', currentUser.id);
        if (error) return false;

        // Best-effort cleanup of uploaded chat photo if stored in our bucket
        if (target.imageUrl && target.imageUrl.includes('/chat-photos/')) {
          const pathPart = target.imageUrl.split('/chat-photos/')[1]?.split('?')[0];
          if (pathPart) {
            void supabase.storage.from('chat-photos').remove([decodeURIComponent(pathPart)]);
          }
        }
      }

      setChatMessages((prev) => prev.filter((m) => m.id !== messageId));
      return true;
    },
    [currentUser, chatMessages]
  );

  // Self-service Right to Erasure under Philippine Data Privacy Act (RA 10173 Sec. 16(e))
  const deleteMyAccount = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) return { ok: false, error: 'You are not signed in.' };

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('delete_my_account');
      if (error) {
        return {
          ok: false,
          error:
            'Automatic deletion could not complete right now. Please run the latest SQL update in Supabase or email our Data Protection Officer.',
        };
      }
      await supabase.auth.signOut();
    }

    setCurrentUser(null);
    setRsvps([]);
    setChatRooms([]);
    setChatMessages([]);
    setUsers((prev) => prev.filter((u) => u.id !== currentUser.id));
    setCommunityPosts((prev) => prev.filter((p) => p.authorId !== currentUser.id));
    setCommunityComments((prev) => prev.filter((c) => c.authorId !== currentUser.id));
    return { ok: true };
  }, [currentUser]);

  const updateSiteSettings = useCallback(
    async (patch: Partial<SiteSettings>) => {
      if (currentUser?.role !== 'admin') return false;

      const safePatch: Partial<SiteSettings> = { ...patch };
      if (safePatch.facebookUrl && !isSafeHttpUrl(safePatch.facebookUrl)) delete safePatch.facebookUrl;
      if (safePatch.instagramUrl && !isSafeHttpUrl(safePatch.instagramUrl)) delete safePatch.instagramUrl;
      if (safePatch.tiktokUrl && !isSafeHttpUrl(safePatch.tiktokUrl)) delete safePatch.tiktokUrl;
      if (safePatch.advocateImageUrl !== undefined && !isSafeImageSrc(safePatch.advocateImageUrl)) {
        delete safePatch.advocateImageUrl;
      }
      if (safePatch.advocateGalleryUrls !== undefined) {
        safePatch.advocateGalleryUrls = normalizeGalleryUrls(safePatch.advocateGalleryUrls);
      }
      if (safePatch.aboutPillars !== undefined) {
        safePatch.aboutPillars = normalizePillars(safePatch.aboutPillars);
      }
      if (safePatch.activeMunicipalities !== undefined) {
        safePatch.activeMunicipalities = normalizeActiveMunicipalities(
          safePatch.activeMunicipalities
        );
      }
      if (safePatch.partners !== undefined) {
        safePatch.partners = normalizePartners(safePatch.partners);
      }

      setSiteSettings((prev) => ({ ...prev, ...safePatch }));

      if (isSupabaseConfigured && supabase) {
        const dbPatch: Record<string, unknown> = {
          updated_by: currentUser.id,
          updated_at: new Date().toISOString(),
        };
        if (safePatch.heroHeadline !== undefined) dbPatch.hero_headline = safePatch.heroHeadline;
        if (safePatch.heroSubtext !== undefined) dbPatch.hero_subtext = safePatch.heroSubtext;
        if (safePatch.aboutEyebrow !== undefined) dbPatch.about_eyebrow = safePatch.aboutEyebrow;
        if (safePatch.aboutTitle !== undefined) dbPatch.about_title = safePatch.aboutTitle;
        if (safePatch.aboutMission !== undefined) dbPatch.about_mission = safePatch.aboutMission;
        if (safePatch.aboutStory !== undefined) dbPatch.about_story = safePatch.aboutStory;
        if (safePatch.advocateName !== undefined) dbPatch.advocate_name = safePatch.advocateName;
        if (safePatch.advocateRole !== undefined) dbPatch.advocate_role = safePatch.advocateRole;
        if (safePatch.advocateImageUrl !== undefined) dbPatch.advocate_image_url = safePatch.advocateImageUrl;
        if (safePatch.advocateGalleryUrls !== undefined) dbPatch.advocate_gallery_urls = safePatch.advocateGalleryUrls;
        if (safePatch.aboutPillars !== undefined) dbPatch.about_pillars = safePatch.aboutPillars;
        if (safePatch.facebookUrl !== undefined) dbPatch.facebook_url = safePatch.facebookUrl;
        if (safePatch.instagramUrl !== undefined) dbPatch.instagram_url = safePatch.instagramUrl;
        if (safePatch.tiktokUrl !== undefined) dbPatch.tiktok_url = safePatch.tiktokUrl;
        if (safePatch.contactEmail !== undefined) dbPatch.contact_email = safePatch.contactEmail;
        if (safePatch.footerText !== undefined) dbPatch.footer_text = safePatch.footerText;
        if (safePatch.hideSampleSites !== undefined) dbPatch.hide_sample_sites = safePatch.hideSampleSites;
        if (safePatch.activeMunicipalities !== undefined) {
          dbPatch.active_municipalities = safePatch.activeMunicipalities;
        }
        if (safePatch.partners !== undefined) {
          dbPatch.partners = safePatch.partners;
        }

        const { data: updatedRow, error } = await supabase
          .from('site_settings')
          .update(dbPatch)
          .eq('id', 1)
          .select('id')
          .maybeSingle();

        if (error) {
          // Graceful fallback if DB hasn't run optional additive migrations yet
          if (
            isMissingColumnError(error) &&
            ('active_municipalities' in dbPatch || 'partners' in dbPatch)
          ) {
            delete dbPatch.active_municipalities;
            delete dbPatch.partners;
            if (Object.keys(dbPatch).length > 2) {
              const { error: retryErr } = await supabase
                .from('site_settings')
                .update(dbPatch)
                .eq('id', 1);
              return !retryErr;
            }
            return true;
          }
          if (safePatch.hideSampleSites !== undefined) {
            setSiteSettings((prev) => ({
              ...prev,
              hideSampleSites: !safePatch.hideSampleSites,
            }));
          }
          return false;
        }

        if (!updatedRow) {
          const { error: upsertErr } = await supabase
            .from('site_settings')
            .upsert({ id: 1, ...dbPatch }, { onConflict: 'id' });
          if (upsertErr) {
            if (
              isMissingColumnError(upsertErr) &&
              ('active_municipalities' in dbPatch || 'partners' in dbPatch)
            ) {
              return true;
            }
            if (safePatch.hideSampleSites !== undefined) {
              setSiteSettings((prev) => ({
                ...prev,
                hideSampleSites: !safePatch.hideSampleSites,
              }));
            }
            return false;
          }
        }
      }
      return true;
    },
    [currentUser]
  );

  const sendBroadcastNotification = useCallback(
    async (title: string, body: string) => {
      if (currentUser?.role !== 'admin') return null;

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('notifications')
          .insert({
            title: title.trim().slice(0, 120),
            body: body.trim().slice(0, 500),
            sent_by: currentUser.id,
            sent_by_name: currentUser.fullName || 'Admin',
            recipient_count: metrics.activeVolunteers,
          })
          .select('*')
          .single();

        if (!error && data) {
          // Optional Edge Function trigger for mobile push tokens
          supabase.functions
            .invoke('send-push-broadcast', {
              body: { title: title.trim(), body: body.trim() },
            })
            .catch(() => {});

          const notif: BroadcastNotification = {
            id: data.id,
            title: data.title,
            body: data.body,
            sentByName: data.sent_by_name,
            recipientCount: Number(data.recipient_count || metrics.activeVolunteers),
            createdAt: data.created_at,
          };
          setNotifications((prev) => (prev.some((n) => n.id === notif.id) ? prev : [notif, ...prev]));
          return notif;
        }
      }

      const notif: BroadcastNotification = {
        id: `notif-${Date.now()}`,
        title: title.trim().slice(0, 120),
        body: body.trim().slice(0, 500),
        sentByName: currentUser.fullName,
        recipientCount: metrics.activeVolunteers,
        createdAt: new Date().toISOString(),
      };
      setNotifications((prev) => [notif, ...prev]);
      alertCallbackRef.current?.(notif);
      return notif;
    },
    [currentUser, metrics.activeVolunteers]
  );

  const submitPartnerInquiry = useCallback(
    async (input: PartnerInput): Promise<PartnerSubmitResult> => {
      const id = generateInquiryId();
      const inquiry: PartnerInquiry = {
        id,
        organization: input.organization.trim().slice(0, 160),
        contactName: input.contactName.trim().slice(0, 120),
        contactInfo: input.contactInfo.trim().slice(0, 160),
        partnerType: input.partnerType,
        message: input.message.trim().slice(0, 2000),
        status: 'new',
        emailNotificationSent: false,
        notifiedEmails: [],
        createdAt: new Date().toISOString(),
      };

      if (!inquiry.organization || !inquiry.contactName || !inquiry.contactInfo) {
        throw new Error('Please fill in organization, contact person, and email or phone.');
      }

      let emailSent = false;
      let savedToCloud = false;

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('partner_inquiries').insert({
          id: inquiry.id,
          organization: inquiry.organization,
          contact_name: inquiry.contactName,
          contact_info: inquiry.contactInfo,
          partner_type: inquiry.partnerType,
          message: inquiry.message,
          status: 'new',
        });
        if (error) {
          throw new Error('Could not save inquiry to the database. Please try again.');
        }
        savedToCloud = true;

        try {
          const { data: fnData } = await supabase.functions.invoke(
            'notify-admins-partner-inquiry',
            { body: { inquiryId: inquiry.id } }
          );
          if (fnData && typeof fnData === 'object' && 'sent' in fnData) {
            emailSent = Boolean((fnData as { sent?: boolean }).sent);
            if (Array.isArray((fnData as { recipients?: unknown }).recipients)) {
              inquiry.notifiedEmails = (fnData as { recipients: string[] }).recipients;
            }
          }
        } catch {
          // Edge function may not be deployed yet; inquiry is still safely saved.
        }
        inquiry.emailNotificationSent = emailSent;
      }

      setPartnerInquiries((prev) =>
        prev.some((x) => x.id === inquiry.id) ? prev : [inquiry, ...prev]
      );
      if (!savedToCloud && currentUser?.role === 'admin') {
        inquiryCallbackRef.current?.(inquiry);
      }

      return { inquiry, emailSent, savedToCloud };
    },
    [currentUser?.role]
  );

  const updatePartnerInquiryStatus = useCallback(
    async (inquiryId: string, status: PartnerInquiryStatus): Promise<boolean> => {
      if (currentUser?.role !== 'admin') return false;
      setPartnerInquiries((prev) =>
        prev.map((inq) => (inq.id === inquiryId ? { ...inq, status } : inq))
      );
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from('partner_inquiries')
          .update({ status })
          .eq('id', inquiryId);
        if (error) return false;
      }
      return true;
    },
    [currentUser?.role]
  );

  const deletePartnerInquiry = useCallback(
    async (inquiryId: string): Promise<boolean> => {
      if (currentUser?.role !== 'admin') return false;
      setPartnerInquiries((prev) => prev.filter((inq) => inq.id !== inquiryId));
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from('partner_inquiries')
          .delete()
          .eq('id', inquiryId);
        if (error) return false;
      }
      return true;
    },
    [currentUser?.role]
  );

  const resetAppData = useCallback(
    async (
      options: ResetAppDataOptions
    ): Promise<{ ok: boolean; syncedToCloud: boolean; error?: string }> => {
      if (currentUser?.role !== 'admin') {
        return { ok: false, syncedToCloud: false, error: 'Only admins can reset app data.' };
      }

      const client = supabase;
      let syncedToCloud = false;

      if (isSupabaseConfigured && client) {
        const { error: rpcError } = await client.rpc('admin_reset_app_data', {
          p_reset_impact: options.resetImpact,
          p_clear_sites: options.clearSites,
          p_clear_events: options.clearEvents,
          p_clear_notifications: options.clearNotifications,
          p_clear_inquiries: options.clearInquiries,
        });

        if (rpcError) {
          const fallbackErrors: string[] = [];

          if (options.resetImpact) {
            const { error } = await client.from('impact_logs').delete().not('id', 'is', null);
            if (error) fallbackErrors.push('impact logs');
          }
          if (options.clearEvents) {
            const { error } = await client.from('events').delete().not('id', 'is', null);
            if (error) fallbackErrors.push('drives/events');
          }
          if (options.clearNotifications) {
            const { error } = await client.from('notifications').delete().not('id', 'is', null);
            if (error) fallbackErrors.push('alerts');
          }
          if (options.clearInquiries) {
            const { error } = await client
              .from('partner_inquiries')
              .delete()
              .not('id', 'is', null);
            if (error) fallbackErrors.push('partner inquiries');
          }
          if (options.clearSites) {
            const payload = {
              hide_sample_sites: true,
              updated_by: currentUser.id,
              updated_at: new Date().toISOString(),
            };
            const { data: updatedSite, error } = await client
              .from('site_settings')
              .update(payload)
              .eq('id', 1)
              .select('id, hide_sample_sites')
              .maybeSingle();

            if (error) {
              fallbackErrors.push('completed locations');
            } else if (!updatedSite) {
              const { error: upsertErr } = await client
                .from('site_settings')
                .upsert({ id: 1, ...payload }, { onConflict: 'id' });
              if (upsertErr) fallbackErrors.push('completed locations');
            } else if (updatedSite.hide_sample_sites !== true) {
              fallbackErrors.push('completed locations');
            }
          }

          if (fallbackErrors.length > 0) {
            return {
              ok: false,
              syncedToCloud: false,
              error: `Could not reset ${fallbackErrors.join(', ')} in Supabase yet. Re-run the updated supabase/schema.sql in Supabase SQL Editor and click Reset again.`,
            };
          }
        }
        syncedToCloud = true;
      }

      const nowIso = new Date().toISOString();

      if (options.resetImpact) {
        setLogs([]);
        setMetrics({
          trashKg: 0,
          seedlingsPlanted: 0,
          activeVolunteers: 0,
          drivesCompleted: 0,
          lastUpdated: nowIso,
        });
        setUsers((prev) =>
          prev.map((u) => ({ ...u, totalTrashKg: 0, totalSeedlingsPlanted: 0 }))
        );
        setCurrentUser((prev) =>
          prev ? { ...prev, totalTrashKg: 0, totalSeedlingsPlanted: 0 } : prev
        );
      }

      if (options.clearSites) {
        setSiteSettings((prev) => ({ ...prev, hideSampleSites: true }));
      }

      if (options.clearEvents) {
        setEvents([]);
        setRsvps([]);
        setChatRooms([]);
        setChatMessages([]);
        if (options.resetImpact) {
          setMetrics((prev) => ({ ...prev, activeVolunteers: 0, drivesCompleted: 0, lastUpdated: nowIso }));
        }
      }

      if (options.clearNotifications) {
        setNotifications([]);
        setLastReadNotifAt('');
      }

      if (options.clearInquiries) {
        setPartnerInquiries([]);
      }

      if (isSupabaseConfigured && client) {
        await loadSupabaseData(currentUser.id);
      }

      return { ok: true, syncedToCloud };
    },
    [currentUser, loadSupabaseData]
  );

  const createCommunityPost = useCallback(
    async (input: {
      topic: CommunityTopic;
      location: string;
      body: string;
      imageFile?: File | null;
    }): Promise<{
      ok: boolean;
      removed: boolean;
      aiChecked: boolean;
      reason?: string;
      error?: string;
      post?: CommunityPost;
    }> => {
      if (!currentUser) {
        return { ok: false, removed: false, aiChecked: false, error: 'Please sign in to post.' };
      }

      const trimmedBody = input.body.trim().slice(0, 1500);
      const trimmedLocation = input.location.trim().slice(0, 120);
      if (!trimmedBody && !input.imageFile) {
        return {
          ok: false,
          removed: false,
          aiChecked: false,
          error: 'Please write a message or add a photo.',
        };
      }

      let imageUrl: string | null = null;
      if (input.imageFile) {
        try {
          imageUrl = await uploadImageToBucket('community-photos', currentUser.id, input.imageFile);
        } catch (err) {
          return {
            ok: false,
            removed: false,
            aiChecked: false,
            error: err instanceof Error ? err.message : 'Could not upload photo.',
          };
        }
      }

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('community_posts')
          .insert({
            author_id: currentUser.id,
            author_name: currentUser.fullName || currentUser.email,
            author_avatar_url: currentUser.avatarUrl,
            author_role: currentUser.role,
            topic: input.topic,
            location: trimmedLocation,
            body: trimmedBody,
            image_url: imageUrl,
            moderation_status: 'pending_review',
          })
          .select('*')
          .single();

        if (error || !data) {
          return {
            ok: false,
            removed: false,
            aiChecked: false,
            error: error?.message || 'Could not publish post. Please try again.',
          };
        }

        let created: CommunityPost = {
          id: data.id,
          authorId: data.author_id,
          authorName: data.author_name || currentUser.fullName,
          authorAvatarUrl: data.author_avatar_url ?? null,
          authorRole: data.author_role === 'admin' ? 'admin' : 'volunteer_organizer',
          topic: (data.topic || input.topic) as CommunityTopic,
          location: data.location || '',
          body: data.body || '',
          imageUrl: isSafeImageSrc(data.image_url) ? data.image_url : null,
          moderationStatus: 'pending_review',
          moderationReason: '',
          createdAt: data.created_at,
        };

        // Trigger server-side Gemini eco-moderation Edge Function
        try {
          const { data: modData, error: fnError } = await supabase.functions.invoke(
            'moderate-community-post',
            { body: { postId: created.id } }
          );

          if (!fnError && modData && typeof modData === 'object') {
            const verdict = modData as {
              approved?: boolean | null;
              removed?: boolean;
              aiChecked?: boolean;
              category?: string;
              reason?: string;
              error?: string;
            };

            if (verdict.aiChecked && verdict.removed && verdict.approved === false) {
              setCommunityPosts((prev) => prev.filter((p) => p.id !== created.id));
              return {
                ok: false,
                removed: true,
                aiChecked: true,
                reason:
                  verdict.reason ||
                  'Only environmental posts are allowed in the community feed.',
              };
            }

            if (verdict.aiChecked && verdict.approved === true) {
              created = {
                ...created,
                moderationStatus: 'approved',
                moderationReason: verdict.category || created.topic,
              };
              setCommunityPosts((prev) =>
                prev.some((p) => p.id === created.id) ? prev : [created, ...prev]
              );
              return {
                ok: true,
                removed: false,
                aiChecked: true,
                reason: verdict.reason,
                post: created,
              };
            }
          }
        } catch {
          // Edge function may not be deployed yet; keep post visible as pending_review
        }

        setCommunityPosts((prev) =>
          prev.some((p) => p.id === created.id) ? prev : [created, ...prev]
        );
        return {
          ok: true,
          removed: false,
          aiChecked: false,
          post: created,
        };
      }

      const localPost: CommunityPost = {
        id: `cpost-${Date.now()}`,
        authorId: currentUser.id,
        authorName: currentUser.fullName,
        authorAvatarUrl: currentUser.avatarUrl,
        authorRole: currentUser.role,
        topic: input.topic,
        location: trimmedLocation,
        body: trimmedBody,
        imageUrl,
        moderationStatus: 'pending_review',
        moderationReason: '',
        createdAt: new Date().toISOString(),
      };
      setCommunityPosts((prev) => [localPost, ...prev]);
      return { ok: true, removed: false, aiChecked: false, post: localPost };
    },
    [currentUser, uploadImageToBucket]
  );

  const deleteCommunityPost = useCallback(
    async (postId: string): Promise<boolean> => {
      if (!currentUser) return false;
      const target = communityPosts.find((p) => p.id === postId);
      if (!target) return false;
      if (currentUser.role !== 'admin' && target.authorId !== currentUser.id) return false;

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('community_posts').delete().eq('id', postId);
        if (error) return false;
      }

      const deletedCommentIds = new Set(
        communityComments.filter((c) => c.postId === postId).map((c) => c.id)
      );
      setCommunityPosts((prev) => prev.filter((p) => p.id !== postId));
      setCommunityReactions((prev) => prev.filter((r) => r.postId !== postId));
      setCommunityComments((prev) => prev.filter((c) => c.postId !== postId));
      setCommunityCommentReactions((prev) =>
        prev.filter((r) => !deletedCommentIds.has(r.commentId))
      );
      return true;
    },
    [currentUser, communityPosts, communityComments]
  );

  const toggleCommunityReaction = useCallback(
    async (postId: string, reactionType: CommunityReactionType): Promise<boolean> => {
      if (!currentUser) return false;

      const existing = communityReactions.find(
        (r) =>
          r.postId === postId &&
          r.userId === currentUser.id &&
          r.reactionType === reactionType
      );

      if (existing) {
        setCommunityReactions((prev) => prev.filter((r) => r.id !== existing.id));
        if (isSupabaseConfigured && supabase) {
          const { error } = await supabase
            .from('community_post_reactions')
            .delete()
            .eq('post_id', postId)
            .eq('user_id', currentUser.id)
            .eq('reaction_type', reactionType);
          if (error) {
            setCommunityReactions((prev) => [...prev, existing]);
            return false;
          }
        }
        return true;
      }

      const optimistic: CommunityReaction = {
        id: `creact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        postId,
        userId: currentUser.id,
        reactionType,
        createdAt: new Date().toISOString(),
      };
      setCommunityReactions((prev) => [...prev, optimistic]);

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('community_post_reactions')
          .insert({
            post_id: postId,
            user_id: currentUser.id,
            reaction_type: reactionType,
          })
          .select('*')
          .single();

        if (error || !data) {
          setCommunityReactions((prev) => prev.filter((r) => r.id !== optimistic.id));
          return false;
        }
        setCommunityReactions((prev) =>
          prev.map((r) =>
            r.id === optimistic.id
              ? {
                  id: data.id,
                  postId: data.post_id,
                  userId: data.user_id,
                  reactionType: data.reaction_type as CommunityReactionType,
                  createdAt: data.created_at,
                }
              : r
          )
        );
      }
      return true;
    },
    [currentUser, communityReactions]
  );

  const addCommunityComment = useCallback(
    async (
      postId: string,
      body: string,
      parentCommentId: string | null = null
    ): Promise<CommunityComment | null> => {
      if (!currentUser) return null;
      const trimmed = body.trim().slice(0, 800);
      if (!trimmed) return null;

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('community_comments')
          .insert({
            post_id: postId,
            parent_comment_id: parentCommentId,
            author_id: currentUser.id,
            author_name: currentUser.fullName || currentUser.email,
            author_avatar_url: currentUser.avatarUrl,
            author_role: currentUser.role,
            body: trimmed,
          })
          .select('*')
          .single();

        if (error || !data) return null;
        const saved: CommunityComment = {
          id: data.id,
          postId: data.post_id,
          parentCommentId: data.parent_comment_id ?? parentCommentId ?? null,
          authorId: data.author_id,
          authorName: data.author_name || currentUser.fullName,
          authorAvatarUrl: data.author_avatar_url ?? null,
          authorRole: data.author_role === 'admin' ? 'admin' : 'volunteer_organizer',
          body: data.body || '',
          createdAt: data.created_at,
        };
        setCommunityComments((prev) =>
          prev.some((c) => c.id === saved.id) ? prev : [...prev, saved]
        );
        return saved;
      }

      const localComment: CommunityComment = {
        id: `ccom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        postId,
        parentCommentId: parentCommentId ?? null,
        authorId: currentUser.id,
        authorName: currentUser.fullName,
        authorAvatarUrl: currentUser.avatarUrl,
        authorRole: currentUser.role,
        body: trimmed,
        createdAt: new Date().toISOString(),
      };
      setCommunityComments((prev) => [...prev, localComment]);
      return localComment;
    },
    [currentUser]
  );

  const deleteCommunityComment = useCallback(
    async (commentId: string): Promise<boolean> => {
      if (!currentUser) return false;
      const target = communityComments.find((c) => c.id === commentId);
      if (!target) return false;
      if (target.authorId !== currentUser.id) return false;

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from('community_comments')
          .delete()
          .eq('id', commentId)
          .eq('author_id', currentUser.id);
        if (error) return false;
      }
      const removedIds = new Set(
        communityComments
          .filter((c) => c.id === commentId || c.parentCommentId === commentId)
          .map((c) => c.id)
      );
      setCommunityComments((prev) => prev.filter((c) => !removedIds.has(c.id)));
      setCommunityCommentReactions((prev) => prev.filter((r) => !removedIds.has(r.commentId)));
      return true;
    },
    [currentUser, communityComments]
  );

  const toggleCommunityCommentReaction = useCallback(
    async (commentId: string, reactionType: CommunityReactionType): Promise<boolean> => {
      if (!currentUser) return false;

      const existing = communityCommentReactions.find(
        (r) =>
          r.commentId === commentId &&
          r.userId === currentUser.id &&
          r.reactionType === reactionType
      );

      if (existing) {
        setCommunityCommentReactions((prev) => prev.filter((r) => r.id !== existing.id));
        if (isSupabaseConfigured && supabase) {
          const { error } = await supabase
            .from('community_comment_reactions')
            .delete()
            .eq('comment_id', commentId)
            .eq('user_id', currentUser.id)
            .eq('reaction_type', reactionType);
          if (error) {
            setCommunityCommentReactions((prev) => [...prev, existing]);
            return false;
          }
        }
        return true;
      }

      const optimistic: CommunityCommentReaction = {
        id: `ccreact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        commentId,
        userId: currentUser.id,
        reactionType,
        createdAt: new Date().toISOString(),
      };
      setCommunityCommentReactions((prev) => [...prev, optimistic]);

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('community_comment_reactions')
          .insert({
            comment_id: commentId,
            user_id: currentUser.id,
            reaction_type: reactionType,
          })
          .select('*')
          .single();

        if (error || !data) {
          setCommunityCommentReactions((prev) => prev.filter((r) => r.id !== optimistic.id));
          return false;
        }
        setCommunityCommentReactions((prev) =>
          prev.map((r) =>
            r.id === optimistic.id
              ? {
                  id: data.id,
                  commentId: data.comment_id,
                  userId: data.user_id,
                  reactionType: data.reaction_type as CommunityReactionType,
                  createdAt: data.created_at,
                }
              : r
          )
        );
      }
      return true;
    },
    [currentUser, communityCommentReactions]
  );

  const waterVolunteerTree = useCallback(
    async (
      ownerId: string,
      eventId: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser) {
        return { ok: false, error: 'Please sign in with Google to water trees.' };
      }

      const targetEvent = events.find((e) => e.id === eventId);
      if (!targetEvent) {
        return { ok: false, error: 'That drive or event was not found.' };
      }

      const isParticipant = (userId: string) =>
        targetEvent.createdBy === userId ||
        rsvps.some((r) => r.eventId === eventId && r.userId === userId);

      if (!isParticipant(currentUser.id) || !isParticipant(ownerId)) {
        return {
          ok: false,
          error: 'Both volunteers must join or organize this drive to water the tree.',
        };
      }

      const alreadyDone = treeWaterings.some(
        (w) => w.ownerId === ownerId && w.watererId === currentUser.id && w.eventId === eventId
      );
      if (alreadyDone) {
        return { ok: false, error: 'You already watered this tree for that drive.' };
      }

      const optimistic: TreeWateringRecord = {
        id: `tw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ownerId,
        watererId: currentUser.id,
        eventId,
        createdAt: new Date().toISOString(),
      };
      setTreeWaterings((prev) => [optimistic, ...prev]);

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('volunteer_tree_waterings')
          .insert({
            owner_id: ownerId,
            waterer_id: currentUser.id,
            event_id: eventId,
          })
          .select('*')
          .single();

        if (error || !data) {
          setTreeWaterings((prev) => prev.filter((w) => w.id !== optimistic.id));
          if (error?.code === '23505') {
            return { ok: false, error: 'You already watered this tree for that drive.' };
          }
          if (error?.code === '42P01') {
            return {
              ok: false,
              error: 'Living tree table is missing — please run the latest supabase/schema.sql.',
            };
          }
          return {
            ok: false,
            error: error?.message || 'Could not water tree right now. Please try again.',
          };
        }

        setTreeWaterings((prev) =>
          prev.map((w) =>
            w.id === optimistic.id
              ? {
                  id: data.id,
                  ownerId: data.owner_id,
                  watererId: data.waterer_id,
                  eventId: data.event_id,
                  createdAt: data.created_at,
                }
              : w
          )
        );
      }

      return { ok: true };
    },
    [currentUser, events, rsvps, treeWaterings]
  );

  const newInquiriesCount = useMemo(
    () => partnerInquiries.filter((inq) => inq.status === 'new').length,
    [partnerInquiries]
  );

  const availableGroups = useMemo(
    () =>
      mergeGroupNames(
        volunteerGroups,
        events.map((e) => e.leadGroup),
        logs.map((l) => l.groupName),
        publicProfiles.map((p) => p.groupName),
        users.map((u) => u.groupName),
        [currentUser?.groupName]
      ),
    [volunteerGroups, events, logs, publicProfiles, users, currentUser?.groupName]
  );

  return {
    metrics,
    events,
    logs,
    rsvps,
    siteSettings,
    partnerInquiries,
    newInquiriesCount,
    users,
    currentUser,
    authLoading,
    myChatRooms,
    chatMessages,
    notifications,
    unreadNotificationsCount,
    communityPosts,
    communityReactions,
    communityComments,
    communityCommentReactions,
    treeWaterings,
    publicProfiles,
    availableGroups,
    isSupabaseConfigured,
    signInWithGoogle,
    signOut,
    uploadImageToBucket,
    updateCurrentProfile,
    updateUserRole,
    logQuickImpact,
    submitRsvp,
    createEvent,
    deleteEvent,
    completeEventWithImpact,
    sendChatMessage,
    deleteChatMessage,
    deleteMyAccount,
    updateSiteSettings,
    sendBroadcastNotification,
    markNotificationsRead,
    submitPartnerInquiry,
    updatePartnerInquiryStatus,
    deletePartnerInquiry,
    resetAppData,
    createCommunityPost,
    deleteCommunityPost,
    toggleCommunityReaction,
    addCommunityComment,
    deleteCommunityComment,
    toggleCommunityCommentReaction,
    waterVolunteerTree,
  };
}
