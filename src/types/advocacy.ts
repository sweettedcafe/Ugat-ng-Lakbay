export type DriveCategory = 'Coastal Cleanup' | 'Tree/Mangrove Planting';

export interface ImpactMetrics {
  trashKg: number;
  seedlingsPlanted: number;
  activeVolunteers: number;
  drivesCompleted: number;
  lastUpdated: string;
}

export interface ImpactLogEntry {
  id: string;
  timestamp: string;
  location: string;
  trashKgAdded: number;
  seedlingsAdded: number;
  volunteersAdded: number;
  driveCompleted: boolean;
  note: string;
}

export interface DriveEvent {
  id: string;
  title: string;
  category: DriveCategory;
  dateLabel: string;
  isoDate: string;
  timeLabel: string;
  location: string;
  municipality: string;
  totalSpots: number;
  spotsTaken: number;
  imageUrl: string;
  description: string;
  assemblyPoint: string;
  bringItems: string;
}

export interface ImpactSite {
  id: string;
  name: string;
  municipality: string;
  category: DriveCategory;
  completedDate: string;
  summaryMetric: string;
  secondaryMetric: string;
  volunteersCount: number;
  beforeImageUrl: string;
  afterImageUrl: string;
  beforeCaption: string;
  afterCaption: string;
  beforeTreatment?: 'raw' | 'desaturated-before';
  story: string;
}

export interface RsvpRecord {
  id: string;
  badgeCode: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  eventCategory: DriveCategory;
  fullName: string;
  contact: string;
  barangay: string;
  groupSize: number;
  createdAt: string;
}

export interface PartnerInquiry {
  id: string;
  organization: string;
  contactName: string;
  contactInfo: string;
  partnerType: 'Barangay Council' | 'Youth / School Group' | 'Corporate Sponsor' | 'Environmental NGO';
  message: string;
  createdAt: string;
}
