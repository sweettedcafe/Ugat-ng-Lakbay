import { MascotAction, MascotAppContext, MASCOT_NAME } from '../types/mascot';

export type MascotLanguage = 'en' | 'tl' | 'ilo';

export interface MascotHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface MascotQuickQuestion {
  id: string;
  label: string;
  prompt: string;
  action: MascotAction;
}

export const MASCOT_LANGUAGE_OPTIONS: { id: MascotLanguage; label: string; hint: string }[] = [
  { id: 'en', label: 'English', hint: 'Sample questions in English' },
  { id: 'tl', label: 'Tagalog', hint: 'Mga halimbawang tanong sa Tagalog' },
  { id: 'ilo', label: 'Ilocano', hint: 'Dagiti pagwadan a saludsod iti Ilocano' },
];

export const MASCOT_SAMPLE_QUESTIONS: Record<MascotLanguage, MascotQuickQuestion[]> = {
  en: [
    {
      id: 'en-howru',
      label: 'How are you?',
      prompt: 'How are you?',
      action: 'wave',
    },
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
    {
      id: 'tl-howru',
      label: 'Kumusta ka?',
      prompt: 'Kumusta ka?',
      action: 'wave',
    },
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
    {
      id: 'ilo-howru',
      label: 'Komusta ka?',
      prompt: 'Komusta ka?',
      action: 'wave',
    },
    {
      id: 'ilo-about',
      label: 'Ania ti Ugat ng Lakbay?',
      prompt: 'Ania ti Ugat ng Lakbay ken apay nga naaramid daytoy?',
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

export function detectMascotLanguage(text: string): MascotLanguage {
  const lower = text.toLowerCase();

  // Strong Ilocano markers
  const iloMatches = (
    lower.match(
      /\b(ania|kasano|kasatno|kaano|ayan|apay|sino|sinno|agyaman|agyamanak|naimbag|aldaw|bigat|malem|rabii|komusta|kadi|ditoy|idiay|bado|mula|agmula|danum|agsibog|basura|naurnong|dagiti|wenno|makisali|sumaruno|aktibidad|ladawan|impormasion|natalged|agdakkel|nagan|dayta|daytoy|iyinstall|ken|nga|ti|ak|kayo|tayo|wen|saan|nabannog|araramidem|mangan|nasayaat|gayyem|siak|ni)\b/g
    ) || []
  ).length;

  // Strong Tagalog / Filipino markers
  const tlMatches = (
    lower.match(
      /\b(ano|anong|paano|kailan|saan|bakit|salamat|kumusta|kamusta|magandang|umaga|hapon|gabi|damit|suot|tanim|magtanim|dilig|basura|sumali|makasali|susunod|litrato|ligtas|gumagana|ginawa|ginagawa|natin|dito|iyan|iyon|cellphone|pon|po|opo|ang|mga|nang|yung|ba|ko|mo|siya|ako|kayo|tayo|pwede|maaari|oo|hindi|sige|pagod|gutom|ayos|mabuti|ingat|paalam|balak|tara|kwento|naman|talaga|lang|na|ka|kain)\b/g
    ) || []
  ).length;

  // Tie-breakers for short common phrases
  if (/\b(komusta|kasatno|kasano ka|naimbag|agyaman|wen|saan|siak ni|araramidem)\b/.test(lower)) {
    return 'ilo';
  }
  if (/\b(kumusta|kamusta|salamat|paano|ano|anong|ayos lang|mabuti|oo|hindi|ako si|ingat)\b/.test(lower)) {
    return 'tl';
  }

  if (iloMatches >= 2 || (iloMatches >= 1 && iloMatches > tlMatches)) return 'ilo';
  if (tlMatches >= 1) return 'tl';
  return 'en';
}

export function detectSuggestedAction(text: string): MascotAction {
  const lower = text.toLowerCase();
  if (/(living tree|water\s+(my|the|a)\s+(tree|plant|seedling)|dilig|agsibog|sibog)/.test(lower)) {
    return 'water';
  }
  if (/(plant\s+(a|the|more|some)|seedling|mangrove|tanim|magtanim|reforest|agmula)/.test(lower)) {
    return 'plant';
  }
  if (/(trash|plastic|litter|pick\s+up|cleanup|clean\s*up|coastal clean|basura|pulot|naurnong|rsvp|join\s+(a|the)\s+drive)/.test(lower)) {
    return 'cleanup';
  }
  if (/(sweep|walis|broom|leaf|leaves|linis|privacy|ra\s*10173|protect|ligtas|natalged|watermark)/.test(lower)) {
    return 'sweep';
  }
  if (/(recycle|sort|segregate|compost|community\s+feed|group\s+chat|eco-tip)/.test(lower)) {
    return 'recycle';
  }
  return 'wave';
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

function extractUserName(text: string): string | null {
  const match = text.match(
    /\b(?:my name is|call me|i'm|i am|ako si|siak ni)\s+([A-Za-z][A-Za-z'-]{1,20})\b/i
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
    'also',
    'just',
    'hungry',
    'sleepy',
    'excited',
    'curious',
    'bored',
    'fine',
  ]);
  if (excluded.has(candidate.toLowerCase())) return null;
  return candidate.charAt(0).toUpperCase() + candidate.slice(1).toLowerCase();
}

function getActionDescription(action: MascotAction | undefined, lang: MascotLanguage): string {
  if (lang === 'ilo') {
    switch (action) {
      case 'plant':
        return 'agmulmula ti bassit a mula';
      case 'water':
        return 'agsibsibog kadagiti mula';
      case 'cleanup':
        return 'agpidpidot ti basura';
      case 'sweep':
        return 'agsagsagad ti natinnag a bulbulong';
      case 'recycle':
        return 'agpilpili ti mabalin a ma-recycle';
      default:
        return 'agkawaykaway ken agbantay ditoy';
    }
  }
  if (lang === 'tl') {
    switch (action) {
      case 'plant':
        return 'nagtatanim ng maliit na punla';
      case 'water':
        return 'nagdidilig ng mga halaman';
      case 'cleanup':
        return 'nagpupulot ng kalat';
      case 'sweep':
        return 'nagwawalis ng mga tuyong dahon';
      case 'recycle':
        return 'naghihiwalay ng recyclables';
      default:
        return 'kumakaway lang at nagbabantay dito';
    }
  }
  switch (action) {
    case 'plant':
      return 'planting a little seedling';
    case 'water':
      return 'watering the plants';
    case 'cleanup':
      return 'picking up litter';
    case 'sweep':
      return 'sweeping up fallen leaves';
    case 'recycle':
      return 'sorting recyclables';
    default:
      return 'looking after our little corner garden';
  }
}

export function buildVerifiedGuideAnswer(
  question: string,
  context: MascotAppContext,
  history: MascotHistoryTurn[] = []
): { text: string; action: MascotAction; language: MascotLanguage } {
  const trimmed = question.trim();
  const lower = trimmed.toLowerCase();
  const cleaned = lower.replace(/[!?.,:;]+/g, ' ').replace(/\s+/g, ' ').trim();
  const lang = detectMascotLanguage(lower);

  const lastAssistantTurn = [...history].reverse().find((m) => m.role === 'assistant');
  const lastAssistantText = lastAssistantTurn?.text ?? '';
  const lastAssistantLower = lastAssistantText.toLowerCase();

  const askedAboutDrive =
    /(planning to join a drive|balak mo bang sumali|plano mo a makisali|want to join a drive|gusto mo bang sumali|kayat mo a makisali)/.test(
      lastAssistantLower
    );
  const askedHowAreYou =
    /(how about you|how are you|ikaw,\s*kumusta|kumusta ka|sika,\s*komusta|komusta ka)/.test(
      lastAssistantLower
    );

  // Detect combined mood + intent like "I'm good, yes I want to join"
  const expressesGoodMood =
    /\b(i'm good|i am good|im good|i'm fine|i am fine|im fine|i'm great|im great|doing good|doing well|doing great|doing fine|pretty good|not bad|all good|i'm okay|im okay|i'm ok|im ok|mabuti naman|mabuti|ayos lang|ayos naman|ok lang|okay lang|okay naman|nasayaat met|nasayaat|okey met|okey lang)\b/.test(
      lower
    );
  const expressesBadMood =
    /\b(tired|exhausted|sleepy|stressed|sad|sick|unwell|not good|not well|bad day|bored|lonely|pagod|antok|stressed|malungkot|may sakit|masama ang pakiramdam|nabannog|makaturog|naliday|aguy|bored)\b/.test(
      lower
    );
  const expressesHungry =
    /\b(hungry|starving|gutom|nagutom|mabisin|eating|kumakain|mangmangan)\b/.test(lower);
  const isYes = /^(yes|yeah|yep|yup|sure|of course|definitely|absolutely|oo|opo|sige|tara|wen|wen ah|i am|i'm in|count me in|gusto ko|kayat ko|planning to|i plan to)\b/.test(
    cleaned
  );
  const mentionsYesDrive =
    isYes ||
    /\b(yes|yeah|yep|yup|sure|oo|opo|wen|tara|i want to join|gusto kong sumali|balak kong sumali|planning to join|i'd love to|count me in)\b/.test(
      cleaned
    );
  const isNoOrMaybe = /^(no|nope|nah|not yet|not really|maybe|later|next time|hindi|hindi pa|wala pa|siguro|mamaya|saan|di pay|saan pay|maybe later)\b/.test(
    cleaned
  );
  const mentionsNoDrive =
    isNoOrMaybe ||
    /\b(not yet|maybe later|next time|no thanks|hindi pa|wala pa|siguro sa susunod|di pay|saan pay|just browsing|just checking|looking around)\b/.test(
      cleaned
    );

  // 1. User directly replies to Kuya's own follow-up question!
  if (askedAboutDrive || askedHowAreYou) {
    if (expressesBadMood) {
      if (lang === 'ilo') {
        return {
          text: `Ay, aginana ka pay, gayyem — importante ti salun-at mo. No adda met ti panawen mo inton madamdama, addaak laeng ditoy!`,
          action: 'wave',
          language: lang,
        };
      }
      if (lang === 'tl') {
        return {
          text: `Uy, pahinga ka muna kung pagod ka o di maganda pakiramdam mo. Mahalaga yung health mo — nandito lang ako anytime gusto mong mag-kwento o tumingin ng drive!`,
          action: 'wave',
          language: lang,
        };
      }
      return {
        text: `Aw, take it easy today and get some rest — you deserve a break. I'm right here whenever you feel like chatting or checking on drives later!`,
        action: 'wave',
        language: lang,
      };
    }

    if (askedAboutDrive && mentionsYesDrive && !mentionsNoDrive) {
      const nextEvent = context.upcomingEvents[0];
      const prefixEn = expressesGoodMood ? `Glad you're doing good — and nice, ` : `Nice, `;
      const prefixTl = expressesGoodMood ? `Good to hear! Ang saya naman — ` : `Ang saya naman! `;
      const prefixIlo = expressesGoodMood ? `Nasayaat met a mangngeg! ` : `Nagsayaat dayta! `;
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
      const prefixEn = expressesGoodMood ? `Glad you're doing good! ` : '';
      const prefixTl = expressesGoodMood ? `Good to hear! ` : '';
      const prefixIlo = expressesGoodMood ? `Nasayaat met! ` : '';
      if (lang === 'ilo') {
        return {
          text: `${prefixIlo}Awan problema, gayyem! Alaem ti oras mo — ibagam laeng no nakasagana kan wenno adda kayat mo a saludsuden.`,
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

    if (expressesGoodMood && !/(rsvp|how|what|why|when|where|paano|ano|kailan|ania|kasano|drive|join|sumali|makisali)/.test(lower)) {
      if (lang === 'ilo') {
        return {
          text: askedAboutDrive
            ? `Nasayaat met a mangngeg! Adda kadi plano mo a makisali iti drive, wenno agkikita ka laeng ditoy?`
            : `Nasayaat met a mangngeg! Ania ti ar-aramidem ita?`,
          action: 'wave',
          language: lang,
        };
      }
      if (lang === 'tl') {
        return {
          text: askedAboutDrive
            ? `Good to hear! Balak mo bang sumali sa isang drive, o tumitingin-tingin ka lang muna?`
            : `Good to hear! Anong pinagkakaabalahan mo ngayon?`,
          action: 'wave',
          language: lang,
        };
      }
      return {
        text: askedAboutDrive
          ? `Glad to hear that! Are you thinking of joining a drive, or just checking things out for now?`
          : `Glad to hear that! What have you been up to today?`,
        action: 'wave',
        language: lang,
      };
    }
  }

  // 2. "How are you?" / Asking how Kuya Lakbay is doing
  if (
    /\b(how are you|how r u|how are u|how's it going|hows it going|how you doing|how do you do|how have you been|you good|kumusta ka|kamusta ka|komusta ka|kasano ka|kasatno ka|kumusta na|ok ka lang|okay ka lang|ayos ka lang|nasayaat ka met|nasayaat ka)\b/.test(
      cleaned
    )
  ) {
    if (lang === 'ilo') {
      return {
        text: pickVariant(
          [
            `Nasayaat met, gayyem! Sika, komusta ka? Adda plano mo a makisali iti drive?`,
            `Ayos unay ditoy! Sika, komusta ti aldaw mo ita?`,
            `Naimbag met ti kasasaad ko! Kumusta ka met, adda kayat mo a saritaan?`,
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
            `Okay na okay ako! Ikaw, kumusta ka? Balak mo bang sumali sa isang drive?`,
            `Ayos naman ako dito, salamat sa pagtanong! Kumusta ang araw mo?`,
            `Mabuti naman! Ikaw, ayos ka lang ba? Ready ka ba kung may upcoming drive?`,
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
          `I'm good, how about you? Are you planning to join a drive?`,
          `Doing really well today, thanks for asking! How are you doing?`,
          `All good on my end! How's your day going so far?`,
        ],
        lastAssistantText,
        trimmed
      ),
      action: 'wave',
      language: lang,
    };
  }

  // 3. Thanks / Appreciation
  if (/\b(thank|thanks|ty|tysm|salamat|maraming salamat|agyaman|agyamanak)\b/.test(cleaned)) {
    if (lang === 'ilo') {
      return {
        text: `Awan aniaman, gayyem! Kasapulam laeng no adda pay saludsod mo.`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Walang anuman! Anytime — sabihin mo lang kung may kailangan ka pa.`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `You're welcome! Anytime — just call me if you need anything else.`,
      action: 'wave',
      language: lang,
    };
  }

  // 4. Goodbye / Good night
  if (/\b(bye|goodbye|see you|see ya|cya|take care|good night|goodnight|gn|ingat|paalam|matutulog na|agpakadaak|agturogakon)\b/.test(cleaned)) {
    if (lang === 'ilo') {
      return {
        text: `Agannad ka, gayyem! Agkita tayo manen — agyamanak iti panagbisita!`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Ingat ka palagi! Chat na lang tayo ulit next time.`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Take care out there! Catch you next time.`,
      action: 'wave',
      language: lang,
    };
  }

  // 5. Simple greetings ("hi", "hello", "hey", "good morning", "what's up", "kumusta")
  if (
    /^(hi|hello|hey|yo|sup|what's up|whats up|good morning|good afternoon|good evening|kumusta|kamusta|komusta|naimbag nga aldaw|naimbag a bigat|naimbag a malem|naimbag a rabii|magandang umaga|magandang hapon|magandang gabi|magandang araw)(\s+(kuya|lakbay|po|there|bro|friend|pare|ate|gayyem))?$/.test(
      cleaned
    )
  ) {
    if (lang === 'ilo') {
      return {
        text: pickVariant(
          [
            `Naimbag nga aldaw! Komusta ka ita?`,
            `Hey, gayyem! Nasayaat met ditoy — komusta ti aldaw mo?`,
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
            `Hey! Kumusta ka? Okay naman araw mo?`,
            `Magandang araw! Kumusta? Anong chika today?`,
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
          `Hey there! I'm doing great — how about you?`,
          `Hi! Nice to see you — how's your day going?`,
        ],
        lastAssistantText,
        trimmed
      ),
      action: 'wave',
      language: lang,
    };
  }

  // 6. User introduces their name ("My name is Juan" / "I'm Maria" / "Ako si Carlo")
  const userName = extractUserName(trimmed);
  if (userName) {
    if (lang === 'ilo') {
      return {
        text: `Naimbag a panagkitkita, ${userName}! Siak ni ${MASCOT_NAME}. Komusta ka ita?`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Nice to meet you, ${userName}! Ako si ${MASCOT_NAME}. Kumusta ka ngayon?`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Nice to meet you, ${userName}! I'm ${MASCOT_NAME} — how's your day going?`,
      action: 'wave',
      language: lang,
    };
  }

  // 7. User shares their mood or feeling directly ("I'm tired", "I'm hungry", "I'm good")
  if (expressesHungry) {
    if (lang === 'ilo') {
      return {
        text: `Mangan ka pay, gayyem! Naimbag no adda empanada wenno bagnet dita — agsidda ka a nasayaat!`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Kain ka muna! Masarap sana kung may Ilocos empanada ngayon — wag magpapalipas ha!`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Go grab something good to eat! Can't go wrong with a warm meal — I'll be right here when you're back.`,
      action: 'wave',
      language: lang,
    };
  }

  if (expressesBadMood) {
    if (lang === 'ilo') {
      return {
        text: `Ay, pasensia no kasta ti mariknam ita. Aginana ka pay ken uminum ka ti danum — addaak laeng no kayat mo ti kasarita.`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Aww, sorry to hear that. Pahinga ka muna at uminom ng tubig — nandito lang ako kung gusto mong mag-chat.`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Aww, sorry to hear that. Take it easy and grab a glass of water — I'm here if you feel like talking.`,
      action: 'wave',
      language: lang,
    };
  }

  if (
    expressesGoodMood &&
    cleaned.split(' ').length <= 7 &&
    !/(join|drive|rsvp|app|tree|how to)/.test(cleaned)
  ) {
    if (lang === 'ilo') {
      return {
        text: `Nasayaat met a mangngeg! Adda plano mo ita nga aldaw?`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Good to hear! May plano ka ba ngayong araw?`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Glad to hear you're doing well! Any fun plans today?`,
      action: 'wave',
      language: lang,
    };
  }

  // 8. "What are you doing?" / "Are you busy?"
  if (/(what are you doing|what r u doing|what u doing|whatcha doing|are you busy|anong ginagawa mo|ano ginagawa mo|busy ka ba|ania ti araramidem)/.test(cleaned)) {
    const desc = getActionDescription(undefined, lang);
    if (lang === 'ilo') {
      return {
        text: `Awan unay, ${desc} ditoy igid ti screen mo! Sika, ania ti ar-aramidem ita?`,
        action: 'water',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Ito lang, ${desc} dito sa gilid ng screen mo! Ikaw, anong ginagawa mo?`,
        action: 'water',
        language: lang,
      };
    }
    return {
      text: `Just ${desc} over here on the corner of your screen! Not too busy — what about you?`,
      action: 'water',
      language: lang,
    };
  }

  // 9. "Where are you?" / "Where are you from?"
  if (/(where are you|where r u|where do you live|where are you from|taga saan ka|saan ka|taga ano ka|ayan mo|taga adino ka)/.test(cleaned)) {
    if (lang === 'ilo') {
      return {
        text: `Ditoy Ilocos Sur, agbantay kadagiti baybay ken ditoy screen mo! Sika, taga-ano ka?`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Dito sa Ilocos Sur — at sa lower-right corner ng screen mo! Ikaw, taga-saan ka?`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Right here in Ilocos Sur — and hanging out in the corner of your screen! Where are you chatting from?`,
      action: 'wave',
      language: lang,
    };
  }

  // 10. "Are you real / a robot / AI?"
  if (/(are you real|are you a robot|are you ai|are you human|are you a bot|bot ka ba|robot ka ba|totoo ka ba|tao ka ba|robot ka kadi|tao ka kadi)/.test(cleaned)) {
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

  // 11. Casual laughs & short acknowledgments
  if (/^(haha|hahaha|hehe|heh|lol|lmao|nice|cool|awesome|wow|great|good|ok|okay|alright|got it|galing|angas|astig|nagsayaat|sige|ge|cge)(\s+(thanks|ty|po|bro|mate))?$/.test(cleaned)) {
    if (lang === 'ilo') {
      return {
        text: `Wen ah! Ibagam laeng no adda pay kayat mo a saritaan.`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Sige! Sabihin mo lang kung may iba ka pang tanong o kwento.`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Haha, glad we're vibing! Let me know if there's anything on your mind.`,
      action: 'wave',
      language: lang,
    };
  }

  // 12. Weather / heat / rain chat
  if (/(weather|hot today|so hot|raining|rainy|sunny|typhoon|bagyo|mainit|umuulan|panahon|napudot|agtudtudo)/.test(cleaned)) {
    if (lang === 'ilo') {
      return {
        text: `Napudot wenno agtudtudo ditoy Ilocos Sur — uminum ka ti danum ken agannad ka iti dalan!`,
        action: 'water',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Grabe talaga panahon minsan sa Ilocos Sur — stay hydrated at mag-ingat ka sa labas!`,
        action: 'water',
        language: lang,
      };
    }
    return {
      text: `Ilocos Sur weather sure keeps us on our toes! Stay hydrated and keep safe out there.`,
      action: 'water',
      language: lang,
    };
  }

  // 13. Who are you / Name ONLY (concise!)
  if (/(what's your name|whats your name|your name|who are you|sino ka|sinno ka|ania ti nagan mo|anong pangalan mo|ano pangalan mo)/.test(cleaned)) {
    if (lang === 'ilo') {
      return {
        text: `Siak ni ${MASCOT_NAME}, ti gayyem ken mascot ti ${context.appName}! Ania met ti nagan mo?`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Ako si ${MASCOT_NAME}, ang mascot at tropa mo dito sa ${context.appName}! Ikaw, ano pangalan mo?`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `I'm ${MASCOT_NAME}, the mascot and friendly guide of ${context.appName}! What's your name?`,
      action: 'wave',
      language: lang,
    };
  }

  // 14. Outfit / Clothes specifically
  if (/(outfit|clothes|attire|barong|katutubo|wearing|costume|bado|damit|suot)/.test(cleaned)) {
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

  // 15. Upcoming drives & live impact stats (ONLY when genuinely asking about them!)
  if (
    /(upcoming|next\s+drive|next\s+event|schedule|stats|live\s+impact|trash\s+collected|seedlings\s+planted|how\s+many\s+(volunteers|drives|seedlings|kg)|open\s+drives|kailan\s+ang|kaano\s+ti|sumaruno\s+nga|susunod\s+na|mano\s+ti\s+basura|ilan\s+na)/.test(
      cleaned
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

  // 16. Joining / RSVP / Badge
  if (
    /(rsvp|how\s+(do|can|to)\s+i?\s*join|join\s+a\s+drive|sign\s+in|register|volunteer\s+badge|paano\s+(ako\s+)?(maka)?sumali|mag-?rsvp|kasano\s+ak\s+a\s+makisali|ag-?rsvp)/.test(
      cleaned
    )
  ) {
    if (lang === 'ilo') {
      return {
        text: `Nalaka laeng! Ag-sign in ka babaen ti Google, mapan ka iti Upcoming Drives, ket pindutem ti RSVP — dagus a makaawat ka ti Volunteer Badge ken makastrek ka iti Group Chat ti drive!`,
        action: 'cleanup',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Madali lang! Mag-sign in ka gamit ang Google, pumunta sa Upcoming Drives, at i-tap ang RSVP — may Volunteer Badge ka na agad at makakasali ka sa Group Chat ng drive!`,
        action: 'cleanup',
        language: lang,
      };
    }
    return {
      text: `It's super easy! Sign in with Google, head to Upcoming Drives, and tap RSVP — you'll get your Volunteer Badge and access to that drive's live Group Chat right away.`,
      action: 'cleanup',
      language: lang,
    };
  }

  // 17. Living Tree
  if (/(living\s+tree|my\s+tree|grow\s+.*tree|sprout|sapling|fruiting\s+tree|water\s+my\s+tree|diligan\s+ang\s+puno|agdakkel.*tree)/.test(cleaned)) {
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

  // 18. Community Feed & Group Chat & Delete own messages
  if (/(community\s+feed|group\s+chat|delete\s+(my\s+)?message|delete\s+(my\s+)?comment|buraren|i-delete\s+ang\s+message)/.test(cleaned)) {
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

  // 19. Privacy & RA 10173 & Photo protection
  if (/(privacy|ra\s*10173|personal\s+data|data\s+safe|photos?\s+protected|download\s+photo|watermark|ligtas\s+ba|natalged\s+kadi|impormasion\s+ko)/.test(cleaned)) {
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

  // 20. Add / Organize / Partner
  if (/(add\s+a?\s*drive|create\s+a?\s*drive|organize\s+a?\s*drive|host\s+a?\s*drive|collaborate|sponsor|partner\s+with)/.test(cleaned)) {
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

  // 21. Install / Mobile / PWA
  if (/(install\s+the\s+app|install\s+app|add\s+to\s+home\s+screen|mai-?install|iyinstall|download\s+the\s+app|on\s+my\s+phone|sa\s+cellphone|iti\s+selpon)/.test(cleaned)) {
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

  // 22. What is Ugat ng Lakbay / Why was it built
  if (/(what\s+is\s+(ugat|this\s+app)|why\s+was\s+(it|this)\s+built|about\s+(this|the)\s+app|ano\s+ang\s+(ugat|app)|bakit\s+ito\s+ginawa|ania\s+ti\s+(ugat|app)|apay\s+nga\s+naaramid)/.test(cleaned)) {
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

  // 23. Honest, concise conversational fallback (never dumps an unprompted app brochure!)
  if (lang === 'ilo') {
    return {
      text: pickVariant(
        [
          `Interesante dayta! Ibagam pay kaniak — dumngegak.`,
          `Hmm, saan ko a sigurado ti eksakto a sungbat idiay, ngem mabalin ta a saritaan!`,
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
          `Uy, kwento mo pa! Nakikinig ako.`,
          `Hmm, di ako totally sure diyan, pero sabihin mo lang kung ano pa nasa isip mo!`,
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
        `I'm listening — tell me a bit more about that!`,
        `Hmm, I'm not completely sure about that one, honestly. What else is on your mind?`,
      ],
      lastAssistantText,
      trimmed
    ),
    action: 'wave',
    language: lang,
  };
}
