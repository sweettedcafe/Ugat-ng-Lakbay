import { useCallback, useEffect, useState } from 'react';
import {
  INITIAL_CHAT_MESSAGES,
  INITIAL_CHAT_ROOMS,
  INITIAL_EVENTS,
  INITIAL_LOGS,
  INITIAL_METRICS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SITE_SETTINGS,
  INITIAL_USERS,
} from '../data/seedData';
import { isSafeHttpUrl, isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  BroadcastNotification,
  ChatMessage,
  ChatRoom,
  DriveCategory,
  DriveEvent,
  ImpactLogEntry,
  ImpactMetrics,
  PartnerInquiry,
  RsvpRecord,
  SiteSettings,
  UserProfile,
  UserRole,
} from '../types/advocacy';

const STORAGE_KEYS = {
  metrics: 'ugat_metrics_v2',
  events: 'ugat_events_v2',
  logs: 'ugat_logs_v2',
  rsvps: 'ugat_rsvps_v2',
  inquiries: 'ugat_inquiries_v2',
  settings: 'ugat_settings_v2',
  users: 'ugat_users_v2',
  currentUserId: 'ugat_current_user_v2',
  chatRooms: 'ugat_chat_rooms_v2',
  chatMessages: 'ugat_chat_messages_v2',
  notifications: 'ugat_notifications_v2',
} as const;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in restricted browsing contexts
  }
}

function generateBadgeCode(eventId: string): string {
  const prefix = eventId.includes('cabugao')
    ? 'CAB'
    : eventId.includes('caoayan')
      ? 'VGN'
      : eventId.includes('bantay')
        ? 'BNT'
        : 'ILS';
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `UNL-${prefix}-${rand}`;
}

export interface QuickImpactInput {
  location: string;
  trashKgAdded: number;
  seedlingsAdded: number;
  volunteersAdded: number;
  driveCompleted: boolean;
  note: string;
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
  imageUrl?: string;
}

export function useAdvocacyStore() {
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
  const [inquiries, setInquiries] = useState<PartnerInquiry[]>(() =>
    readStorage(STORAGE_KEYS.inquiries, [])
  );
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() =>
    readStorage(STORAGE_KEYS.settings, INITIAL_SITE_SETTINGS)
  );
  const [users, setUsers] = useState<UserProfile[]>(() =>
    readStorage(STORAGE_KEYS.users, INITIAL_USERS)
  );
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.currentUserId, null)
  );
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>(() =>
    readStorage(STORAGE_KEYS.chatRooms, INITIAL_CHAT_ROOMS)
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    readStorage(STORAGE_KEYS.chatMessages, INITIAL_CHAT_MESSAGES)
  );
  const [notifications, setNotifications] = useState<BroadcastNotification[]>(() =>
    readStorage(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );

  // Sync to localStorage
  useEffect(() => writeStorage(STORAGE_KEYS.metrics, metrics), [metrics]);
  useEffect(() => writeStorage(STORAGE_KEYS.events, events), [events]);
  useEffect(() => writeStorage(STORAGE_KEYS.logs, logs), [logs]);
  useEffect(() => writeStorage(STORAGE_KEYS.rsvps, rsvps), [rsvps]);
  useEffect(() => writeStorage(STORAGE_KEYS.inquiries, inquiries), [inquiries]);
  useEffect(() => writeStorage(STORAGE_KEYS.settings, siteSettings), [siteSettings]);
  useEffect(() => writeStorage(STORAGE_KEYS.users, users), [users]);
  useEffect(() => writeStorage(STORAGE_KEYS.currentUserId, currentUserId), [currentUserId]);
  useEffect(() => writeStorage(STORAGE_KEYS.chatRooms, chatRooms), [chatRooms]);
  useEffect(() => writeStorage(STORAGE_KEYS.chatMessages, chatMessages), [chatMessages]);
  useEffect(() => writeStorage(STORAGE_KEYS.notifications, notifications), [notifications]);

  // Live Supabase sync when env vars are supplied by the user
  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) return;

    client
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        setSiteSettings({
          appName: data.app_name || INITIAL_SITE_SETTINGS.appName,
          tagline: data.tagline || INITIAL_SITE_SETTINGS.tagline,
          heroHeadline: data.hero_headline || INITIAL_SITE_SETTINGS.heroHeadline,
          heroSubtext: data.hero_subtext || INITIAL_SITE_SETTINGS.heroSubtext,
          aboutMission: data.about_mission || INITIAL_SITE_SETTINGS.aboutMission,
          advocateName: data.advocate_name || INITIAL_SITE_SETTINGS.advocateName,
          facebookUrl: isSafeHttpUrl(data.facebook_url) ? data.facebook_url : 'https://facebook.com',
          instagramUrl: isSafeHttpUrl(data.instagram_url) ? data.instagram_url : 'https://instagram.com',
          tiktokUrl: isSafeHttpUrl(data.tiktok_url) ? data.tiktok_url : 'https://tiktok.com',
          contactEmail: data.contact_email || INITIAL_SITE_SETTINGS.contactEmail,
          footerText: data.footer_text || INITIAL_SITE_SETTINGS.footerText,
        });
      });

    const settingsChannel = client
      .channel('public:site_settings')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'site_settings' },
        (payload) => {
          const d = payload.new as Record<string, string>;
          setSiteSettings((prev) => ({
            ...prev,
            heroHeadline: d.hero_headline ?? prev.heroHeadline,
            heroSubtext: d.hero_subtext ?? prev.heroSubtext,
            aboutMission: d.about_mission ?? prev.aboutMission,
            advocateName: d.advocate_name ?? prev.advocateName,
            facebookUrl: d.facebook_url && isSafeHttpUrl(d.facebook_url) ? d.facebook_url : prev.facebookUrl,
            instagramUrl: d.instagram_url && isSafeHttpUrl(d.instagram_url) ? d.instagram_url : prev.instagramUrl,
            contactEmail: d.contact_email ?? prev.contactEmail,
            footerText: d.footer_text ?? prev.footerText,
          }));
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(settingsChannel);
    };
  }, []);

  const currentUser = currentUserId
    ? users.find((u) => u.id === currentUserId) ?? null
    : null;

  // Auth actions
  const signInWithGoogle = useCallback(
    async (previewRole?: UserRole, previewEmail?: string, previewName?: string) => {
      if (isSupabaseConfigured && supabase && !previewRole) {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: window.location.origin },
        });
        if (error) throw error;
        return null;
      }

      // Instant local preview account switcher / sign-in
      if (previewRole) {
        const existing = users.find((u) => u.role === previewRole);
        if (existing) {
          setCurrentUserId(existing.id);
          return existing;
        }
      }

      const email = (previewEmail || 'volunteer@gmail.com').trim().toLowerCase();
      const existingByEmail = users.find((u) => u.email.toLowerCase() === email);
      if (existingByEmail) {
        setCurrentUserId(existingByEmail.id);
        return existingByEmail;
      }

      const newUser: UserProfile = {
        id: `user-${Date.now()}`,
        email,
        fullName: (previewName || email.split('@')[0]).trim(),
        bio: 'Eco-volunteer joining drives across Ilocos Sur.',
        municipality: 'Vigan City',
        barangay: '',
        avatarUrl: null,
        role: 'volunteer', // Always defaults to volunteer
        totalTrashKg: 0,
        totalSeedlingsPlanted: 0,
      };
      setUsers((prev) => [...prev, newUser]);
      setCurrentUserId(newUser.id);
      return newUser;
    },
    [users]
  );

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUserId(null);
  }, []);

  const updateCurrentProfile = useCallback(
    (patch: Partial<Pick<UserProfile, 'fullName' | 'bio' | 'municipality' | 'barangay' | 'avatarUrl'>>) => {
      if (!currentUserId) return;
      setUsers((prev) =>
        prev.map((u) => (u.id === currentUserId ? { ...u, ...patch } : u))
      );
    },
    [currentUserId]
  );

  const updateUserRole = useCallback(
    (userId: string, nextRole: UserRole) => {
      if (currentUser?.role !== 'admin') return false;
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: nextRole } : u))
      );
      if (isSupabaseConfigured && supabase) {
        supabase.from('profiles').update({ role: nextRole }).eq('id', userId).then();
      }
      return true;
    },
    [currentUser?.role]
  );

  const logQuickImpact = useCallback((input: QuickImpactInput) => {
    const entry: ImpactLogEntry = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      location: input.location.trim() || 'Ilocos Sur Field Drive',
      trashKgAdded: Math.max(0, input.trashKgAdded),
      seedlingsAdded: Math.max(0, input.seedlingsAdded),
      volunteersAdded: Math.max(0, input.volunteersAdded),
      driveCompleted: input.driveCompleted,
      note: input.note.trim() || 'Live impact tally logged on site.',
    };

    setMetrics((prev) => ({
      trashKg: prev.trashKg + entry.trashKgAdded,
      seedlingsPlanted: prev.seedlingsPlanted + entry.seedlingsAdded,
      activeVolunteers: prev.activeVolunteers + entry.volunteersAdded,
      drivesCompleted: prev.drivesCompleted + (entry.driveCompleted ? 1 : 0),
      lastUpdated: entry.timestamp,
    }));

    setLogs((prev) => [entry, ...prev].slice(0, 20));
    return entry;
  }, []);

  const submitRsvp = useCallback(
    (input: RsvpInput): RsvpRecord | null => {
      const targetEvent = events.find((e) => e.id === input.eventId);
      if (!targetEvent) return null;

      const spotsLeft = Math.max(0, targetEvent.totalSpots - targetEvent.spotsTaken);
      const seatsBooked = Math.min(Math.max(1, input.groupSize), Math.max(1, spotsLeft));

      const record: RsvpRecord = {
        id: `rsvp-${Date.now()}`,
        badgeCode: generateBadgeCode(targetEvent.id),
        eventId: targetEvent.id,
        eventTitle: targetEvent.title,
        eventDate: targetEvent.dateLabel,
        eventLocation: `${targetEvent.location}, ${targetEvent.municipality}`,
        eventCategory: targetEvent.category,
        userId: currentUserId ?? undefined,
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

      // Auto-add RSVPing user to the drive's Community Group Chat room
      setChatRooms((prev) => {
        const exists = prev.some((room) => room.eventId === targetEvent.id);
        const memberToAdd = currentUserId ?? `guest-${record.id}`;
        if (!exists) {
          return [
            ...prev,
            {
              id: `room-${targetEvent.id}`,
              eventId: targetEvent.id,
              name: `${targetEvent.title} — Community Chat`,
              memberIds: [memberToAdd],
              createdAt: record.createdAt,
            },
          ];
        }
        return prev.map((room) =>
          room.eventId === targetEvent.id && !room.memberIds.includes(memberToAdd)
            ? { ...room, memberIds: [...room.memberIds, memberToAdd] }
            : room
        );
      });

      setRsvps((prev) => [record, ...prev]);
      return record;
    },
    [events, currentUserId]
  );

  // Organizer / Admin: Create drive -> auto-create dedicated community chat room
  const createEvent = useCallback(
    (input: CreateEventInput): DriveEvent | null => {
      if (!currentUser || !['organizer', 'admin'].includes(currentUser.role)) {
        return null;
      }
      const id = `evt-${Date.now()}`;
      const newEvent: DriveEvent = {
        id,
        title: input.title.trim(),
        category: input.category,
        dateLabel: input.dateLabel,
        isoDate: input.isoDate,
        timeLabel: input.timeLabel.trim() || '6:00 AM – 9:00 AM',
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
        isCompleted: false,
        trashCollectedKg: 0,
        seedlingsPlanted: 0,
      };

      setEvents((prev) => [newEvent, ...prev]);

      // AUTO-CHAT ROOM CREATION matching Postgres trigger
      const newRoom: ChatRoom = {
        id: `room-${id}`,
        eventId: id,
        name: `${newEvent.title} — Community Chat`,
        memberIds: [currentUser.id],
        createdAt: new Date().toISOString(),
      };
      setChatRooms((prev) => [newRoom, ...prev]);

      setChatMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}`,
          roomId: newRoom.id,
          senderId: currentUser.id,
          senderName: currentUser.fullName,
          senderRole: currentUser.role,
          body: `Welcome to the ${newEvent.title} chat! Use this space to coordinate carpools and ask questions.`,
          createdAt: new Date().toISOString(),
        },
      ]);

      return newEvent;
    },
    [currentUser]
  );

  // Organizer / Admin: Attach Before/After photos & log final completion numbers
  const completeEventWithImpact = useCallback(
    (
      eventId: string,
      payload: {
        trashKg: number;
        seedlings: number;
        beforeImageUrl?: string;
        afterImageUrl?: string;
      }
    ) => {
      if (!currentUser || !['organizer', 'admin'].includes(currentUser.role)) {
        return false;
      }
      const target = events.find((e) => e.id === eventId);
      if (!target) return false;

      const wasCompleted = Boolean(target.isCompleted);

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

      logQuickImpact({
        location: `${target.location}, ${target.municipality}`,
        trashKgAdded: Math.max(0, payload.trashKg),
        seedlingsAdded: Math.max(0, payload.seedlings),
        volunteersAdded: 0,
        driveCompleted: !wasCompleted,
        note: `Organizer completion log for ${target.title}.`,
      });

      return true;
    },
    [currentUser, events, logQuickImpact]
  );

  const sendChatMessage = useCallback(
    (roomId: string, body: string, senderNameOverride?: string) => {
      const trimmed = body.trim();
      if (!trimmed) return null;

      const msg: ChatMessage = {
        id: `msg-${Date.now()}`,
        roomId,
        senderId: currentUser?.id ?? 'guest-volunteer',
        senderName: currentUser?.fullName ?? senderNameOverride ?? 'Eco-Volunteer',
        senderRole: currentUser?.role ?? 'volunteer',
        body: trimmed.slice(0, 2000),
        createdAt: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, msg]);
      return msg;
    },
    [currentUser]
  );

  const updateSiteSettings = useCallback(
    (patch: Partial<SiteSettings>) => {
      if (currentUser?.role !== 'admin') return false;

      const safePatch: Partial<SiteSettings> = { ...patch };
      if (safePatch.facebookUrl && !isSafeHttpUrl(safePatch.facebookUrl)) {
        delete safePatch.facebookUrl;
      }
      if (safePatch.instagramUrl && !isSafeHttpUrl(safePatch.instagramUrl)) {
        delete safePatch.instagramUrl;
      }
      if (safePatch.tiktokUrl && !isSafeHttpUrl(safePatch.tiktokUrl)) {
        delete safePatch.tiktokUrl;
      }

      setSiteSettings((prev) => ({ ...prev, ...safePatch }));

      if (isSupabaseConfigured && supabase) {
        supabase
          .from('site_settings')
          .update({
            hero_headline: safePatch.heroHeadline,
            hero_subtext: safePatch.heroSubtext,
            about_mission: safePatch.aboutMission,
            advocate_name: safePatch.advocateName,
            facebook_url: safePatch.facebookUrl,
            instagram_url: safePatch.instagramUrl,
            contact_email: safePatch.contactEmail,
            footer_text: safePatch.footerText,
            updated_at: new Date().toISOString(),
          })
          .eq('id', 1)
          .then();
      }
      return true;
    },
    [currentUser?.role]
  );

  const sendBroadcastNotification = useCallback(
    async (title: string, body: string) => {
      if (currentUser?.role !== 'admin') return null;

      if (isSupabaseConfigured && supabase) {
        await supabase.functions.invoke('send-push-broadcast', {
          body: { title: title.trim(), body: body.trim() },
        });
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
      return notif;
    },
    [currentUser, metrics.activeVolunteers]
  );

  const submitPartnerInquiry = useCallback((input: PartnerInput) => {
    const inquiry: PartnerInquiry = {
      id: `inq-${Date.now()}`,
      organization: input.organization.trim(),
      contactName: input.contactName.trim(),
      contactInfo: input.contactInfo.trim(),
      partnerType: input.partnerType,
      message: input.message.trim(),
      createdAt: new Date().toISOString(),
    };
    setInquiries((prev) => [inquiry, ...prev]);
    return inquiry;
  }, []);

  const resetDemoData = useCallback(() => {
    setMetrics(INITIAL_METRICS);
    setEvents(INITIAL_EVENTS);
    setLogs(INITIAL_LOGS);
    setRsvps([]);
    setInquiries([]);
    setSiteSettings(INITIAL_SITE_SETTINGS);
    setUsers(INITIAL_USERS);
    setChatRooms(INITIAL_CHAT_ROOMS);
    setChatMessages(INITIAL_CHAT_MESSAGES);
    setNotifications(INITIAL_NOTIFICATIONS);
  }, []);

  return {
    metrics,
    events,
    logs,
    rsvps,
    inquiries,
    siteSettings,
    users,
    currentUser,
    chatRooms,
    chatMessages,
    notifications,
    isSupabaseConfigured,
    signInWithGoogle,
    signOut,
    updateCurrentProfile,
    updateUserRole,
    logQuickImpact,
    submitRsvp,
    createEvent,
    completeEventWithImpact,
    sendChatMessage,
    updateSiteSettings,
    sendBroadcastNotification,
    submitPartnerInquiry,
    resetDemoData,
  };
}
