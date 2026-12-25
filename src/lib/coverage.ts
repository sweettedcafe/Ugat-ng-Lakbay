export const ILOCOS_SUR_LGUS: readonly string[] = [
  'Alilem',
  'Banayoyo',
  'Bantay',
  'Burgos',
  'Cabugao',
  'Candon City',
  'Caoayan',
  'Cervantes',
  'Galimuyod',
  'Gregorio del Pilar',
  'Lidlidda',
  'Magsingal',
  'Nagbukel',
  'Narvacan',
  'Quirino',
  'Salcedo',
  'San Emilio',
  'San Esteban',
  'San Ildefonso',
  'San Juan',
  'San Vicente',
  'Santa',
  'Santa Catalina',
  'Santa Cruz',
  'Santa Lucia',
  'Santa Maria',
  'Santiago',
  'Santo Domingo',
  'Sigay',
  'Sinait',
  'Sugpon',
  'Suyo',
  'Tagudin',
  'Vigan City',
] as const;

export const MUNICIPALITY_COORDS: Record<string, { lat: number; lng: number; zoom: number }> = {
  Alilem: { lat: 16.8868, lng: 120.531, zoom: 12 },
  Banayoyo: { lat: 17.2358, lng: 120.4794, zoom: 12 },
  Bantay: { lat: 17.5833, lng: 120.3886, zoom: 13 },
  Burgos: { lat: 17.3331, lng: 120.4944, zoom: 12 },
  Cabugao: { lat: 17.7917, lng: 120.4547, zoom: 12 },
  'Candon City': { lat: 17.1939, lng: 120.4481, zoom: 12 },
  Caoayan: { lat: 17.5435, lng: 120.3712, zoom: 13 },
  Cervantes: { lat: 16.9917, lng: 120.7333, zoom: 12 },
  Galimuyod: { lat: 17.183, lng: 120.4687, zoom: 12 },
  'Gregorio del Pilar': { lat: 17.15, lng: 120.6109, zoom: 12 },
  Lidlidda: { lat: 17.2519, lng: 120.5207, zoom: 12 },
  Magsingal: { lat: 17.6869, lng: 120.4272, zoom: 12 },
  Nagbukel: { lat: 17.4466, lng: 120.526, zoom: 12 },
  Narvacan: { lat: 17.4209, lng: 120.4783, zoom: 12 },
  Quirino: { lat: 17.1091, lng: 120.7, zoom: 12 },
  Salcedo: { lat: 17.15, lng: 120.5333, zoom: 12 },
  'San Emilio': { lat: 17.2386, lng: 120.5789, zoom: 12 },
  'San Esteban': { lat: 17.3308, lng: 120.4452, zoom: 13 },
  'San Ildefonso': { lat: 17.6166, lng: 120.3833, zoom: 13 },
  'San Juan': { lat: 17.7417, lng: 120.4561, zoom: 12 },
  'San Vicente': { lat: 17.5964, lng: 120.3736, zoom: 13 },
  Santa: { lat: 17.4847, lng: 120.435, zoom: 12 },
  'Santa Catalina': { lat: 17.6033, lng: 120.3694, zoom: 13 },
  'Santa Cruz': { lat: 17.0853, lng: 120.4553, zoom: 12 },
  'Santa Lucia': { lat: 17.1288, lng: 120.4703, zoom: 12 },
  'Santa Maria': { lat: 17.3672, lng: 120.4675, zoom: 13 },
  Santiago: { lat: 17.2896, lng: 120.4383, zoom: 12 },
  'Santo Domingo': { lat: 17.6383, lng: 120.4158, zoom: 13 },
  Sigay: { lat: 17.0429, lng: 120.5795, zoom: 12 },
  Sinait: { lat: 17.8658, lng: 120.4592, zoom: 12 },
  Sugpon: { lat: 16.843, lng: 120.516, zoom: 12 },
  Suyo: { lat: 16.9758, lng: 120.5249, zoom: 12 },
  Tagudin: { lat: 16.9351, lng: 120.4451, zoom: 12 },
  'Vigan City': { lat: 17.5747, lng: 120.3869, zoom: 13 },
};

const KNOWN_LGU_LOOKUP = new Map<string, string>(
  ILOCOS_SUR_LGUS.map((name) => [name.toLowerCase(), name])
);

const KNOWN_LGU_ALIASES: Record<string, string> = {
  vigan: 'Vigan City',
  candon: 'Candon City',
  'sta. maria': 'Santa Maria',
  'sta maria': 'Santa Maria',
  'sta. catalina': 'Santa Catalina',
  'sta catalina': 'Santa Catalina',
  'sta. cruz': 'Santa Cruz',
  'sta cruz': 'Santa Cruz',
  'sta. lucia': 'Santa Lucia',
  'sta lucia': 'Santa Lucia',
  'sto. domingo': 'Santo Domingo',
  'sto domingo': 'Santo Domingo',
};

const LGUS_LONGEST_FIRST = [...ILOCOS_SUR_LGUS].sort((a, b) => b.length - a.length);

function canonicalizeToken(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/\bilocos sur\b/g, '')
    .replace(/\bphilippines\b/g, '')
    .replace(/\bprovince of\b/g, '')
    .replace(/\bmunicipality of\b/g, '')
    .replace(/\bcity of\b/g, '')
    .replace(/[.]+/g, '.')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';
  if (KNOWN_LGU_LOOKUP.has(cleaned)) return KNOWN_LGU_LOOKUP.get(cleaned)!;
  if (KNOWN_LGU_ALIASES[cleaned]) return KNOWN_LGU_ALIASES[cleaned];

  // Try matching without trailing "city"
  const withoutCity = cleaned.replace(/\s+city$/, '').trim();
  if (KNOWN_LGU_ALIASES[withoutCity]) return KNOWN_LGU_ALIASES[withoutCity];

  // Direct case-insensitive check
  const direct = KNOWN_LGU_LOOKUP.get(withoutCity);
  if (direct) return direct;

  return raw.trim();
}

export function normalizeActiveMunicipalities(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const canonical = canonicalizeToken(item);
    if (!canonical || !KNOWN_LGU_LOOKUP.has(canonical.toLowerCase())) continue;
    if (!seen.has(canonical)) {
      seen.add(canonical);
      result.push(canonical);
    }
  }

  // Selecting every LGU is equivalent to Whole Ilocos Sur (empty array)
  if (result.length >= ILOCOS_SUR_LGUS.length) return [];
  return result.sort((a, b) => a.localeCompare(b));
}

export function isCoverageRestricted(activeMunicipalities: string[]): boolean {
  return activeMunicipalities.length > 0 && activeMunicipalities.length < ILOCOS_SUR_LGUS.length;
}

/**
 * Extracts canonical Ilocos Sur LGU names found in a freeform municipality/location string.
 * Matches longest names first so "Santa" never falsely matches "Santa Maria".
 */
export function extractMunicipalitiesFromText(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const found = new Set<string>();

  // First check delimiter-separated segments (e.g. "Caoayan / Vigan", "Brgy. Puro, Caoayan, Ilocos Sur")
  const segments = raw.split(/[/,|;·]+/);
  for (const seg of segments) {
    const canonical = canonicalizeToken(seg);
    if (canonical && KNOWN_LGU_LOOKUP.has(canonical.toLowerCase())) {
      found.add(canonical);
    }
  }

  if (found.size > 0) return Array.from(found);

  // Fallback: scan longest-first LGU names with word boundaries and mask matched spans
  let masked = raw.toLowerCase();
  masked = masked.replace(/\bsta\.?\s+maria\b/g, (m) => {
    found.add('Santa Maria');
    return ' '.repeat(m.length);
  });
  masked = masked.replace(/\bsta\.?\s+catalina\b/g, (m) => {
    found.add('Santa Catalina');
    return ' '.repeat(m.length);
  });
  masked = masked.replace(/\bsta\.?\s+cruz\b/g, (m) => {
    found.add('Santa Cruz');
    return ' '.repeat(m.length);
  });
  masked = masked.replace(/\bsta\.?\s+lucia\b/g, (m) => {
    found.add('Santa Lucia');
    return ' '.repeat(m.length);
  });
  masked = masked.replace(/\bsto\.?\s+domingo\b/g, (m) => {
    found.add('Santo Domingo');
    return ' '.repeat(m.length);
  });

  for (const lgu of LGUS_LONGEST_FIRST) {
    const target = lgu.toLowerCase();
    const shortTarget = target.replace(/\s+city$/, '');
    const candidates = shortTarget !== target ? [target, shortTarget] : [target];
    for (const candidate of candidates) {
      const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
      if (regex.test(masked)) {
        found.add(lgu);
        masked = masked.replace(regex, (m) => ' '.repeat(m.length));
        break;
      }
    }
  }

  return Array.from(found);
}

export function isMunicipalityActive(
  municipalityText: string | null | undefined,
  activeMunicipalities: string[]
): boolean {
  if (!isCoverageRestricted(activeMunicipalities)) return true;
  const activeSet = new Set(activeMunicipalities.map((m) => m.toLowerCase()));
  const matched = extractMunicipalitiesFromText(municipalityText);
  if (matched.length === 0) return false;
  return matched.some((m) => activeSet.has(m.toLowerCase()));
}

export function isLocationActive(
  locationText: string | null | undefined,
  activeMunicipalities: string[],
  includeUnspecified = false
): boolean {
  if (!isCoverageRestricted(activeMunicipalities)) return true;
  const matched = extractMunicipalitiesFromText(locationText);
  if (matched.length === 0) return includeUnspecified;
  const activeSet = new Set(activeMunicipalities.map((m) => m.toLowerCase()));
  return matched.some((m) => activeSet.has(m.toLowerCase()));
}

export function formatCoverageName(activeMunicipalities: string[]): string {
  if (!isCoverageRestricted(activeMunicipalities)) return 'Ilocos Sur';
  if (activeMunicipalities.length === 1) return activeMunicipalities[0];
  if (activeMunicipalities.length === 2) {
    return `${activeMunicipalities[0]} & ${activeMunicipalities[1]}`;
  }
  if (activeMunicipalities.length === 3) {
    return `${activeMunicipalities[0]}, ${activeMunicipalities[1]} & ${activeMunicipalities[2]}`;
  }
  const extra = activeMunicipalities.length - 2;
  return `${activeMunicipalities[0]}, ${activeMunicipalities[1]} & ${extra} more`;
}

export function formatCoverageLocationLine(activeMunicipalities: string[]): string {
  if (!isCoverageRestricted(activeMunicipalities)) return 'Ilocos Sur, Philippines';
  if (activeMunicipalities.length === 1) return `${activeMunicipalities[0]}, Ilocos Sur`;
  if (activeMunicipalities.length === 2) {
    return `${activeMunicipalities[0]} & ${activeMunicipalities[1]}, Ilocos Sur`;
  }
  return `${formatCoverageName(activeMunicipalities)} · Ilocos Sur`;
}

export function getCoverageMapView(activeMunicipalities: string[]): {
  center: [number, number];
  zoom: number;
  points: Array<[number, number]>;
} {
  if (!isCoverageRestricted(activeMunicipalities)) {
    return {
      center: [17.56, 120.39],
      zoom: 10,
      points: [],
    };
  }

  const coords = activeMunicipalities
    .map((m) => MUNICIPALITY_COORDS[m])
    .filter((c): c is { lat: number; lng: number; zoom: number } => Boolean(c));

  if (coords.length === 0) {
    return { center: [17.56, 120.39], zoom: 10, points: [] };
  }

  if (coords.length === 1) {
    return {
      center: [coords[0].lat, coords[0].lng],
      zoom: coords[0].zoom,
      points: [[coords[0].lat, coords[0].lng]],
    };
  }

  const avgLat = coords.reduce((sum, c) => sum + c.lat, 0) / coords.length;
  const avgLng = coords.reduce((sum, c) => sum + c.lng, 0) / coords.length;
  return {
    center: [avgLat, avgLng],
    zoom: 11,
    points: coords.map((c) => [c.lat, c.lng]),
  };
}
