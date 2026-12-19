import { useCallback, useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { AdvocateSection } from './components/AdvocateSection';
import { EventsSection } from './components/EventsSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { ImpactDashboard } from './components/ImpactDashboard';
import { ImpactSitesSection } from './components/ImpactSitesSection';
import { Navbar } from './components/Navbar';
import { PartnerModal } from './components/PartnerModal';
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
    logQuickImpact,
    submitRsvp,
    submitPartnerInquiry,
    resetDemoData,
  } = useAdvocacyStore();

  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<DriveEvent | null>(null);
  const [viewingBadge, setViewingBadge] = useState<RsvpRecord | null>(null);
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);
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
      events.find((evt) => evt.spotsTaken < evt.totalSpots) ?? events[0] ?? null;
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

  const handleResetDemo = useCallback(() => {
    resetDemoData();
    notify('Sample counts and RSVPs reset to defaults.');
  }, [resetDemoData, notify]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      <Navbar onJoinNextDrive={handleOpenNextDriveRsvp} />

      <main className="flex-1">
        <HeroSection onVolunteerNow={handleOpenNextDriveRsvp} />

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
        />

        <ImpactSitesSection sites={IMPACT_SITES} />

        <AdvocateSection onPartnerClick={() => setPartnerModalOpen(true)} />
      </main>

      <Footer
        onPartnerClick={() => setPartnerModalOpen(true)}
        onResetDemo={handleResetDemo}
      />

      {/* Modals */}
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

      {/* Non-intrusive toast confirmation */}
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
