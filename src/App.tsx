import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Check,
  LogIn,
  MessageCircle,
  PlusSquare,
  Shield,
  User,
} from 'lucide-react';
import { AdminConsoleModal } from './components/AdminConsoleModal';
import { AdvocateSection } from './components/AdvocateSection';
import { AuthModal } from './components/AuthModal';
import { CommunityChatModal } from './components/CommunityChatModal';
import { EventsSection } from './components/EventsSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { IlocosSurMapSection } from './components/IlocosSurMapSection';
import { ImpactDashboard } from './components/ImpactDashboard';
import { ImpactSitesSection } from './components/ImpactSitesSection';
import { Navbar } from './components/Navbar';
import { OrganizerManagerModal } from './components/OrganizerManagerModal';
import { PartnerModal } from './components/PartnerModal';
import { ProfileModal } from './components/ProfileModal';
import { QuickImpactModal } from './components/QuickImpactModal';
import { RsvpModal } from './components/RsvpModal';
import { IMPACT_SITES } from './data/seedData';
import { useAdvocacyStore } from './hooks/useAdvocacyStore';
import { DriveEvent, RsvpRecord } from './types/advocacy';

export default function App() {
  const {
    metrics,
    events,
    logs,
    rsvps,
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
  } = useAdvocacyStore();

  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [chatTargetEventId, setChatTargetEventId] = useState<string | null>(null);
  const [organizerModalOpen, setOrganizerModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const [selectedEvent, setSelectedEvent] = useState<DriveEvent | null>(null);
  const [viewingBadge, setViewingBadge] = useState<RsvpRecord | null>(null);
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);
  const [dismissedNotifId, setDismissedNotifId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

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

  const handleSelectEventForRsvp = useCallback((event: DriveEvent) => {
    setSelectedEvent(event);
    setViewingBadge(null);
    setRsvpModalOpen(true);
  }, []);

  const handleViewBadge = useCallback(
    (rsvp: RsvpRecord) => {
      const matchedEvent = events.find((e) => e.id === rsvp.eventId) ?? null;
      setSelectedEvent(matchedEvent);
      setViewingBadge(rsvp);
      setRsvpModalOpen(true);
    },
    [events]
  );

  const handleOpenEventChat = useCallback((eventId: string | null) => {
    setChatTargetEventId(eventId);
    setChatModalOpen(true);
  }, []);

  const handleResetDemo = useCallback(() => {
    resetDemoData();
    notify('Sample counts, events, chats, and settings reset.');
  }, [resetDemoData, notify]);

  const latestNotif = notifications[0];
  const isStaff =
    currentUser?.role === 'organizer' || currentUser?.role === 'admin';
  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      <Navbar onJoinNextDrive={handleOpenNextDriveRsvp} />

      <main className="flex-1">
        <HeroSection
          settings={siteSettings}
          onVolunteerNow={handleOpenNextDriveRsvp}
        />

        {/* Workspace Toolbar: Account / Role Hub, Community Chat, Organizer & Admin access */}
        <div className="bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(true)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#ECFDF3] border border-[#D8F3DC] hover:bg-[#D8F3DC] text-[#1B4332] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4" />
                  <span>{currentUser.fullName}</span>
                  <span className="text-[#0F766E] capitalize font-medium">
                    · {currentUser.role === 'admin' ? 'Admin' : currentUser.role}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In (Volunteer / Host / Admin)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleOpenEventChat(null)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#0F766E]" />
                <span>Group Chats ({chatRooms.length})</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isStaff && (
                <button
                  type="button"
                  onClick={() => setOrganizerModalOpen(true)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <PlusSquare className="w-4 h-4" />
                  <span>Manage Drives</span>
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(true)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-[#D8F3DC]" />
                  <span>Admin CMS</span>
                </button>
              )}

              {!isSupabaseConfigured && (
                <span className="text-[11px] text-slate-400 px-1 hidden lg:inline">
                  Local preview mode · Add Supabase keys to sync live
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Latest broadcast notification banner */}
        {latestNotif && dismissedNotifId !== latestNotif.id && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            <div className="rounded-2xl bg-[#ECFDF3] border border-[#D8F3DC] px-4 py-3.5 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Bell className="w-4 h-4 text-[#0F766E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-[#1B4332]">
                    {latestNotif.title}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
                    {latestNotif.body}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDismissedNotifId(latestNotif.id)}
                className="text-xs font-medium text-slate-500 hover:text-[#1B4332] shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <ImpactDashboard
          metrics={metrics}
          logs={logs}
          onOpenQuickLog={() => setQuickLogOpen(true)}
        />

        <EventsSection
          events={events}
          rsvps={rsvps}
          onSelectEventForRsvp={handleSelectEventForRsvp}
          onViewBadge={handleViewBadge}
          onOpenEventChat={handleOpenEventChat}
        />

        <IlocosSurMapSection
          events={events}
          sites={IMPACT_SITES}
          onRsvpEvent={handleSelectEventForRsvp}
          onOpenEventChat={handleOpenEventChat}
        />

        <ImpactSitesSection sites={IMPACT_SITES} />

        <AdvocateSection
          settings={siteSettings}
          onPartnerClick={() => setPartnerModalOpen(true)}
        />
      </main>

      <Footer
        settings={siteSettings}
        onPartnerClick={() => setPartnerModalOpen(true)}
        onResetDemo={handleResetDemo}
      />

      {/* Modals */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSignIn={signInWithGoogle}
        onNotify={notify}
      />

      <ProfileModal
        isOpen={profileModalOpen}
        user={currentUser}
        rsvps={rsvps}
        onClose={() => setProfileModalOpen(false)}
        onUpdateProfile={updateCurrentProfile}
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
        chatRooms={chatRooms}
        chatMessages={chatMessages}
        currentUser={currentUser}
        onClose={() => setChatModalOpen(false)}
        onSendMessage={sendChatMessage}
        onPromptSignIn={() => {
          setChatModalOpen(false);
          setAuthModalOpen(true);
        }}
      />

      <OrganizerManagerModal
        isOpen={organizerModalOpen}
        events={events}
        onClose={() => setOrganizerModalOpen(false)}
        onCreateEvent={createEvent}
        onCompleteEvent={completeEventWithImpact}
        onNotify={notify}
      />

      <AdminConsoleModal
        isOpen={adminModalOpen}
        settings={siteSettings}
        users={users}
        notifications={notifications}
        currentUser={currentUser}
        onClose={() => setAdminModalOpen(false)}
        onSaveSettings={updateSiteSettings}
        onSendBroadcast={sendBroadcastNotification}
        onUpdateUserRole={updateUserRole}
        onNotify={notify}
      />

      <QuickImpactModal
        isOpen={quickLogOpen}
        onClose={() => setQuickLogOpen(false)}
        onSave={(input) => {
          const entry = logQuickImpact(input);
          notify(`Logged impact at ${entry.location}. Totals updated!`);
        }}
      />

      <RsvpModal
        isOpen={rsvpModalOpen}
        event={selectedEvent}
        existingBadge={viewingBadge}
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
