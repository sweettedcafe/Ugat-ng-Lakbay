import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import partnerHeroCoast from '../assets/images/partner_hero_coast_1797963286781.jpg';
import partnerFieldWeighIn from '../assets/images/partner_field_weighin_1797963289506.jpg';
import partnerBeforeAfterDocs from '../assets/images/partner_before_after_docs_1797963289726.jpg';
import partnerCommunityPlanting from '../assets/images/partner_community_planting_1797963291787.jpg';
import partnerSatelliteCoast from '../assets/images/partner_satellite_coast_1798188999363.jpg';
import { ILOCOS_SUR_PRIORITY_AREAS } from '../data/priorityAreas';
import { ILOCOS_SUR_LGUS, isCoverageRestricted, isMunicipalityActive } from './coverage';
import { DriveEvent, ImpactMetrics, SiteSettings } from '../types/advocacy';

export interface PartnerDeckPdfInput {
  settings: SiteSettings;
  metrics: ImpactMetrics;
  events: DriveEvent[];
  availableGroups: string[];
  communityPostsCount: number;
  activeMunicipalities?: string[];
  coverageLabel?: string;
  coverageLocationLine?: string;
  liveBaseUrl?: string;
}

const DEFAULT_LIVE_URL = 'https://ugat-ng-lakbay-drab.vercel.app';

// Widescreen 16:9 landscape sheet in mm
const PAGE_W = 297;
const PAGE_H = 167;
const MARGIN = 16;

const COLORS = {
  deep: [18, 46, 34] as [number, number, number],
  forest: [27, 67, 50] as [number, number, number],
  teal: [15, 118, 110] as [number, number, number],
  sage: [216, 243, 220] as [number, number, number],
  mint: [236, 253, 243] as [number, number, number],
  bg: [248, 250, 252] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  slate900: [15, 23, 42] as [number, number, number],
  slate600: [71, 85, 105] as [number, number, number],
  slate400: [148, 163, 184] as [number, number, number],
  border: [226, 232, 240] as [number, number, number],
};

function sanitizeSlug(label: string): string {
  return (
    label
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'Ilocos-Sur'
  );
}

async function loadImageAsJpeg(src: string, maxWidth = 1280): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#122E22';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawFooter(
  doc: jsPDF,
  appName: string,
  contactEmail: string,
  slideNum: number,
  totalSlides: number,
  dark = false
) {
  const textColor = dark ? COLORS.sage : COLORS.slate400;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...textColor);
  doc.text(`${appName}  ·  Partner Pitch Deck  ·  ${contactEmail}`, MARGIN, PAGE_H - 7);
  doc.text(`Slide ${slideNum} of ${totalSlides}`, PAGE_W - MARGIN, PAGE_H - 7, {
    align: 'right',
  });
}

function drawSlideHeader(doc: jsPDF, eyebrow: string, title: string, subtitle?: string) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.teal);
  doc.text(eyebrow, MARGIN, 18);

  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(...COLORS.forest);
  const titleLines = doc.splitTextToSize(title, PAGE_W - MARGIN * 2);
  doc.text(titleLines, MARGIN, 29);

  if (subtitle) {
    const afterTitleY = 29 + (titleLines.length - 1) * 10 + 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.slate600);
    const subLines = doc.splitTextToSize(subtitle, PAGE_W - MARGIN * 2);
    doc.text(subLines, MARGIN, afterTitleY);
    return afterTitleY + subLines.length * 4.8 + 5;
  }

  return 29 + (titleLines.length - 1) * 10 + 8;
}

export function getPartnerDeckFilename(coverageLabel = 'Ilocos Sur'): string {
  return `Ugat-ng-Lakbay-Partner-Deck-${sanitizeSlug(coverageLabel)}.pdf`;
}

export async function generatePartnerDeckPdfBlob(input: PartnerDeckPdfInput): Promise<{
  blob: Blob;
  filename: string;
}> {
  const {
    settings,
    metrics,
    events,
    availableGroups,
    communityPostsCount,
    activeMunicipalities = [],
    coverageLabel = 'Ilocos Sur',
    coverageLocationLine = 'Ilocos Sur, Philippines',
    liveBaseUrl = DEFAULT_LIVE_URL,
  } = input;

  const totalSlides = 9;
  const restricted = isCoverageRestricted(activeMunicipalities);
  const deckUrl = `${liveBaseUrl.replace(/\/+$/, '')}/partners`;
  const activePriorityAreas = ILOCOS_SUR_PRIORITY_AREAS.filter((area) =>
    isMunicipalityActive(area.municipality, activeMunicipalities)
  );
  const santaMariaCount = ILOCOS_SUR_PRIORITY_AREAS.filter(
    (area) => area.municipality === 'Santa Maria'
  ).length;
  const upcomingCount = events.filter((e) => !e.isCompleted).length;
  const completedCount = events.filter((e) => e.isCompleted).length;

  const [heroImg, weighImg, docsImg, satImg, plantingImg, qrDataUrl] = await Promise.all([
    loadImageAsJpeg(partnerHeroCoast),
    loadImageAsJpeg(partnerFieldWeighIn),
    loadImageAsJpeg(partnerBeforeAfterDocs),
    loadImageAsJpeg(partnerSatelliteCoast),
    loadImageAsJpeg(partnerCommunityPlanting),
    QRCode.toDataURL(liveBaseUrl, {
      width: 420,
      margin: 1,
      color: { dark: '#122E22', light: '#FFFFFF' },
    }).catch(() => null),
  ]);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [PAGE_W, PAGE_H],
    compress: true,
  });

  doc.setProperties({
    title: `${settings.appName} — Partner Pitch Deck (${coverageLabel})`,
    subject: 'Free Environmental Drive & Documentation Platform Partnership Proposal',
    creator: settings.appName,
  });

  /* ================= SLIDE 1: Cover ================= */
  doc.setFillColor(...COLORS.deep);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
  if (heroImg) {
    doc.addImage(heroImg, 'JPEG', 0, 0, PAGE_W, PAGE_H, undefined, 'FAST');
    // Dark tint strip on left side for crisp legibility
    doc.setGState(doc.GState({ opacity: 0.72 }));
    doc.setFillColor(...COLORS.deep);
    doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
    doc.setGState(doc.GState({ opacity: 1 }));
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.sage);
  doc.text(
    `PARTNERSHIP PROPOSAL   ·   ${coverageLocationLine.toUpperCase()}   ·   100% FREE PLATFORM`,
    MARGIN + 2,
    46
  );

  doc.setFont('times', 'bold');
  doc.setFontSize(40);
  doc.setTextColor(...COLORS.white);
  const coverTitle = doc.splitTextToSize(
    'One free home for every cleanup, planting, and report.',
    185
  );
  doc.text(coverTitle, MARGIN + 2, 64);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.mint);
  const coverSub = doc.splitTextToSize(
    `${settings.appName} helps barangay councils, SK youth groups, schools, NGOs, and sponsors scout priority sites via free satellite views, organize drives locally or province-wide, track impact by group, and archive photo proof—at zero cost.`,
    178
  );
  doc.text(coverSub, MARGIN + 2, 106);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.sage);
  doc.text(
    `PHP 0 Free Forever   ·   Free satellite scouting   ·   ${
      restricted ? `Focused on ${coverageLabel}` : `All ${ILOCOS_SUR_LGUS.length} Ilocos Sur LGUs`
    }`,
    MARGIN + 2,
    136
  );

  // QR card on right
  if (qrDataUrl) {
    doc.setFillColor(...COLORS.white);
    doc.roundedRect(PAGE_W - 68, 86, 48, 56, 4, 4, 'F');
    doc.addImage(qrDataUrl, 'PNG', PAGE_W - 62, 92, 36, 36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.forest);
    doc.text('Scan to open app', PAGE_W - 44, 134, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.slate600);
    doc.text('Free for partners', PAGE_W - 44, 138.5, { align: 'center' });
  }
  drawFooter(doc, settings.appName, settings.contactEmail, 1, totalSlides, true);

  /* ================= SLIDE 2: Why Us ================= */
  doc.addPage([PAGE_W, PAGE_H], 'landscape');
  doc.setFillColor(...COLORS.bg);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
  const s2Y = drawSlideHeader(
    doc,
    `01. WHY ${settings.appName.toUpperCase()}`,
    'Great community drives deserve more than a one-day post.',
    'Most environmental efforts start strong in group chats—then photos, attendance lists, and real totals get buried after the event ends.'
  );

  const whyCards = [
    {
      num: '01.',
      title: 'Scattered coordination',
      body: 'Event posters, assembly points, maps, and RSVP counts live in one shareable drive link—with a private group chat created automatically for attendees.',
    },
    {
      num: '02.',
      title: 'Missing event proof',
      body: 'Before-and-after photos, trash weigh-ins, seedling counts, and digital attendance badges stay organized together for barangay, school, or CSR reporting.',
    },
    {
      num: '03.',
      title: 'Short-lived momentum',
      body: 'Between drives, volunteers stay connected through an eco-only community feed, local updates, and a Living Tree that grows with real attendance.',
    },
  ];
  const cardGap = 7;
  const cardW = (PAGE_W - MARGIN * 2 - cardGap * 2) / 3;
  whyCards.forEach((item, i) => {
    const x = MARGIN + i * (cardW + cardGap);
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(x, s2Y + 4, cardW, 66, 4, 4, 'FD');

    doc.setFont('courier', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.teal);
    doc.text(item.num, x + 7, s2Y + 15);

    doc.setFont('times', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...COLORS.forest);
    doc.text(item.title, x + 7, s2Y + 26);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.slate600);
    const lines = doc.splitTextToSize(item.body, cardW - 14);
    doc.text(lines, x + 7, s2Y + 35);
  });

  doc.setFillColor(...COLORS.forest);
  doc.roundedRect(MARGIN, 130, PAGE_W - MARGIN * 2, 22, 4, 4, 'F');
  doc.setFont('times', 'italic');
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.sage);
  doc.text(settings.tagline, MARGIN + 8, 143.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.mint);
  doc.text(
    `Ready for one pilot town or all ${ILOCOS_SUR_LGUS.length} Ilocos Sur LGUs`,
    PAGE_W - MARGIN - 8,
    143,
    { align: 'right' }
  );
  drawFooter(doc, settings.appName, settings.contactEmail, 2, totalSlides);

  /* ================= SLIDE 3: Free Benefits ================= */
  doc.addPage([PAGE_W, PAGE_H], 'landscape');
  doc.setFillColor(...COLORS.bg);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');

  doc.setFillColor(...COLORS.deep);
  doc.roundedRect(MARGIN, 18, 98, 132, 5, 5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.sage);
  doc.text('02. PARTNER BENEFITS', MARGIN + 9, 32);

  doc.setFont('times', 'bold');
  doc.setFontSize(52);
  doc.setTextColor(...COLORS.white);
  doc.text('PHP 0', MARGIN + 9, 60);

  doc.setFont('times', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...COLORS.sage);
  const freeSub = doc.splitTextToSize('Free for partners.\nNo hidden fees.', 80);
  doc.text(freeSub, MARGIN + 9, 73);

  doc.setDrawColor(60, 100, 80);
  doc.line(MARGIN + 9, 94, MARGIN + 89, 94);

  const freeBullets = [
    'Zero subscription, setup, or per-volunteer charge',
    'No coding or technical team needed to launch',
    'Open to barangays, SK councils, schools, NGOs & CSR sponsors',
  ];
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.mint);
  let bulletY = 104;
  freeBullets.forEach((b) => {
    const lines = doc.splitTextToSize(`•  ${b}`, 80);
    doc.text(lines, MARGIN + 9, bulletY);
    bulletY += lines.length * 4.8 + 4;
  });

  const benefitCards = [
    {
      title: 'Free Satellite Site Scouting',
      body: 'Inspect suggested coastal, mangrove, and upland barangays up close with zoom-21 satellite, NASA imagery, Street View (360°), and 3D aerial links.',
    },
    {
      title: 'Your Own Group Impact View',
      body: 'Every drive you lead adds your organization name to the shared directory. Filter Measured Progress anytime to see your exact totals.',
    },
    {
      title: 'Permanent Event Documentation',
      body: 'Keep before-and-after photos, dates, GPS coordinates, weigh-in numbers, and notes archived for accomplishment and liquidation reports.',
    },
    {
      title: 'Ready-Made Drive Page & Turnout',
      body: 'Publish event pins, RSVP badges, one-tap Facebook & Instagram sharing, QR posters, and live broadcast alerts to rally local volunteers.',
    },
  ];
  const bxStart = MARGIN + 105;
  const bW = (PAGE_W - MARGIN - bxStart - 6) / 2;
  const bH = 63;
  benefitCards.forEach((card, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = bxStart + col * (bW + 6);
    const y = 18 + row * (bH + 6);
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(x, y, bW, bH, 4, 4, 'FD');

    doc.setFillColor(...COLORS.mint);
    doc.roundedRect(x + 7, y + 7, 10, 10, 2, 2, 'F');
    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.teal);
    doc.text(`0${i + 1}`, x + 12, y + 13.5, { align: 'center' });

    doc.setFont('times', 'bold');
    doc.setFontSize(14.5);
    doc.setTextColor(...COLORS.forest);
    doc.text(doc.splitTextToSize(card.title, bW - 14), x + 7, y + 26);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.slate600);
    doc.text(doc.splitTextToSize(card.body, bW - 14), x + 7, y + 36);
  });
  drawFooter(doc, settings.appName, settings.contactEmail, 3, totalSlides);

  /* ================= SLIDE 4: Group Tracking ================= */
  doc.addPage([PAGE_W, PAGE_H], 'landscape');
  doc.setFillColor(...COLORS.bg);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.teal);
  doc.text('03. GROUP ACTIVITY TRACKING', MARGIN, 20);

  doc.setFont('times', 'bold');
  doc.setFontSize(25);
  doc.setTextColor(...COLORS.forest);
  doc.text(
    doc.splitTextToSize("Track every drive under your organization's name.", 128),
    MARGIN,
    31
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.slate600);
  doc.text(
    doc.splitTextToSize(
      `Keep your group's environmental contribution measurable and easy to verify across every drive in ${coverageLabel}.`,
      128
    ),
    MARGIN,
    52
  );

  const steps4 = [
    {
      num: '01.',
      title: 'Enter your Lead Group on drive creation',
      body: 'Organizers tag the barangay, school, SK council, or company leading the drive—it joins the shared group list automatically.',
    },
    {
      num: '02.',
      title: 'Volunteers link their profile to your group',
      body: 'Members pick your group inside My Account. Independent participants can select “No group / Individual volunteer.”',
    },
    {
      num: '03.',
      title: 'Filter Measured Progress by group anytime',
      body: 'Switch one dropdown to view exact trash collected (kg), seedlings planted, members, drives led, and field logs.',
    },
  ];
  doc.setFillColor(...COLORS.white);
  doc.setDrawColor(...COLORS.border);
  doc.roundedRect(MARGIN, 66, 128, 84, 4, 4, 'FD');
  steps4.forEach((s, i) => {
    const sy = 77 + i * 27;
    if (i > 0) {
      doc.setDrawColor(...COLORS.border);
      doc.line(MARGIN + 6, sy - 6, MARGIN + 122, sy - 6);
    }
    doc.setFont('courier', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.teal);
    doc.text(s.num, MARGIN + 7, sy + 1);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.forest);
    doc.text(s.title, MARGIN + 16, sy + 1);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.7);
    doc.setTextColor(...COLORS.slate600);
    doc.text(doc.splitTextToSize(s.body, 106), MARGIN + 16, sy + 7);
  });

  if (weighImg) {
    doc.addImage(weighImg, 'JPEG', 152, 18, 129, 96, undefined, 'FAST');
  } else {
    doc.setFillColor(...COLORS.deep);
    doc.roundedRect(152, 18, 129, 96, 4, 4, 'F');
  }
  doc.setFillColor(...COLORS.white);
  doc.setDrawColor(...COLORS.border);
  doc.roundedRect(152, 120, 129, 30, 4, 4, 'FD');
  const stats4 = [
    { label: 'Trash Logged', value: `${metrics.trashKg.toLocaleString()} kg` },
    { label: 'Seedlings', value: metrics.seedlingsPlanted.toLocaleString() },
    { label: 'Volunteers', value: metrics.activeVolunteers.toLocaleString() },
    { label: 'Groups / Sites', value: `${availableGroups.length} / ${activePriorityAreas.length}` },
  ];
  stats4.forEach((st, i) => {
    const sx = 158 + i * 31;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slate600);
    doc.text(st.label, sx, 131);
    doc.setFont('times', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(...COLORS.forest);
    doc.text(st.value, sx, 141);
  });
  drawFooter(doc, settings.appName, settings.contactEmail, 4, totalSlides);

  /* ================= SLIDE 5: Documentation ================= */
  doc.addPage([PAGE_W, PAGE_H], 'landscape');
  doc.setFillColor(...COLORS.bg);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.teal);
  doc.text('04. EVENT DOCUMENTATION', MARGIN, 20);
  doc.setFont('times', 'bold');
  doc.setFontSize(25);
  doc.setTextColor(...COLORS.forest);
  doc.text(doc.splitTextToSize('Every drive documents itself as it happens.', 104), MARGIN, 31);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.slate600);
  doc.text(
    doc.splitTextToSize(
      `Stop chasing photos and numbers across phones. ${settings.appName} keeps a permanent digital record ready for LGU reports, school credits, and sponsor updates.`,
      104
    ),
    MARGIN,
    52
  );
  if (docsImg) {
    doc.addImage(docsImg, 'JPEG', MARGIN, 80, 106, 68, undefined, 'FAST');
  } else {
    doc.setFillColor(...COLORS.deep);
    doc.roundedRect(MARGIN, 80, 106, 68, 4, 4, 'F');
  }

  const docCards = [
    {
      title: 'Before & After Photo Archive',
      body: 'Attach cover, before, and after photos directly to each drive to visually verify site transformation.',
      use: 'Liquidation & grant proof',
    },
    {
      title: 'Digital RSVP Badges',
      body: 'Every volunteer receives a unique confirmation code (UNL-XXXXXX) with barangay and group size recorded.',
      use: 'NSTP, CWTS & SK records',
    },
    {
      title: 'Timestamped Field Logs',
      body: 'Each entry saves the exact date, location, lead group, trash kg, seedlings planted, volunteer count, and notes.',
      use: 'Monthly & annual audits',
    },
    {
      title: 'Permanent Map History',
      body: `Completed drives stay pinned on the ${coverageLabel} map with final totals and close-up satellite imagery.`,
      use: 'Public & CSR transparency',
    },
  ];
  docCards.forEach((c, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 130 + col * 78;
    const y = 20 + row * 67;
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(x, y, 73, 61, 4, 4, 'FD');
    doc.setFont('times', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(...COLORS.forest);
    doc.text(doc.splitTextToSize(c.title, 61), x + 6, y + 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.slate600);
    doc.text(doc.splitTextToSize(c.body, 61), x + 6, y + 27);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.teal);
    doc.text(`Ideal for: ${c.use}`, x + 6, y + 54);
  });
  drawFooter(doc, settings.appName, settings.contactEmail, 5, totalSlides);

  /* ================= SLIDE 6: Satellite & Coverage ================= */
  doc.addPage([PAGE_W, PAGE_H], 'landscape');
  doc.setFillColor(...COLORS.bg);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.teal);
  doc.text('05. SMART SITE SCOUTING & FLEXIBLE ROLLOUT', MARGIN, 20);
  doc.setFont('times', 'bold');
  doc.setFontSize(23);
  doc.setTextColor(...COLORS.forest);
  doc.text(
    doc.splitTextToSize('See where help is needed from space—then launch in one tap.', 128),
    MARGIN,
    31
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.slate600);
  doc.text(
    doc.splitTextToSize(
      `Inspect priority barangays with free high-res satellite views and focus the platform on one pilot town or all ${ILOCOS_SUR_LGUS.length} municipalities.`,
      128
    ),
    MARGIN,
    50
  );
  if (satImg) {
    doc.addImage(satImg, 'JPEG', MARGIN, 68, 128, 78, undefined, 'FAST');
    doc.setFillColor(...COLORS.deep);
    doc.setGState(doc.GState({ opacity: 0.78 }));
    doc.rect(MARGIN, 129, 128, 17, 'F');
    doc.setGState(doc.GState({ opacity: 1 }));
    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.sage);
    doc.text(
      restricted ? `ACTIVE COVERAGE: ${coverageLabel.toUpperCase()}` : `ALL ${ILOCOS_SUR_LGUS.length} ILOCOS SUR LGUs`,
      MARGIN + 5,
      136
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.white);
    doc.text(
      `Free satellite scouting up to zoom 21  ·  ${activePriorityAreas.length} mapped sites`,
      MARGIN + 5,
      142
    );
  }

  const satCards = [
    {
      title: 'Close-Up Satellite Zoom',
      body: 'Switch between Esri High-Res (zoom 21), Close-Up Google Maps satellite, NASA daily view, and topographic terrain.',
    },
    {
      title: 'Street View & 3D Aerial',
      body: 'Expand any site full-screen and open real 360° Street View or 3D aerial links to inspect roads and shorelines first.',
    },
    {
      title: 'One-Tap Drive Launch',
      body: 'Click any suggested coastal, mangrove, tree-planting, or erosion site to auto-fill exact GPS coordinates into Create Drive.',
    },
    {
      title: 'Start Local, Scale Anytime',
      body: `Focus the entire app on one pilot town—like Santa Maria (${santaMariaCount} barangays ready)—multi-select towns, or enable Whole Ilocos Sur.`,
    },
  ];
  satCards.forEach((c, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 152 + col * 67;
    const y = 20 + row * 50;
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(x, y, 62, 45, 4, 4, 'FD');
    doc.setFont('times', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...COLORS.forest);
    doc.text(doc.splitTextToSize(c.title, 52), x + 5, y + 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...COLORS.slate600);
    doc.text(doc.splitTextToSize(c.body, 52), x + 5, y + 20);
  });

  doc.setFillColor(...COLORS.mint);
  doc.setDrawColor(...COLORS.sage);
  doc.roundedRect(152, 122, 129, 24, 4, 4, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.forest);
  doc.text('Zero paid map API fees  ·  Dynamic headings & barangays', 157, 130);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...COLORS.slate600);
  const featured =
    activePriorityAreas.length > 0
      ? activePriorityAreas
          .slice(0, 3)
          .map((a) => `${a.name} (${a.municipality})`)
          .join(' · ')
      : `Ready to map priority barangays across ${coverageLabel}.`;
  doc.text(doc.splitTextToSize(`Featured: ${featured}`, 119), 157, 136);
  drawFooter(doc, settings.appName, settings.contactEmail, 6, totalSlides);

  /* ================= SLIDE 7: Full Feature Showcase ================= */
  doc.addPage([PAGE_W, PAGE_H], 'landscape');
  doc.setFillColor(...COLORS.bg);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
  const s7Y = drawSlideHeader(
    doc,
    '06. FULL PLATFORM SHOWCASE',
    'Everything built in to mobilize and retain volunteers.',
    `${upcomingCount} upcoming drives · ${completedCount} completed · ${activePriorityAreas.length} priority sites · ${communityPostsCount} eco-posts`
  );
  const features = [
    { t: 'High-Res Map (Zoom 21)', d: `Browse ${coverageLabel} drives with Esri satellite, Close-Up & Street View (360°).` },
    { t: 'Drive Group Chats', d: 'Private chat per drive with photo sharing and delete-for-everyone.' },
    { t: 'Eco-Only Feed', d: 'Moderated community feed with threaded comments and eco boosts.' },
    { t: 'Living Tree Challenge', d: 'Grows seed to fruit as teammates water it once per shared drive.' },
    { t: 'Kuya Lakbay Guide', d: 'Lip-synced mascot in English, Tagalog & spelling-tolerant Ilocano.' },
    { t: 'Pilot-to-Province Filter', d: `Focus every map & heading on one town, selected towns, or all ${ILOCOS_SUR_LGUS.length} LGUs.` },
    { t: 'Web, Mobile & Alerts', d: 'Installable on Android & iOS with live broadcasts & QR posters.' },
    { t: 'RA 10173 Privacy', d: 'Private emails, JSON data export, and self-service account deletion.' },
  ];
  const fW = (PAGE_W - MARGIN * 2 - 15) / 4;
  features.forEach((f, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = MARGIN + col * (fW + 5);
    const y = s7Y + row * 40;
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(x, y, fW, 35, 3, 3, 'FD');
    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.teal);
    doc.text(`0${i + 1}.`, x + 5, y + 8);
    doc.setFont('times', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...COLORS.forest);
    doc.text(f.t, x + 5, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.slate600);
    doc.text(doc.splitTextToSize(f.d, fW - 10), x + 5, y + 22);
  });

  doc.setFillColor(...COLORS.mint);
  doc.setDrawColor(...COLORS.sage);
  doc.roundedRect(MARGIN, 134, PAGE_W - MARGIN * 2, 18, 3, 3, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.forest);
  doc.text(
    'Living Tree Stages:   01 Seed   →   02 Sprout   →   03 Seedling   →   04 Young Tree   →   05 Canopy   →   06 Fruit-Bearing',
    PAGE_W / 2,
    144.5,
    { align: 'center' }
  );
  drawFooter(doc, settings.appName, settings.contactEmail, 7, totalSlides);

  /* ================= SLIDE 8: Who It's Built For & Partners ================= */
  doc.addPage([PAGE_W, PAGE_H], 'landscape');
  doc.setFillColor(...COLORS.bg);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
  if (plantingImg) {
    doc.addImage(plantingImg, 'JPEG', MARGIN, 18, 96, 100, undefined, 'FAST');
  } else {
    doc.setFillColor(...COLORS.deep);
    doc.roundedRect(MARGIN, 18, 96, 100, 4, 4, 'F');
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.teal);
  doc.text("07. WHO IT'S BUILT FOR", 122, 24);
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...COLORS.forest);
  doc.text(`Designed for every group protecting ${coverageLabel}.`, 122, 34);

  const audiences = [
    { t: 'Barangay Councils & LGUs', d: 'Launch a municipal pilot, scout barangays via satellite, and archive official cleanup outcomes.' },
    { t: 'SK Youth & Schools', d: 'Track student attendance via digital badges and log NSTP, CWTS, or eco-club hours.' },
    { t: 'Corporate CSR Sponsors', d: 'Sponsor seedlings or sacks with transparent before-and-after proof under your brand.' },
    { t: 'NGOs & Fisherfolk Groups', d: 'Keep restoration sites visible year-round in close-up satellite view and rally volunteers.' },
  ];
  audiences.forEach((a, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 122 + col * 81;
    const y = 44 + row * 38;
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(x, y, 77, 34, 3, 3, 'FD');
    doc.setFont('times', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...COLORS.forest);
    doc.text(a.t, x + 5, y + 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...COLORS.slate600);
    doc.text(doc.splitTextToSize(a.d, 67), x + 5, y + 17);
  });

  // 3-step onboarding
  doc.setDrawColor(...COLORS.border);
  doc.line(MARGIN, 125, PAGE_W - MARGIN, 125);
  const onboard = [
    { n: 'STEP 01', t: 'Send a free partnership reply', d: 'Tell us your group name, target town, and preferred drive.' },
    { n: 'STEP 02', t: 'Scout your site & publish', d: 'Pick a satellite site or drop a pin under your group name.' },
    { n: 'STEP 03', t: 'Track proof automatically', d: 'RSVPs, group chats, photos & impact counts build live.' },
  ];
  onboard.forEach((o, i) => {
    const x = MARGIN + i * 90;
    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.teal);
    doc.text(o.n, x, 134);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.forest);
    doc.text(o.t, x, 140);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.slate600);
    doc.text(doc.splitTextToSize(o.d, 82), x, 145);
  });

  const partnerNames = (settings.partners ?? []).map((p) => p.name).filter(Boolean);
  if (partnerNames.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.forest);
    doc.text(
      `Official Partners: ${partnerNames.slice(0, 6).join('  ·  ')}${partnerNames.length > 6 ? '  …' : ''}`,
      MARGIN,
      154
    );
  }
  drawFooter(doc, settings.appName, settings.contactEmail, 8, totalSlides);

  /* ================= SLIDE 9: Get Started CTA ================= */
  doc.addPage([PAGE_W, PAGE_H], 'landscape');
  doc.setFillColor(...COLORS.deep);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
  doc.setFillColor(...COLORS.teal);
  doc.setGState(doc.GState({ opacity: 0.25 }));
  doc.circle(PAGE_W - 20, 20, 120, 'F');
  doc.setGState(doc.GState({ opacity: 1 }));

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.sage);
  doc.text("08. LET'S WORK TOGETHER  ·  FREE FOREVER", MARGIN + 4, 42);

  doc.setFont('times', 'bold');
  doc.setFontSize(36);
  doc.setTextColor(...COLORS.white);
  doc.text(
    doc.splitTextToSize(`Bring ${settings.appName} to ${coverageLabel}.`, 165),
    MARGIN + 4,
    58
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(...COLORS.mint);
  doc.text(
    doc.splitTextToSize(
      'Start documenting your environmental impact, scouting priority sites via free satellite, and tracking group progress at zero cost. Reply to this email to launch your first drive together.',
      156
    ),
    MARGIN + 4,
    98
  );

  doc.setDrawColor(80, 130, 108);
  doc.line(MARGIN + 4, 126, 178, 126);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.sage);
  doc.text(
    `${settings.contactEmail}   ·   ${coverageLocationLine}`,
    MARGIN + 4,
    135
  );
  doc.setFontSize(8.5);
  doc.text(`${liveBaseUrl}   ·   Deck: ${deckUrl}`, MARGIN + 4, 141.5);

  if (qrDataUrl) {
    doc.setFillColor(...COLORS.white);
    doc.roundedRect(PAGE_W - 92, 42, 72, 86, 5, 5, 'F');
    doc.addImage(qrDataUrl, 'PNG', PAGE_W - 84, 50, 56, 56);
    doc.setFont('times', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...COLORS.forest);
    doc.text(settings.appName, PAGE_W - 56, 115, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slate600);
    doc.text('Scan to open the live platform', PAGE_W - 56, 121, { align: 'center' });
  }
  drawFooter(doc, settings.appName, settings.contactEmail, 9, totalSlides, true);

  const blob = doc.output('blob');
  return {
    blob,
    filename: getPartnerDeckFilename(coverageLabel),
  };
}

export async function downloadPartnerDeckPdf(input: PartnerDeckPdfInput): Promise<string> {
  const { blob, filename } = await generatePartnerDeckPdfBlob(input);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return filename;
}
