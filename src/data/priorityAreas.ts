import { DriveCategory } from '../types/advocacy';

export type PriorityActionType =
  | 'coastal_cleanup'
  | 'mangrove_planting'
  | 'tree_planting'
  | 'river_erosion';

export interface PriorityArea {
  id: string;
  name: string;
  barangay: string;
  municipality: string;
  zone: 'North' | 'Central' | 'South';
  actionType: PriorityActionType;
  actionLabel: string;
  driveCategory: DriveCategory;
  priority: 'High' | 'Medium';
  latitude: number;
  longitude: number;
  satelliteZoom: number;
  reason: string;
  suggestedActivities: string[];
  speciesOrGear: string;
  bestWindow: string;
  partnerTip: string;
  sourceNote: string;
}

export const PRIORITY_ACTION_FILTERS: Array<{ id: 'all' | PriorityActionType; label: string }> = [
  { id: 'all', label: 'All Areas' },
  { id: 'coastal_cleanup', label: 'Coastal Cleanup' },
  { id: 'mangrove_planting', label: 'Mangroves' },
  { id: 'tree_planting', label: 'Tree Planting' },
  { id: 'river_erosion', label: 'River & Erosion' },
];

export const ILOCOS_SUR_PRIORITY_AREAS: PriorityArea[] = [
  {
    id: 'prio-cabugao-dardarat',
    name: 'Dardarat Mangrove Belt',
    barangay: 'Brgy. Dardarat',
    municipality: 'Cabugao',
    zone: 'North',
    actionType: 'mangrove_planting',
    actionLabel: 'Mangrove Planting',
    driveCategory: 'Tree/Mangrove Planting',
    priority: 'High',
    latitude: 17.7775,
    longitude: 120.425,
    satelliteZoom: 15,
    reason:
      'Coastal communities along northern Cabugao face direct West Philippine Sea winds, salt spray, and seasonal storm surges. Expanding and maintaining existing mangrove pockets builds a living coastal buffer.',
    suggestedActivities: [
      'Gap-fill sparse tidal flats with native propagules',
      'Remove tangled marine debris smothering young shoots',
      'Monitor survival rates with local fisherfolk stewards',
    ],
    speciesOrGear: 'Rhizophora spp. (Bakawan), Avicennia marina (Api-api), water shoes, stakes',
    bestWindow: 'Low-tide mornings · 5:30 AM – 8:30 AM',
    partnerTip: 'Coordinate with Brgy. Dardarat Council, OISCA-aligned growers & fisherfolk PO.',
    sourceNote: 'Priority mangrove buffer highlighted in community-based coastal work in Cabugao.',
  },
  {
    id: 'prio-san-juan-surngit',
    name: 'Surngit Coastal Stretch',
    barangay: 'Brgy. Surngit',
    municipality: 'San Juan',
    zone: 'North',
    actionType: 'coastal_cleanup',
    actionLabel: 'Coastal Cleanup',
    driveCategory: 'Coastal Cleanup',
    priority: 'High',
    latitude: 17.7603,
    longitude: 120.415,
    satelliteZoom: 15,
    reason:
      'Exposed shoreline vulnerable to wave erosion and monsoon-driven plastic debris. Regular cleanups paired with quarterly mangrove propagation help protect both the beach and adjacent aquaculture areas.',
    suggestedActivities: [
      'Sorted shoreline waste sweep & sack weigh-in',
      'Clear plastic wrappers and nylon ropes near mangrove edge',
      'Quarterly mangrove nursery check & replanting',
    ],
    speciesOrGear: 'Reusable sacks, gloves, weighing scale, Rhizophora propagules',
    bestWindow: 'Dry season & post-typhoon · Early morning',
    partnerTip: 'Open to SK councils, PCG auxiliaries, schools & barangay tanods.',
    sourceNote: 'Recurring coastal cleanup and mangrove site in San Juan.',
  },
  {
    id: 'prio-vigan-mindoro',
    name: 'Mindoro Shoreline Strip',
    barangay: 'Brgy. Mindoro',
    municipality: 'Vigan City',
    zone: 'Central',
    actionType: 'coastal_cleanup',
    actionLabel: 'Coastal Cleanup',
    driveCategory: 'Coastal Cleanup',
    priority: 'High',
    latitude: 17.5595,
    longitude: 120.3486,
    satelliteZoom: 15,
    reason:
      'Located west of heritage Vigan along an open sandy coast where river currents and beach visitors concentrate single-use plastics and driftwood debris.',
    suggestedActivities: [
      'Shoreline plastic & fishing-gear audit',
      'Separate recyclables for turnover to city MRF',
      'Short waste-segregation briefing for youth volunteers',
    ],
    speciesOrGear: 'Sorting sacks, tongs/grabbers, nitrile gloves, clipboard log',
    bestWindow: 'Weekend mornings · 6:00 AM – 8:30 AM',
    partnerTip: 'Coordinate with Vigan City CENRO/MENRO and barangay waste pickup truck.',
    sourceNote: 'Key urban-adjacent coastline west of Vigan City.',
  },
  {
    id: 'prio-caoayan-pandan',
    name: 'Pandan & River Outflow Zone',
    barangay: 'Brgy. Pandan',
    municipality: 'Caoayan',
    zone: 'Central',
    actionType: 'river_erosion',
    actionLabel: 'River & Erosion',
    driveCategory: 'Coastal Cleanup',
    priority: 'High',
    latitude: 17.5353,
    longitude: 120.3742,
    satelliteZoom: 14,
    reason:
      'Low-lying delta edges near major river outlets catch inland runoff plastics and experience sandbar shifts and bank scouring during heavy rains.',
    suggestedActivities: [
      'River-mouth trash interception before high tide',
      'Document high-water debris lines with before/after photos',
      'Assess riverbank spots suitable for native bamboo/beach grass',
    ],
    speciesOrGear: 'Heavy-duty sacks, boots, weighing scale, bamboo poles (for staking)',
    bestWindow: 'Post-monsoon & dry season · Low tide',
    partnerTip: 'Partner with Caoayan LGU, fisherfolk boats & neighboring Vigan barangays.',
    sourceNote: 'Dynamic estuary outlet vulnerable to siltation and inland plastic drift.',
  },
  {
    id: 'prio-bantay-ora-east',
    name: 'Ora East Watershed Ridge',
    barangay: 'Brgy. Ora East',
    municipality: 'Bantay',
    zone: 'Central',
    actionType: 'tree_planting',
    actionLabel: 'Tree Planting',
    driveCategory: 'Tree/Mangrove Planting',
    priority: 'High',
    latitude: 17.5981,
    longitude: 120.4158,
    satelliteZoom: 14,
    reason:
      'Upland slopes feed downhill waterways and coastal zones (ridge-to-reef). Restoring bare grassy pockets slows rainwater runoff, reduces soil erosion, and cools local communities.',
    suggestedActivities: [
      'Plant hardy native hardwood & fruit-bearing saplings',
      'Mulch base of each seedling to retain dry-season moisture',
      'Schedule monthly barangay watering & ring-weeding checks',
    ],
    speciesOrGear: 'Narra, Molave, Banaba, native fruit trees, trowels, water jugs',
    bestWindow: 'Early rainy season · June – September (morning)',
    partnerTip: 'Coordinate seedling allocation with DENR CENRO & Bantay MENRO.',
    sourceNote: 'Ridge-to-reef watershed zone above Bantay plains.',
  },
  {
    id: 'prio-narvacan-sulvec',
    name: 'Sulvec Coastal Highway Edge',
    barangay: 'Brgy. Sulvec',
    municipality: 'Narvacan',
    zone: 'Central',
    actionType: 'coastal_cleanup',
    actionLabel: 'Coastal Cleanup',
    driveCategory: 'Coastal Cleanup',
    priority: 'Medium',
    latitude: 17.4471,
    longitude: 120.4517,
    satelliteZoom: 15,
    reason:
      'Busy coastal highway and public viewing areas near Sulvec collect roadside litter that washes straight into the sea during rains and high surf.',
    suggestedActivities: [
      'Dual roadside-to-shoreline cleanup sweep',
      'Install temporary waste-sorting drop points during busy weekends',
      'Photograph high-visibility before/after areas for awareness',
    ],
    speciesOrGear: 'High-vis vests (roadside edge), sacks, grabbers, reusable bottles',
    bestWindow: 'Early morning · Low traffic hours',
    partnerTip: 'Coordinate safety marshals with Barangay Sulvec & municipal PNP/tanods.',
    sourceNote: 'Coastal corridor with high traveler foot traffic in Narvacan.',
  },
  {
    id: 'prio-santiago-cove',
    name: 'Santiago Cove & Sabangan Shore',
    barangay: 'Brgy. Sabangan',
    municipality: 'Santiago',
    zone: 'South',
    actionType: 'coastal_cleanup',
    actionLabel: 'Coastal Cleanup',
    driveCategory: 'Coastal Cleanup',
    priority: 'Medium',
    latitude: 17.2807,
    longitude: 120.4473,
    satelliteZoom: 15,
    reason:
      'Sheltered cove tourism and small boat traffic bring beverage bottles, sachets, and stray nylon lines that can harm nearshore marine habitats.',
    suggestedActivities: [
      'Beach & rocky cove shoreline litter sweep',
      'Collect ghost fishing lines with local boat operators',
      'Host eco-traveler pledge booth with reusable water refill',
    ],
    speciesOrGear: 'Mesh dive/shore bags, gloves, tongs, refill water dispenser',
    bestWindow: 'Before peak beach hours · 5:45 AM – 8:30 AM',
    partnerTip: 'Great collaboration for resorts, local tourism office & school eco-clubs.',
    sourceNote: 'High-value coastal tourism cove in southern Ilocos Sur.',
  },
  {
    id: 'prio-candon-darapidap',
    name: 'Darapidap Coastline',
    barangay: 'Brgy. Darapidap',
    municipality: 'Candon City',
    zone: 'South',
    actionType: 'tree_planting',
    actionLabel: 'Beach Forest & Cleanup',
    driveCategory: 'Tree/Mangrove Planting',
    priority: 'Medium',
    latitude: 17.1972,
    longitude: 120.4193,
    satelliteZoom: 15,
    reason:
      'Open coastal strips outside urban Candon benefit from salt-tolerant beach-forest trees and scheduled cleanups to stabilize sand and provide coastal shade.',
    suggestedActivities: [
      'Quick pre-planting shoreline debris sweep',
      'Plant salt-tolerant beach forest species behind the tide line',
      'Map planted saplings with GPS pin for follow-up checks',
    ],
    speciesOrGear: 'Talisay, Agoho, Bitaog, digging bars, watering cans',
    bestWindow: 'Early wet season or overcast mornings',
    partnerTip: 'Partner with Candon City schools, NSTP/CWTS classes & civic groups.',
    sourceNote: 'Accessible coastal strip serving Candon City volunteers.',
  },
  {
    id: 'prio-tagudin-bimmanga',
    name: 'Bimmanga Estuary',
    barangay: 'Brgy. Bimmanga',
    municipality: 'Tagudin',
    zone: 'South',
    actionType: 'river_erosion',
    actionLabel: 'Estuary & Mangroves',
    driveCategory: 'Tree/Mangrove Planting',
    priority: 'High',
    latitude: 16.9504,
    longitude: 120.4379,
    satelliteZoom: 15,
    reason:
      'Estuarine zone at the southern gateway of Ilocos Sur where scientific mangrove assessments stress matching species to tidal flow and soil chemistry for better survival.',
    suggestedActivities: [
      'Site-appropriate mangrove planting along calm inner banks',
      'Clear plastic debris trapped along estuary roots',
      'Log soil/tide observations and photo checkpoints per season',
    ],
    speciesOrGear: 'Avicennia marina, Bruguiera gymnorrhiza, Sonneratia alba, stakes',
    bestWindow: 'Calm low tide · Morning schedule',
    partnerTip: 'Coordinate technical species check with DENR CENRO & Tagudin MENRO.',
    sourceNote: 'Documented Tagudin estuary highlighted for evidence-based mangrove care.',
  },
];

export interface DrivePrefillData {
  title: string;
  category: DriveCategory;
  municipality: string;
  location: string;
  latitude: number;
  longitude: number;
  description: string;
  assemblyPoint: string;
}

export function buildDrivePrefill(area: PriorityArea): DrivePrefillData {
  return {
    title: `${area.name} ${area.driveCategory === 'Coastal Cleanup' ? 'Cleanup Drive' : 'Planting Drive'}`,
    category: area.driveCategory,
    municipality: area.municipality,
    location: `${area.barangay}, ${area.municipality}`,
    latitude: area.latitude,
    longitude: area.longitude,
    description: `${area.reason} Suggested focus: ${area.suggestedActivities[0]}.`,
    assemblyPoint: `${area.barangay} Hall / covered court (confirm with LGU before posting)`,
  };
}
