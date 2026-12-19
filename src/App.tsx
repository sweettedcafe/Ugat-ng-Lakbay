import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Check, PlusSquare, Shield } from 'lucide-react';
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
import { Navbar } from './components/Navbar';
import { OrganizerManagerModal } from './components/OrganizerManagerModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PartnerModal } from './components/PartnerModal';
import { ProfileModal } from './components/ProfileModal';
import { InstallAppBanner, PWAInstallButton } from './components/PWAInstallButton';
import { QuickImpactModal } from './components/QuickImpactModal';
import { RsvpModal } from './components/RsvpModal';
import { ShareDriveModal } from './components/ShareDriveModal';
import { IMPACT_SITES } from './data/seedData';
import { useAdvocacyStore } from './hooks/useAdvocacyStore';
import {
  BroadcastNotification,
  DriveEvent,
  PartnerInquiry,
  ResetAppDataOptions,
  RsvpRecord,
} from './types/advocacy';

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
  } = useAdvocacyStore(handleRealtimeAlert, handleNewPartnerInquiry);

  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [chatTargetEventId, setChatTargetEventId] = useState<string | null>(null);
  const [organizerModalOpen, setOrganizerModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('cms');

  const [selectedEvent, setSelectedEvent] = useState<DriveEvent | null>(null);
  const [sharingEvent, setSharingEvent] = useState<DriveEvent | null>(null);
  const [viewingBadge, setViewingBadge] = useState<RsvpRecord | null>(null);
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);

  const notify = useCallback((message: string) => {
    setToast(message);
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

  const visibleImpactSites = useMemo(
    () => (siteSettings.hideSampleSites ? [] : IMPACT_SITES),
    [siteSettings.hideSampleSites]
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
      events.find((evt) => !evt.isCompleted && evt.spotsTaken < evt.totalSpots) ??
      events[0] ??
      null;
    if (nextOpen) {
      setSelectedEvent(nextOpen);
      setViewingBadge(null);
      setRsvpModalOpen(true);
    } else {
      document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [events]);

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
    setOrganizerModalOpen(true);
  }, [currentUser, notify]);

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

  const activeBanner = liveAlert ?? (unreadNotificationsCount > 0 ? notifications[0] : null);
  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      <Navbar
        currentUser={currentUser}
        joinedChatsCount={myChatRooms.length}
        notifications={notifications}
        unreadCount={unreadNotificationsCount}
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

        <HeroSection
          settings={siteSettings}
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
          logs={logs}
          onOpenQuickLog={() => setQuickLogOpen(true)}
        />

        <EventsSection
          events={events}
          rsvps={rsvps}
          currentUser={currentUser}
          joinedEventIds={joinedEventIds}
          onSelectEventForRsvp={handleSelectEventForRsvp}
          onViewBadge={handleViewBadge}
          onOpenEventChat={handleOpenEventChat}
          onShareEvent={setSharingEvent}
          onDeleteEvent={deleteEvent}
          onNotify={notify}
        />

        <CommunitySection
          posts={communityPosts}
          reactions={communityReactions}
          comments={communityComments}
          currentUser={currentUser}
          onPromptSignIn={() => setAuthModalOpen(true)}
          onCreatePost={createCommunityPost}
          onDeletePost={deleteCommunityPost}
          onToggleReaction={toggleCommunityReaction}
          onAddComment={addCommunityComment}
          onDeleteComment={deleteCommunityComment}
          onNotify={notify}
        />

        <IlocosSurMapSection
          events={events}
          sites={visibleImpactSites}
          onRsvpEvent={handleSelectEventForRsvp}
          onOpenEventChat={handleOpenEventChat}
        />

        <ImpactSitesSection sites={visibleImpactSites} />

        <AdvocateSection
          settings={siteSettings}
          isAdmin={isAdmin}
          onEditAbout={() => {
            setAdminInitialTab('about');
            setAdminModalOpen(true);
          }}
          onPartnerClick={() => setPartnerModalOpen(true)}
        />
      </main>

      <Footer
        settings={siteSettings}
        onPartnerClick={() => setPartnerModalOpen(true)}
      />

      {/* Modals */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSignInWithGoogle={signInWithGoogle}
      />

      <ProfileModal
        isOpen={profileModalOpen}
        user={currentUser}
        rsvps={rsvps}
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
        onPromptSignIn={() => setAuthModalOpen(true)}
        onNotify={notify}
      />

      <OrganizerManagerModal
        isOpen={organizerModalOpen}
        events={events}
        currentUser={currentUser}
        onClose={() => setOrganizerModalOpen(false)}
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
        onNotify={notify}
      />

      <QuickImpactModal
        isOpen={quickLogOpen}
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
        onNotify={notify}
      />

      <PartnerModal
        isOpen={partnerModalOpen}
        onClose={() => setPartnerModalOpen(false)}
        onSubmit={submitPartnerInquiry}
        onNotify={notify}
      />

      <ShareDriveModal
        event={sharingEvent}
        appName={siteSettings.appName}
        tagline={siteSettings.tagline}
        onClose={() => setSharingEvent(null)}
        onNotify={notify}
      />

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
