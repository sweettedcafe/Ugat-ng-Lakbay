import { useCallback, useEffect, useState } from 'react';
import { INITIAL_EVENTS, INITIAL_LOGS, INITIAL_METRICS } from '../data/seedData';
import {
  DriveEvent,
  ImpactLogEntry,
  ImpactMetrics,
  PartnerInquiry,
  RsvpRecord,
} from '../types/advocacy';

const STORAGE_KEYS = {
  metrics: 'ugat_metrics_v1',
  events: 'ugat_events_v1',
  logs: 'ugat_logs_v1',
  rsvps: 'ugat_rsvps_v1',
  inquiries: 'ugat_inquiries_v1',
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
    // Ignore storage quota errors in restricted browsing contexts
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

/**
 * Local-first state hook backed by localStorage.
 * To connect Supabase later, replace readStorage/writeStorage and mutators
 * with supabase.from('metrics' | 'events' | 'rsvps' | 'impact_logs').
 */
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

  useEffect(() => {
    writeStorage(STORAGE_KEYS.metrics, metrics);
  }, [metrics]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.events, events);
  }, [events]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.logs, logs);
  }, [logs]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.rsvps, rsvps);
  }, [rsvps]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.inquiries, inquiries);
  }, [inquiries]);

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

    setLogs((prev) => [entry, ...prev].slice(0, 15));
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
      return record;
    },
    [events]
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
  }, []);

  return {
    metrics,
    events,
    logs,
    rsvps,
    inquiries,
    logQuickImpact,
    submitRsvp,
    submitPartnerInquiry,
    resetDemoData,
  };
}
