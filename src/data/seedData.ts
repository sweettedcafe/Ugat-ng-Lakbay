import { DriveEvent, ImpactLogEntry, ImpactMetrics, ImpactSite } from '../types/advocacy';

export const ADVOCATE_NAME = "[Client's Name]";
export const ADVOCACY_NAME = 'Ugat ng Lakbay';
export const ADVOCACY_TAGLINE = 'Every step leaves a root. Every root builds a future.';
export const CONTACT_EMAIL = 'hello@ugatnglakbay.ph';

export const ASSETS = {
  hero: '/src/assets/images/hero_ilocos_mangrove_1797655220613.jpg',
  advocatePortrait: '/src/assets/images/advocate_portrait_1797655220660.jpg',
  cabugaoMangrove: '/src/assets/images/cabugao_mangrove_site_1797655221338.jpg',
  viganCoastalClean: '/src/assets/images/vigan_coastal_clean_1797655222247.jpg',
  bantayReforestation: '/src/assets/images/bantay_reforestation_site_1797655222972.jpg',
  coastalDebrisBefore: '/src/assets/images/coastal_debris_before_1797655222382.jpg',
} as const;

export const INITIAL_METRICS: ImpactMetrics = {
  trashKg: 1240,
  seedlingsPlanted: 850,
  activeVolunteers: 326,
  drivesCompleted: 12,
  lastUpdated: new Date('2026-12-10T09:00:00Z').toISOString(),
};

export const INITIAL_LOGS: ImpactLogEntry[] = [
  {
    id: 'log-1',
    timestamp: '2026-12-06T10:30:00Z',
    location: 'Brgy. Puro Coastal Belt, Caoayan',
    trashKgAdded: 185,
    seedlingsAdded: 0,
    volunteersAdded: 38,
    driveCompleted: true,
    note: 'Sorted plastics, nylon nets, and glass bottles turned over to local MRF.',
  },
  {
    id: 'log-2',
    timestamp: '2026-11-22T09:15:00Z',
    location: 'Brgy. Salomague Tidal Flats, Cabugao',
    trashKgAdded: 45,
    seedlingsAdded: 220,
    volunteersAdded: 31,
    driveCompleted: true,
    note: 'Planted Rhizophora propagules along low-tide buffer zone with fisherfolk youth.',
  },
  {
    id: 'log-3',
    timestamp: '2026-11-08T10:00:00Z',
    location: 'Brgy. Ora East Foothills, Bantay',
    trashKgAdded: 0,
    seedlingsAdded: 180,
    volunteersAdded: 27,
    driveCompleted: true,
    note: 'Native narra and banaba seedlings staked and mulched along terraced slope.',
  },
];

export const INITIAL_EVENTS: DriveEvent[] = [
  {
    id: 'evt-cabugao-mangrove',
    title: 'Cabugao Mangrove Planting',
    category: 'Tree/Mangrove Planting',
    dateLabel: 'Jan 17, 2027',
    isoDate: '2027-01-17',
    timeLabel: '6:00 AM – 9:30 AM',
    location: 'Brgy. Salomague Mangrove Estuary',
    municipality: 'Cabugao',
    totalSpots: 50,
    spotsTaken: 34,
    imageUrl: ASSETS.cabugaoMangrove,
    description:
      'Restore protective tidal buffers with local fisherfolk families. We will plant 300 native mangrove propagules and remove tangled marine debris before high tide.',
    assemblyPoint: 'Salomague Barangay Covered Court (5:45 AM briefing)',
    bringItems: 'Reusable water bottle, sun hat, sturdy water shoes, and light snacks',
  },
  {
    id: 'evt-caoayan-cleanup',
    title: 'Vigan & Caoayan Coastal Cleanup',
    category: 'Coastal Cleanup',
    dateLabel: 'Jan 31, 2027',
    isoDate: '2027-01-31',
    timeLabel: '6:30 AM – 9:00 AM',
    location: 'Brgy. Pandan & Fuerte Shoreline',
    municipality: 'Caoayan / Vigan',
    totalSpots: 65,
    spotsTaken: 47,
    imageUrl: ASSETS.viganCoastalClean,
    description:
      'A dawn shoreline sweep and waste audit along the historic Mestizo River outflow connecting Vigan and Caoayan. All collected recyclables are weighed and documented.',
    assemblyPoint: 'Fuerte Coastal Watch Shed',
    bringItems: 'Gardening gloves if available, tumbler, cap, and sunscreen',
  },
  {
    id: 'evt-bantay-reforest',
    title: 'Bantay Ridge Reforestation',
    category: 'Tree/Mangrove Planting',
    dateLabel: 'Feb 14, 2027',
    isoDate: '2027-02-14',
    timeLabel: '5:30 AM – 9:30 AM',
    location: 'Brgy. Ora East Terraced Foothills',
    municipality: 'Bantay',
    totalSpots: 45,
    spotsTaken: 26,
    imageUrl: ASSETS.bantayReforestation,
    description:
      'Plant a living tribute of 250 native narra, molave, and fruit-bearing saplings to cool watershed ridges and prevent seasonal soil runoff above Bantay.',
    assemblyPoint: 'Bantay Municipal Plaza (carpool departs 5:30 AM)',
    bringItems: 'Closed shoes, long sleeves, reusable bottle, and small towel',
  },
  {
    id: 'evt-santiago-coastal',
    title: 'Santiago Cove Reef & Shore Sweep',
    category: 'Coastal Cleanup',
    dateLabel: 'Feb 28, 2027',
    isoDate: '2027-02-28',
    timeLabel: '6:00 AM – 9:00 AM',
    location: 'Brgy. Sabangan Cove Shoreline',
    municipality: 'Santiago',
    totalSpots: 40,
    spotsTaken: 19,
    imageUrl: ASSETS.hero,
    description:
      'Community shoreline clean-up partnering with youth councils and local boat operators to keep single-use plastics out of Santiago Cove’s coastal waters.',
    assemblyPoint: 'Sabangan Cove Barangay Hall',
    bringItems: 'Sun protection, reusable water bottle, and breathable clothing',
  },
];

export const IMPACT_SITES: ImpactSite[] = [
  {
    id: 'site-caoayan-shore',
    name: 'Puro Shoreline Restoration',
    municipality: 'Caoayan, Ilocos Sur',
    category: 'Coastal Cleanup',
    completedDate: 'December 6, 2026',
    summaryMetric: '485 kg collected',
    secondaryMetric: '1.8 km cleared',
    volunteersCount: 92,
    beforeImageUrl: ASSETS.coastalDebrisBefore,
    afterImageUrl: ASSETS.viganCoastalClean,
    beforeCaption: 'Low-tide plastic & net buildup prior to sweep',
    afterCaption: 'Cleared shoreline after 3 coordinated drives',
    beforeTreatment: 'raw',
    story:
      'Across three weekend sweeps, student volunteers and barangay tanods diverted nearly half a ton of stranded bottles, Styrofoam, and ghost fishing lines from entering the West Philippine Sea.',
  },
  {
    id: 'site-cabugao-estuary',
    name: 'Salomague Mangrove Buffer',
    municipality: 'Cabugao, Ilocos Sur',
    category: 'Tree/Mangrove Planting',
    completedDate: 'November 22, 2026',
    summaryMetric: '420 seedlings planted',
    secondaryMetric: '88% survival check',
    volunteersCount: 74,
    beforeImageUrl: ASSETS.coastalDebrisBefore,
    afterImageUrl: ASSETS.cabugaoMangrove,
    beforeCaption: 'Exposed tidal flats with scattered marine litter',
    afterCaption: 'Staked propagules thriving at morning low tide',
    beforeTreatment: 'raw',
    story:
      'Working alongside local fisherfolk stewards, we replaced barren coastal pockets with native Rhizophora rows that shelter fingerlings and slow storm surge erosion.',
  },
  {
    id: 'site-bantay-foothills',
    name: 'Ora East Watershed Ridge',
    municipality: 'Bantay, Ilocos Sur',
    category: 'Tree/Mangrove Planting',
    completedDate: 'November 8, 2026',
    summaryMetric: '430 saplings planted',
    secondaryMetric: '1.2 ha reforested',
    volunteersCount: 68,
    beforeImageUrl: ASSETS.bantayReforestation,
    afterImageUrl: ASSETS.bantayReforestation,
    beforeCaption: 'Initial ridge survey & soil clearing (Oct 2026)',
    afterCaption: 'Terraced rows with staked native hardwood saplings',
    beforeTreatment: 'desaturated-before',
    story:
      'Dry cogonal slopes above Bantay were contoured and replanted with hardy narra and banaba trees, paired with monthly barangay watering schedules during dry months.',
  },
  {
    id: 'site-santa-catalina',
    name: 'Tamurong River Mouth Sweep',
    municipality: 'Santa Catalina, Ilocos Sur',
    category: 'Coastal Cleanup',
    completedDate: 'October 18, 2026',
    summaryMetric: '390 kg collected',
    secondaryMetric: '64 sacks sorted',
    volunteersCount: 54,
    beforeImageUrl: ASSETS.coastalDebrisBefore,
    afterImageUrl: ASSETS.viganCoastalClean,
    beforeCaption: 'Post-monsoon debris drift at river outflow',
    afterCaption: 'Sorted haul logged & beach restored for families',
    beforeTreatment: 'raw',
    story:
      'Following late-monsoon swells, local youth groups joined our rapid sweep to catch river-borne plastics before tidal currents spread them further north.',
  },
];

export const ILOCOS_SUR_MUNICIPALITIES = [
  'Vigan City',
  'Caoayan',
  'Bantay',
  'Cabugao',
  'Santa Catalina',
  'San Vicente',
  'Santo Domingo',
  'Sinait',
  'Magsingal',
  'Narvacan',
  'Santa Maria',
  'Santiago',
  'Candon City',
  'Tagudin',
  'Other / Outside Ilocos Sur',
];
