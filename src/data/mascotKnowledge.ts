import { MascotAction, MascotAppContext, MASCOT_NAME } from '../types/mascot';

export type MascotLanguage = 'en' | 'tl' | 'ilo';

export interface MascotHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface MascotMemory {
  userName?: string;
  preferredLanguage?: MascotLanguage;
  /** User-taught word/slang/typo -> plain meaning (stored locally on device) */
  learnedTerms: Record<string, string>;
}

export interface MascotQuickQuestion {
  id: string;
  label: string;
  prompt: string;
  action: MascotAction;
}

export const EMPTY_MASCOT_MEMORY: MascotMemory = {
  learnedTerms: {},
};

export const MASCOT_LANGUAGE_OPTIONS: { id: MascotLanguage; label: string; hint: string }[] = [
  { id: 'en', label: 'English', hint: 'Sample questions in English' },
  { id: 'tl', label: 'Tagalog', hint: 'Mga halimbawang tanong sa Tagalog' },
  { id: 'ilo', label: 'Ilocano', hint: 'Dagiti pagwadan a saludsod iti Ilocano' },
];

export const MASCOT_SAMPLE_QUESTIONS: Record<MascotLanguage, MascotQuickQuestion[]> = {
  en: [
    { id: 'en-howru', label: 'How are you?', prompt: 'How are you?', action: 'wave' },
    {
      id: 'en-about',
      label: 'What is this app?',
      prompt: 'What is Ugat ng Lakbay and why was it built?',
      action: 'wave',
    },
    {
      id: 'en-join',
      label: 'How do I join a drive?',
      prompt: 'How do I RSVP and join a cleanup or planting drive?',
      action: 'cleanup',
    },
    {
      id: 'en-next',
      label: 'Next upcoming drive',
      prompt: 'What are the upcoming drives and live impact stats right now?',
      action: 'plant',
    },
    {
      id: 'en-tree',
      label: 'Living Tree feature',
      prompt: 'How does the Living Tree work on my profile?',
      action: 'water',
    },
    {
      id: 'en-privacy',
      label: 'Privacy & safety',
      prompt: 'How does Ugat ng Lakbay protect my personal data and photos?',
      action: 'sweep',
    },
  ],
  tl: [
    { id: 'tl-howru', label: 'Kumusta ka?', prompt: 'Kumusta ka?', action: 'wave' },
    {
      id: 'tl-about',
      label: 'Ano ang app na ito?',
      prompt: 'Ano ang Ugat ng Lakbay at bakit ito ginawa?',
      action: 'wave',
    },
    {
      id: 'tl-join',
      label: 'Paano sumali?',
      prompt: 'Paano ako makakasali o mag-RSVP sa cleanup drive?',
      action: 'cleanup',
    },
    {
      id: 'tl-next',
      label: 'Susunod na drive',
      prompt: 'Kailan ang susunod na drive at ano na ang live impact natin?',
      action: 'plant',
    },
    {
      id: 'tl-tree',
      label: 'Paano ang Living Tree?',
      prompt: 'Paano gumagana ang Living Tree sa profile ko?',
      action: 'water',
    },
    {
      id: 'tl-privacy',
      label: 'Ligtas ba ang data ko?',
      prompt: 'Ligtas ba ang mga litrato at personal na data ko dito?',
      action: 'sweep',
    },
  ],
  ilo: [
    { id: 'ilo-howru', label: 'Komusta ka?', prompt: 'Komusta ka?', action: 'wave' },
    {
      id: 'ilo-damag',
      label: 'Ania ti damag?',
      prompt: 'Ania ti damag mo ita?',
      action: 'wave',
    },
    {
      id: 'ilo-join',
      label: 'Kasano makisali?',
      prompt: 'Kasano ak a makisali wenno ag-RSVP ti cleanup drive?',
      action: 'cleanup',
    },
    {
      id: 'ilo-next',
      label: 'Sumaruno nga aktibidad',
      prompt: 'Ania ti sumaruno nga aktibidad ken mano ti basura a naurnongen?',
      action: 'plant',
    },
    {
      id: 'ilo-tree',
      label: 'Kasano ti Living Tree?',
      prompt: 'Kasano nga agdakkelen ti Living Tree iti profile ko?',
      action: 'water',
    },
    {
      id: 'ilo-privacy',
      label: 'Natalged kadi ti data ko?',
      prompt: 'Natalged kadi dagiti ladawan ken impormasion ko ditoy?',
      action: 'sweep',
    },
  ],
};

// Backward-compatible export
export const MASCOT_QUICK_QUESTIONS: MascotQuickQuestion[] = MASCOT_SAMPLE_QUESTIONS.en;

// ─── ILOCANO / TAGALOG SPELLING NORMALIZATION & FUZZY UNDERSTANDING ─────────

/** Direct dictionary mapping common typos, SMS shortcuts, & regional Ilocano spellings -> canonical form */
const PHRASE_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bkumustaka\b/g, 'kumusta ka'],
  [/\bkomustaka\b/g, 'komusta ka'],
  [/\bkamustaka\b/g, 'kamusta ka'],
  [/\bkumustakayo\b/g, 'kumusta kayo'],
  [/\bkomustakayo\b/g, 'komusta kayo'],
  [/\bsinnoka\b/g, 'sino ka'],
  [/\bsinoka\b/g, 'sino ka'],
  [/\bsinuka\b/g, 'sino ka'],
  [/\bsinno\b/g, 'sino'],
  [/\baniat\b/g, 'ania ti'],
  [/\banyat\b/g, 'ania ti'],
  [/\bania't\b/g, 'ania ti'],
  [/\banya't\b/g, 'ania ti'],
  [/\bdiak\b/g, 'di ak'],
  [/\bdiko\b/g, 'di ko'],
  [/\bhanak\b/g, 'haan ak'],
  [/\bhanko\b/g, 'haan ko'],
  [/\bsaanak\b/g, 'saan ak'],
  [/\bsaanko\b/g, 'saan ko'],
  [/\bmaamwan\b/g, 'maammuan'],
  [/\bmangankan\b/g, 'mangan ka'],
  [/\bnangankan\b/g, 'nangan ka'],
  [/\bagturogakon\b/g, 'agturog ak'],
  [/\bmaturogakon\b/g, 'maturog ak'],
  [/\bagpakadaak\b/g, 'agpakada ak'],
  [/\bmaki sali\b/g, 'makisali'],
  [/\bag rsvp\b/g, 'ag-rsvp'],
  [/\bag join\b/g, 'ag-join'],
  [/\bag sign in\b/g, 'sign in'],
  [/\bi install\b/g, 'i-install'],
  [/\bi delete\b/g, 'i-delete'],
  [/\bi download\b/g, 'i-download'],
  [/\bar aramidem\b/g, 'araramidem'],
  [/\bar-aramidem\b/g, 'araramidem'],
  [/\ban anuen\b/g, 'araramidem'],
  [/\bananwen\b/g, 'araramidem'],
  [/\bananwem\b/g, 'araramidem'],
  [/\bnaimbag nga aldaw\b/g, 'naimbag nga aldaw'],
  [/\bnaimbag a bigat\b/g, 'naimbag a bigat'],
  [/\bnaimbag a malem\b/g, 'naimbag a malem'],
  [/\bnaimbag a rabii\b/g, 'naimbag a rabii'],
  [/\bsta maria\b/g, 'santa maria'],
  [/\bsto domingo\b/g, 'santo domingo'],
  [/\bhow r u\b/g, 'how are you'],
  [/\bhow r you\b/g, 'how are you'],
  [/\bhow are u\b/g, 'how are you'],
  [/\bhr u\b/g, 'how are you'],
  [/\bhru\b/g, 'how are you'],
  [/\bwhat r u\b/g, 'what are you'],
  [/\bwhat u\b/g, 'what are you'],
  [/\bwhere r u\b/g, 'where are you'],
  [/\bwru\b/g, 'where are you'],
  [/\bwhatcha\b/g, 'what are you'],
  [/\bdont\b/g, "don't"],
  [/\bcant\b/g, "can't"],
  [/\bim\b/g, "i'm"],
];

const EXACT_TOKEN_ALIASES: Record<string, string> = {
  // Ilocano variants & SMS shortcuts
  anya: 'ania',
  aniya: 'ania',
  ana: 'ania',
  nya: 'ania',
  niya: 'ania',
  an: 'ania',
  kasanu: 'kasano',
  kasatno: 'kasano',
  kasatnu: 'kasano',
  ksano: 'kasano',
  ksatno: 'kasano',
  ksatnu: 'kasano',
  ksnu: 'kasano',
  kasnu: 'kasano',
  kaanu: 'kaano',
  kaanno: 'kaano',
  kano: 'kaano',
  kanu: 'kaano',
  apai: 'apay',
  apy: 'apay',
  apya: 'apay',
  sadinu: 'sadino',
  sadinno: 'sadino',
  sdino: 'sadino',
  dino: 'sadino',
  dinu: 'sadino',
  sadan: 'sadino',
  ayanna: 'ayan',
  ayann: 'ayan',
  ayna: 'ayan',
  sinu: 'sino',
  sinnu: 'sino',
  sinno: 'sino',
  haan: 'saan',
  han: 'saan',
  wn: 'wen',
  wenn: 'wen',
  weno: 'wenno',
  wenu: 'wenno',
  ng: 'nga',
  awn: 'awan',
  la: 'laeng',
  lng: 'laeng',
  mt: 'met',
  kt: 'ket',
  kd: 'kadi',
  agyaman: 'agyamanak',
  agyman: 'agyamanak',
  agymnak: 'agyamanak',
  agyamank: 'agyamanak',
  gyaman: 'agyamanak',
  unai: 'unay',
  naimbg: 'naimbag',
  nambag: 'naimbag',
  naembag: 'naimbag',
  aldao: 'aldaw',
  bigt: 'bigat',
  malm: 'malem',
  rabi: 'rabii',
  rabie: 'rabii',
  rabyi: 'rabii',
  kmsta: 'komusta',
  kumsta: 'komusta',
  komsta: 'komusta',
  kmusta: 'komusta',
  komust: 'komusta',
  mayat: 'nasayaat',
  nasyaat: 'nasayaat',
  nasayat: 'nasayaat',
  nsayaat: 'nasayaat',
  nalaing: 'nasayaat',
  naglaing: 'nagsayaat',
  nabanog: 'nabannog',
  nbannog: 'nabannog',
  banog: 'nabannog',
  bannog: 'nabannog',
  mabisn: 'mabisin',
  bisin: 'mabisin',
  mangan: 'mangan',
  mangmangan: 'mangan',
  liday: 'naliday',
  malungkot: 'malungkot',
  badu: 'bado',
  badoem: 'bado',
  susuotem: 'susuot',
  mola: 'mula',
  agmola: 'agmula',
  imula: 'agmula',
  bokel: 'bukel',
  kayu: 'kayo',
  pono: 'puno',
  sibug: 'sibog',
  agsibug: 'agsibog',
  danom: 'danum',
  dmakkel: 'agdakkel',
  dumakkel: 'agdakkel',
  basora: 'basura',
  makisale: 'makisali',
  makisal: 'makisali',
  makiraman: 'makisali',
  makijoin: 'makisali',
  agjoin: 'makisali',
  agboluntario: 'boluntario',
  agvolunteer: 'boluntario',
  ubraem: 'araramidem',
  obraem: 'araramidem',
  ubram: 'araramidem',
  obram: 'araramidem',
  aramidem: 'araramidem',
  araramid: 'araramidem',
  idjay: 'idiay',
  jay: 'idiay',
  dita: 'idiay',
  dtoy: 'ditoy',
  nataged: 'natalged',
  natlgd: 'natalged',
  natlged: 'natalged',
  ladawn: 'ladawan',
  retrato: 'ladawan',
  impormasyon: 'impormasion',
  buraen: 'buraren',
  ikkaten: 'buraren',
  ikkat: 'buraren',
  tulongannak: 'tulong',
  tulungannak: 'tulong',
  tulungan: 'tulong',
  isuronak: 'isuro',
  isurok: 'isuro',
  patulong: 'tulong',
  agannad: 'agannad',
  aganad: 'agannad',
  kittata: 'agkita',
  agtudtudo: 'agtudtudo',
  tudo: 'agtudtudo',
  napudot: 'napudot',
  pudot: 'napudot',
  damagm: 'damag',
  damagmu: 'damag',
  // Tagalog SMS shortcuts
  kmusta2: 'kumusta',
  cge: 'sige',
  ge: 'sige',
  sg: 'sige',
  slmt: 'salamat',
  slamat: 'salamat',
  ty: 'thanks',
  tnx: 'thanks',
  thnx: 'thanks',
  tysm: 'thanks',
  pno: 'paano',
  panu: 'paano',
  d2: 'dito',
  jan: 'diyan',
  dyan: 'diyan',
  ung: 'yung',
  cp: 'cellphone',
  selpon: 'cellphone',
  celpon: 'cellphone',
  pon: 'phone',
  pgod: 'pagod',
  gtm: 'gutom',
  bkit: 'bakit',
  bkt: 'bakit',
  kln: 'kailan',
  kilan: 'kailan',
  san: 'saan',
  sn: 'saan',
};

/** Canonical words used for typo-tolerant Damerau-Levenshtein matching */
const FUZZY_CANONICAL_ILOCANO = [
  'komusta',
  'naimbag',
  'agyamanak',
  'kasano',
  'kaano',
  'sadino',
  'sino',
  'ania',
  'apay',
  'nasayaat',
  'nagsayaat',
  'nabannog',
  'mabisin',
  'naliday',
  'naragsak',
  'makisali',
  'sumaruno',
  'aktibidad',
  'basura',
  'naurnong',
  'agmula',
  'agsibog',
  'agdakkel',
  'natalged',
  'impormasion',
  'ladawan',
  'buraren',
  'araramidem',
  'agannad',
  'agtudtudo',
  'napudot',
  'damag',
  'gayyem',
  'maawatan',
  'boluntario',
  'baybay',
  'selpon',
  'bado',
  'nagan',
  'danum',
  'bukel',
];

const FUZZY_CANONICAL_TAGALOG = [
  'kumusta',
  'kamusta',
  'salamat',
  'magandang',
  'paano',
  'kailan',
  'sumali',
  'makasali',
  'susunod',
  'ginagawa',
  'litrato',
  'ligtas',
  'gumagana',
  'mabuti',
  'pagod',
  'gutom',
  'malungkot',
  'cellphone',
  'damit',
  'pangalan',
  'tanim',
  'magtanim',
  'dilig',
  'balak',
];

const ILOCANO_MARKERS = new Set([
  'ania',
  'kasano',
  'kaano',
  'sadino',
  'ayan',
  'apay',
  'sino',
  'agyamanak',
  'naimbag',
  'aldaw',
  'bigat',
  'malem',
  'rabii',
  'komusta',
  'kadi',
  'ditoy',
  'idiay',
  'bado',
  'mula',
  'agmula',
  'danum',
  'agsibog',
  'basura',
  'naurnong',
  'dagiti',
  'wenno',
  'makisali',
  'sumaruno',
  'aktibidad',
  'ladawan',
  'impormasion',
  'natalged',
  'agdakkel',
  'nagan',
  'dayta',
  'daytoy',
  'iyinstall',
  'ken',
  'nga',
  'ti',
  'ak',
  'kayo',
  'tayo',
  'wen',
  'saan',
  'nabannog',
  'mabisin',
  'mangan',
  'naliday',
  'naragsak',
  'araramidem',
  'nasayaat',
  'nagsayaat',
  'gayyem',
  'siak',
  'damag',
  'agannad',
  'agtudtudo',
  'napudot',
  'maawatan',
  'buraren',
  'tulong',
  'isuro',
  'baybay',
  'boluntario',
  'unay',
  'laeng',
  'met',
  'ket',
  'awan',
  'adda',
  'bukel',
  'sabong',
  'bunga',
]);

const TAGALOG_MARKERS = new Set([
  'ano',
  'anong',
  'paano',
  'kailan',
  'saan',
  'bakit',
  'salamat',
  'kumusta',
  'kamusta',
  'magandang',
  'umaga',
  'hapon',
  'gabi',
  'damit',
  'suot',
  'tanim',
  'magtanim',
  'dilig',
  'sumali',
  'makasali',
  'susunod',
  'litrato',
  'ligtas',
  'gumagana',
  'ginawa',
  'ginagawa',
  'natin',
  'dito',
  'iyan',
  'iyon',
  'cellphone',
  'po',
  'opo',
  'ang',
  'mga',
  'nang',
  'yung',
  'ba',
  'ko',
  'mo',
  'siya',
  'ako',
  'pwede',
  'maaari',
  'oo',
  'hindi',
  'sige',
  'pagod',
  'gutom',
  'ayos',
  'mabuti',
  'ingat',
  'paalam',
  'balak',
  'tara',
  'kwento',
  'naman',
  'talaga',
  'kain',
  'pangalan',
  'malungkot',
  'mainit',
  'umuulan',
]);

/** Phonetic skeleton folds common Ilocano/Filipino vowel & doubling variations (o↔u, e↔i, double chars) */
function toPhoneticSkeleton(word: string): string {
  return word
    .toLowerCase()
    .replace(/ph/g, 'f')
    .replace(/u/g, 'o')
    .replace(/e/g, 'i')
    .replace(/y/g, 'i')
    .replace(/c([aou])/g, 'k$1')
    .replace(/(.)\1+/g, '$1');
}

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

function fuzzyCanonicalizeToken(rawToken: string): { token: string; correctedFrom?: string } {
  const tok = rawToken.toLowerCase();
  if (tok.length <= 2) return { token: EXACT_TOKEN_ALIASES[tok] ?? tok };

  const aliased = EXACT_TOKEN_ALIASES[tok];
  if (aliased) return { token: aliased, correctedFrom: aliased !== tok ? tok : undefined };

  // Leave already-known exact markers alone
  if (ILOCANO_MARKERS.has(tok) || TAGALOG_MARKERS.has(tok)) return { token: tok };

  // Ignore common English words so they never get fuzzy-warped into Ilocano
  if (
    /^(the|and|for|you|are|how|what|who|why|when|where|with|from|this|that|have|has|was|were|will|can|could|should|would|about|good|great|fine|well|okay|nice|cool|love|like|want|need|help|join|drive|drives|tree|trees|plant|planting|water|watering|clean|cleanup|trash|photo|photos|data|safe|privacy|feed|chat|group|post|posts|comment|delete|phone|install|app|name|your|yes|yeah|yep|nope|not|maybe|later|tired|hungry|bored|happy|sad|doing|busy|going|coming|today|here|there|hello|hey|thanks|thank|sorry|please|tell|more|real|human|robot|wear|wearing|outfit|clothes|barong|weather|rain|raining|sunny|hot|cold|very|just|really|also|feel|feeling)$/.test(
      tok
    )
  ) {
    return { token: tok };
  }

  const skel = toPhoneticSkeleton(tok);
  const candidates = [...FUZZY_CANONICAL_ILOCANO, ...FUZZY_CANONICAL_TAGALOG];
  let bestWord: string | null = null;
  let bestDist = 99;

  for (const cand of candidates) {
    const candSkel = toPhoneticSkeleton(cand);
    if (skel === candSkel && tok.length >= 4) {
      return { token: cand, correctedFrom: tok };
    }
    const maxDist = cand.length >= 7 ? 2 : cand.length >= 5 ? 1 : 0;
    if (maxDist === 0) continue;
    const dist = Math.min(damerauLevenshtein(tok, cand), damerauLevenshtein(skel, candSkel));
    if (dist <= maxDist && dist < bestDist) {
      bestDist = dist;
      bestWord = cand;
    }
  }

  if (bestWord) {
    return { token: bestWord, correctedFrom: tok };
  }
  return { token: tok };
}

export interface NormalizedUtterance {
  raw: string;
  normalized: string;
  tokens: string[];
  corrections: string[];
  ilocanoScore: number;
  tagalogScore: number;
}

export function normalizeMascotInput(input: string): NormalizedUtterance {
  let working = input.toLowerCase().replace(/[!?.,;:()"]+ /g, ' ').replace(/[!?.,;:()"]+/g, ' ');
  working = working.replace(/\s+/g, ' ').trim();

  for (const [pattern, replacement] of PHRASE_REPLACEMENTS) {
    working = working.replace(pattern, replacement);
  }

  const rawTokens = working.split(/\s+/).filter(Boolean);
  const tokens: string[] = [];
  const corrections: string[] = [];

  for (const rawTok of rawTokens) {
    const { token, correctedFrom } = fuzzyCanonicalizeToken(rawTok);
    tokens.push(token);
    if (correctedFrom) corrections.push(`${correctedFrom}→${token}`);
  }

  const normalized = tokens.join(' ');
  let ilocanoScore = 0;
  let tagalogScore = 0;

  for (const tok of tokens) {
    if (ILOCANO_MARKERS.has(tok)) ilocanoScore++;
    if (TAGALOG_MARKERS.has(tok)) tagalogScore++;
  }

  // Disambiguate shared words
  if (/\b(komusta|kasano|naimbag|agyamanak|wen|saan|siak ni|araramidem|damag|nabannog|mabisin|mayat|nasayaat|nagsayaat|maawatan|tulong|gayyem)\b/.test(normalized)) {
    ilocanoScore += 2;
  }
  if (/\b(kumusta|kamusta|salamat|paano|anong|ano ang|ayos lang|mabuti|oo|hindi|ako si|ingat|balak|ginagawa)\b/.test(normalized)) {
    tagalogScore += 2;
  }

  return { raw: input, normalized, tokens, corrections, ilocanoScore, tagalogScore };
}

export function detectMascotLanguage(text: string, fallbackLang?: MascotLanguage): MascotLanguage {
  const n = normalizeMascotInput(text);
  if (n.ilocanoScore >= 1 && n.ilocanoScore >= n.tagalogScore) return 'ilo';
  if (n.tagalogScore >= 1 && n.tagalogScore > n.ilocanoScore) return 'tl';
  return fallbackLang ?? 'en';
}

export function detectSuggestedAction(text: string): MascotAction {
  const n = normalizeMascotInput(text).normalized;
  if (/(living tree|water\s+(my|the|a)\s+(tree|plant|seedling)|dilig|agsibog|sibog)/.test(n)) {
    return 'water';
  }
  if (/(plant\s+(a|the|more|some)|seedling|mangrove|tanim|magtanim|reforest|agmula)/.test(n)) {
    return 'plant';
  }
  if (/(trash|plastic|litter|pick\s+up|cleanup|clean\s*up|coastal clean|basura|pulot|naurnong|rsvp|join\s+(a|the)\s+drive|makisali)/.test(n)) {
    return 'cleanup';
  }
  if (/(sweep|walis|broom|leaf|leaves|linis|privacy|ra\s*10173|protect|ligtas|natalged|watermark)/.test(n)) {
    return 'sweep';
  }
  if (/(recycle|sort|segregate|compost|community\s+feed|group\s+chat|eco-tip)/.test(n)) {
    return 'recycle';
  }
  return 'wave';
}

// ─── CONTINUOUS LEARNING HELPERS (CLIENT-SIDE PRIVACY-SAFE MEMORY) ─────────

export function extractUserName(text: string): string | null {
  const match = text.match(
    /\b(?:my name is|call me|i'm|i am|ako si|siak ni|nagan ko ket|nagan ko)\s+([A-Za-z][A-Za-z'-]{1,20})\b/i
  );
  if (!match) return null;
  const candidate = match[1];
  const excluded = new Set([
    'good',
    'fine',
    'great',
    'okay',
    'ok',
    'well',
    'happy',
    'sad',
    'tired',
    'busy',
    'bored',
    'hungry',
    'thirsty',
    'here',
    'ready',
    'sorry',
    'back',
    'done',
    'sure',
    'new',
    'from',
    'just',
    'also',
    'doing',
    'feeling',
    'planning',
    'going',
    'looking',
    'asking',
    'wondering',
    'trying',
    'ayos',
    'mabuti',
    'pagod',
    'gutom',
    'nasayaat',
    'nabannog',
    'mabisin',
    'mayat',
    'not',
    'in',
    'on',
    'so',
    'at',
    'very',
    'super',
    'really',
    'pretty',
    'still',
    'sleepy',
    'excited',
    'curious',
    'ko',
    'ket',
    'ti',
  ]);
  if (excluded.has(candidate.toLowerCase())) return null;
  return candidate.charAt(0).toUpperCase() + candidate.slice(1).toLowerCase();
}

export function extractTeachingIntent(text: string): { term: string; meaning: string } | null {
  const trimmed = text.trim();
  const patterns: RegExp[] = [
    /^["']?([a-zA-Z\s'-]{2,28})["']?\s+(?:means|mean|stands for|translates to|=)\s+["']?(.{2,80})["']?$/i,
    /(?:ang ibig sabihin ng|ibig sabihin ng)\s+["']?([a-zA-Z\s'-]{2,28})["']?\s+(?:ay|is|=)\s+["']?(.{2,80})["']?$/i,
    /(?:ti kayat na a sawen ti|kayat na a sawen ti|ti kayatna a sawen ti)\s+["']?([a-zA-Z\s'-]{2,28})["']?\s+(?:ket|ay|=)\s+["']?(.{2,80})["']?$/i,
    /(?:remember|tandaan mo|laglagipem)\s+(?:that\s+)?["']?([a-zA-Z\s'-]{2,28})["']?\s+(?:means|ay|ket|=)\s+["']?(.{2,80})["']?$/i,
  ];

  for (const pat of patterns) {
    const m = trimmed.match(pat);
    if (m) {
      const term = m[1].trim().toLowerCase();
      const meaning = m[2].replace(/[.!?]+$/, '').trim();
      if (term.length >= 2 && meaning.length >= 2 && term !== meaning.toLowerCase()) {
        return { term, meaning };
      }
    }
  }
  return null;
}

/** Looks up any phrase Kuya Lakbay previously learned (supports slight typos too!) */
function findLearnedTermMatch(
  rawText: string,
  normalizedText: string,
  learnedTerms: Record<string, string>
): { term: string; meaning: string } | null {
  const entries = Object.entries(learnedTerms);
  if (!entries.length) return null;

  const rawLower = rawText.toLowerCase();
  for (const [term, meaning] of entries) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|\\s)${escaped}(\\s|$|[!?.,])`, 'i');
    if (re.test(rawLower) || re.test(normalizedText)) {
      return { term, meaning };
    }
  }

  // Fuzzy match individual learned single words
  const tokens = rawLower.replace(/[!?.,;:]+/g, ' ').split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    if (tok.length < 4) continue;
    for (const [term, meaning] of entries) {
      if (term.includes(' ')) continue;
      if (
        toPhoneticSkeleton(tok) === toPhoneticSkeleton(term) ||
        damerauLevenshtein(tok, term) <= (term.length >= 6 ? 2 : 1)
      ) {
        return { term, meaning };
      }
    }
  }

  return null;
}

export function updateMascotMemoryFromUserMessage(
  memory: MascotMemory,
  userMessage: string,
  lastAssistantText: string
): { nextMemory: MascotMemory; taught?: { term: string; meaning: string }; learnedName?: string } {
  const nextTerms = { ...memory.learnedTerms };
  let userName = memory.userName;
  let learnedName: string | undefined;
  let taught: { term: string; meaning: string } | undefined;

  const detectedName = extractUserName(userMessage);
  if (detectedName) {
    userName = detectedName;
    learnedName = detectedName;
  }

  const explicitTeach = extractTeachingIntent(userMessage);
  if (explicitTeach) {
    nextTerms[explicitTeach.term] = explicitTeach.meaning;
    taught = explicitTeach;
  } else {
    // If Kuya just asked what an unfamiliar word/phrase meant, remember it from the user's explanation!
    const askedMeaningMatch = lastAssistantText.match(
      /«([^»]{2,28})»/
    );
    if (askedMeaningMatch && userMessage.trim().length >= 2 && userMessage.trim().length <= 80) {
      const unknownTerm = askedMeaningMatch[1].trim().toLowerCase();
      if (!/^(no|nope|nah|never mind|skip|wala|awan|nothing|saan|haan)$/i.test(userMessage.trim())) {
        nextTerms[unknownTerm] = userMessage.trim().replace(/[.!?]+$/, '');
        taught = { term: unknownTerm, meaning: nextTerms[unknownTerm] };
      }
    }
  }

  // Keep memory compact (max 40 most recent learned phrases)
  const keys = Object.keys(nextTerms);
  if (keys.length > 40) {
    for (const k of keys.slice(0, keys.length - 40)) {
      delete nextTerms[k];
    }
  }

  const norm = normalizeMascotInput(userMessage);
  const preferredLanguage =
    norm.ilocanoScore >= 1 && norm.ilocanoScore >= norm.tagalogScore
      ? 'ilo'
      : norm.tagalogScore >= 1
      ? 'tl'
      : memory.preferredLanguage ?? 'en';

  return {
    nextMemory: { userName, preferredLanguage, learnedTerms: nextTerms },
    taught,
    learnedName,
  };
}

function getOutfitName(outfit: MascotAppContext['outfit'], lang: MascotLanguage): string {
  if (lang === 'ilo') {
    if (outfit === 'filipino') return 'Barong Tagalog';
    if (outfit === 'katutubo') return 'bado a Katutubo nga inspirasyon ti abel ti Ilocos Sur';
    return 'uniporme ti Eco-Volunteer';
  }
  if (lang === 'tl') {
    if (outfit === 'filipino') return 'Barong Tagalog';
    if (outfit === 'katutubo') return 'katutubong kasuotan na hango sa habi ng Ilocos Sur';
    return 'Eco-Volunteer na uniporme';
  }
  if (outfit === 'filipino') return 'Barong Tagalog';
  if (outfit === 'katutubo') return 'Ilocos Sur Katutubo heritage attire';
  return 'Eco-Volunteer field gear';
}

function pickVariant(options: string[], lastAssistantText: string, seedText: string): string {
  const nonRepeating = options.filter((opt) => opt !== lastAssistantText);
  const pool = nonRepeating.length > 0 ? nonRepeating : options;
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length];
}

function formatNameTag(name: string | undefined, lang: MascotLanguage): string {
  if (!name) return '';
  if (lang === 'ilo') return `, ${name}`;
  if (lang === 'tl') return `, ${name}`;
  return `, ${name}`;
}

export function buildVerifiedGuideAnswer(
  question: string,
  context: MascotAppContext,
  history: MascotHistoryTurn[] = [],
  memory: MascotMemory = EMPTY_MASCOT_MEMORY
): { text: string; action: MascotAction; language: MascotLanguage } {
  const trimmed = question.trim();
  const norm = normalizeMascotInput(trimmed);
  const n = norm.normalized;
  const lang = detectMascotLanguage(trimmed, memory.preferredLanguage);
  const nameTag = formatNameTag(memory.userName, lang);

  const lastAssistantTurn = [...history].reverse().find((m) => m.role === 'assistant');
  const lastAssistantText = lastAssistantTurn?.text ?? '';
  const lastAssistantLower = lastAssistantText.toLowerCase();

  // 0. If the user just explicitly taught Kuya a word/phrase — confirm & remember it!
  const taughtNow = extractTeachingIntent(trimmed);
  if (taughtNow) {
    if (lang === 'ilo') {
      return {
        text: `Agyamanak unay${nameTag}! Nasursurok dayta — ti "${taughtNow.term}" ket "${taughtNow.meaning}". Laglagipek dayta iti sumaruno!`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Salamat${nameTag}! Tandaan ko na — ang "${taughtNow.term}" ay "${taughtNow.meaning}". Gagamitin ko na yan sa susunod!`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Got it, thanks for teaching me${nameTag}! I'll remember that "${taughtNow.term}" means "${taughtNow.meaning}".`,
      action: 'wave',
      language: lang,
    };
  }

  // 0b. If Kuya just asked what «term» meant and user answered it!
  const askedMeaningMatch = lastAssistantText.match(/«([^»]{2,28})»/);
  if (
    askedMeaningMatch &&
    trimmed.length >= 2 &&
    trimmed.length <= 80 &&
    !/^(no|nope|nah|never mind|skip|wala|awan|nothing|saan|haan)$/i.test(trimmed)
  ) {
    const unknownTerm = askedMeaningMatch[1].trim();
    if (lang === 'ilo') {
      return {
        text: `Aaa, kasta gayam! Agyamanak${nameTag} — tandaanak a ti "${unknownTerm}" ket "${trimmed.replace(/[.!?]+$/, '')}"!`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Ahh, ganun pala! Salamat${nameTag} — tandaan ko na yung "${unknownTerm}" ay "${trimmed.replace(/[.!?]+$/, '')}"!`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Ahh, got it now! Thanks for teaching me${nameTag} — I'll remember "${unknownTerm}" means "${trimmed.replace(/[.!?]+$/, '')}"!`,
      action: 'wave',
      language: lang,
    };
  }

  // 0c. Check if the message uses a learned word/typo the user taught Kuya earlier!
  const learnedMatch = findLearnedTermMatch(trimmed, n, memory.learnedTerms);
  // Build an enriched meaning string so Kuya can actually ACT on what he learned!
  const effectiveText = learnedMatch ? `${n} ${learnedMatch.meaning.toLowerCase()}` : n;
  const effNorm = learnedMatch ? normalizeMascotInput(effectiveText).normalized : n;

  const askedAboutDrive =
    /(planning to join a drive|balak mo bang sumali|plano mo a makisali|want to join a drive|gusto mo bang sumali|kayat mo a makisali)/.test(
      lastAssistantLower
    );
  const askedHowAreYou =
    /(how about you|how are you|ikaw,\s*kumusta|kumusta ka|sika,\s*komusta|komusta ka|damag mo)/.test(
      lastAssistantLower
    );

  const expressesGoodMood =
    /\b(i'm good|i am good|good|fine|great|doing good|doing well|doing great|doing fine|pretty good|not bad|all good|i'm okay|i'm ok|ok lang|okay lang|okay naman|mabuti naman|mabuti|ayos lang|ayos naman|nasayaat met|nasayaat|okey met|okey lang)\b/.test(
      effNorm
    );
  const expressesBadMood =
    /\b(tired|exhausted|sleepy|stressed|sad|sick|unwell|not good|not well|bad day|bored|lonely|pagod|antok|malungkot|may sakit|masama ang pakiramdam|nabannog|makaturog|turog|naliday|puyat)\b/.test(
      effNorm
    );
  const expressesHungry =
    /\b(hungry|starving|gutom|nagutom|mabisin|eating|kumakain|mangan)\b/.test(effNorm);
  const isYes = /^(yes|yeah|yep|yup|sure|of course|definitely|absolutely|oo|opo|sige|tara|wen|wen ah|wen met|wen man|i am|i'm in|count me in|gusto ko|kayat ko|planning to|i plan to)\b/.test(
    effNorm
  );
  const mentionsYesDrive =
    isYes ||
    /\b(yes|yeah|yep|yup|sure|oo|opo|wen|tara|i want to join|gusto kong sumali|balak kong sumali|planning to join|i'd love to|count me in|makisali ak)\b/.test(
      effNorm
    );
  const isNoOrMaybe = /^(no|nope|nah|not yet|not really|maybe|later|next time|hindi|hindi pa|wala pa|siguro|mamaya|saan|saan pay|di pay|awan pay|maybe later)\b/.test(
    effNorm
  );
  const mentionsNoDrive =
    isNoOrMaybe ||
    /\b(not yet|maybe later|next time|no thanks|hindi pa|wala pa|siguro sa susunod|di pay|saan pay|just browsing|just checking|looking around)\b/.test(
      effNorm
    );

  // 1. Direct follow-up reply to Kuya's own question
  if (askedAboutDrive || askedHowAreYou) {
    if (expressesBadMood) {
      if (lang === 'ilo') {
        return {
          text: `Ay, aginana ka pay${nameTag || ', gayyem'} — importante ti salun-at mo. No adda met ti panawen mo inton madamdama, addaak laeng ditoy!`,
          action: 'wave',
          language: lang,
        };
      }
      if (lang === 'tl') {
        return {
          text: `Uy, pahinga ka muna${nameTag} kung pagod ka o di maganda pakiramdam mo. Mahalaga health mo — nandito lang ako anytime!`,
          action: 'wave',
          language: lang,
        };
      }
      return {
        text: `Aw, take it easy today and get some rest${nameTag} — you deserve a break. I'm right here whenever you feel like chatting later!`,
        action: 'wave',
        language: lang,
      };
    }

    if (askedAboutDrive && mentionsYesDrive && !mentionsNoDrive) {
      const nextEvent = context.upcomingEvents[0];
      const prefixEn = expressesGoodMood ? `Glad you're doing good${nameTag} — and nice, ` : `Nice${nameTag}, `;
      const prefixTl = expressesGoodMood ? `Good to hear${nameTag}! Ang saya naman — ` : `Ang saya naman${nameTag}! `;
      const prefixIlo = expressesGoodMood ? `Nasayaat met a mangngeg${nameTag}! ` : `Nagsayaat dayta${nameTag}! `;
      if (lang === 'ilo') {
        return {
          text: nextEvent
            ? `${prefixIlo}Adda "${nextEvent.title}" idiay ${nextEvent.municipality} (${nextEvent.dateLabel}). Ibagam laeng no kayat mo a maammuan no kasano ag-RSVP!`
            : `${prefixIlo}Awan pay ti nakapaskil a baro a drive ita, ngem mabalin ka nga ag-sign in iti Google tapno mangrugi iti barangay yo wenno aguray ti sumaruno.`,
          action: 'plant',
          language: lang,
        };
      }
      if (lang === 'tl') {
        return {
          text: nextEvent
            ? `${prefixTl}merong "${nextEvent.title}" sa ${nextEvent.municipality} (${nextEvent.dateLabel}). Gusto mo bang ituro ko kung paano mag-RSVP?`
            : `${prefixTl}wala pang bagong drive na naka-post ngayon, pero pwede kang mag-sign in sa Google kung gusto mong mag-start sa barangay mo.`,
          action: 'plant',
          language: lang,
        };
      }
      return {
        text: nextEvent
          ? `${prefixEn}love to hear that! The next open drive is "${nextEvent.title}" in ${nextEvent.municipality} (${nextEvent.dateLabel}). Want me to walk you through how to RSVP?`
          : `${prefixEn}love to hear that! There's no open drive posted just yet, though you can sign in with Google to start one in your barangay anytime.`,
        action: 'plant',
        language: lang,
      };
    }

    if (askedAboutDrive && mentionsNoDrive) {
      const prefixEn = expressesGoodMood ? `Glad you're doing good${nameTag}! ` : '';
      const prefixTl = expressesGoodMood ? `Good to hear${nameTag}! ` : '';
      const prefixIlo = expressesGoodMood ? `Nasayaat met${nameTag}! ` : '';
      if (lang === 'ilo') {
        return {
          text: `${prefixIlo}Awan problema${nameTag || ', gayyem'}! Alaem ti oras mo — ibagam laeng no nakasagana kan wenno adda kayat mo a saludsuden.`,
          action: 'wave',
          language: lang,
        };
      }
      if (lang === 'tl') {
        return {
          text: `${prefixTl}Walang problema! Take your time lang — sabihin mo lang kapag ready ka na o kung may iba kang tanong.`,
          action: 'wave',
          language: lang,
        };
      }
      return {
        text: `${prefixEn}No worries at all! Take your time — I'll be hanging out right here whenever you're ready or just feel like chatting.`,
        action: 'wave',
        language: lang,
      };
    }

    if (
      expressesGoodMood &&
      !/(rsvp|how|what|why|when|where|paano|ano|kailan|ania|kasano|drive|join|sumali|makisali)/.test(
        effNorm
      )
    ) {
      if (lang === 'ilo') {
        return {
          text: askedAboutDrive
            ? `Nasayaat met a mangngeg${nameTag}! Adda kadi plano mo a makisali iti drive, wenno agkikita ka laeng ditoy?`
            : `Nasayaat met a mangngeg${nameTag}! Ania ti ar-aramidem ita?`,
          action: 'wave',
          language: lang,
        };
      }
      if (lang === 'tl') {
        return {
          text: askedAboutDrive
            ? `Good to hear${nameTag}! Balak mo bang sumali sa isang drive, o tumitingin-tingin ka lang muna?`
            : `Good to hear${nameTag}! Anong pinagkakaabalahan mo ngayon?`,
          action: 'wave',
          language: lang,
        };
      }
      return {
        text: askedAboutDrive
          ? `Glad to hear that${nameTag}! Are you thinking of joining a drive, or just checking things out for now?`
          : `Glad to hear that${nameTag}! What have you been up to today?`,
        action: 'wave',
        language: lang,
      };
    }
  }

  // 2. "How are you?" / "Ania ti damag?" / "Kasano ka?" (including misspelled variants!)
  if (
    /\b(how are you|how's it going|hows it going|how you doing|how do you do|how have you been|you good|kumusta ka|kamusta ka|komusta ka|kasano ka|kasano met|kumusta na|ok ka lang|okay ka lang|ayos ka lang|nasayaat ka|ania ti damag|ania damag|damag mo|komusta ti aldaw)\b/.test(
      effNorm
    )
  ) {
    if (lang === 'ilo') {
      return {
        text: pickVariant(
          [
            `Nasayaat met${nameTag || ', gayyem'}! Sika, komusta ka? Adda plano mo a makisali iti drive?`,
            `Ayos unay ditoy${nameTag}! Sika, ania ti damag mo ita nga aldaw?`,
            `Naimbag met ti kasasaad ko${nameTag}! Komusta ka met, adda kayat mo a saritaan?`,
          ],
          lastAssistantText,
          trimmed
        ),
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: pickVariant(
          [
            `Okay na okay ako${nameTag}! Ikaw, kumusta ka? Balak mo bang sumali sa isang drive?`,
            `Ayos naman ako dito${nameTag}, salamat sa pagtanong! Kumusta ang araw mo?`,
            `Mabuti naman${nameTag}! Ikaw, ayos ka lang ba?`,
          ],
          lastAssistantText,
          trimmed
        ),
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: pickVariant(
        [
          `I'm good${nameTag}, how about you? Are you planning to join a drive?`,
          `Doing really well today${nameTag}, thanks for asking! How are you doing?`,
          `All good on my end${nameTag}! How's your day going so far?`,
        ],
        lastAssistantText,
        trimmed
      ),
      action: 'wave',
      language: lang,
    };
  }

  // 3. Thanks / Appreciation
  if (/\b(thank|thanks|salamat|maraming salamat|agyamanak)\b/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Awan aniaman${nameTag || ', gayyem'}! Ibagam laeng no adda pay saludsod mo.`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Walang anuman${nameTag}! Anytime — sabihin mo lang kung may kailangan ka pa.`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `You're welcome${nameTag}! Anytime — just call me if you need anything else.`,
      action: 'wave',
      language: lang,
    };
  }

  // 4. Goodbye / Good night
  if (/\b(bye|goodbye|see you|see ya|cya|take care|good night|goodnight|gn|ingat|paalam|matutulog na|agpakada|agturog|maturog|agkita)\b/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Agannad ka${nameTag || ', gayyem'}! Agkita tayo manen — agyamanak iti panagbisita!`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Ingat ka palagi${nameTag}! Chat na lang tayo ulit next time.`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Take care out there${nameTag}! Catch you next time.`,
      action: 'wave',
      language: lang,
    };
  }

  // 5. Simple greetings
  if (
    /^(hi|hello|hey|yo|sup|what's up|whats up|good morning|good afternoon|good evening|kumusta|kamusta|komusta|naimbag nga aldaw|naimbag a bigat|naimbag a malem|naimbag a rabii|naimbag|magandang umaga|magandang hapon|magandang gabi|magandang araw)(\s+(kuya|lakbay|po|there|bro|friend|pare|ate|gayyem))?$/.test(
      effNorm
    )
  ) {
    if (lang === 'ilo') {
      return {
        text: pickVariant(
          [
            `Naimbag nga aldaw${nameTag}! Komusta ka ita?`,
            `Hey${nameTag || ', gayyem'}! Nasayaat met ditoy — ania ti damag?`,
          ],
          lastAssistantText,
          trimmed
        ),
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: pickVariant(
          [
            `Hey${nameTag}! Kumusta ka? Okay naman araw mo?`,
            `Magandang araw${nameTag}! Kumusta? Anong chika today?`,
          ],
          lastAssistantText,
          trimmed
        ),
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: pickVariant(
        [
          `Hey there${nameTag}! I'm doing great — how about you?`,
          `Hi${nameTag}! Nice to see you — how's your day going?`,
        ],
        lastAssistantText,
        trimmed
      ),
      action: 'wave',
      language: lang,
    };
  }

  // 6. User introduces their name
  const userName = extractUserName(trimmed);
  if (userName) {
    if (lang === 'ilo') {
      return {
        text: `Naimbag a panagkitkita, ${userName}! Siak ni ${MASCOT_NAME} — tandaanak dayta nagan mo. Komusta ka ita?`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Nice to meet you, ${userName}! Ako si ${MASCOT_NAME} — tandaan ko na name mo. Kumusta ka ngayon?`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Nice to meet you, ${userName}! I'm ${MASCOT_NAME} — I'll remember your name. How's your day going?`,
      action: 'wave',
      language: lang,
    };
  }

  // 7. User didn't understand Kuya ("diak maawatan" / "saan ko maawatan" / "repeat")
  if (/\b(maawatan|maintindihan|ulit|ulitem|say that again|what do you mean)\b/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Pasensia${nameTag}! Padasen ko nga ilawlawag a nalawag — ania nga paset ti kayat mo a ulitek?`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Sorry${nameTag}! Linawin ko nang mas simple — alin dun yung gusto mong ipaliwanag ko ulit?`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Sorry about that${nameTag}! Let me keep it simpler — which part did you want me to explain?`,
      action: 'wave',
      language: lang,
    };
  }

  // 8. Mood / hungry / feelings
  if (expressesHungry) {
    if (lang === 'ilo') {
      return {
        text: `Mangan ka pay${nameTag || ', gayyem'}! Naimbag no adda empanada wenno bagnet dita — agsidda ka a nasayaat!`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Kain ka muna${nameTag}! Masarap sana kung may Ilocos empanada ngayon — wag magpapalipas ha!`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Go grab something good to eat${nameTag}! Can't go wrong with a warm meal — I'll be right here when you're back.`,
      action: 'wave',
      language: lang,
    };
  }

  if (expressesBadMood) {
    if (lang === 'ilo') {
      return {
        text: `Ay, pasensia no kasta ti mariknam ita${nameTag}. Aginana ka pay ken uminum ka ti danum — addaak laeng no kayat mo ti kasarita.`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Aww, sorry to hear that${nameTag}. Pahinga ka muna at uminom ng tubig — nandito lang ako kung gusto mong mag-chat.`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Aww, sorry to hear that${nameTag}. Take it easy and grab a glass of water — I'm here if you feel like talking.`,
      action: 'wave',
      language: lang,
    };
  }

  if (
    expressesGoodMood &&
    effNorm.split(' ').length <= 7 &&
    !/(join|drive|rsvp|app|tree|how to)/.test(effNorm)
  ) {
    if (lang === 'ilo') {
      return {
        text: `Nasayaat met a mangngeg${nameTag}! Adda plano mo ita nga aldaw?`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Good to hear${nameTag}! May plano ka ba ngayong araw?`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Glad to hear you're doing well${nameTag}! Any fun plans today?`,
      action: 'wave',
      language: lang,
    };
  }

  // 9. "What are you doing?" / "Ania ti araramidem?" / "Ubraem?"
  if (/(what are you doing|are you busy|anong ginagawa mo|ano ginagawa mo|busy ka ba|araramidem|ania ti aramid)/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Awan unay${nameTag}, agasikaso laeng kadagiti mula ditoy igid ti screen mo! Sika, ania ti ubraem ita?`,
        action: 'water',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Ito lang${nameTag}, nag-aalaga ng mga halaman dito sa gilid ng screen mo! Ikaw, anong ginagawa mo?`,
        action: 'water',
        language: lang,
      };
    }
    return {
      text: `Just looking after our little corner garden over here${nameTag}! Not too busy — what about you?`,
      action: 'water',
      language: lang,
    };
  }

  // 10. "Where are you?" / "Sadino?" / "Ayan mo?"
  if (/(where are you|where do you live|where are you from|taga saan ka|saan ka|taga ano ka|ayan mo|sadino ka|taga adino ka)/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Ditoy Ilocos Sur${nameTag}, agbantay kadagiti baybay ken ditoy screen mo! Sika, taga-ano ka?`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Dito sa Ilocos Sur${nameTag} — at sa lower-right corner ng screen mo! Ikaw, taga-saan ka?`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Right here in Ilocos Sur${nameTag} — and hanging out in the corner of your screen! Where are you chatting from?`,
      action: 'wave',
      language: lang,
    };
  }

  // 11. "Are you real / a robot / AI?"
  if (/(are you real|are you a robot|are you ai|are you human|are you a bot|bot ka ba|robot ka ba|totoo ka ba|tao ka ba|robot ka kadi|tao ka kadi)/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Animated a mascot ak, ngem agpayso a gayyem mo ditoy ${context.appName}! Addaak latta ditoy tapno makisarsarita ken tumulong kenka.`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Animated mascot ako, pero legit na kasama mo dito sa ${context.appName}! Lagi akong nandito para makipag-kwentuhan at tumulong sayo.`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `I'm an animated mascot, sure, but I'm your real buddy here on ${context.appName}! Always happy to chat and help out.`,
      action: 'wave',
      language: lang,
    };
  }

  // 12. Casual laughs & short acknowledgments
  if (/^(haha|hahaha|hehe|heh|lol|lmao|nice|cool|awesome|wow|great|good|ok|okay|alright|got it|galing|angas|astig|nagsayaat|sige)(\s+(thanks|po|bro|mate|met|laeng))?$/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Wen ah${nameTag}! Ibagam laeng no adda pay kayat mo a saritaan.`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Sige${nameTag}! Sabihin mo lang kung may iba ka pang tanong o kwento.`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Haha, glad we're vibing${nameTag}! Let me know if there's anything on your mind.`,
      action: 'wave',
      language: lang,
    };
  }

  // 13. Weather / heat / rain
  if (/(weather|hot today|so hot|raining|rainy|sunny|typhoon|bagyo|mainit|umuulan|panahon|napudot|agtudtudo)/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Napudot wenno agtudtudo ditoy Ilocos Sur — uminum ka ti danum ken agannad ka iti dalan${nameTag}!`,
        action: 'water',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Grabe talaga panahon minsan sa Ilocos Sur — stay hydrated at mag-ingat ka sa labas${nameTag}!`,
        action: 'water',
        language: lang,
      };
    }
    return {
      text: `Ilocos Sur weather sure keeps us on our toes! Stay hydrated and keep safe out there${nameTag}.`,
      action: 'water',
      language: lang,
    };
  }

  // 14. Who are you / Name
  if (/(what's your name|whats your name|your name|who are you|sino ka|ania ti nagan mo|anong pangalan mo|ano pangalan mo)/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Siak ni ${MASCOT_NAME}, ti gayyem ken mascot ti ${context.appName}!${memory.userName ? ` Komusta, ${memory.userName}?` : ' Ania met ti nagan mo?'}`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Ako si ${MASCOT_NAME}, ang mascot at tropa mo dito sa ${context.appName}!${memory.userName ? ` Kumusta, ${memory.userName}?` : ' Ikaw, ano pangalan mo?'}`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `I'm ${MASCOT_NAME}, the mascot and friendly guide of ${context.appName}!${memory.userName ? ` Good chatting with you, ${memory.userName}.` : " What's your name?"}`,
      action: 'wave',
      language: lang,
    };
  }

  // 15. Outfit / Clothes specifically
  if (/(outfit|clothes|attire|barong|katutubo|wearing|costume|bado|damit|suot)/.test(effNorm)) {
    const worn = getOutfitName(context.outfit, lang);
    if (lang === 'ilo') {
      return {
        text: `Agsusuotak ita ti ${worn}! Mabalin mo a suktan dita ngato — Barong Tagalog, Katutubo, wenno Eco-Volunteer.`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Nakasuot ako ngayon ng ${worn}! Pwede mong palitan sa taas kung gusto mong makita yung ibang attire ko.`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `I'm wearing my ${worn} right now! You can switch my outfit right above between Barong Tagalog, Katutubo, and Eco-Volunteer.`,
      action: 'wave',
      language: lang,
    };
  }

  // 16. Upcoming drives & live impact stats
  if (
    /(upcoming|next\s+drive|next\s+event|schedule|stats|live\s+impact|trash\s+collected|seedlings\s+planted|how\s+many\s+(volunteers|drives|seedlings|kg)|open\s+drives|kailan|kaano|sumaruno|susunod|mano\s+ti|ilan\s+na|naurnong)/.test(
      effNorm
    )
  ) {
    const nextEvent = context.upcomingEvents[0];
    if (lang === 'ilo') {
      const statsLine = `Iti agdama, adda ${context.totalTrashKg.toLocaleString()} kg a basura a naurnong, ${context.totalSeedlingsPlanted.toLocaleString()} a mula, ${context.totalVolunteers.toLocaleString()} a boluntario, ken ${context.completedDrives.toLocaleString()} a nalpas a drive.`;
      return {
        text: nextEvent
          ? `${statsLine} Ti sumaruno nga aktibidad ket "${nextEvent.title}" idiay ${nextEvent.municipality} (${nextEvent.dateLabel}, ${nextEvent.spotsLeft} pay a slot).`
          : `${statsLine} Awan pay ti baro a nakapaskil a drive ita.`,
        action: 'plant',
        language: lang,
      };
    }
    if (lang === 'tl') {
      const statsLine = `Sa ngayon, meron na tayong ${context.totalTrashKg.toLocaleString()} kg na basura, ${context.totalSeedlingsPlanted.toLocaleString()} na punla, ${context.totalVolunteers.toLocaleString()} na volunteers, at ${context.completedDrives.toLocaleString()} na natapos na drives.`;
      return {
        text: nextEvent
          ? `${statsLine} Ang susunod na drive ay "${nextEvent.title}" sa ${nextEvent.municipality} (${nextEvent.dateLabel}, ${nextEvent.spotsLeft} slots pa).`
          : `${statsLine} Wala pang bagong drive na naka-post ngayon.`,
        action: 'plant',
        language: lang,
      };
    }
    const statsLine = `Right now we're at ${context.totalTrashKg.toLocaleString()} kg of trash collected, ${context.totalSeedlingsPlanted.toLocaleString()} seedlings planted, ${context.totalVolunteers.toLocaleString()} volunteers, and ${context.completedDrives.toLocaleString()} completed drives.`;
    return {
      text: nextEvent
        ? `${statsLine} The next open drive is "${nextEvent.title}" in ${nextEvent.municipality} (${nextEvent.dateLabel}, ${nextEvent.spotsLeft} spot${nextEvent.spotsLeft === 1 ? '' : 's'} left).`
        : `${statsLine} No open drives are posted just yet — sign in with Google if you'd like to start one!`,
      action: 'plant',
      language: lang,
    };
  }

  // 17. Joining / RSVP / Badge (catches misspelled "makisale", "kasatnu", etc.!)
  if (
    /(rsvp|how\s+(do|can|to)\s+i?\s*join|join\s+a\s+drive|sign\s+in|register|volunteer\s+badge|paano.*sumali|mag-?rsvp|kasano.*makisali|ag-?rsvp|makisali)/.test(
      effNorm
    )
  ) {
    if (lang === 'ilo') {
      return {
        text: `Nalaka laeng${nameTag}! Ag-sign in ka babaen ti Google, mapan ka iti Upcoming Drives, ket pindutem ti RSVP — dagus a makaawat ka ti Volunteer Badge ken makastrek ka iti Group Chat ti drive!`,
        action: 'cleanup',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Madali lang${nameTag}! Mag-sign in ka gamit ang Google, pumunta sa Upcoming Drives, at i-tap ang RSVP — may Volunteer Badge ka na agad at makakasali ka sa Group Chat ng drive!`,
        action: 'cleanup',
        language: lang,
      };
    }
    return {
      text: `It's super easy${nameTag}! Sign in with Google, head to Upcoming Drives, and tap RSVP — you'll get your Volunteer Badge and access to that drive's live Group Chat right away.`,
      action: 'cleanup',
      language: lang,
    };
  }

  // 18. Living Tree (catches "agdakkel", "agsibog", "mola", "bokel")
  if (/(living\s+tree|my\s+tree|grow\s+.*tree|sprout|sapling|fruiting\s+tree|water\s+my\s+tree|diligan\s+ang\s+puno|agdakkel|agsibog)/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Adda bukodmo a Living Tree iti uneg ti My Account! Makisali ka iti drive tapno maimula ti bukel mo, ket sika ken dagiti kaduam ket mabalin a sibogan daytoy maminsan kada drive aginggana agbunga.`,
        action: 'water',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `May sarili kang Living Tree sa My Account! Sumali sa isang drive para maitanim ang seed mo, tapos pwede mo itong diligan — pati ng mga kasama mo — once per drive hanggang magbunga.`,
        action: 'water',
        language: lang,
      };
    }
    return {
      text: `You get your own Living Tree inside My Account! Join a drive to plant your seed, then you and fellow participants can water it once per drive until it blooms and bears fruit.`,
      action: 'water',
      language: lang,
    };
  }

  // 19. Community Feed & Group Chat & Delete own messages
  if (/(community\s+feed|group\s+chat|delete\s+(my\s+)?message|delete\s+(my\s+)?comment|buraren|i-delete\s+ang\s+message)/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Idiay Community tab mabalin ka nga ag-share ti istoria ken eco-tips. Idiay Group Chat ti drive, mabalin mo a buraren dagiti bukod mo a mensahe para kadagiti amin ken dagiti bukod mo a komento.`,
        action: 'recycle',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Sa Community tab pwede kang mag-share ng kwento at eco-tips. Sa Group Chat ng drive, pwede mong i-delete para sa lahat ang sarili mong message at sarili mong comment.`,
        action: 'recycle',
        language: lang,
      };
    }
    return {
      text: `You can share eco stories and tips in the Community tab, and inside any drive Group Chat you can delete your own messages for everyone and your own comments anytime.`,
      action: 'recycle',
      language: lang,
    };
  }

  // 20. Privacy & RA 10173 & Photo protection
  if (/(privacy|ra\s*10173|personal\s+data|data\s+safe|photos?\s+protected|download\s+photo|watermark|ligtas|natalged|impormasion)/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Wen, natalged! Sursuroten ti ${context.appName} ti Data Privacy Act (RA 10173) — pribado ti email ken contact mo, protektado dagiti ladawan tapno saan a nalaka a ma-download, ken iti My Account mabalin mo nga i-download ti data mo wenno buraren ti account mo.`,
        action: 'sweep',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Oo, safe ang data mo! Sumusunod tayo sa Data Privacy Act (RA 10173) — pribado ang email at contact details mo, protektado laban sa download at may watermark ang photos, at pwede mong i-export o i-delete ang account mo sa My Account.`,
        action: 'sweep',
        language: lang,
      };
    }
    return {
      text: `Yes, your data stays safe! ${context.appName} follows the Philippine Data Privacy Act (RA 10173) — emails stay private, photos are watermarked and protected against saving, and you can export or delete your account inside My Account.`,
      action: 'sweep',
      language: lang,
    };
  }

  // 21. Add / Organize / Partner
  if (/(add\s+a?\s*drive|create\s+a?\s*drive|organize\s+a?\s*drive|host\s+a?\s*drive|collaborate|sponsor|partner\s+with)/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Ag-sign in ka babaen ti Google ket pindutem ti "Add / Manage Drives" tapno mangipaskil ti drive. Dagiti barangay ken sponsors ket mabalin met nga usarenda ti "Collaborate With Us" iti baba.`,
        action: 'cleanup',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Mag-sign in ka gamit ang Google tapos i-click ang "Add / Manage Drives" para mag-post ng sariling drive. Pwede ring mag-message ang barangays at sponsors sa "Collaborate With Us" sa footer.`,
        action: 'cleanup',
        language: lang,
      };
    }
    return {
      text: `Sign in with Google and click "Add / Manage Drives" to post your own cleanup or planting drive. Barangays, schools, and sponsors can also use "Collaborate With Us" in the footer.`,
      action: 'cleanup',
      language: lang,
    };
  }

  // 22. Install / Mobile / PWA
  if (/(install\s+the\s+app|install\s+app|i-install|iyinstall|add\s+to\s+home\s+screen|download\s+the\s+app|on\s+my\s+phone|cellphone)/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Pindutem laeng ti "Install App" iti ngato wenno "Add to Home Screen" iti browser mo tapno agparang ditoy selpon mo!`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `I-tap lang ang "Install App" sa taas o "Add to Home Screen" sa browser mo para ma-install diretso sa phone mo!`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Just tap "Install App" near the top bar (or "Add to Home Screen" in your browser) to put ${context.appName} right on your phone!`,
      action: 'wave',
      language: lang,
    };
  }

  // 23. What is Ugat ng Lakbay / Why was it built
  if (/(what\s+is\s+(ugat|this\s+app)|why\s+was\s+(it|this)\s+built|about\s+(this|the)\s+app|ano\s+ang\s+(ugat|app)|bakit\s+ito\s+ginawa|ania\s+ti\s+(ugat|app)|apay\s+nga)/.test(effNorm)) {
    if (lang === 'ilo') {
      return {
        text: `Ti ${context.appName} ket maysa a komunidad ditoy Ilocos Sur para kadagiti coastal cleanup ken panagmula ti kayo ken mangrove — tapno agkaykaysa tayo ken makita ti pudno nga epekto.`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Ang ${context.appName} ay isang community app sa Ilocos Sur para sa coastal cleanup at pagtatanim ng puno at mangrove — ginawa para magkaisa tayo at makita nang live ang totoong impact.`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `${context.appName} is a community app built in Ilocos Sur for coastal cleanups and tree/mangrove planting — so teams can organize together and track real impact live.`,
      action: 'wave',
      language: lang,
    };
  }

  // 24. Help / Teach request
  if (/\b(tulong|isuro|help me)\b/.test(effNorm) && effNorm.split(' ').length <= 5) {
    if (lang === 'ilo') {
      return {
        text: `Wen ah${nameTag}! Ania ti maitulong ko kenka — drives, RSVP, Living Tree, wenno sabali?`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Sure${nameTag}! Saan kita matutulungan — drives, RSVP, Living Tree, o iba pa?`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Of course${nameTag}! What do you need help with — drives, RSVP, Living Tree, or something else?`,
      action: 'wave',
      language: lang,
    };
  }

  // 25. If a previously learned term matched directly (and wasn't mapped to an intent above), respond acknowledging what we learned!
  if (learnedMatch) {
    if (lang === 'ilo') {
      return {
        text: `Maawatak${nameTag} — ti "${learnedMatch.term}" ket "${learnedMatch.meaning}". Ibagam pay no ania ti kayat mo a saritaan!`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Gets ko${nameTag} — yung "${learnedMatch.term}" ay "${learnedMatch.meaning}". Sabihin mo pa kung ano gusto mong pag-usapan!`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Got you${nameTag} — I remember "${learnedMatch.term}" means "${learnedMatch.meaning}". Tell me more!`,
      action: 'wave',
      language: lang,
    };
  }

  // 26. Honest curiosity fallback — asks to learn unfamiliar short words/phrases!
  const cleanPhrase = trimmed.replace(/[!?.,;:]+$/g, '').trim();
  const wordCount = cleanPhrase.split(/\s+/).filter(Boolean).length;
  if (wordCount >= 1 && wordCount <= 3 && !/^[0-9\W]+$/.test(cleanPhrase)) {
    const shortLabel = cleanPhrase.slice(0, 26);
    if (lang === 'ilo') {
      return {
        text: `Pasensia${nameTag}, diak pay sigurado ti «${shortLabel}» — ania ti kayat na a sawen dayta? Ibagam kaniak tapno masursurok!`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Sorry${nameTag}, di ko pa sure yung «${shortLabel}» — anong ibig sabihin nun? Sabihin mo para matandaan ko!`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Hmm, I'm not sure I caught «${shortLabel}» yet${nameTag} — what does that mean? Teach me and I'll remember it!`,
      action: 'wave',
      language: lang,
    };
  }

  if (lang === 'ilo') {
    return {
      text: pickVariant(
        [
          `Interesante dayta${nameTag}! Ibagam pay kaniak — dumngegak.`,
          `Hmm, padasen ko a tarusan a nasayaat — ania ti kayat mo a saritaan pay?`,
        ],
        lastAssistantText,
        trimmed
      ),
      action: 'wave',
      language: lang,
    };
  }
  if (lang === 'tl') {
    return {
      text: pickVariant(
        [
          `Uy, kwento mo pa${nameTag}! Nakikinig ako.`,
          `Hmm, sabihin mo pa para mas maintindihan ko — nakikinig ako!`,
        ],
        lastAssistantText,
        trimmed
      ),
      action: 'wave',
      language: lang,
    };
  }
  return {
    text: pickVariant(
      [
        `I'm listening${nameTag} — tell me a bit more about what you mean!`,
        `Hmm, let me understand that better — what else is on your mind?`,
      ],
      lastAssistantText,
      trimmed
    ),
    action: 'wave',
    language: lang,
  };
}
