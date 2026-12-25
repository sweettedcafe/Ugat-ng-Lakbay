import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Check, Handshake, MapPin, PlusSquare, Presentation, Shield } from 'lucide-react';
import { AdminConsoleModal, AdminTab } from './components/AdminConsoleModal';
import { AdvocateSection } from './components/AdvocateSection';
import { AuthModal } from './components/AuthModal';
import { CommunityChatModal } from './components/CommunityChatModal';
import { CommunitySection } from './components/CommunitySection';
import { EventsSection } from './components/EventsSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { IlocosSurMapSection } from './components/IlocosSurMapSection';
import { ImpactDashboard } from './components/ImpactDashboard';
import { ImpactSitesSection } from './components/ImpactSitesSection';
import { MascotGuide } from './components/MascotGuide';
import { Navbar, AppPage } from './components/Navbar';
import { OrganizerManagerModal } from './components/OrganizerManagerModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PartnerModal } from './components/PartnerModal';
import { PartnerEmailModal, PartnerEmailPrefill } from './components/PartnerEmailModal';
import { PartnersSection } from './components/PartnersSection';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { ProfileModal } from './components/ProfileModal';
import { InstallAppBanner, PWAInstallButton } from './components/PWAInstallButton';
import { QuickImpactModal } from './components/QuickImpactModal';
import { RsvpModal } from './components/RsvpModal';
import { ShareDriveModal } from './components/ShareDriveModal';
import { VolunteerProfileModal } from './components/VolunteerProfileModal';
import { JudgesPresentationPage } from './components/JudgesPresentationPage';
import { PartnerPitchPage } from './components/PartnerPitchPage';
import { PriorityAreasSection } from './components/PriorityAreasSection';
import { buildDrivePrefill, DrivePrefillData, PriorityArea } from './data/priorityAreas';
import { IMPACT_SITES } from './data/seedData';
import { useAdvocacyStore } from './hooks/useAdvocacyStore';
import {
  formatCoverageLocationLine,
  formatCoverageName,
  isCoverageRestricted,
  isLocationActive,
  isMunicipalityActive,
  MUNICIPALITY_COORDS,
} from './lib/coverage';
import {
  BroadcastNotification,
  DriveEvent,
  PartnerInquiry,
  PublicVolunteerProfile,
  ResetAppDataOptions,
  RsvpRecord,
} from './types/advocacy';

function readInitialPage(): AppPage {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.toLowerCase();
  if (path === '/present' || hash === '#present' || hash === '#/present') {
    return 'present';
  }
  if (path === '/partners' || hash === '#partners' || hash === '#/partners') {
    return 'partners';
  }
  if (path === '/community' || hash === '#community' || hash === '#/community') {
    return 'community';
  }
  return 'home';
}

export default function App() {
  const [liveAlert, setLiveAlert] = useState<BroadcastNotification | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const handleRealtimeAlert = useCallback((notif: BroadcastNotification) => {
    setLiveAlert(notif);
    setToast(`Alert: ${notif.title}`);
  }, []);

  const handleNewPartnerInquiry = useCallback((inq: PartnerInquiry) => {
    setToast(`New partnership inquiry from ${inq.organization}`);
  }, []);

  const {
    metrics,
    events,
    logs,
    rsvps,
    siteSettings,
    partnerInquiries,
    newInquiriesCount,
    users,
    currentUser,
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
    signInWithGoogle,
    signOut,
    deleteMyAccount,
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
  } = useAdvocacyStore(handleRealtimeAlert, handleNewPartnerInquiry);

  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [chatTargetEventId, setChatTargetEventId] = useState<string | null>(null);
  const [organizerModalOpen, setOrganizerModalOpen] = useState(false);
  const [drivePrefill, setDrivePrefill] = useState<DrivePrefillData | null>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('cms');
  const [partnerEmailOpen, setPartnerEmailOpen] = useState(false);
  const [partnerEmailPrefill, setPartnerEmailPrefill] = useState<PartnerEmailPrefill | null>(null);

  const [selectedEvent, setSelectedEvent] = useState<DriveEvent | null>(null);
  const [sharingEvent, setSharingEvent] = useState<DriveEvent | null>(null);
  const [viewingBadge, setViewingBadge] = useState<RsvpRecord | null>(null);
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);

  const [activePage, setActivePage] = useState<AppPage>(readInitialPage);
  const [selectedVolunteerId, setSelectedVolunteerId] = useState<string | null>(null);
  const [communityAuthorFilter, setCommunityAuthorFilter] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    const syncFromUrl = () => {
      setActivePage(readInitialPage());
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, []);

  const handleNavigate = useCallback((page: AppPage, hash?: string) => {
    setActivePage(page);
    if (page === 'present') {
      if (window.location.pathname !== '/present') {
        window.history.pushState({ page: 'present' }, '', '/present');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'partners') {
      if (window.location.pathname !== '/partners') {
        window.history.pushState({ page: 'partners' }, '', '/partners');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'community') {
      if (window.location.pathname !== '/community') {
        window.history.pushState({ page: 'community' }, '', '/community');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const targetHash = hash && hash !== '#top' ? hash : '';
    const nextUrl = targetHash ? `/${targetHash}` : '/';
    if (`${window.location.pathname}${window.location.hash}` !== nextUrl) {
      window.history.pushState({ page: 'home' }, '', nextUrl);
    }

    if (targetHash) {
      const id = targetHash.replace(/^#/, '');
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const joinedEventIds = useMemo(
    () => new Set(myChatRooms.map((r) => r.eventId)),
    [myChatRooms]
  );

  const activeMunicipalities = siteSettings.activeMunicipalities ?? [];
  const coverageRestricted = isCoverageRestricted(activeMunicipalities);
  const coverageLabel = useMemo(
    () => formatCoverageName(activeMunicipalities),
    [activeMunicipalities]
  );
  const coverageLocationLine = useMemo(
    () => formatCoverageLocationLine(activeMunicipalities),
    [activeMunicipalities]
  );

  const visibleEvents = useMemo(
    () => events.filter((evt) => isMunicipalityActive(evt.municipality, activeMunicipalities)),
    [events, activeMunicipalities]
  );

  const visibleImpactSites = useMemo(
    () =>
      siteSettings.hideSampleSites
        ? []
        : IMPACT_SITES.filter((site) =>
            isMunicipalityActive(site.municipality, activeMunicipalities)
          ),
    [siteSettings.hideSampleSites, activeMunicipalities]
  );

  const visibleLogs = useMemo(
    () => logs.filter((entry) => isLocationActive(entry.location, activeMunicipalities, false)),
    [logs, activeMunicipalities]
  );

  const visiblePublicProfiles = useMemo(
    () =>
      publicProfiles.filter((profile) =>
        isMunicipalityActive(profile.municipality, activeMunicipalities)
      ),
    [publicProfiles, activeMunicipalities]
  );

  const visibleCommunityPosts = useMemo(
    () =>
      communityPosts.filter((post) =>
        isLocationActive(post.location, activeMunicipalities, true)
      ),
    [communityPosts, activeMunicipalities]
  );

  const handleResetAppData = useCallback(
    async (options: ResetAppDataOptions) => {
      const result = await resetAppData(options);
      if (result.ok) {
        if (options.clearNotifications) {
          setLiveAlert(null);
        }
        if (options.clearEvents) {
          setSelectedEvent(null);
          setSharingEvent(null);
          setViewingBadge(null);
          setRsvpModalOpen(false);
        }
      }
      return result;
    },
    [resetAppData]
  );

  const handleOpenNextDriveRsvp = useCallback(() => {
    const nextOpen =
      visibleEvents.find((evt) => !evt.isCompleted && evt.spotsTaken < evt.totalSpots) ??
      visibleEvents[0] ??
      null;
    if (nextOpen) {
      setSelectedEvent(nextOpen);
      setViewingBadge(null);
      setRsvpModalOpen(true);
    } else {
      document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [visibleEvents]);

  const handleSelectEventForRsvp = useCallback(
    (event: DriveEvent) => {
      if (!currentUser) {
        setAuthModalOpen(true);
        notify('Please sign in with Google to RSVP and join the event chat.');
        return;
      }
      setSelectedEvent(event);
      setViewingBadge(null);
      setRsvpModalOpen(true);
    },
    [currentUser, notify]
  );

  const handleOpenAddDrive = useCallback(() => {
    if (!currentUser) {
      setAuthModalOpen(true);
      notify('Sign in with Google to add a drive.');
      return;
    }
    setDrivePrefill(null);
    setOrganizerModalOpen(true);
  }, [currentUser, notify]);

  const handleCreateDriveFromArea = useCallback(
    (area: PriorityArea) => {
      const prefill = buildDrivePrefill(area);
      setDrivePrefill(prefill);
      if (!currentUser) {
        setAuthModalOpen(true);
        notify(`Sign in with Google to launch a drive at ${area.name}.`);
        return;
      }
      setOrganizerModalOpen(true);
      notify(`Loaded ${area.name} coordinates and details into Create Drive.`);
    },
    [currentUser, notify]
  );

  const handleCreateDriveInMunicipality = useCallback(
    (municipality: string) => {
      const coords = MUNICIPALITY_COORDS[municipality] ?? { lat: 17.5747, lng: 120.3869 };
      setDrivePrefill({
        title: `${municipality} Community Drive`,
        category: 'Coastal Cleanup',
        municipality,
        location: municipality,
        assemblyPoint: `${municipality} Municipal Plaza / Barangay Hall`,
        description: `Community-led environmental drive in ${municipality}, Ilocos Sur.`,
        latitude: coords.lat,
        longitude: coords.lng,
      });
      if (!currentUser) {
        setAuthModalOpen(true);
        notify(`Sign in with Google to launch a drive in ${municipality}.`);
        return;
      }
      setOrganizerModalOpen(true);
    },
    [currentUser, notify]
  );

  const handleViewBadge = useCallback(
    (rsvp: RsvpRecord) => {
      const matchedEvent = events.find((e) => e.id === rsvp.eventId) ?? null;
      setSelectedEvent(matchedEvent);
      setViewingBadge(rsvp);
      setRsvpModalOpen(true);
    },
    [events]
  );

  const handleOpenEventChat = useCallback(
    (eventId: string | null) => {
      if (!currentUser) {
        setAuthModalOpen(true);
        return;
      }
      setChatTargetEventId(eventId);
      setChatModalOpen(true);
    },
    [currentUser]
  );

  const resolvedVolunteerProfile = useMemo<PublicVolunteerProfile | null>(() => {
    if (!selectedVolunteerId) return null;

    // 1. Prefer privacy-safe RPC public profile (never includes email)
    const fromRpc = publicProfiles.find((p) => p.id === selectedVolunteerId);
    if (fromRpc) return fromRpc;

    // 2. Fallback to current user or authenticated directory (strip email)
    const matchedUser =
      currentUser?.id === selectedVolunteerId
        ? currentUser
        : users.find((u) => u.id === selectedVolunteerId);
    if (matchedUser) {
      return {
        id: matchedUser.id,
        fullName: matchedUser.fullName || 'Eco-Volunteer',
        bio: matchedUser.bio || '',
        municipality: matchedUser.municipality || 'Ilocos Sur',
        barangay: matchedUser.barangay || '',
        groupName: matchedUser.groupName || '',
        avatarUrl: matchedUser.avatarUrl,
        role: matchedUser.role,
        totalTrashKg: matchedUser.totalTrashKg,
        totalSeedlingsPlanted: matchedUser.totalSeedlingsPlanted,
      };
    }

    // 3. Fallback to author metadata embedded on posts or comments
    const postMatch = communityPosts.find((p) => p.authorId === selectedVolunteerId);
    if (postMatch) {
      return {
        id: postMatch.authorId,
        fullName: postMatch.authorName || 'Eco-Volunteer',
        bio: '',
        municipality: postMatch.location || 'Ilocos Sur',
        barangay: '',
        avatarUrl: postMatch.authorAvatarUrl,
        role: postMatch.authorRole,
        totalTrashKg: 0,
        totalSeedlingsPlanted: 0,
      };
    }

    const commentMatch = communityComments.find((c) => c.authorId === selectedVolunteerId);
    if (commentMatch) {
      return {
        id: commentMatch.authorId,
        fullName: commentMatch.authorName || 'Eco-Volunteer',
        bio: '',
        municipality: 'Ilocos Sur',
        barangay: '',
        avatarUrl: commentMatch.authorAvatarUrl,
        role: commentMatch.authorRole,
        totalTrashKg: 0,
        totalSeedlingsPlanted: 0,
      };
    }

    return null;
  }, [selectedVolunteerId, publicProfiles, currentUser, users, communityPosts, communityComments]);

  const volunteerStats = useMemo(() => {
    if (!selectedVolunteerId) {
      return { posts: [], commentsCount: 0, ecoBoostsReceived: 0 };
    }
    const authoredPosts = communityPosts.filter((p) => p.authorId === selectedVolunteerId);
    const authoredPostIds = new Set(authoredPosts.map((p) => p.id));
    const authoredComments = communityComments.filter((c) => c.authorId === selectedVolunteerId);
    const authoredCommentIds = new Set(authoredComments.map((c) => c.id));

    const postBoosts = communityReactions.filter((r) => authoredPostIds.has(r.postId)).length;
    const commentBoosts = communityCommentReactions.filter((r) =>
      authoredCommentIds.has(r.commentId)
    ).length;

    return {
      posts: authoredPosts,
      commentsCount: authoredComments.length,
      ecoBoostsReceived: postBoosts + commentBoosts,
    };
  }, [
    selectedVolunteerId,
    communityPosts,
    communityComments,
    communityReactions,
    communityCommentReactions,
  ]);

  const getUserParticipatingEvents = useCallback(
    (userId: string) => {
      return events.filter(
        (evt) =>
          evt.createdBy === userId ||
          rsvps.some((r) => r.eventId === evt.id && r.userId === userId)
      );
    },
    [events, rsvps]
  );

  const buildTreeSummary = useCallback(
    (ownerId: string | null) => {
      if (!ownerId) {
        return { wateringsCount: 0, joinedDrivesCount: 0, waterableDrives: [] };
      }
      const ownerEvents = getUserParticipatingEvents(ownerId);
      const wateringsCount = treeWaterings.filter((w) => w.ownerId === ownerId).length;
      const waterableEvents = currentUser
        ? currentUser.id === ownerId
          ? ownerEvents
          : ownerEvents.filter(
              (evt) =>
                evt.createdBy === currentUser.id ||
                rsvps.some((r) => r.eventId === evt.id && r.userId === currentUser.id)
            )
        : [];

      const waterableDrives = waterableEvents.map((evt) => ({
        event: evt,
        alreadyWatered: currentUser
          ? treeWaterings.some(
              (w) =>
                w.ownerId === ownerId &&
                w.watererId === currentUser.id &&
                w.eventId === evt.id
            )
          : false,
      }));

      return {
        wateringsCount,
        joinedDrivesCount: ownerEvents.length,
        waterableDrives,
      };
    },
    [getUserParticipatingEvents, treeWaterings, currentUser, rsvps]
  );

  const myTreeSummary = useMemo(
    () => buildTreeSummary(currentUser?.id ?? null),
    [buildTreeSummary, currentUser?.id]
  );

  const selectedVolunteerTreeSummary = useMemo(
    () => buildTreeSummary(selectedVolunteerId),
    [buildTreeSummary, selectedVolunteerId]
  );

  const handleViewAllPostsByAuthor = useCallback(
    (authorId: string, authorName: string) => {
      setCommunityAuthorFilter({ id: authorId, name: authorName });
      setSelectedVolunteerId(null);
      if (activePage !== 'community') {
        handleNavigate('community');
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [activePage, handleNavigate]
  );

  const mascotAppContext = useMemo(
    () => ({
      appName: siteSettings.appName,
      tagline: siteSettings.tagline,
      contactEmail: siteSettings.contactEmail,
      currentPage: activePage,
      totalTrashKg: metrics.trashKg,
      totalSeedlingsPlanted: metrics.seedlingsPlanted,
      totalVolunteers: metrics.activeVolunteers,
      completedDrives: metrics.drivesCompleted,
      upcomingEventsCount: visibleEvents.filter((evt) => !evt.isCompleted).length,
      communityPostsCount: visibleCommunityPosts.length,
      upcomingEvents: visibleEvents
        .filter((evt) => !evt.isCompleted)
        .slice(0, 6)
        .map((evt) => ({
          title: evt.title,
          dateLabel: evt.dateLabel,
          municipality: evt.municipality,
          driveType: evt.category,
          spotsLeft: Math.max(0, evt.totalSpots - evt.spotsTaken),
          isCompleted: Boolean(evt.isCompleted),
        })),
    }),
    [siteSettings, activePage, metrics, visibleEvents, visibleCommunityPosts.length]
  );

  const activeBanner = liveAlert ?? (unreadNotificationsCount > 0 ? notifications[0] : null);
  const isAdmin = currentUser?.role === 'admin';

  if (activePage === 'present') {
    return (
      <>
        <JudgesPresentationPage
          settings={siteSettings}
          metrics={metrics}
          events={events}
          communityPostsCount={communityPosts.length}
          treeWateringsCount={treeWaterings.length}
          isAdmin={isAdmin}
          onExit={() => handleNavigate('home', '#top')}
          onNotify={notify}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[80] max-w-[92vw] sm:max-w-md px-4 py-3 rounded-xl bg-[#122E22] text-white text-sm font-medium shadow-lg border border-[#D8F3DC]/20 flex items-center gap-2.5 animate-modal-enter"
          >
            <span className="w-5 h-5 rounded-full bg-[#D8F3DC] text-[#122E22] inline-flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
            </span>
            <span className="leading-snug">{toast}</span>
          </div>
        )}
      </>
    );
  }

  if (activePage === 'partners') {
    if (!isAdmin) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-8 text-center space-y-5 shadow-sm">
            <span className="w-12 h-12 rounded-2xl bg-[#ECFDF3] text-[#1B4332] inline-flex items-center justify-center mx-auto">
              <Shield className="w-6 h-6" />
            </span>
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-semibold text-[#1B4332]">
                Admin Access Only
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                The Partner Pitch Deck is restricted to {siteSettings.appName} administrators. Please sign in with an admin account or return to the main app.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              {!currentUser && (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold cursor-pointer"
                >
                  Sign In
                </button>
              )}
              <button
                type="button"
                onClick={() => handleNavigate('home', '#top')}
                className="flex-1 min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Back to App
              </button>
            </div>
          </div>

          <AuthModal
            isOpen={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
            onSignInWithGoogle={signInWithGoogle}
            onOpenPrivacy={() => setPrivacyModalOpen(true)}
          />

          <PrivacyPolicyModal
            isOpen={privacyModalOpen}
            settings={siteSettings}
            onClose={() => setPrivacyModalOpen(false)}
          />
        </div>
      );
    }

    const partnerMetrics = coverageRestricted
      ? {
          trashKg: visibleLogs.reduce((sum, entry) => sum + (Number(entry.trashKgAdded) || 0), 0),
          seedlingsPlanted: visibleLogs.reduce(
            (sum, entry) => sum + (Number(entry.seedlingsAdded) || 0),
            0
          ),
          activeVolunteers: Math.max(
            visiblePublicProfiles.length,
            visibleLogs.reduce((sum, entry) => sum + (Number(entry.volunteersAdded) || 0), 0)
          ),
          drivesCompleted:
            visibleEvents.filter((evt) => evt.isCompleted).length ||
            visibleLogs.filter((entry) => entry.driveCompleted).length,
          lastUpdated: metrics.lastUpdated,
        }
      : metrics;

    return (
      <>
        <PartnerPitchPage
          settings={siteSettings}
          metrics={partnerMetrics}
          events={visibleEvents}
          availableGroups={availableGroups}
          communityPostsCount={visibleCommunityPosts.length}
          activeMunicipalities={activeMunicipalities}
          coverageLabel={coverageLabel}
          coverageLocationLine={coverageLocationLine}
          onExit={() => handleNavigate('home', '#top')}
          onOpenPartnerModal={() => setPartnerModalOpen(true)}
          onOpenEmailComposer={() => {
            setPartnerEmailPrefill(null);
            setPartnerEmailOpen(true);
          }}
          onNotify={notify}
        />

        <PartnerEmailModal
          isOpen={partnerEmailOpen}
          settings={siteSettings}
          metrics={partnerMetrics}
          events={visibleEvents}
          availableGroups={availableGroups}
          communityPostsCount={visibleCommunityPosts.length}
          activeMunicipalities={activeMunicipalities}
          coverageLabel={coverageLabel}
          coverageLocationLine={coverageLocationLine}
          prefill={partnerEmailPrefill}
          onClose={() => {
            setPartnerEmailOpen(false);
            setPartnerEmailPrefill(null);
          }}
          onNotify={notify}
        />

        <PartnerModal
          isOpen={partnerModalOpen}
          onClose={() => setPartnerModalOpen(false)}
          onSubmit={submitPartnerInquiry}
          onOpenPrivacy={() => setPrivacyModalOpen(true)}
          onNotify={notify}
        />

        <PrivacyPolicyModal
          isOpen={privacyModalOpen}
          settings={siteSettings}
          onClose={() => setPrivacyModalOpen(false)}
        />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[80] max-w-[92vw] sm:max-w-md px-4 py-3 rounded-xl bg-[#122E22] text-white text-sm font-medium shadow-lg border border-[#D8F3DC]/20 flex items-center gap-2.5 animate-modal-enter print:hidden"
          >
            <span className="w-5 h-5 rounded-full bg-[#D8F3DC] text-[#122E22] inline-flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
            </span>
            <span className="leading-snug">{toast}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      <Navbar
        currentUser={currentUser}
        joinedChatsCount={myChatRooms.length}
        notifications={notifications}
        unreadCount={unreadNotificationsCount}
        activePage={activePage}
        onNavigate={handleNavigate}
        onOpenChats={() => handleOpenEventChat(null)}
        onMarkNotificationsRead={markNotificationsRead}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenProfile={() => setProfileModalOpen(true)}
      />

      <main className="flex-1">
        {/* Live Broadcast Alert Banner */}
        {activeBanner && (
          <div className="bg-[#0F766E] text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Bell className="w-4 h-4 shrink-0 text-[#D8F3DC]" />
                <p className="text-xs sm:text-sm truncate">
                  <strong className="font-semibold">{activeBanner.title}:</strong>{' '}
                  {activeBanner.body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLiveAlert(null);
                  markNotificationsRead();
                }}
                className="text-xs font-semibold text-[#D8F3DC] hover:text-white shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {activePage === 'community' ? (
          <CommunitySection
            posts={visibleCommunityPosts}
            reactions={communityReactions}
            comments={communityComments}
            commentReactions={communityCommentReactions}
            publicProfiles={visiblePublicProfiles}
            currentUser={currentUser}
            selectedAuthorFilter={communityAuthorFilter}
            onBackHome={() => handleNavigate('home', '#top')}
            onSelectAuthor={(authorId) => setSelectedVolunteerId(authorId)}
            onClearAuthorFilter={() => setCommunityAuthorFilter(null)}
            onPromptSignIn={() => setAuthModalOpen(true)}
            onCreatePost={createCommunityPost}
            onDeletePost={deleteCommunityPost}
            onToggleReaction={toggleCommunityReaction}
            onAddComment={addCommunityComment}
            onDeleteComment={deleteCommunityComment}
            onToggleCommentReaction={toggleCommunityCommentReaction}
            onNotify={notify}
          />
        ) : (
          <>
            <HeroSection
              settings={siteSettings}
              coverageLocationLine={coverageLocationLine}
              onVolunteerNow={handleOpenNextDriveRsvp}
            />

            {/* Clean Action Bar: Add Drive (Everyone!) + Admin Console */}
            <div className="bg-white border-b border-slate-200/80">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-slate-600">
                  {currentUser
                    ? `Welcome, ${currentUser.fullName} · ${isAdmin ? 'Admin' : 'Volunteer / Organizer'}`
                    : 'Sign in with Google to add drives, RSVP, and join real-time group chats.'}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <PWAInstallButton />

                  <button
                    type="button"
                    onClick={() => handleNavigate('present')}
                    className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white hover:bg-[#ECFDF3] border border-[#1B4332]/25 text-[#1B4332] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Presentation className="w-4 h-4 text-[#0F766E]" />
                    <span>Advocacy Overview</span>
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleNavigate('partners')}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white hover:bg-[#ECFDF3] border border-[#1B4332]/25 text-[#1B4332] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Handshake className="w-4 h-4 text-[#0F766E]" />
                      <span>Partner Deck</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleOpenAddDrive}
                    className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <PlusSquare className="w-4 h-4" />
                    <span>Add / Manage Drives</span>
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdminInitialTab('coverage');
                        setAdminModalOpen(true);
                      }}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white hover:bg-[#ECFDF3] border border-[#1B4332]/25 text-[#1B4332] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MapPin className="w-4 h-4 text-[#0F766E]" />
                      <span>Coverage: {coverageLabel}</span>
                    </button>
                  )}

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdminInitialTab('cms');
                        setAdminModalOpen(true);
                      }}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Shield className="w-4 h-4 text-[#D8F3DC]" />
                      <span>Admin CMS</span>
                      {newInquiriesCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#D8F3DC] text-[#1B4332] text-[10px] font-bold inline-flex items-center justify-center">
                          {newInquiriesCount}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <InstallAppBanner />

            <ImpactDashboard
              metrics={metrics}
              logs={visibleLogs}
              events={visibleEvents}
              publicProfiles={visiblePublicProfiles}
              availableGroups={availableGroups}
              coverageLabel={coverageLabel}
              isCoverageRestricted={coverageRestricted}
              onOpenQuickLog={() => setQuickLogOpen(true)}
            />

            <EventsSection
              events={visibleEvents}
              rsvps={rsvps}
              currentUser={currentUser}
              joinedEventIds={joinedEventIds}
              coverageLabel={coverageLabel}
              onSelectEventForRsvp={handleSelectEventForRsvp}
              onViewBadge={handleViewBadge}
              onOpenEventChat={handleOpenEventChat}
              onShareEvent={setSharingEvent}
              onDeleteEvent={deleteEvent}
              onNotify={notify}
            />

            <IlocosSurMapSection
              events={visibleEvents}
              sites={visibleImpactSites}
              activeMunicipalities={activeMunicipalities}
              coverageLabel={coverageLabel}
              onRsvpEvent={handleSelectEventForRsvp}
              onOpenEventChat={handleOpenEventChat}
            />

            <PriorityAreasSection
              activeMunicipalities={activeMunicipalities}
              coverageLabel={coverageLabel}
              onCreateDriveFromArea={handleCreateDriveFromArea}
              onCreateDriveInMunicipality={handleCreateDriveInMunicipality}
            />

            <ImpactSitesSection
              sites={visibleImpactSites}
              coverageLabel={coverageLabel}
            />

            <AdvocateSection
              settings={siteSettings}
              isAdmin={isAdmin}
              onEditAbout={() => {
                setAdminInitialTab('about');
                setAdminModalOpen(true);
              }}
              onPartnerClick={() => setPartnerModalOpen(true)}
            />

            <PartnersSection
              partners={siteSettings.partners ?? []}
              coverageLabel={coverageLabel}
              isAdmin={isAdmin}
              onManagePartners={() => {
                setAdminInitialTab('partners');
                setAdminModalOpen(true);
              }}
              onPartnerClick={() => setPartnerModalOpen(true)}
            />
          </>
        )}
      </main>

      <Footer
        settings={siteSettings}
        onPartnerClick={() => setPartnerModalOpen(true)}
        onOpenPresentation={() => handleNavigate('present')}
        onOpenPartnerDeck={isAdmin ? () => handleNavigate('partners') : undefined}
        onOpenPrivacy={() => setPrivacyModalOpen(true)}
      />

      {/* Modals */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSignInWithGoogle={signInWithGoogle}
        onOpenPrivacy={() => setPrivacyModalOpen(true)}
      />

      <ProfileModal
        isOpen={profileModalOpen}
        user={currentUser}
        availableGroups={availableGroups}
        rsvps={rsvps}
        treeWateringsCount={myTreeSummary.wateringsCount}
        joinedDrivesCount={myTreeSummary.joinedDrivesCount}
        waterableDrives={myTreeSummary.waterableDrives}
        onWaterForDrive={(eventId) =>
          currentUser
            ? waterVolunteerTree(currentUser.id, eventId)
            : Promise.resolve({ ok: false, error: 'Please sign in first.' })
        }
        onClose={() => setProfileModalOpen(false)}
        onUpdateProfile={updateCurrentProfile}
        onUploadAvatar={uploadImageToBucket}
        onViewBadge={handleViewBadge}
        onOpenEventChat={handleOpenEventChat}
        onSignOut={async () => {
          await signOut();
          setProfileModalOpen(false);
          notify('Signed out.');
        }}
        onOpenPrivacy={() => setPrivacyModalOpen(true)}
        onDeleteAccount={deleteMyAccount}
        onNotify={notify}
      />

      <CommunityChatModal
        isOpen={chatModalOpen}
        initialEventId={chatTargetEventId}
        myChatRooms={myChatRooms}
        chatMessages={chatMessages}
        currentUser={currentUser}
        onClose={() => setChatModalOpen(false)}
        onSendMessage={sendChatMessage}
        onDeleteMessage={deleteChatMessage}
        onSelectVolunteer={(volunteerId) => setSelectedVolunteerId(volunteerId)}
        onPromptSignIn={() => setAuthModalOpen(true)}
        onNotify={notify}
      />

      <OrganizerManagerModal
        isOpen={organizerModalOpen}
        events={visibleEvents}
        availableGroups={availableGroups}
        activeMunicipalities={activeMunicipalities}
        currentUser={currentUser}
        prefill={drivePrefill}
        onClose={() => {
          setOrganizerModalOpen(false);
          setDrivePrefill(null);
        }}
        onCreateEvent={createEvent}
        onShareEvent={setSharingEvent}
        onDeleteEvent={deleteEvent}
        onCompleteEvent={completeEventWithImpact}
        onUploadImage={uploadImageToBucket}
        onNotify={notify}
      />

      <AdminConsoleModal
        isOpen={adminModalOpen}
        initialTab={adminInitialTab}
        settings={siteSettings}
        users={users}
        events={events}
        notifications={notifications}
        partnerInquiries={partnerInquiries}
        newInquiriesCount={newInquiriesCount}
        currentUser={currentUser}
        onClose={() => setAdminModalOpen(false)}
        onSaveSettings={updateSiteSettings}
        onUploadImage={uploadImageToBucket}
        onSendBroadcast={sendBroadcastNotification}
        onUpdateUserRole={updateUserRole}
        onDeleteEvent={deleteEvent}
        onUpdateInquiryStatus={updatePartnerInquiryStatus}
        onDeleteInquiry={deletePartnerInquiry}
        onResetAppData={handleResetAppData}
        onOpenPartnerEmail={(prefill) => {
          setPartnerEmailPrefill(prefill ?? null);
          setPartnerEmailOpen(true);
        }}
        onNotify={notify}
      />

      {isAdmin && (
        <PartnerEmailModal
          isOpen={partnerEmailOpen}
          settings={siteSettings}
          metrics={
            coverageRestricted
              ? {
                  trashKg: visibleLogs.reduce(
                    (sum, entry) => sum + (Number(entry.trashKgAdded) || 0),
                    0
                  ),
                  seedlingsPlanted: visibleLogs.reduce(
                    (sum, entry) => sum + (Number(entry.seedlingsAdded) || 0),
                    0
                  ),
                  activeVolunteers: Math.max(
                    visiblePublicProfiles.length,
                    visibleLogs.reduce(
                      (sum, entry) => sum + (Number(entry.volunteersAdded) || 0),
                      0
                    )
                  ),
                  drivesCompleted:
                    visibleEvents.filter((evt) => evt.isCompleted).length ||
                    visibleLogs.filter((entry) => entry.driveCompleted).length,
                  lastUpdated: metrics.lastUpdated,
                }
              : metrics
          }
          events={visibleEvents}
          availableGroups={availableGroups}
          communityPostsCount={visibleCommunityPosts.length}
          activeMunicipalities={activeMunicipalities}
          coverageLabel={coverageLabel}
          coverageLocationLine={coverageLocationLine}
          prefill={partnerEmailPrefill}
          onClose={() => {
            setPartnerEmailOpen(false);
            setPartnerEmailPrefill(null);
          }}
          onNotify={notify}
        />
      )}

      <QuickImpactModal
        isOpen={quickLogOpen}
        availableGroups={availableGroups}
        defaultGroupName={currentUser?.groupName ?? ''}
        coverageLabel={coverageLabel}
        onClose={() => setQuickLogOpen(false)}
        onSave={async (input) => {
          const entry = await logQuickImpact(input);
          notify(`Logged impact at ${entry.location}. Totals updated!`);
        }}
      />

      <RsvpModal
        isOpen={rsvpModalOpen}
        event={selectedEvent}
        existingBadge={viewingBadge}
        defaultName={currentUser?.fullName ?? ''}
        defaultContact={currentUser?.email ?? ''}
        onClose={() => setRsvpModalOpen(false)}
        onSubmitRsvp={submitRsvp}
        onOpenPrivacy={() => setPrivacyModalOpen(true)}
        onNotify={notify}
      />

      <PartnerModal
        isOpen={partnerModalOpen}
        onClose={() => setPartnerModalOpen(false)}
        onSubmit={submitPartnerInquiry}
        onOpenPrivacy={() => setPrivacyModalOpen(true)}
        onOpenPartnerDeck={
          isAdmin
            ? () => {
                setPartnerModalOpen(false);
                handleNavigate('partners');
              }
            : undefined
        }
        onNotify={notify}
      />

      <PrivacyPolicyModal
        isOpen={privacyModalOpen}
        settings={siteSettings}
        onClose={() => setPrivacyModalOpen(false)}
      />

      <ShareDriveModal
        event={sharingEvent}
        appName={siteSettings.appName}
        tagline={siteSettings.tagline}
        onClose={() => setSharingEvent(null)}
        onNotify={notify}
      />

      <VolunteerProfileModal
        isOpen={Boolean(selectedVolunteerId && resolvedVolunteerProfile)}
        profile={resolvedVolunteerProfile}
        isOwnProfile={Boolean(currentUser && selectedVolunteerId === currentUser.id)}
        posts={volunteerStats.posts}
        commentsCount={volunteerStats.commentsCount}
        ecoBoostsReceived={volunteerStats.ecoBoostsReceived}
        treeWateringsCount={selectedVolunteerTreeSummary.wateringsCount}
        joinedDrivesCount={selectedVolunteerTreeSummary.joinedDrivesCount}
        waterableDrives={selectedVolunteerTreeSummary.waterableDrives}
        onWaterForDrive={(eventId) =>
          selectedVolunteerId
            ? waterVolunteerTree(selectedVolunteerId, eventId)
            : Promise.resolve({ ok: false, error: 'Profile not found.' })
        }
        onClose={() => setSelectedVolunteerId(null)}
        onViewAllPosts={handleViewAllPostsByAuthor}
        onNotify={notify}
      />

      <MascotGuide appContext={mascotAppContext} />

      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] max-w-[92vw] sm:max-w-md px-4 py-3 rounded-xl bg-[#122E22] text-white text-sm font-medium shadow-lg border border-[#D8F3DC]/20 flex items-center gap-2.5 animate-modal-enter"
        >
          <span className="w-5 h-5 rounded-full bg-[#D8F3DC] text-[#122E22] inline-flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
          </span>
          <span className="leading-snug">{toast}</span>
        </div>
      )}
    </div>
  );
}
