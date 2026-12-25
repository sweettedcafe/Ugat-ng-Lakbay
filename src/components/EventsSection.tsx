import { useState } from 'react';
import { Award, Calendar, Clock, MapPin, MessageCircle, Navigation, Share2, Trash2, Users } from 'lucide-react';
import { getGoogleMapsDirectionsUrl } from '../lib/supabase';
import { DriveEvent, RsvpRecord, UserProfile } from '../types/advocacy';
import { ImageWithFallback } from './ImageWithFallback';

interface EventsSectionProps {
  events: DriveEvent[];
  rsvps: RsvpRecord[];
  currentUser: UserProfile | null;
  joinedEventIds: Set<string>;
  coverageLabel?: string;
  onSelectEventForRsvp: (event: DriveEvent) => void;
  onViewBadge: (rsvp: RsvpRecord) => void;
  onOpenEventChat: (eventId: string) => void;
  onShareEvent: (event: DriveEvent) => void;
  onDeleteEvent: (eventId: string) => Promise<boolean>;
  onNotify: (msg: string) => void;
}

export function EventsSection({
  events,
  rsvps,
  currentUser,
  joinedEventIds,
  coverageLabel = 'Ilocos Sur',
  onSelectEventForRsvp,
  onViewBadge,
  onOpenEventChat,
  onShareEvent,
  onDeleteEvent,
  onNotify,
}: EventsSectionProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <section id="events" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-t border-slate-200/70">
      <div className="max-w-2xl mb-10">
        <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-1.5">
          Upcoming &amp; Active Drives
        </p>
        <h2
          className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#1B4332]"
          style={{ textWrap: 'balance' }}
        >
          Join us on the shoreline or in the foothills
        </h2>
        <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
          Reserve a slot in one tap to unlock your digital eco-volunteer badge and automatically join that drive’s private real-time group chat.
        </p>
      </div>

      {events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Calendar className="w-8 h-8 text-[#0F766E]/60 mx-auto mb-3" />
          <h3 className="font-display text-lg font-semibold text-[#1B4332]">
            No upcoming drives posted in {coverageLabel} yet
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
            New coastal cleanups and tree-planting drives for {coverageLabel} will appear here as soon as organizers publish them.
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {events.map((event) => {
          const spotsLeft = Math.max(0, event.totalSpots - event.spotsTaken);
          const percentFilled = Math.min(100, Math.round((event.spotsTaken / event.totalSpots) * 100));
          const isFull = spotsLeft === 0;
          const existingRsvp = rsvps.find(
            (r) =>
              r.eventId === event.id &&
              (currentUser ? r.userId === currentUser.id : true)
          );
          const canAccessChat =
            currentUser?.role === 'admin' || joinedEventIds.has(event.id);
          const canDelete =
            Boolean(currentUser) &&
            (currentUser!.role === 'admin' || event.createdBy === currentUser!.id);

          return (
            <article
              key={event.id}
              className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                <ImageWithFallback
                  src={event.afterImageUrl || event.imageUrl}
                  alt={`${event.title} in ${event.municipality}, Ilocos Sur`}
                  fallbackLabel={event.title}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                />
              </div>

              <div className="p-5 sm:p-6 flex flex-col flex-1">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <p className="text-xs font-medium text-[#0F766E]">
                    <span>{event.category}</span>
                    <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                    <span className="text-slate-600">{event.municipality}</span>
                    {event.isCompleted && (
                      <>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                        <span className="text-[#1B4332] font-semibold">Completed</span>
                      </>
                    )}
                  </p>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onShareEvent(event)}
                      aria-label={`Share ${event.title}`}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#1B4332] hover:bg-[#ECFDF3] inline-flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                      <span className="hidden sm:inline">Share</span>
                    </button>

                    {canDelete && (
                      confirmDeleteId === event.id ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await onDeleteEvent(event.id);
                              setConfirmDeleteId(null);
                              onNotify(ok ? 'Drive removed.' : 'Could not remove drive.');
                            }}
                            className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded bg-slate-100 text-slate-600 text-[11px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(event.id)}
                          aria-label={`Delete ${event.title}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )
                    )}
                  </div>
                </div>

                <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332] leading-snug">
                  {event.title}
                </h3>

                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed flex-1">
                  {event.description}
                </p>

                {event.isCompleted && (
                  <p className="mt-3 text-xs font-semibold text-[#1B4332] bg-[#ECFDF3] border border-[#D8F3DC] rounded-xl px-3.5 py-2 tabular-nums">
                    Final tally: {event.trashCollectedKg ?? 0} kg trash · {event.seedlingsPlanted ?? 0} seedlings planted
                  </p>
                )}

                <dl className="mt-5 pt-4 border-t border-slate-100 space-y-2 text-sm text-slate-700">
                  {event.leadGroup && (
                    <div className="flex items-center gap-2.5">
                      <Users className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <dd className="font-medium text-[#1B4332]">Led by {event.leadGroup}</dd>
                    </div>
                  )}
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-[#0F766E] shrink-0" />
                    <dd className="font-medium">{event.dateLabel}</dd>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-[#0F766E] shrink-0" />
                    <dd>{event.timeLabel}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <MapPin className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                      <dd>{event.location}</dd>
                    </div>
                    <a
                      href={getGoogleMapsDirectionsUrl(event.latitude, event.longitude)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#1B4332] shrink-0 whitespace-nowrap mt-0.5"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Directions</span>
                    </a>
                  </div>
                </dl>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
                    <span className={`font-semibold tabular-nums ${spotsLeft <= 10 && !isFull ? 'text-amber-700' : 'text-[#1B4332]'}`}>
                      {isFull ? 'Waitlist only (0 spots left)' : `${spotsLeft} volunteer spots left`}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {event.spotsTaken} / {event.totalSpots}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden mb-5">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        event.category === 'Coastal Cleanup' ? 'bg-[#0F766E]' : 'bg-[#1B4332]'
                      }`}
                      style={{ width: `${percentFilled}%` }}
                    />
                  </div>

                  {existingRsvp ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onViewBadge(existingRsvp)}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D8F3DC] hover:bg-[#c5ebc9] text-[#1B4332] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Award className="w-4 h-4" />
                        <span>View Badge</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenEventChat(event.id)}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Group Chat</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2.5">
                      <button
                        type="button"
                        disabled={isFull || event.isCompleted}
                        onClick={() => onSelectEventForRsvp(event)}
                        className="flex-1 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold transition-colors cursor-pointer disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed"
                      >
                        {event.isCompleted ? 'Completed' : isFull ? 'Drive Full' : 'RSVP Now'}
                      </button>
                      {canAccessChat && (
                        <button
                          type="button"
                          onClick={() => onOpenEventChat(event.id)}
                          className="min-h-[46px] px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4 text-[#0F766E]" />
                          <span className="hidden sm:inline">Chat</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      )}
    </section>
  );
}
