export type MascotOutfit = 'filipino' | 'katutubo' | 'volunteer';

export type MascotAction = 'wave' | 'plant' | 'water' | 'cleanup' | 'sweep' | 'recycle';

export interface MascotOutfitOption {
  id: MascotOutfit;
  label: string;
  shortLabel: string;
  description: string;
  swatchPrimary: string;
  swatchAccent: string;
}

export interface MascotActionOption {
  id: MascotAction;
  label: string;
  statusLine: string;
  /** Offset from right edge inside the roaming track (in % of track travel). */
  roamFactor: number;
}

export interface MascotChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: 'ai' | 'guide' | 'notice';
  suggestedAction?: MascotAction;
  timestamp: string;
}

export interface MascotLiveEventSummary {
  title: string;
  dateLabel: string;
  municipality: string;
  driveType: string;
  spotsLeft: number;
  isCompleted: boolean;
}

export interface MascotAppContext {
  appName: string;
  tagline: string;
  contactEmail: string;
  currentPage: 'home' | 'community' | 'present' | 'partners';
  outfit: MascotOutfit;
  totalTrashKg: number;
  totalSeedlingsPlanted: number;
  totalVolunteers: number;
  completedDrives: number;
  upcomingEventsCount: number;
  communityPostsCount: number;
  upcomingEvents: MascotLiveEventSummary[];
}

export const MASCOT_NAME = 'Kuya Lakbay';

export const MASCOT_OUTFITS: MascotOutfitOption[] = [
  {
    id: 'filipino',
    label: 'Filipino Attire',
    shortLabel: 'Barong',
    description: 'Ivory Barong Tagalog with delicate embroidery',
    swatchPrimary: '#F5EFE1',
    swatchAccent: '#1E293B',
  },
  {
    id: 'katutubo',
    label: 'Katutubo (Ilocos Sur)',
    shortLabel: 'Katutubo',
    description: 'Abel & Itneg-inspired woven heritage attire',
    swatchPrimary: '#991B1B',
    swatchAccent: '#1E3A5F',
  },
  {
    id: 'volunteer',
    label: 'Eco-Volunteer',
    shortLabel: 'Volunteer',
    description: 'Field polo, coastal teal scarf, and sun cap',
    swatchPrimary: '#1B4332',
    swatchAccent: '#0F766E',
  },
];

export const MASCOT_ACTIONS: MascotActionOption[] = [
  {
    id: 'wave',
    label: 'Greet',
    statusLine: 'Saying hello!',
    roamFactor: 0.08,
  },
  {
    id: 'plant',
    label: 'Plant',
    statusLine: 'Planting a seedling',
    roamFactor: 0.42,
  },
  {
    id: 'water',
    label: 'Water',
    statusLine: 'Watering young plants',
    roamFactor: 0.68,
  },
  {
    id: 'cleanup',
    label: 'Pick Litter',
    statusLine: 'Picking up plastic waste',
    roamFactor: 0.92,
  },
  {
    id: 'sweep',
    label: 'Sweep',
    statusLine: 'Sweeping with walis tingting',
    roamFactor: 0.28,
  },
  {
    id: 'recycle',
    label: 'Sort & Recycle',
    statusLine: 'Sorting recyclables',
    roamFactor: 0.56,
  },
];
