import { Award, Calendar, Clock, MapPin } from 'lucide-react';
import { DriveEvent, RsvpRecord } from '../types/advocacy';
import { ImageWithFallback } from './ImageWithFallback';

interface EventsSectionProps {
  events: DriveEvent[];
  rsvps: RsvpRecord[];
  onSelectEventForRsvp: (event: DriveEvent) => void;
  onViewBadge: (rsvp: RsvpRecord) => void;
}

export function EventsSection({
  events,
  rsvps,
  onSelectEventForRsvp,
  onViewBadge,
}: EventsSectionProps) {
  return (
    <section id="events" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-t border-slate-200/70">
      <div className="max-w-2xl mb-10">
        <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-1.5">
          Upcoming Drives
        </p>
        <h2
          className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#1B4332]"
          style={{ textWrap: 'balance' }}
        >
          Join us on the shoreline or in the foothills
        </h2>
        <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
          Reserve a slot in one tap. After registering, you will receive a shareable digital eco-volunteer badge for Facebook or Instagram Stories.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {events.map((event) => {
          const spotsLeft = Math.max(0, event.totalSpots - event.spotsTaken);
          const percentFilled = Math.min(100, Math.round((event.spotsTaken / event.totalSpots) * 100));
          const isFull = spotsLeft === 0;
          const existingRsvp = rsvps.find((r) => r.eventId === event.id);

          return (
            <article
              key={event.id}
              className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                <ImageWithFallback
                  src={event.imageUrl}
                  alt={`${event.title} in ${event.municipality}, Ilocos Sur`}
                  fallbackLabel={event.title}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                />
              </div>

              <div className="p-5 sm:p-6 flex flex-col flex-1">
                {/* Quiet unboxed metadata line */}
                <p className="text-xs font-medium text-[#0F766E] mb-2">
                  <span>{event.category}</span>
                  <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                  <span className="text-slate-600">{event.municipality}</span>
                </p>

                <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332] leading-snug">
                  {event.title}
                </h3>

                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed flex-1">
                  {event.description}
                </p>

                {/* Structured event details */}
                <dl className="mt-5 pt-4 border-t border-slate-100 space-y-2 text-sm text-slate-700">
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-[#0F766E] shrink-0" />
                    <dt className="sr-only">Date</dt>
                    <dd className="font-medium">{event.dateLabel}</dd>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-[#0F766E] shrink-0" />
                    <dt className="sr-only">Time</dt>
                    <dd>{event.timeLabel}</dd>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                    <dt className="sr-only">Location</dt>
                    <dd>{event.location}</dd>
                  </div>
                </dl>

                {/* Capacity progress bar + action */}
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
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        onClick={() => onViewBadge(existingRsvp)}
                        className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D8F3DC] hover:bg-[#c5ebc9] text-[#1B4332] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Award className="w-4 h-4" />
                        <span>View Eco-Volunteer Badge</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectEventForRsvp(event)}
                        disabled={isFull}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Add Guest
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isFull}
                      onClick={() => onSelectEventForRsvp(event)}
                      className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold transition-colors cursor-pointer disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 active:scale-[0.99]"
                    >
                      {isFull ? 'Drive Full' : 'RSVP Now'}
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
