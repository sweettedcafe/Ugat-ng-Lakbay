import { MascotAction, MascotAppContext, MASCOT_NAME } from '../types/mascot';

export type MascotLanguage = 'en' | 'tl' | 'ilo';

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
      id: 'en-community',
      label: 'Community & chat',
      prompt: 'How do the Community Feed and Group Chats work?',
      action: 'recycle',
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
    {
      id: 'tl-install',
      label: 'Paano i-install sa phone?',
      prompt: 'Paano ko mai-install ang app na ito sa cellphone?',
      action: 'wave',
    },
  ],
  ilo: [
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
    {
      id: 'ilo-outfit',
      label: 'Sino ka ken bado mo?',
      prompt: 'Sino ka ken ania dayta bado mo?',
      action: 'wave',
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
      /\b(ania|kasano|kaano|ayan|apay|sino|sinno|agyaman|agyamanak|naimbag|aldaw|bigat|malem|rabii|komusta|kadi|ditoy|idiay|bado|mula|agmula|danum|agsibog|basura|naurnong|dagiti|wenno|makisali|sumaruno|aktibidad|ladawan|impormasion|natalged|agdakkel|nagan|dayta|daytoy|iyinstall|ken|nga|ti|ak|kayo|tayo)\b/g
    ) || []
  ).length;

  // Strong Tagalog / Filipino markers
  const tlMatches = (
    lower.match(
      /\b(ano|paano|kailan|saan|bakit|salamat|kumusta|kamusta|magandang|umaga|hapon|gabi|damit|suot|tanim|magtanim|dilig|basura|sumali|makasali|susunod|litrato|ligtas|gumagana|ginawa|natin|dito|iyan|iyon|cellphone|pon|po|opo|ang|mga|nang|yung|ba|ko|mo|siya|ako|kayo|tayo|pwede|maaari)\b/g
    ) || []
  ).length;

  if (iloMatches >= 2 || (iloMatches >= 1 && iloMatches > tlMatches)) return 'ilo';
  if (tlMatches >= 1) return 'tl';
  return 'en';
}

export function detectSuggestedAction(text: string): MascotAction {
  const lower = text.toLowerCase();
  if (/(water|dilig|siram|sibog|agsibog|danum|living tree|sapling|sprout|hydrate|agdakkel)/.test(lower)) {
    return 'water';
  }
  if (/(plant|seedling|mangrove|tree|tanim|magtanim|reforest|mula|agmula|kayo)/.test(lower)) {
    return 'plant';
  }
  if (/(trash|plastic|litter|pick|cleanup|clean up|basura|beach|coast|pulot|urnong|naurnong|makisali|sumali)/.test(lower)) {
    return 'cleanup';
  }
  if (/(sweep|walis|broom|leaf|leaves|linis|privacy|delete|protect|ligtas|natalged|data|ladawan|litrato)/.test(lower)) {
    return 'sweep';
  }
  if (/(recycle|sort|segregate|waste|plastic bottle|compost|community|feed|eco-tip|chat|komento|comment)/.test(lower)) {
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

export function buildVerifiedGuideAnswer(
  question: string,
  context: MascotAppContext
): { text: string; action: MascotAction; language: MascotLanguage } {
  const lower = question.toLowerCase().trim();
  const lang = detectMascotLanguage(lower);

  // Small talk: Thanks
  if (/(thank|thanks|ty|salamat|agyaman|agyamanak)/.test(lower)) {
    if (lang === 'ilo') {
      return {
        text: `Awan aniaman! Naragsakak a makatulong kenka. No adda pay saludsod mo maipanggep iti ${context.appName}, ibagam laeng!`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Walang anuman! Masaya akong nakatulong. Kung may iba ka pang tanong tungkol sa ${context.appName}, mag-message ka lang anytime!`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `You're very welcome! I'm always glad to help a fellow steward of Ilocos Sur. Just tap me anytime you have another question!`,
      action: 'wave',
      language: lang,
    };
  }

  // Small talk: How are you / Greetings
  if (/^(hi|hello|hey|yo|kumusta|kamusta|komusta|naimbag|magandang|good morning|good afternoon|good evening)\b/.test(lower)) {
    if (lang === 'ilo') {
      return {
        text: `Naimbag nga aldaw! Nasayaat met ti kasasaad ko ditoy, agsagsagana a tumulong iti aglawlaw. Ania ti kayat mo a maammuan maipanggep iti ${context.appName}?`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Magandang araw! Okay na okay ako dito, laging handa para sa kalikasan ng Ilocos Sur. Ano ang gusto mong malaman tungkol sa ${context.appName}?`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `Naimbag nga aldaw! I'm doing great — just keeping busy caring for our coasts and seedlings here in Ilocos Sur. What can I help you explore today?`,
      action: 'wave',
      language: lang,
    };
  }

  // Who are you / Outfit / Name
  if (/(outfit|clothes|attire|barong|katutubo|wear|costume|who are you|your name|nagan|sino ka|sinno ka|bado|damit|suot|pangalan)/.test(lower)) {
    const worn = getOutfitName(context.outfit, lang);
    if (lang === 'ilo') {
      return {
        text: `Siak ni ${MASCOT_NAME}, ti gayyem ken mascot ti ${context.appName}! Agdama nga agsusuotak ti ${worn}. Mabalin mo a suktan ti bado ko dita ngato — Barong Tagalog, Katutubo, wenno Eco-Volunteer — ken pindutem dagiti actions tapno makitam ak nga agmula, agsibog, agsagad, wenno agpidot ti basura!`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Ako si ${MASCOT_NAME}, ang friendly mascot ng ${context.appName}! Nakasuot ako ngayon ng ${worn}. Pwede mong palitan ang damit ko sa taas — Barong Tagalog, Katutubo ng Ilocos Sur, o Eco-Volunteer — at pindutin ang mga action buttons para makita akong magtanim, magdilig, magwalis, at magpulot ng basura!`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `I'm ${MASCOT_NAME}, the mascot and friendly eco-guide of ${context.appName}! Right now I'm wearing my ${worn}. You can switch my outfit right above this chat between Barong Tagalog, Ilocos Sur Katutubo heritage attire, and Eco-Volunteer gear — and tap any action button to watch me plant, water, sweep, pick litter, or recycle!`,
      action: 'wave',
      language: lang,
    };
  }

  // Upcoming drives & live impact stats
  if (/(next|upcoming|schedule|drive|event|stats|impact|trash|seedling|volunteer|kailan|kaano|sumaruno|aktibidad|susunod|mano|naurnong|ilan|basura)/.test(lower)) {
    const nextEvent = context.upcomingEvents[0];
    if (lang === 'ilo') {
      const statsLine = `Iti agdama, adda ${context.totalTrashKg.toLocaleString()} kg a basura a naurnong, ${context.totalSeedlingsPlanted.toLocaleString()} a mula a naimula, ${context.totalVolunteers.toLocaleString()} a nag-sign up a boluntario, ken ${context.completedDrives.toLocaleString()} a nalpas a drive.`;
      if (nextEvent) {
        return {
          text: `${statsLine} Ti sumaruno a lukat nga aktibidad ket "${nextEvent.title}" idiay ${nextEvent.municipality} (${nextEvent.dateLabel}, ${nextEvent.spotsLeft} pay a nabati a slot). Pindutem ti Upcoming Drives tapno ag-RSVP!`,
          action: 'plant',
          language: lang,
        };
      }
      return {
        text: `${statsLine} Awan pay ti baro a nakapaskil nga upcoming drive ita — mabalin ka nga ag-sign in babaen ti Google ket mangrugi ti baro a drive iti barangay yo!`,
        action: 'plant',
        language: lang,
      };
    }
    if (lang === 'tl') {
      const statsLine = `Sa ngayon, naitala na natin ang ${context.totalTrashKg.toLocaleString()} kg na basurang nakolekta, ${context.totalSeedlingsPlanted.toLocaleString()} na punlang naitanim, ${context.totalVolunteers.toLocaleString()} na volunteer sign-ups, at ${context.completedDrives.toLocaleString()} na natapos na drives.`;
      if (nextEvent) {
        return {
          text: `${statsLine} Ang susunod na bukas na drive ay "${nextEvent.title}" sa ${nextEvent.municipality} (${nextEvent.dateLabel}, ${nextEvent.spotsLeft} slot na lang ang natitira). Buksan ang Upcoming Drives para mag-RSVP!`,
          action: 'plant',
          language: lang,
        };
      }
      return {
        text: `${statsLine} Wala pang bagong naka-post na upcoming drive ngayon — pwede kang mag-sign in gamit ang Google at mag-create ng sarili mong drive sa barangay mo!`,
        action: 'plant',
        language: lang,
      };
    }
    const statsLine = `Right now, our live tracker shows ${context.totalTrashKg.toLocaleString()} kg of trash collected, ${context.totalSeedlingsPlanted.toLocaleString()} seedlings planted, ${context.totalVolunteers.toLocaleString()} volunteer sign-ups, and ${context.completedDrives.toLocaleString()} completed drives.`;
    if (nextEvent) {
      return {
        text: `${statsLine} The next open drive is "${nextEvent.title}" in ${nextEvent.municipality} (${nextEvent.dateLabel}, ${nextEvent.spotsLeft} spot${nextEvent.spotsLeft === 1 ? '' : 's'} left). Tap Upcoming Drives to reserve your spot!`,
        action: 'plant',
        language: lang,
      };
    }
    return {
      text: `${statsLine} There are no open upcoming drives posted just yet — sign in with Google and tap "Add / Manage Drives" to kick one off in your barangay!`,
      action: 'plant',
      language: lang,
    };
  }

  // Joining / RSVP / Badge
  if (/(rsvp|join|badge|sign in|login|register|google|sumali|makasali|makisali|ag-rsvp|mag-rsvp|paano sumali|kasano)/.test(lower) && !/(tree|living tree|install|phone|cellphone|pon|iyinstall)/.test(lower)) {
    if (lang === 'ilo') {
      return {
        text: `Nalaka laeng ti makisali! Pindutem ti Sign In babaen ti Google, mapan ka iti Upcoming Drives, ket pindutem ti RSVP. Kalpasan a mangted ka ti pammalubos iti privacy notice, dagus a makaawat ka ti Volunteer Badge ken makastrek ka iti Group Chat ti drive!`,
        action: 'cleanup',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Madali lang sumali! Pindutin ang Sign In gamit ang Google, pumunta sa Upcoming Drives, at i-tap ang RSVP. Pagkatapos mong i-confirm ang privacy notice, may instant Volunteer Badge ka na at mabubuksan mo ang Group Chat ng drive!`,
        action: 'cleanup',
        language: lang,
      };
    }
    return {
      text: `It's super easy to join! Sign in with Google, scroll to Upcoming Drives, and tap RSVP. After confirming the quick privacy notice, you'll unlock your Volunteer Badge and jump straight into that drive's real-time Group Chat!`,
      action: 'cleanup',
      language: lang,
    };
  }

  // Living Tree
  if (/(living tree|water|profile|grow|fruit|bloom|dilig|sibog|agsibog|agdakkel|puno|mula)/.test(lower)) {
    if (lang === 'ilo') {
      return {
        text: `Tunggal boluntario ket adda bukodna a Living Tree iti uneg ti My Account! Makisali ka iti drive tapno maimula ti bukel mo, ket sika ken dagiti kaduam iti drive ket mabalin a sibogan daytoy maminsan kada drive — dumakkel daytoy manipud Seed, Sprout, Sapling, Tree, Bloom, aginggana agbunga!`,
        action: 'water',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `May sariling Living Tree ang bawat volunteer sa loob ng My Account at sa public volunteer profile! Sumali sa isang drive para maitanim ang buto mo, tapos pwede mo itong diligan — pati ng mga kasama mo sa drive — once per drive para lumaki mula Seed, Sprout, Sapling, Tree, Bloom, hanggang maging Fruiting Tree!`,
        action: 'water',
        language: lang,
      };
    }
    return {
      text: `Every volunteer gets their own Living Tree inside My Account (and on their public volunteer profile)! Join a drive to plant your seed, then you and fellow participants can water it once per drive to watch it grow from Seed to Sprout, Sapling, Tree, Bloom, and Fruiting Tree!`,
      action: 'water',
      language: lang,
    };
  }

  // Community Feed & Group Chat & Delete own messages
  if (/(community|post|comment|chat|message|delete|photo|group chat|komento|mensahe|bura|ikkat|ladawan|litrato)/.test(lower) && !/(privacy|safe|secure|ligtas|natalged|ra 10173)/.test(lower)) {
    if (lang === 'ilo') {
      return {
        text: `Idiay Community tab, mabalin mo nga ibinglay dagiti istoria ti panaglinis, eco-tips, ken ladawan. Idiay Group Chat ti drive, mabalin kayo nga agsasarita a dagus — ken mabalin mo a buraren dagiti bukod mo a mensahe para kadagiti amin ken dagiti bukod mo a komento no kayat mo.`,
        action: 'recycle',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Sa Community tab, pwede kang mag-share ng kwento ng cleanup, eco-tips, at mga litrato (chine-check para manatiling tungkol sa kalikasan). Sa Group Chat ng bawat drive, pwede kayong mag-coordinate nang real-time — at pwede mong i-delete para sa lahat ang sarili mong message at sarili mong comment anytime.`,
        action: 'recycle',
        language: lang,
      };
    }
    return {
      text: `In the Community tab, you can share cleanup stories, eco-tips, and photos (auto-checked to keep posts nature-focused). Inside drive Group Chats, teams coordinate in real time — and you can delete only your own messages for everyone and your own comments whenever you need to.`,
      action: 'recycle',
      language: lang,
    };
  }

  // Privacy & RA 10173 & Photo protection
  if (/(privacy|ra 10173|data|safe|secure|download|account|watermark|ligtas|natalged|impormasion|personal|protekt)/.test(lower)) {
    if (lang === 'ilo') {
      return {
        text: `Wen, natalged! Sursuroten ti ${context.appName} ti Data Privacy Act (RA 10173). Pribado latta ti email ken contact details mo, protektado dagiti ladawan tapno saan a nalaka a ma-download ken adda watermark, ken iti uneg ti My Account mabalin mo a basaen ti Privacy Policy, i-download ti data mo, wenno buraren ti account mo.`,
        action: 'sweep',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Oo, ligtas ang data mo! Sumusunod ang ${context.appName} sa Data Privacy Act ng Pilipinas (RA 10173). Pribado ang email at contact details mo, may proteksyon laban sa right-click/drag/long-press save at watermark ang mga litrato, at sa My Account pwede mong basahin ang Privacy Policy, i-download ang data mo (JSON), o i-delete ang account mo.`,
        action: 'sweep',
        language: lang,
      };
    }
    return {
      text: `Yes, your privacy comes first! ${context.appName} follows the Philippine Data Privacy Act (RA 10173). Emails and RSVP contact details stay private, community and chat photos deter right-click/drag/long-press saving with watermarks, and inside My Account you can view the Privacy Policy, download your data (JSON), or delete your account.`,
      action: 'sweep',
      language: lang,
    };
  }

  // Add / Organize / Partner
  if (/(add|create|organize|host|sponsor|partner|barangay|mag-organize|magdagdag|mangrugi)/.test(lower)) {
    if (lang === 'ilo') {
      return {
        text: `Asinoman a naka-sign in babaen ti Google ket mabalin a mangpindut ti "Add / Manage Drives" tapno mangipaskil ti cleanup wenno planting drive ken aglista ti pudno a timbang ti basura ken bilang ti mula. Dagiti barangay, eskuelaan, ken sponsors ket mabalin met nga usarenda ti "Collaborate With Us" iti baba ti page.`,
        action: 'cleanup',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Kahit sino na naka-sign in gamit ang Google ay pwedeng mag-click ng "Add / Manage Drives" para mag-post ng cleanup o planting drive at mag-log ng totoong timbang ng basura at bilang ng naitanim. Ang mga barangay, paaralan, at sponsors ay pwede ring gumamit ng "Collaborate With Us" sa footer.`,
        action: 'cleanup',
        language: lang,
      };
    }
    return {
      text: `Anyone signed in with Google can click "Add / Manage Drives" to post a cleanup or planting drive and later log verified trash weight and seedling counts. Barangays, schools, and sponsors can also reach out via "Collaborate With Us" in the footer.`,
      action: 'cleanup',
      language: lang,
    };
  }

  // Install / Mobile / PWA
  if (/(install|mobile|offline|pwa|phone|android|cellphone|pon|iyinstall|i-install)/.test(lower)) {
    if (lang === 'ilo') {
      return {
        text: `Mabalin mo nga i-install ti ${context.appName} direkta iti selpon mo! Pindutem laeng ti "Install App" iti ngato (wenno "Add to Home Screen" iti browser mo) tapno nalaka mo a malukatan dagiti drives ken badge mo.`,
        action: 'wave',
        language: lang,
      };
    }
    if (lang === 'tl') {
      return {
        text: `Pwede mong i-install ang ${context.appName} diretso sa cellphone mo! I-tap lang ang "Install App" button sa taas (o gamitin ang "Add to Home Screen" sa browser mo) para mabilis mong makita ang mga drives at Volunteer Badge mo.`,
        action: 'wave',
        language: lang,
      };
    }
    return {
      text: `You can install ${context.appName} right onto your phone! Tap the "Install App" button near the top bar (or use your browser's "Add to Home Screen") so drives and your Volunteer Badge are always one tap away.`,
      action: 'wave',
      language: lang,
    };
  }

  // What is Ugat ng Lakbay / General overview
  if (lang === 'ilo') {
    return {
      text: `Naimbag nga aldaw! Ti ${context.appName} ket maysa a komunidad a mangsaluad kadagiti baybay ken kabanbantayan ditoy Ilocos Sur babaen ti coastal cleanup ken panagmula ti kayo ken mangrove. Mabalin mo a saludsuden kaniak ti maipanggep ti panag-RSVP, live impact stats, Living Tree, Community Feed, Group Chat, wenno privacy ti data mo!`,
      action: 'wave',
      language: lang,
    };
  }
  if (lang === 'tl') {
    return {
      text: `Magandang araw! Ang ${context.appName} ay isang community app para sa coastal cleanup at pagtatanim ng puno at mangrove sa Ilocos Sur — ginawa para magkaisa ang mga volunteer at makita nang live ang totoong impact. Pwede kang magtanong sa akin tungkol sa pagsali sa drive, Living Tree, Community Feed, Group Chat, o privacy ng data mo!`,
      action: 'wave',
      language: lang,
    };
  }
  return {
    text: `Naimbag nga aldaw! I'm ${MASCOT_NAME}, your friendly guide for ${context.appName} — built to bring Ilocos Sur communities together for coastal cleanups and tree/mangrove planting with live, verified impact. Feel free to ask me anything in English, Tagalog, or Ilocano!`,
    action: 'wave',
    language: lang,
  };
}
