export type DriveCategory = 'Coastal Cleanup' | 'Tree/Mangrove Planting';
export type UserRole = 'volunteer_organizer' | 'admin';

export interface ImpactMetrics {
  trashKg: number;
  seedlingsPlanted: number;
  activeVolunteers: number;
  drivesCompleted: number;
  lastUpdated: string;
}

export const INDIVIDUAL_VOLUNTEER_LABEL = 'No group / Individual volunteer';

export interface ImpactLogEntry {
  id: string;
  timestamp: string;
  location: string;
  trashKgAdded: number;
  seedlingsAdded: number;
  volunteersAdded: number;
  driveCompleted: boolean;
  note: string;
  groupName?: string;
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
  latitude: number;
  longitude: number;
  totalSpots: number;
  spotsTaken: number;
  imageUrl: string;
  description: string;
  assemblyPoint: string;
  bringItems: string;
  createdBy?: string | null;
  leadGroup?: string;
  isCompleted?: boolean;
  trashCollectedKg?: number;
  seedlingsPlanted?: number;
  beforeImageUrl?: string;
  afterImageUrl?: string;
}

export interface ImpactSite {
  id: string;
  name: string;
  municipality: string;
  category: DriveCategory;
  completedDate: string;
  latitude: number;
  longitude: number;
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
  userId?: string;
  fullName: string;
  contact: string;
  barangay: string;
  groupSize: number;
  createdAt: string;
}

export type PartnerInquiryStatus = 'new' | 'reviewed' | 'contacted';

export interface PartnerInquiry {
  id: string;
  organization: string;
  contactName: string;
  contactInfo: string;
  partnerType: 'Barangay Council' | 'Youth / School Group' | 'Corporate Sponsor' | 'Environmental NGO';
  message: string;
  status: PartnerInquiryStatus;
  emailNotificationSent?: boolean;
  notifiedEmails?: string[];
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  bio: string;
  municipality: string;
  barangay: string;
  groupName?: string;
  avatarUrl: string | null;
  role: UserRole;
  totalTrashKg: number;
  totalSeedlingsPlanted: number;
}

export interface ChatRoom {
  id: string;
  eventId: string;
  name: string;
  memberIds: string[];
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  imageUrl?: string | null;
  createdAt: string;
}

export interface AdvocatePillar {
  number: string;
  title: string;
  detail: string;
}

export type PartnerCategory =
  | 'LGU / Barangay'
  | 'School / Youth'
  | 'Corporate Sponsor'
  | 'NGO / Community'
  | 'Media / Civic';

export interface PartnerCollaborator {
  id: string;
  name: string;
  logoUrl: string;
  category: PartnerCategory;
  description?: string;
  websiteUrl?: string;
}

export interface SiteSettings {
  appName: string;
  tagline: string;
  heroHeadline: string;
  heroSubtext: string;
  aboutMission: string;
  aboutEyebrow: string;
  aboutTitle: string;
  aboutStory: string;
  advocateName: string;
  advocateRole: string;
  advocateImageUrl: string;
  advocateGalleryUrls: string[];
  aboutPillars: AdvocatePillar[];
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  contactEmail: string;
  footerText: string;
  hideSampleSites: boolean;
  /** Empty array means Whole Ilocos Sur (all 34 cities/municipalities) */
  activeMunicipalities: string[];
  /** Official partner & collaborator logos managed by Admin */
  partners: PartnerCollaborator[];
}

export interface ResetAppDataOptions {
  resetImpact: boolean;
  clearSites: boolean;
  clearEvents: boolean;
  clearNotifications: boolean;
  clearInquiries: boolean;
}

export interface BroadcastNotification {
  id: string;
  title: string;
  body: string;
  sentByName: string;
  recipientCount: number;
  createdAt: string;
}

export type CommunityTopic =
  | 'Coastal Cleanup'
  | 'Tree & Mangrove'
  | 'Zero Waste & Recycling'
  | 'Wildlife & Nature'
  | 'Eco Tip'
  | 'Community Drive';

export type CommunityReactionType = 'tree' | 'water';

export type CommunityModerationStatus = 'pending_review' | 'approved' | 'rejected';

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  authorRole: UserRole;
  topic: CommunityTopic;
  location: string;
  body: string;
  imageUrl: string | null;
  moderationStatus: CommunityModerationStatus;
  moderationReason: string;
  createdAt: string;
}

export interface CommunityReaction {
  id: string;
  postId: string;
  userId: string;
  reactionType: CommunityReactionType;
  createdAt: string;
}

export interface CommunityComment {
  id: string;
  postId: string;
  parentCommentId: string | null;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  authorRole: UserRole;
  body: string;
  createdAt: string;
}

export interface CommunityCommentReaction {
  id: string;
  commentId: string;
  userId: string;
  reactionType: CommunityReactionType;
  createdAt: string;
}

export interface PublicVolunteerProfile {
  id: string;
  fullName: string;
  bio: string;
  municipality: string;
  barangay: string;
  groupName?: string;
  avatarUrl: string | null;
  role: UserRole;
  totalTrashKg: number;
  totalSeedlingsPlanted: number;
  createdAt?: string;
}

export interface TreeWateringRecord {
  id: string;
  ownerId: string;
  watererId: string;
  eventId: string;
  createdAt: string;
}
