import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Film,
  Loader2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ImpactMetrics, SiteSettings } from '../types/advocacy';
import { MASCOT_OUTFITS, MascotOutfit } from '../types/mascot';
import { supabase } from '../lib/supabase';
import {
  computeLipSyncEnvelope,
  drawKuyaLakbayOnCanvas,
  drawUgatLogoEmblem,
  drawWateringStream,
} from './kuyaLakbayCanvas';

const KUYA_BUNDLED_AUDIO_URL = '/assets/aistudio/UgatngLakbayrecorder2_94e5000a.mp3';
/** Exact scene end timestamps (in seconds) measured from silence gaps in UgatngLakbayrecorder2_94e5000a.mp3 */
const KUYA_BUNDLED_SCENE_DURS = [15.03, 14.45, 15.55, 12.64, 12.41, 14.62]; // sum = 84.70s (audio = 83.80s + 0.9s warm close)

interface TimedCaptionCue {
  start: number;
  end: number;
  text: string;
}

/** Phrase-by-phrase captions locked to the exact silence gaps in the user's recording */
const KUYA_BUNDLED_CAPTIONS: TimedCaptionCue[] = [
  { start: 0.0, end: 3.5, text: 'Naimbag nga aldaw!' },
  { start: 3.5, end: 10.1, text: 'Kakabsat iti Ilocos Sur! I am Kuya Lakbay — inviting every youth, family, and barangay to sign up for Ugat ng Lakbay' },
  { start: 10.1, end: 15.03, text: 'our very own app built to protect our shores, rivers, and mountains together.' },
  { start: 15.03, end: 18.8, text: 'Why should you join? Because one cleanup is only a start —' },
  { start: 18.8, end: 21.75, text: 'real change happens when we keep going together.' },
  { start: 21.75, end: 29.48, text: 'With this app, every kilogram of trash and every seedling planted is weighed, photographed, and counted live for everyone to see.' },
  { start: 29.48, end: 32.3, text: 'And how do you sign up? Nalaka laeng!' },
  { start: 32.3, end: 35.3, text: 'Step 1: Open the app and sign in with Google.' },
  { start: 35.3, end: 40.5, text: 'Step 2: Pick a cleanup or planting drive near your barangay and tap RSVP.' },
  { start: 40.5, end: 45.03, text: 'Step 3: Unlock your Volunteer Badge and join your team’s live group chat!' },
  { start: 45.03, end: 48.75, text: 'Watch our Ilocos Sur impact climb live after every drive!' },
  { start: 48.75, end: 57.67, text: 'Share your stories in our eco-only Community Feed — while your data stays private under RA 10173 and your photos stay protected.' },
  { start: 57.67, end: 60.28, text: 'Maysa a bukel, maysa a namnama!' },
  { start: 60.28, end: 67.34, text: 'Every drive you join grows your own Living Tree from seed to fruiting tree — watered by you and fellow volunteers.' },
  { start: 67.34, end: 70.08, text: 'You can even install the app right on your phone!' },
  { start: 70.08, end: 73.13, text: 'Umay kayon, Ilocos Sur — agkaykaysa tayo!' },
  { start: 73.13, end: 75.18, text: 'Let’s water the future together.' },
  { start: 75.18, end: 79.1, text: 'Scan the code on screen, sign up today, and share this with your friends.' },
  { start: 79.1, end: 80.54, text: 'Agyamanak unay!' },
  { start: 80.54, end: 84.7, text: 'Ugat ng Lakbay — every step leaves a root.' },
];

const LIP_SYNC_FPS = 60;

import heroImgSrc from '../assets/images/hero_ilocos_mangrove_1797655220613.jpg';
import cabugaoImgSrc from '../assets/images/cabugao_mangrove_site_1797655221338.jpg';
import viganCleanImgSrc from '../assets/images/vigan_coastal_clean_1797655222247.jpg';
import bantayImgSrc from '../assets/images/bantay_reforestation_site_1797655222972.jpg';
import debrisImgSrc from '../assets/images/coastal_debris_before_1797655222382.jpg';
import appIconSrc from '../assets/images/ugat_app_icon_1797668151916.jpg';

type VideoEdition = 'kuya' | 'classic';
type VideoFormat = '9:16' | '16:9';
type MaleVoice = 'Fenrir' | 'Charon' | 'Orus' | 'Puck';
type VoiceAccent = 'en-PH' | 'en-US';

interface PromoVideoModalProps {
  isOpen: boolean;
  settings: SiteSettings;
  metrics: ImpactMetrics;
  qrUrl: string;
  onQrUrlChange?: (url: string) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

interface SceneDef {
  id: string;
  eyebrow: string;
  headline: string;
  subline: string;
  minDuration: number;
  voiceover: string;
}

const MALE_VOICES: Array<{ id: MaleVoice; label: string; tone: string }> = [
  { id: 'Fenrir', label: 'Fenrir', tone: 'Warm & natural' },
  { id: 'Charon', label: 'Charon', tone: 'Deep & calm' },
  { id: 'Orus', label: 'Orus', tone: 'Clear & friendly' },
  { id: 'Puck', label: 'Puck', tone: 'Youthful & bright' },
];

const TREE_LABELS = ['Seed', 'Sprout', 'Sapling', 'Tree', 'Bloom', 'Fruit'];
const SPEECH_LEAD_IN = 0.42;
const SPEECH_TAIL_PAD = 1.05;

const PARTICLE_SEEDS = Array.from({ length: 16 }, (_, idx) => ({
  x: ((idx * 53 + 17) % 100) / 100,
  y: ((idx * 37 + 11) % 100) / 100,
  size: 3.5 + (idx % 4) * 2.1,
  speed: 0.02 + (idx % 5) * 0.007,
  drift: ((idx % 7) - 3) * 0.012,
  kind: idx % 3 === 0 ? 'drop' : 'leaf',
  phase: idx * 1.15,
}));

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function buildKuyaScenes(appName: string): SceneDef[] {
  return [
    {
      id: 'kuya_welcome',
      eyebrow: 'KUYA LAKBAY · ILOCOS SUR',
      headline: 'Naimbag nga Aldaw,\nIlocos Sur!',
      subline: `I’m Kuya Lakbay — welcome to ${appName}.`,
      minDuration: 9.8,
      voiceover: `Naimbag nga aldaw, kakabsat iti Ilocos Sur! I am Kuya Lakbay, and I'm inviting every youth, family, and barangay to sign up for ${appName} — our very own app built to protect our shores, rivers, and mountains together.`,
    },
    {
      id: 'kuya_why',
      eyebrow: 'WHY YOU NEED TO JOIN',
      headline: 'Agkaykaysa Tayo\nPara iti Aglawlaw',
      subline: 'Real cleanups · verified proof · lasting change.',
      minDuration: 10.6,
      voiceover:
        'Why should you join? Because one cleanup is only a start — real change happens when we keep going together. With this app, every kilogram of trash and every seedling planted is weighed, photographed, and counted live for everyone to see.',
    },
    {
      id: 'kuya_how',
      eyebrow: 'HOW TO SIGN UP · NALAKA LAENG!',
      headline: 'Join in 3\nSimple Steps',
      subline: 'Sign in · Pick a drive · Unlock your badge.',
      minDuration: 11.4,
      voiceover:
        'And how do you sign up? Nalaka laeng! Step one, open the app and sign in with Google. Step two, pick a cleanup or planting drive near your barangay and tap RSVP. Step three, unlock your Volunteer Badge and join your team’s live group chat!',
    },
    {
      id: 'kuya_impact',
      eyebrow: 'LIVE IMPACT · SAFE & PRIVATE',
      headline: 'Pudno nga Epekto,\nMakita ti Amin',
      subline: 'Live counts · RA 10173 privacy & photo protection.',
      minDuration: 10.2,
      voiceover:
        'Watch our Ilocos Sur impact climb live after every drive! Share your stories in our eco-only Community Feed — while your personal data stays private under RA 10173 and your photos stay protected.',
    },
    {
      id: 'kuya_grow',
      eyebrow: 'YOUR LIVING TREE · MAYSA A BUKEL',
      headline: 'Plant a Seed.\nGrow Your Tree.',
      subline: 'Every drive helps your tree bloom & bear fruit.',
      minDuration: 10.0,
      voiceover:
        'Maysa a bukel, maysa a namnama! Every drive you join grows your own Living Tree from seed to fruiting tree — watered by you and fellow volunteers. You can even install the app right on your phone!',
    },
    {
      id: 'kuya_finale',
      eyebrow: 'UMAY KAYON · JOIN US TODAY',
      headline: appName,
      subline: 'Agyamanak unay! Every step leaves a root.',
      minDuration: 12.2,
      voiceover: `Umay kayon, Ilocos Sur — agkaykaysa tayo! Let's water the future together. Scan the code on screen, sign up today, and share this with your friends. Agyamanak unay! ${appName} — every step leaves a root.`,
    },
  ];
}

function buildScenes(appName: string): SceneDef[] {
  return [
    {
      id: 'hook',
      eyebrow: 'ILOCOS SUR · ECO MOVEMENT',
      headline: appName,
      subline: 'Every step leaves a root.',
      minDuration: 8.5,
      voiceover: `Have you ever wondered if a single step could actually protect our future? Meet ${appName} — a community app built right here in Ilocos Sur.`,
    },
    {
      id: 'why',
      eyebrow: 'WHY IT WAS BUILT',
      headline: 'Beyond Words.\nReal Action.',
      subline: 'Cleanups and plantings built to last.',
      minDuration: 9.8,
      voiceover: `Good intentions fade fast after one event. That is why we built ${appName} — so our coastal cleanups and tree planting continue month after month, tracked and proven.`,
    },
    {
      id: 'map',
      eyebrow: 'INTERACTIVE MAP & RSVP',
      headline: 'Pin. RSVP.\nMobilize.',
      subline: 'One tap joins your cleanup crew.',
      minDuration: 9.4,
      voiceover:
        'Open the interactive Ilocos Sur map, pick a drive near your barangay, and reserve your spot in one tap. You even unlock a private group chat with your team.',
    },
    {
      id: 'impact',
      eyebrow: 'LIVE IMPACT TRACKER',
      headline: 'Every Kilogram\nCounted Live.',
      subline: 'Real before & after documentation.',
      minDuration: 9.2,
      voiceover:
        'After every drive, teams weigh every bag and count every seedling. Everything updates live — backed by real before and after photos anyone can verify.',
    },
    {
      id: 'community',
      eyebrow: 'COMMUNITY & LIVING TREE',
      headline: 'Grow Together.\nEarn Your Tree.',
      subline: 'Eco-only feed with Grow & Water boosts.',
      minDuration: 10.6,
      voiceover:
        'Between drives, stay inspired in our eco-only community feed. Send Grow and Water boosts, and watch your own Living Tree sprout from a seed into a fruiting tree with every drive you join.',
    },
    {
      id: 'share',
      eyebrow: 'SHARE & INSTALL ANYWHERE',
      headline: 'One-Tap Share.\nReady on Phone.',
      subline: 'Android · iOS · Facebook · Instagram',
      minDuration: 9.0,
      voiceover: `Share every event straight to Facebook and Instagram with ready-made captions — and install ${appName} directly on your Android or iPhone, no app store wait.`,
    },
    {
      id: 'qr',
      eyebrow: 'JOIN THE MOVEMENT',
      headline: 'Scan Now\nto Get the App',
      subline: 'Open your camera and point it here',
      minDuration: 10.5,
      voiceover: `Ready to do something real for Ilocos Sur? Open your camera, scan the QR code on screen, and join our next drive. ${appName} — every step leaves a root.`,
    },
  ];
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = base64.replace(/^data:[^;]+;base64,/, '');
  const binary = window.atob(clean);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Ranks available browser voices to choose the most natural-sounding male English voice
 * for instant live preview when AI WAV audio hasn't been generated yet.
 */
function pickNaturalMaleBrowserVoice(preferFilipino: boolean): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const englishVoices = voices.filter((v) => {
    const lang = v.lang.toLowerCase();
    return lang.startsWith('en') || (preferFilipino && (lang.startsWith('fil') || lang.startsWith('tl')));
  });
  const pool = englishVoices.length ? englishVoices : voices;

  const femaleHints =
    /\b(female|samantha|victoria|karen|moira|tessa|fiona|aria|jenny|zira|hazel|susan|linda|catherine|martha|sarah|emily|emma|libby|sonia|natasha|ava|allison|blessica|rosa|maria|siri female|google us english)\b/i;
  const maleHints =
    /\b(male|angelo|andrew|brian|christopher|eric|steffan|guy|ryan|daniel|arthur|oliver|george|james|thomas|adam|alex|aaron|david|mark|liam|noah|roger|davis|tony|jason)\b/i;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -999;

  for (const v of pool) {
    const n = v.name.toLowerCase();
    const lang = v.lang.toLowerCase();
    let score = 0;

    if (femaleHints.test(n)) score -= 50;
    if (maleHints.test(n)) score += 30;
    if (/\b(natural|neural|online \(natural\)|enhanced|premium|studio|wavenet|multilingual)\b/i.test(n)) {
      score += 40;
    }
    if (preferFilipino) {
      if (lang === 'en-ph' || n.includes('philippines') || n.includes('filipino')) score += 120;
      if (n.includes('angelo')) score += 60; // Microsoft Angelo Online (Natural) - en-PH male
      if (lang.startsWith('fil') || lang.startsWith('tl')) score += 70;
    }
    if (n.includes('microsoft') && n.includes('online')) score += 18;
    if (n.includes('apple') || n.includes('daniel') || n.includes('oliver')) score += 12;
    if (n.includes('google uk english male')) score += 22;
    if (lang === 'en-us' || lang === 'en-gb') score += 6;
    if (/\b(espeak|compact|robot|whisper)\b/i.test(n)) score -= 60;

    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }

  return best ?? pool[0];
}

function pickSupportedRecorderMime(): { mimeType: string; ext: 'webm' | 'mp4' } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', ext: 'webm' };
  }
  const candidates: Array<{ mimeType: string; ext: 'webm' | 'mp4' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  w: number,
  h: number,
  zoom = 1,
  panX = 0,
  panY = 0
) {
  if (!img || !img.complete || img.naturalWidth === 0) {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#122E22');
    grad.addColorStop(1, '#0F766E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawH = h * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * zoom;
    drawH = drawW / imgRatio;
  }
  const dx = (w - drawW) / 2 + panX * w;
  const dy = (h - drawH) / 2 + panY * h;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Handle extremely long single strings (e.g. URLs) gracefully
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

/** Shrinks font size cleanly until wrapped text fits within maxWidth & maxLines. */
function fitWrappedFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontBuilder: (size: number) => string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  maxLines: number
): { fontSize: number; lines: string[] } {
  let size = startSize;
  while (size >= minSize) {
    ctx.font = fontBuilder(size);
    const lines = wrapTextLines(ctx, text, maxWidth);
    if (lines.length <= maxLines) {
      return { fontSize: size, lines };
    }
    size -= 2;
  }
  ctx.font = fontBuilder(minSize);
  return { fontSize: minSize, lines: wrapTextLines(ctx, text, maxWidth).slice(0, maxLines) };
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  globalTime: number,
  alphaScale = 1
) {
  ctx.save();
  for (const p of PARTICLE_SEEDS) {
    const yNorm = ((p.y - globalTime * p.speed) % 1 + 1) % 1;
    const xNorm = p.x + Math.sin(globalTime * 0.8 + p.phase) * p.drift;
    const px = xNorm * w;
    const py = yNorm * h;
    const fade = Math.sin(yNorm * Math.PI) * 0.38 * alphaScale;
    ctx.globalAlpha = Math.max(0, fade);
    if (p.kind === 'drop') {
      ctx.fillStyle = '#99F6E4';
      ctx.beginPath();
      ctx.arc(px, py, p.size * 0.58, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(globalTime * 0.45 + p.phase);
      ctx.fillStyle = '#D8F3DC';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.15, p.size * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Draws the Living Tree vector inside a strict vertical footprint.
 * At scale = 1, the tree spans roughly y = [-196, +26] and x = [-90, +90].
 */
function drawGrowingTreeVector(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale: number,
  stageProgress: number
) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  // Ambient soft ground halo
  const halo = ctx.createRadialGradient(0, -68, 14, 0, -68, 128);
  halo.addColorStop(0, 'rgba(153, 246, 228, 0.22)');
  halo.addColorStop(1, 'rgba(153, 246, 228, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -68, 128, 0, Math.PI * 2);
  ctx.fill();

  // Soil mound shadow & layers
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 92, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5C3D2E';
  ctx.beginPath();
  ctx.ellipse(0, 8, 84, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7F5539';
  ctx.beginPath();
  ctx.ellipse(0, 2, 60, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (stageProgress < 0.22) {
    ctx.fillStyle = '#E6CCB2';
    ctx.beginPath();
    ctx.ellipse(0, -2, 12, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const trunkGrowth = Math.max(0, Math.min(1, (stageProgress - 0.08) / 0.55));
  const trunkH = 22 + trunkGrowth * 100;
  const trunkW = 6 + trunkGrowth * 14;
  if (trunkGrowth > 0) {
    ctx.fillStyle = '#6B4423';
    drawRoundedRect(ctx, -trunkW / 2, -trunkH, trunkW, trunkH + 5, 7);
    ctx.fill();
  }

  if (stageProgress >= 0.14 && stageProgress < 0.45) {
    const leafS = Math.min(1, (stageProgress - 0.14) / 0.2);
    ctx.fillStyle = '#52B788';
    ctx.save();
    ctx.translate(-7, -trunkH + 6);
    ctx.rotate(-0.55);
    ctx.beginPath();
    ctx.ellipse(-12 * leafS, 0, 18 * leafS, 9 * leafS, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(7, -trunkH + 6);
    ctx.rotate(0.55);
    ctx.beginPath();
    ctx.ellipse(12 * leafS, 0, 18 * leafS, 9 * leafS, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const canopyGrowth = Math.max(0, Math.min(1, (stageProgress - 0.3) / 0.44));
  if (canopyGrowth > 0) {
    const r = canopyGrowth;
    const cy = -trunkH - 10 * r;
    const puffs = [
      { x: 0, y: cy - 16 * r, rad: 42 * r, color: '#1B4332' },
      { x: -36 * r, y: cy + 8 * r, rad: 32 * r, color: '#2D6A4F' },
      { x: 36 * r, y: cy + 8 * r, rad: 32 * r, color: '#2D6A4F' },
      { x: -18 * r, y: cy - 24 * r, rad: 28 * r, color: '#40916C' },
      { x: 20 * r, y: cy - 20 * r, rad: 26 * r, color: '#52B788' },
      { x: 0, y: cy - 2 * r, rad: 34 * r, color: '#40916C' },
    ];
    for (const puff of puffs) {
      ctx.fillStyle = puff.color;
      ctx.beginPath();
      ctx.arc(puff.x, puff.y, puff.rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const bloomGrowth = Math.max(0, Math.min(1, (stageProgress - 0.68) / 0.14));
  if (bloomGrowth > 0 && stageProgress < 0.88) {
    const spots = [
      [-30, -trunkH - 10],
      [24, -trunkH - 20],
      [0, -trunkH - 42],
      [-12, -trunkH - 32],
      [32, -trunkH + 4],
    ];
    for (const [sx, sy] of spots) {
      ctx.fillStyle = '#FBCFE8';
      ctx.beginPath();
      ctx.arc(sx, sy, 6.5 * bloomGrowth, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const fruitGrowth = Math.max(0, Math.min(1, (stageProgress - 0.8) / 0.16));
  if (fruitGrowth > 0) {
    const fruits = [
      [-32, -trunkH - 8],
      [26, -trunkH - 18],
      [-5, -trunkH - 38],
      [14, -trunkH - 2],
      [-18, -trunkH - 24],
      [36, -trunkH - 2],
    ];
    for (const [fx, fy] of fruits) {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(fx, fy, 8 * fruitGrowth, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.arc(fx - 2.4, fy - 2.4, 2.3 * fruitGrowth, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Schedules a warm, relaxed acoustic-style backing track (G – D – Em – C at 98 BPM)
 * gently ducked underneath the human male narration.
 */
function scheduleAcousticMusic(
  ctx: AudioContext,
  destination: AudioNode,
  startTime: number,
  totalDuration: number,
  voiceIntervals: Array<{ start: number; end: number }>
): { stop: () => void } {
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, startTime);
  master.connect(destination);

  const activeGain = 0.18;
  const duckedGain = 0.085;
  master.gain.linearRampToValueAtTime(activeGain, startTime + 0.6);
  for (const iv of voiceIntervals) {
    const s = startTime + iv.start;
    const e = startTime + iv.end;
    master.gain.setTargetAtTime(duckedGain, Math.max(startTime, s - 0.18), 0.16);
    master.gain.setTargetAtTime(activeGain, e + 0.05, 0.28);
  }
  master.gain.setTargetAtTime(0.001, startTime + Math.max(0.5, totalDuration - 1.4), 0.35);

  const nodes: OscillatorNode[] = [];
  const bpm = 98;
  const beat = 60 / bpm;

  const chords = [
    [196.0, 246.94, 293.66, 392.0], // G
    [146.83, 220.0, 293.66, 369.99], // D
    [164.81, 246.94, 329.63, 392.0], // Em
    [130.81, 196.0, 261.63, 329.63], // C
  ];

  const noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
  const channel = noiseBuffer.getChannelData(0);
  for (let i = 0; i < channel.length; i++) {
    channel[i] = (Math.random() * 2 - 1) * Math.exp(-i / (channel.length * 0.32));
  }

  const totalBeats = Math.ceil(totalDuration / beat);
  for (let b = 0; b < totalBeats; b++) {
    const t = startTime + b * beat;
    if (t >= startTime + totalDuration) break;

    const bar = Math.floor(b / 4);
    const beatInBar = b % 4;
    const chord = chords[bar % chords.length];

    if (beatInBar === 0 || beatInBar === 2) {
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(chord[0] / 2, t);
      bassGain.gain.setValueAtTime(0.001, t);
      bassGain.gain.linearRampToValueAtTime(0.24, t + 0.03);
      bassGain.gain.exponentialRampToValueAtTime(0.001, t + beat * 1.55);
      bassOsc.connect(bassGain);
      bassGain.connect(master);
      bassOsc.start(t);
      bassOsc.stop(t + beat * 1.65);
      nodes.push(bassOsc);
    }

    // Gentle acoustic finger-picking arpeggio
    for (let sub = 0; sub < 2; sub++) {
      const nt = t + sub * (beat / 2);
      if (nt >= startTime + totalDuration) break;
      const noteIdx = (beatInBar * 2 + sub) % chord.length;
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, nt);
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(chord[noteIdx] * (sub === 1 ? 2 : 1), nt);
      gain.gain.setValueAtTime(0.001, nt);
      gain.gain.linearRampToValueAtTime(sub === 0 ? 0.1 : 0.065, nt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, nt + beat * 0.78);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(master);
      osc.start(nt);
      osc.stop(nt + beat * 0.85);
      nodes.push(osc);
    }

    const shaker = ctx.createBufferSource();
    shaker.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5400, t);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(beatInBar % 2 === 1 ? 0.035 : 0.018, t);
    shaker.connect(hp);
    hp.connect(sg);
    sg.connect(master);
    shaker.start(t + beat * 0.5);
  }

  return {
    stop: () => {
      try {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      } catch {
        // ignore closed audio context
      }
      for (const n of nodes) {
        try {
          n.stop();
        } catch {
          // already stopped
        }
      }
    },
  };
}

export function PromoVideoModal({
  isOpen,
  settings,
  metrics,
  qrUrl,
  onQrUrlChange,
  onClose,
  onNotify,
}: PromoVideoModalProps) {
  const [edition, setEdition] = useState<VideoEdition>('kuya');
  const [kuyaOutfit, setKuyaOutfit] = useState<MascotOutfit>('volunteer');
  const [format, setFormat] = useState<VideoFormat>('9:16');
  const [voice, setVoice] = useState<MaleVoice>('Fenrir');
  const [accent, setAccent] = useState<VoiceAccent>('en-PH');
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const [voiceProgress, setVoiceProgress] = useState('');
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [aiBuffersByVoice, setAiBuffersByVoice] = useState<Partial<Record<string, AudioBuffer[]>>>({});
  const [customVoiceBuffer, setCustomVoiceBuffer] = useState<AudioBuffer | null>(null);
  const [customVoiceName, setCustomVoiceName] = useState<string>('');
  const [isBundledRecording, setIsBundledRecording] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordedExt, setRecordedExt] = useState<'webm' | 'mp4'>('webm');
  const [scriptCopied, setScriptCopied] = useState(false);
  const [assetsReady, setAssetsReady] = useState(false);
  const [localQrUrl, setLocalQrUrl] = useState(qrUrl);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeAudioStopRef = useRef<(() => void) | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const activeSpeechSceneRef = useRef<number>(-1);
  const speechFinishedRef = useRef<boolean>(true);
  const playStartWallRef = useRef<number>(0);
  const isPlayingOrRecordingRef = useRef<boolean>(false);
  const customEnvelopeRef = useRef<Float32Array | null>(null);
  const aiEnvelopesRef = useRef<Array<Float32Array | null>>([]);
  const bundledLoadedAttemptedRef = useRef<boolean>(false);

  useEffect(() => {
    setLocalQrUrl(qrUrl);
  }, [qrUrl]);

  const safeQrUrl = useMemo(() => {
    const trimmed = localQrUrl.trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : 'https://ugat-ng-lakbay-drab.vercel.app';
  }, [localQrUrl]);

  const scenes = useMemo(
    () =>
      edition === 'kuya'
        ? buildKuyaScenes(settings.appName || 'Ugat ng Lakbay')
        : buildScenes(settings.appName || 'Ugat ng Lakbay'),
    [edition, settings.appName]
  );
  const voiceCacheKey = `${edition}:${voice}:${accent}`;
  const activeAiBuffers = aiBuffersByVoice[voiceCacheKey];
  const hasEmbeddedVoice = Boolean(activeAiBuffers?.length === scenes.length || customVoiceBuffer);

  // Exact beat-locked timing for the user's Kuya Lakbay recording; proportional sync for any other upload!
  const sceneTimeline = useMemo(() => {
    let cursor = 0;
    const isExactBundledKuya =
      edition === 'kuya' &&
      customVoiceBuffer &&
      (isBundledRecording || Math.abs(customVoiceBuffer.duration - 83.8) < 1.5);

    const totalWords = scenes.reduce((sum, s) => sum + countWords(s.voiceover), 0) || 1;
    const customTotal = customVoiceBuffer ? customVoiceBuffer.duration + 0.85 : 0;

    return scenes.map((scene, idx) => {
      const aiDur = activeAiBuffers?.[idx]?.duration;
      const estimatedSpeechDur = countWords(scene.voiceover) / 2.0 + 0.6;
      const duration = aiDur
        ? Math.max(5.5, SPEECH_LEAD_IN + aiDur + SPEECH_TAIL_PAD)
        : isExactBundledKuya && idx < KUYA_BUNDLED_SCENE_DURS.length
        ? KUYA_BUNDLED_SCENE_DURS[idx]
        : customVoiceBuffer
        ? Math.max(4.0, (countWords(scene.voiceover) / totalWords) * customTotal)
        : Math.max(scene.minDuration, SPEECH_LEAD_IN + estimatedSpeechDur + 1.2);
      const start = cursor;
      cursor += duration;
      return { ...scene, idx, start, duration, end: cursor };
    });
  }, [scenes, activeAiBuffers, customVoiceBuffer, edition, isBundledRecording]);

  const totalDuration = sceneTimeline[sceneTimeline.length - 1]?.end ?? 68;

  const ensureAudioContext = useCallback(() => {
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const stopAllPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (activeAudioStopRef.current) {
      activeAudioStopRef.current();
      activeAudioStopRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    activeSpeechSceneRef.current = -1;
    speechFinishedRef.current = true;
    isPlayingOrRecordingRef.current = false;
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const sources: Record<string, string> = {
      hero: heroImgSrc,
      cabugao: cabugaoImgSrc,
      viganClean: viganCleanImgSrc,
      bantay: bantayImgSrc,
      debris: debrisImgSrc,
      icon: appIconSrc,
    };

    const loadImg = (key: string, src: string) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          imagesRef.current[key] = img;
          resolve();
        };
        img.onerror = () => resolve();
        img.src = src;
      });

    Promise.all([
      ...Object.entries(sources).map(([k, s]) => loadImg(k, s)),
      document.fonts?.ready ?? Promise.resolve(),
    ]).then(() => {
      if (!cancelled) setAssetsReady(true);
    });

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Auto-load the user's Kuya Lakbay voice recording so it plays & exports perfectly synced right away!
  useEffect(() => {
    if (!isOpen || edition !== 'kuya' || bundledLoadedAttemptedRef.current || customVoiceBuffer) {
      return;
    }
    bundledLoadedAttemptedRef.current = true;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(KUYA_BUNDLED_AUDIO_URL);
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx =
          audioCtxRef.current && audioCtxRef.current.state !== 'closed'
            ? audioCtxRef.current
            : new AudioCtx();
        audioCtxRef.current = ctx;
        const decoded = await ctx.decodeAudioData(arr.slice(0));
        if (cancelled) return;
        customEnvelopeRef.current = computeLipSyncEnvelope(decoded, LIP_SYNC_FPS);
        setCustomVoiceBuffer(decoded);
        setCustomVoiceName('Kuya Lakbay Recording (Synced)');
        setIsBundledRecording(true);
        setVoiceNotice(
          `Your Kuya Lakbay recording (${decoded.duration.toFixed(1)}s) is loaded and synced word-by-word with lip movement and actions!`
        );
      } catch {
        // Leave preview functional if bundled file isn't reachable
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, edition, customVoiceBuffer]);

  useEffect(() => {
    if (!isOpen) return;
    const offscreen = document.createElement('canvas');
    QRCode.toCanvas(
      offscreen,
      safeQrUrl,
      {
        width: 560,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: { dark: '#122E22', light: '#FFFFFF' },
      },
      (err) => {
        if (!err) qrCanvasRef.current = offscreen;
      }
    );
  }, [isOpen, safeQrUrl]);

  useEffect(() => {
    if (!isOpen) {
      stopAllPlayback();
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      setIsRecording(false);
    }
  }, [isOpen, stopAllPlayback]);

  useEffect(() => {
    return () => {
      stopAllPlayback();
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dimensions = format === '9:16' ? { w: 720, h: 1280 } : { w: 1280, h: 720 };

  const renderFrame = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { w, h } = dimensions;
      const portrait = h > w;
      const imgs = imagesRef.current;
      const clampedT = Math.max(0, Math.min(totalDuration, timeSec));

      const current =
        sceneTimeline.find((s) => clampedT >= s.start && clampedT < s.end) ??
        sceneTimeline[sceneTimeline.length - 1];
      const localT = clampedT - current.start;
      const p = Math.max(0, Math.min(1, localT / current.duration));
      const easeOut = 1 - Math.pow(1 - Math.min(1, localT / 0.65), 3);

      // ─── 1. MEASURE SUBTITLE BOX FIRST (GUARANTEES ZERO OVERLAP) ─────
      const usingExactBundledCues =
        edition === 'kuya' &&
        Boolean(customVoiceBuffer) &&
        (isBundledRecording || Math.abs((customVoiceBuffer?.duration ?? 0) - 83.8) < 1.5);
      const activeCaptionText = usingExactBundledCues
        ? KUYA_BUNDLED_CAPTIONS.find((c) => clampedT >= c.start && clampedT < c.end)?.text ??
          current.voiceover
        : current.voiceover;

      const capFontSize = portrait ? 21 : 19;
      ctx.font = `600 ${capFontSize}px system-ui, -apple-system, sans-serif`;
      const capMaxW = portrait ? w * 0.84 : w * 0.72;
      const capLines = wrapTextLines(ctx, activeCaptionText, capMaxW);
      const capLineH = portrait ? 29 : 26;
      const capPadY = portrait ? 13 : 11;
      const capPadX = portrait ? 22 : 24;
      const capBoxH = capLines.length * capLineH + capPadY * 2;
      const capBoxW = Math.min(
        w * 0.92,
        Math.max(...capLines.map((l) => ctx.measureText(l).width), 180) + capPadX * 2
      );
      const capBottomMargin = portrait ? 38 : 22;
      const capBoxY = h - capBottomMargin - capBoxH;
      const capBoxX = (w - capBoxW) / 2;

      // Safe content rectangle strictly clear of watermark & subtitle box!
      const safeTop = portrait ? 88 : 58;
      const safeBottom = capBoxY - (portrait ? 26 : 18);
      const safeH = Math.max(200, safeBottom - safeTop);
      const sidePad = portrait ? 40 : 64;
      const contentW = w - sidePad * 2;

      ctx.clearRect(0, 0, w, h);

      // Real audio-driven lip-sync level (0..1) sampled directly from the decoded waveform!
      let kuyaMouthLevel: number | undefined;
      if (isPlayingOrRecordingRef.current) {
        if (customVoiceBuffer && customEnvelopeRef.current) {
          const envIdx = Math.floor(clampedT * LIP_SYNC_FPS);
          kuyaMouthLevel =
            envIdx >= 0 && envIdx < customEnvelopeRef.current.length
              ? customEnvelopeRef.current[envIdx]
              : 0;
        } else if (activeAiBuffers?.[current.idx] && aiEnvelopesRef.current[current.idx]) {
          const env = aiEnvelopesRef.current[current.idx]!;
          const relT = localT - SPEECH_LEAD_IN;
          const envIdx = Math.floor(relT * LIP_SYNC_FPS);
          kuyaMouthLevel = envIdx >= 0 && envIdx < env.length ? env[envIdx] : 0;
        }
      }

      // Lip-sync speaking state (fallback when using browser speech synthesis preview)
      const isKuyaSpeaking =
        isPlayingOrRecordingRef.current &&
        ((hasEmbeddedVoice && localT >= SPEECH_LEAD_IN && localT <= current.duration - SPEECH_TAIL_PAD * 0.75) ||
          (!hasEmbeddedVoice && !speechFinishedRef.current && activeSpeechSceneRef.current === current.idx));

      // ═════════════════════════════════════════════════════════════════
      // KUYA LAKBAY INVITATION VIDEO SCENES (Ilocos Sur + Ilocano Phrases)
      // ═════════════════════════════════════════════════════════════════

      // ─── KUYA 0: WELCOME & INVITATION ───────────────────────────────
      if (current.id === 'kuya_welcome') {
        drawCoverImage(ctx, imgs.hero, w, h, 1.04 + p * 0.06, 0, -0.02 * p);
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, 'rgba(10, 30, 22, 0.76)');
        grad.addColorStop(0.55, 'rgba(18, 46, 34, 0.62)');
        grad.addColorStop(1, 'rgba(9, 25, 20, 0.92)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        drawParticles(ctx, w, h, clampedT, 0.85);

        if (portrait) {
          let cursorY = safeTop + 12;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          // Eyebrow pill
          ctx.font = '700 17px system-ui, sans-serif';
          const pillW = Math.min(contentW, ctx.measureText(current.eyebrow).width + 38);
          ctx.fillStyle = 'rgba(216, 243, 220, 0.18)';
          ctx.strokeStyle = 'rgba(216, 243, 220, 0.45)';
          ctx.lineWidth = 1.5;
          drawRoundedRect(ctx, w / 2 - pillW / 2, cursorY, pillW, 34, 17);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#D8F3DC';
          ctx.fillText(current.eyebrow, w / 2, cursorY + 17);
          cursorY += 54;

          const titleFit = fitWrappedFont(
            ctx,
            current.headline,
            (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
            contentW * 0.94,
            58,
            34,
            2
          );
          const tLH = titleFit.fontSize * 1.12;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
          titleFit.lines.forEach((line, i) => ctx.fillText(line, w / 2, cursorY + tLH * i + tLH / 2));
          cursorY += titleFit.lines.length * tLH + 16;

          ctx.fillStyle = '#99F6E4';
          ctx.font = 'italic 500 22px Fraunces, Georgia, serif';
          ctx.fillText('“Kakabsat, umay kayon!”', w / 2, cursorY + 12);
          cursorY += 42;

          // Center stage: Kuya Lakbay waving & speaking!
          const availH = Math.max(220, safeBottom - cursorY - 22);
          const kScale = Math.min(2.65, availH / 162, contentW / 180);
          const kBaseY = cursorY + availH * 0.94;

          // Soft spotlight halo behind Kuya Lakbay
          const spot = ctx.createRadialGradient(w / 2, kBaseY - 90 * kScale, 20, w / 2, kBaseY - 90 * kScale, 155 * kScale);
          spot.addColorStop(0, 'rgba(216, 243, 220, 0.28)');
          spot.addColorStop(1, 'rgba(216, 243, 220, 0)');
          ctx.fillStyle = spot;
          ctx.beginPath();
          ctx.arc(w / 2, kBaseY - 90 * kScale, 155 * kScale, 0, Math.PI * 2);
          ctx.fill();

          drawKuyaLakbayOnCanvas({
            ctx,
            cx: w / 2,
            baseY: kBaseY,
            scale: kScale,
            outfit: kuyaOutfit,
            action: 'wave',
            time: clampedT,
            isSpeaking: isKuyaSpeaking,
            mouthLevel: kuyaMouthLevel,
          });
        } else {
          // Landscape 2-column: Left Copy | Right Kuya Lakbay
          const leftW = contentW * 0.56;
          const rightX = sidePad + leftW + 30;
          const rightW = contentW - leftW - 30;

          const titleFit = fitWrappedFont(
            ctx,
            current.headline,
            (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
            leftW,
            60,
            36,
            2
          );
          const tLH = titleFit.fontSize * 1.1;
          const leftH = 38 + 20 + titleFit.lines.length * tLH + 18 + 30;
          let ly = safeTop + Math.max(0, (safeH - leftH) / 2);

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.font = '700 15px system-ui, sans-serif';
          const pillW = Math.min(leftW, ctx.measureText(current.eyebrow).width + 32);
          ctx.fillStyle = 'rgba(216, 243, 220, 0.18)';
          ctx.strokeStyle = 'rgba(216, 243, 220, 0.45)';
          ctx.lineWidth = 1.5;
          drawRoundedRect(ctx, sidePad, ly, pillW, 32, 16);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#D8F3DC';
          ctx.fillText(current.eyebrow, sidePad + 16, ly + 16);
          ly += 54;

          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
          titleFit.lines.forEach((line, i) => ctx.fillText(line, sidePad, ly + tLH * i + tLH / 2));
          ly += titleFit.lines.length * tLH + 22;

          ctx.fillStyle = '#99F6E4';
          ctx.font = 'italic 500 24px Fraunces, Georgia, serif';
          ctx.fillText('“Kakabsat, umay kayon! Join our mission.”', sidePad, ly + 12);

          const kScale = Math.min(2.45, (safeH - 20) / 160, rightW / 145);
          const kCx = rightX + rightW / 2;
          const kBaseY = safeTop + safeH * 0.94;
          const spot = ctx.createRadialGradient(kCx, kBaseY - 88 * kScale, 20, kCx, kBaseY - 88 * kScale, 140 * kScale);
          spot.addColorStop(0, 'rgba(216, 243, 220, 0.28)');
          spot.addColorStop(1, 'rgba(216, 243, 220, 0)');
          ctx.fillStyle = spot;
          ctx.beginPath();
          ctx.arc(kCx, kBaseY - 88 * kScale, 140 * kScale, 0, Math.PI * 2);
          ctx.fill();

          drawKuyaLakbayOnCanvas({
            ctx,
            cx: kCx,
            baseY: kBaseY,
            scale: kScale,
            outfit: kuyaOutfit,
            action: 'wave',
            time: clampedT,
            isSpeaking: isKuyaSpeaking,
            mouthLevel: kuyaMouthLevel,
          });
        }
      }

      // ─── KUYA 1: WHY YOU NEED TO JOIN (Before → After + Kuya Lakbay) ─
      else if (current.id === 'kuya_why') {
        const splitPos = Math.max(0.14, Math.min(0.86, 0.22 + Math.sin(p * Math.PI * 0.85) * 0.58));
        drawCoverImage(ctx, imgs.debris, w, h, 1.04 + p * 0.04);
        ctx.save();
        ctx.beginPath();
        ctx.rect(w * splitPos, 0, w * (1 - splitPos), h);
        ctx.clip();
        drawCoverImage(ctx, imgs.viganClean, w, h, 1.04 + p * 0.04);
        ctx.restore();

        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(w * splitPos - 2, 0, 4, h);

        const scrim = ctx.createLinearGradient(0, safeTop, 0, h);
        scrim.addColorStop(0, 'rgba(10, 30, 22, 0.45)');
        scrim.addColorStop(0.55, 'rgba(10, 30, 22, 0.72)');
        scrim.addColorStop(1, 'rgba(9, 24, 18, 0.94)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, w, h);

        // BEFORE / AFTER badges
        const badgeY = safeTop + 4;
        const badgeW = 114;
        const badgeH = 32;
        ctx.font = '700 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        drawRoundedRect(ctx, sidePad, badgeY, badgeW, badgeH, 16);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.fillText('BEFORE', sidePad + badgeW / 2, badgeY + badgeH / 2);

        ctx.fillStyle = 'rgba(15, 118, 110, 0.92)';
        drawRoundedRect(ctx, w - sidePad - badgeW, badgeY, badgeW, badgeH, 16);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('AFTER', w - sidePad - badgeW / 2, badgeY + badgeH / 2);

        // Action matches spoken phrase: explain ("Why join?") → pick trash → plant seedling!
        const whyAction: 'wave' | 'cleanup' | 'plant' =
          p < 0.45 ? 'wave' : p < 0.72 ? 'cleanup' : 'plant';

        if (portrait) {
          const titleFit = fitWrappedFont(
            ctx,
            current.headline,
            (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
            contentW * 0.94,
            52,
            32,
            2
          );
          const tLH = titleFit.fontSize * 1.12;
          const kScale = Math.min(2.05, (safeH * 0.46) / 160);
          const kBaseY = safeBottom - 16;

          drawKuyaLakbayOnCanvas({
            ctx,
            cx: w / 2 - 12,
            baseY: kBaseY,
            scale: kScale,
            outfit: kuyaOutfit,
            action: whyAction,
            time: clampedT,
            isSpeaking: isKuyaSpeaking,
            mouthLevel: kuyaMouthLevel,
          });

          const textY = Math.max(badgeY + badgeH + 34, kBaseY - 175 * kScale - titleFit.lines.length * tLH - 52);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 17px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, w / 2, textY);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
          titleFit.lines.forEach((line, i) => ctx.fillText(line, w / 2, textY + 34 + tLH * i + tLH / 2));
        } else {
          const leftW = contentW * 0.56;
          const titleFit = fitWrappedFont(
            ctx,
            current.headline,
            (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
            leftW,
            52,
            32,
            2
          );
          const tLH = titleFit.fontSize * 1.12;
          let ly = safeTop + Math.max(46, (safeH - (34 + titleFit.lines.length * tLH + 34)) / 2);
          ctx.textAlign = 'left';
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 16px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, sidePad, ly);
          ly += 34;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
          titleFit.lines.forEach((line, i) => ctx.fillText(line, sidePad, ly + tLH * i + tLH / 2));
          ly += titleFit.lines.length * tLH + 16;
          ctx.fillStyle = '#D8F3DC';
          ctx.font = '500 20px system-ui, sans-serif';
          ctx.fillText(current.subline, sidePad, ly + 12);

          const kScale = Math.min(2.15, (safeH - 36) / 160);
          drawKuyaLakbayOnCanvas({
            ctx,
            cx: w - sidePad - 170,
            baseY: safeBottom - 12,
            scale: kScale,
            outfit: kuyaOutfit,
            action: whyAction,
            time: clampedT,
            isSpeaking: isKuyaSpeaking,
            mouthLevel: kuyaMouthLevel,
          });
        }
      }

      // ─── KUYA 2: HOW TO SIGN UP (3 Clear Steps + Kuya Lakbay) ────────
      else if (current.id === 'kuya_how') {
        drawCoverImage(ctx, imgs.cabugao, w, h, 1.07 + p * 0.04);
        const scrim = ctx.createLinearGradient(0, 0, 0, h);
        scrim.addColorStop(0, 'rgba(10, 30, 22, 0.84)');
        scrim.addColorStop(1, 'rgba(10, 42, 36, 0.94)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, w, h);
        drawParticles(ctx, w, h, clampedT, 0.6);

        const steps = [
          { num: '1', title: 'Sign In with Google', sub: 'Safe, instant sign-up in one tap' },
          { num: '2', title: 'Pick a Drive & RSVP', sub: 'Choose a barangay cleanup or planting' },
          { num: '3', title: 'Badge & Group Chat', sub: 'Get your Volunteer Badge & crew chat' },
        ];

        // Highlight each step card & switch Kuya's action right when he speaks it!
        const activeStepIdx = p < 0.19 ? -1 : p < 0.37 ? 0 : p < 0.71 ? 1 : 2;
        const howAction: 'wave' | 'sweep' | 'plant' =
          activeStepIdx === 1 ? 'sweep' : activeStepIdx === 2 ? 'wave' : 'wave';

        if (portrait) {
          let cursorY = safeTop + 8;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 17px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, w / 2, cursorY + 12);
          cursorY += 36;

          const titleFit = fitWrappedFont(
            ctx,
            current.headline,
            (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
            contentW * 0.92,
            52,
            32,
            2
          );
          const tLH = titleFit.fontSize * 1.1;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
          titleFit.lines.forEach((line, i) => ctx.fillText(line, w / 2, cursorY + tLH * i + tLH / 2));
          cursorY += titleFit.lines.length * tLH + 22;

          // 3 step cards stacked cleanly leaving room for Kuya Lakbay underneath
          const kAreaH = Math.min(245, (safeBottom - cursorY) * 0.36);
          const cardsAvail = safeBottom - cursorY - kAreaH - 18;
          const cardGap = 14;
          const cardH = Math.max(82, Math.min(112, (cardsAvail - cardGap * 2) / 3));

          steps.forEach((st, idx) => {
            const isHighlighted = activeStepIdx === idx;
            const slideStart = idx === 0 ? 0.16 : idx === 1 ? 0.34 : 0.68;
            const slideIn = Math.max(0.28, Math.min(1, (p - slideStart) / 0.12 + 0.28));
            const cy = cursorY + idx * (cardH + cardGap);
            ctx.save();
            ctx.globalAlpha = slideIn;
            ctx.fillStyle = isHighlighted ? '#ECFDF3' : 'rgba(255, 255, 255, 0.94)';
            ctx.strokeStyle = isHighlighted ? '#5EEAD4' : 'transparent';
            ctx.lineWidth = isHighlighted ? 3.5 : 0;
            drawRoundedRect(ctx, sidePad, cy, contentW, cardH, 20);
            ctx.fill();
            if (isHighlighted) ctx.stroke();

            ctx.fillStyle = isHighlighted ? '#0F766E' : '#1B4332';
            ctx.beginPath();
            ctx.arc(sidePad + 36, cy + cardH / 2, isHighlighted ? 22 : 19, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.font = '800 20px system-ui, sans-serif';
            ctx.fillText(st.num, sidePad + 36, cy + cardH / 2 + 1);

            ctx.textAlign = 'left';
            ctx.fillStyle = '#122E22';
            ctx.font = '700 22px Fraunces, Georgia, serif';
            ctx.fillText(st.title, sidePad + 72, cy + cardH * 0.36);
            ctx.fillStyle = '#475569';
            ctx.font = '500 15px system-ui, sans-serif';
            ctx.fillText(st.sub, sidePad + 72, cy + cardH * 0.69);
            ctx.restore();
          });

          const kScale = Math.min(1.55, (kAreaH - 6) / 155);
          drawKuyaLakbayOnCanvas({
            ctx,
            cx: w / 2 - 10,
            baseY: safeBottom - 8,
            scale: kScale,
            outfit: kuyaOutfit,
            action: howAction,
            time: clampedT,
            isSpeaking: isKuyaSpeaking,
            mouthLevel: kuyaMouthLevel,
          });
        } else {
          // Landscape: Steps on left | Kuya Lakbay on right
          const leftW = contentW * 0.62;
          const rightX = sidePad + leftW + 30;
          const rightW = contentW - leftW - 30;

          let ly = safeTop + 8;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 15px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, sidePad, ly + 10);
          ly += 30;

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 42px Fraunces, Georgia, serif';
          ctx.fillText('Join in 3 Simple Steps', sidePad, ly + 22);
          ly += 60;

          const cardGap = 14;
          const cardH = Math.min(92, (safeBottom - ly - 10 - cardGap * 2) / 3);
          steps.forEach((st, idx) => {
            const isHighlighted = activeStepIdx === idx;
            const slideStart = idx === 0 ? 0.16 : idx === 1 ? 0.34 : 0.68;
            const slideIn = Math.max(0.28, Math.min(1, (p - slideStart) / 0.12 + 0.28));
            const cy = ly + idx * (cardH + cardGap);
            ctx.save();
            ctx.globalAlpha = slideIn;
            ctx.fillStyle = isHighlighted ? '#ECFDF3' : 'rgba(255, 255, 255, 0.94)';
            ctx.strokeStyle = isHighlighted ? '#5EEAD4' : 'transparent';
            ctx.lineWidth = isHighlighted ? 3.5 : 0;
            drawRoundedRect(ctx, sidePad, cy, leftW, cardH, 18);
            ctx.fill();
            if (isHighlighted) ctx.stroke();

            ctx.fillStyle = isHighlighted ? '#0F766E' : '#1B4332';
            ctx.beginPath();
            ctx.arc(sidePad + 34, cy + cardH / 2, isHighlighted ? 20 : 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.font = '800 18px system-ui, sans-serif';
            ctx.fillText(st.num, sidePad + 34, cy + cardH / 2 + 1);

            ctx.textAlign = 'left';
            ctx.fillStyle = '#122E22';
            ctx.font = '700 22px Fraunces, Georgia, serif';
            ctx.fillText(st.title, sidePad + 68, cy + cardH * 0.37);
            ctx.fillStyle = '#475569';
            ctx.font = '500 15px system-ui, sans-serif';
            ctx.fillText(st.sub, sidePad + 68, cy + cardH * 0.7);
            ctx.restore();
          });

          const kScale = Math.min(2.2, (safeH - 20) / 160, rightW / 160);
          drawKuyaLakbayOnCanvas({
            ctx,
            cx: rightX + rightW / 2 - 12,
            baseY: safeBottom - 10,
            scale: kScale,
            outfit: kuyaOutfit,
            action: howAction,
            time: clampedT,
            isSpeaking: isKuyaSpeaking,
            mouthLevel: kuyaMouthLevel,
          });
        }
      }

      // ─── KUYA 3: LIVE IMPACT + PRIVACY ───────────────────────────────
      else if (current.id === 'kuya_impact') {
        drawCoverImage(ctx, imgs.hero, w, h, 1.08 - p * 0.04);
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, 'rgba(10, 32, 22, 0.91)');
        grad.addColorStop(1, 'rgba(15, 76, 70, 0.88)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        drawParticles(ctx, w, h, clampedT, 0.55);

        const useDemoSurge =
          metrics.trashKg < 50 && metrics.seedlingsPlanted < 50 && metrics.drivesCompleted < 5;
        const activeT = Math.max(0, localT - 0.15);
        const rampSpan = Math.max(4.5, current.duration - 0.9);
        const linearP = Math.min(1, activeT / rampSpan);
        const surgeP = 0.72 * (1 - Math.pow(1 - linearP, 2.2)) + 0.28 * linearP;
        const tickPulse = Math.abs(Math.sin(localT * 6.5));

        const targetTrash = useDemoSurge ? 1280 : Math.max(metrics.trashKg, 1);
        const targetSeedlings = useDemoSurge ? 2450 : Math.max(metrics.seedlingsPlanted, 1);
        const targetVolunteers = useDemoSurge
          ? Math.max(metrics.activeVolunteers, 380)
          : Math.max(metrics.activeVolunteers, 1);
        const targetDrives = useDemoSurge ? 24 : Math.max(metrics.drivesCompleted, 1);

        const stats = [
          { label: 'Trash Collected', value: `${Math.round(targetTrash * surgeP).toLocaleString()} kg`, fill: surgeP },
          { label: 'Seedlings Planted', value: Math.round(targetSeedlings * surgeP).toLocaleString(), fill: Math.min(1, surgeP * 1.04) },
          { label: 'Active Volunteers', value: Math.round(targetVolunteers * surgeP).toLocaleString(), fill: Math.min(1, surgeP * 0.96) },
          { label: 'Drives Done', value: Math.round(targetDrives * surgeP).toLocaleString(), fill: Math.min(1, surgeP * 1.02) },
        ];

        const titleFit = fitWrappedFont(
          ctx,
          current.headline,
          (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
          contentW * 0.92,
          portrait ? 50 : 44,
          30,
          2
        );
        const tLH = titleFit.fontSize * 1.12;

        if (portrait) {
          let cursorY = safeTop + 10;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 17px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, w / 2, cursorY + 10);
          cursorY += 34;

          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
          titleFit.lines.forEach((line, i) => ctx.fillText(line, w / 2, cursorY + tLH * i + tLH / 2));
          cursorY += titleFit.lines.length * tLH + 22;

          const gap = 14;
          const cardW = (contentW - gap) / 2;
          const cardH = Math.min(148, (safeBottom - cursorY) * 0.25);
          stats.forEach((st, idx) => {
            const x = sidePad + (idx % 2) * (cardW + gap);
            const cy = cursorY + Math.floor(idx / 2) * (cardH + gap);
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.strokeStyle = `rgba(94, 234, 212, ${0.32 + 0.28 * tickPulse})`;
            ctx.lineWidth = 2;
            drawRoundedRect(ctx, x, cy, cardW, cardH, 20);
            ctx.fill();
            ctx.stroke();

            ctx.save();
            drawRoundedRect(ctx, x, cy, cardW, cardH, 20);
            ctx.clip();
            ctx.fillStyle = '#5EEAD4';
            ctx.fillRect(x, cy + cardH - 5, cardW * st.fill, 5);
            ctx.restore();

            ctx.textAlign = 'center';
            ctx.fillStyle = '#D8F3DC';
            ctx.font = '600 15px system-ui, sans-serif';
            ctx.fillText(st.label, x + cardW / 2, cy + cardH * 0.3);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '700 38px Fraunces, Georgia, serif';
            ctx.fillText(st.value, x + cardW / 2, cy + cardH * 0.65);
          });

          const gridBottom = cursorY + cardH * 2 + gap;
          const kAvail = Math.max(150, safeBottom - gridBottom - 10);
          const kScale = Math.min(1.65, kAvail / 160);
          const impactAction = p < 0.56 ? 'recycle' : 'sweep';
          drawKuyaLakbayOnCanvas({
            ctx,
            cx: w / 2,
            baseY: safeBottom - 8,
            scale: kScale,
            outfit: kuyaOutfit,
            action: impactAction,
            time: clampedT,
            isSpeaking: isKuyaSpeaking,
            mouthLevel: kuyaMouthLevel,
          });
          if (p >= 0.56) {
            ctx.save();
            ctx.fillStyle = 'rgba(216, 243, 220, 0.94)';
            drawRoundedRect(ctx, w / 2 - 154, gridBottom + 10, 308, 34, 17);
            ctx.fill();
            ctx.fillStyle = '#1B4332';
            ctx.textAlign = 'center';
            ctx.font = '700 13px system-ui, sans-serif';
            ctx.fillText('RA 10173 Private · Protected Photos', w / 2, gridBottom + 27);
            ctx.restore();
          }
        } else {
          const leftW = contentW * 0.64;
          const rightX = sidePad + leftW + 24;
          const rightW = contentW - leftW - 24;

          let ly = safeTop + 12;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 16px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, sidePad, ly + 10);
          ly += 34;

          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
          ctx.fillText('Pudno nga Epekto, Makita ti Amin', sidePad, ly + 22);
          ly += 62;

          const gap = 14;
          const cardW = (leftW - gap) / 2;
          const cardH = Math.min(132, (safeBottom - ly - 32 - gap) / 2);
          stats.forEach((st, idx) => {
            const x = sidePad + (idx % 2) * (cardW + gap);
            const cy = ly + Math.floor(idx / 2) * (cardH + gap);
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.strokeStyle = `rgba(94, 234, 212, ${0.32 + 0.28 * tickPulse})`;
            ctx.lineWidth = 2;
            drawRoundedRect(ctx, x, cy, cardW, cardH, 20);
            ctx.fill();
            ctx.stroke();

            ctx.save();
            drawRoundedRect(ctx, x, cy, cardW, cardH, 20);
            ctx.clip();
            ctx.fillStyle = '#5EEAD4';
            ctx.fillRect(x, cy + cardH - 5, cardW * st.fill, 5);
            ctx.restore();

            ctx.textAlign = 'center';
            ctx.fillStyle = '#D8F3DC';
            ctx.font = '600 15px system-ui, sans-serif';
            ctx.fillText(st.label, x + cardW / 2, cy + cardH * 0.3);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '700 36px Fraunces, Georgia, serif';
            ctx.fillText(st.value, x + cardW / 2, cy + cardH * 0.65);
          });

          const impactAction = p < 0.56 ? 'recycle' : 'sweep';
          if (p >= 0.56) {
            const py = ly + cardH * 2 + gap + 18;
            ctx.save();
            ctx.fillStyle = 'rgba(216, 243, 220, 0.94)';
            drawRoundedRect(ctx, sidePad, py, 326, 34, 17);
            ctx.fill();
            ctx.fillStyle = '#1B4332';
            ctx.textAlign = 'center';
            ctx.font = '700 13px system-ui, sans-serif';
            ctx.fillText('RA 10173 Private · Protected Photos', sidePad + 163, py + 17);
            ctx.restore();
          }
          const kScale = Math.min(2.15, (safeH - 22) / 160, rightW / 155);
          drawKuyaLakbayOnCanvas({
            ctx,
            cx: rightX + rightW / 2,
            baseY: safeBottom - 10,
            scale: kScale,
            outfit: kuyaOutfit,
            action: impactAction,
            time: clampedT,
            isSpeaking: isKuyaSpeaking,
            mouthLevel: kuyaMouthLevel,
          });
        }
      }

      // ─── KUYA 4: LIVING TREE GROWTH ──────────────────────────────────
      else if (current.id === 'kuya_grow') {
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#0C241B');
        bg.addColorStop(0.55, '#1B4332');
        bg.addColorStop(1, '#0F766E');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        drawParticles(ctx, w, h, clampedT, 0.85);

        const treeStageP = Math.min(1, p * 1.15);

        // Action matches spoken phrase: plant seed → water tree → wave ("install on your phone!")
        const growAction: 'plant' | 'water' | 'wave' =
          p < 0.48 ? 'plant' : p < 0.78 ? 'water' : 'wave';

        if (portrait) {
          let cursorY = safeTop + 10;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 17px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, w / 2, cursorY + 12);
          cursorY += 36;

          const titleFit = fitWrappedFont(
            ctx,
            current.headline,
            (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
            contentW * 0.92,
            54,
            32,
            2
          );
          const tLH = titleFit.fontSize * 1.1;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
          titleFit.lines.forEach((line, i) => ctx.fillText(line, w / 2, cursorY + tLH * i + tLH / 2));
          cursorY += titleFit.lines.length * tLH + 14;

          ctx.fillStyle = '#D8F3DC';
          ctx.font = 'italic 500 21px Fraunces, Georgia, serif';
          ctx.fillText('“Maysa a bukel, maysa a namnama.”', w / 2, cursorY + 10);

          if (p >= 0.78) {
            ctx.save();
            ctx.fillStyle = '#FFFFFF';
            drawRoundedRect(ctx, w / 2 - 148, cursorY + 34, 296, 38, 19);
            ctx.fill();
            ctx.fillStyle = '#1B4332';
            ctx.font = '700 15px system-ui, sans-serif';
            ctx.fillText('Install App Right on Your Phone', w / 2, cursorY + 53);
            ctx.restore();
          }

          const stageY = safeBottom - 16;
          drawGrowingTreeVector(ctx, w / 2 + 120, stageY - 12, Math.min(1.38, (safeBottom - cursorY) / 310), treeStageP);
          const spout = drawKuyaLakbayOnCanvas({
            ctx,
            cx: w / 2 - 115,
            baseY: stageY,
            scale: Math.min(1.92, (safeBottom - cursorY) / 235),
            outfit: kuyaOutfit,
            action: growAction,
            time: clampedT,
            isSpeaking: isKuyaSpeaking,
            mouthLevel: kuyaMouthLevel,
            suppressGroundProp: true,
          });
          if (growAction === 'water' && spout) {
            drawWateringStream({
              ctx,
              fromX: spout.x,
              fromY: spout.y,
              toX: w / 2 + 100,
              toY: stageY - 60,
              time: clampedT,
              intensity: 1,
            });
          }
        } else {
          const leftW = contentW * 0.44;
          let ly = safeTop + Math.max(0, (safeH - 180) / 2);
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 16px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, sidePad, ly + 10);
          ly += 38;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 50px Fraunces, Georgia, serif';
          ctx.fillText('Plant a Seed.', sidePad, ly + 26);
          ctx.fillText('Grow Your Tree.', sidePad, ly + 82);
          ly += 126;
          ctx.fillStyle = '#D8F3DC';
          ctx.font = 'italic 500 22px Fraunces, Georgia, serif';
          ctx.fillText('“Maysa a bukel, maysa a namnama.”', sidePad, ly + 12);

          if (p >= 0.78) {
            ctx.save();
            ctx.fillStyle = '#FFFFFF';
            drawRoundedRect(ctx, sidePad, ly + 42, 296, 38, 19);
            ctx.fill();
            ctx.fillStyle = '#1B4332';
            ctx.textAlign = 'center';
            ctx.font = '700 15px system-ui, sans-serif';
            ctx.fillText('Install App Right on Your Phone', sidePad + 148, ly + 61);
            ctx.restore();
          }

          const stageBaseY = safeBottom - 16;
          drawGrowingTreeVector(ctx, sidePad + leftW + 390, stageBaseY - 10, 1.45, treeStageP);
          const spout = drawKuyaLakbayOnCanvas({
            ctx,
            cx: sidePad + leftW + 175,
            baseY: stageBaseY,
            scale: 1.9,
            outfit: kuyaOutfit,
            action: growAction,
            time: clampedT,
            isSpeaking: isKuyaSpeaking,
            mouthLevel: kuyaMouthLevel,
            suppressGroundProp: true,
          });
          if (growAction === 'water' && spout) {
            drawWateringStream({
              ctx,
              fromX: spout.x,
              fromY: spout.y,
              toX: sidePad + leftW + 370,
              toY: stageBaseY - 62,
              time: clampedT,
              intensity: 1,
            });
          }
        }
      }

      // ─── KUYA 5: SIGNATURE FINALE — WATERING THE UGAT NG LAKBAY LOGO ─
      else if (current.id === 'kuya_finale') {
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#0A2218');
        bg.addColorStop(0.5, '#1B4332');
        bg.addColorStop(1, '#0F766E');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        drawParticles(ctx, w, h, clampedT, 0.9);

        // Waves during "Umay kayon, Ilocos Sur — agkaykaysa tayo!", then pours RIGHT ON CUE ("Let's water the future together!")
        const wateringStartSec = Math.min(3.05, current.duration * 0.22);
        const isWateringNow = localT >= wateringStartSec;
        const waterGrowth = isWateringNow
          ? Math.max(0, Math.min(1, (localT - wateringStartSec) / 5.5))
          : 0;
        const revealAlpha = Math.max(0, Math.min(1, (localT - 0.25) / 0.85));
        const pulse = 1 + Math.sin(clampedT * 3.6) * 0.035;

        if (portrait) {
          let cursorY = safeTop + 6;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          // Eyebrow
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 17px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, w / 2, cursorY + 12);
          cursorY += 36;

          // Stage: Kuya Lakbay on the left watering the circular Ugat ng Lakbay logo plant on the right!
          const logoR = 96;
          const stageH = 268;
          const logoCx = w / 2 + 108;
          const logoCy = cursorY + 132;
          const kCx = w / 2 - 122;
          const kBaseY = cursorY + stageH - 8;

          drawUgatLogoEmblem({
            ctx,
            cx: logoCx,
            cy: logoCy,
            radius: logoR,
            growthProgress: waterGrowth,
            time: clampedT,
          });

          const spout = drawKuyaLakbayOnCanvas({
            ctx,
            cx: kCx,
            baseY: kBaseY,
            scale: 1.48,
            outfit: kuyaOutfit,
            action: isWateringNow ? 'water' : 'wave',
            time: clampedT,
            isSpeaking: isKuyaSpeaking,
            mouthLevel: kuyaMouthLevel,
            suppressGroundProp: true,
          });

          if (isWateringNow && spout) {
            drawWateringStream({
              ctx,
              fromX: spout.x,
              fromY: spout.y,
              toX: logoCx,
              toY: logoCy + 10,
              time: clampedT,
              intensity: Math.min(1, (localT - wateringStartSec) * 2.2),
            });
          }

          cursorY += stageH + 6;

          // Prominent Ugat ng Lakbay Wordmark Reveal!
          ctx.save();
          ctx.globalAlpha = revealAlpha;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 50px Fraunces, Georgia, serif';
          ctx.fillText(settings.appName || 'Ugat ng Lakbay', w / 2, cursorY + 26);
          cursorY += 56;

          ctx.fillStyle = '#D8F3DC';
          ctx.font = 'italic 500 20px Fraunces, Georgia, serif';
          ctx.fillText('Every step leaves a root. Every root builds a future.', w / 2, cursorY + 10);
          cursorY += 38;
          ctx.restore();

          // URL pinned neatly above safeBottom
          const urlFit = fitWrappedFont(ctx, safeQrUrl, (sz) => `600 ${sz}px system-ui, sans-serif`, contentW, 16, 12, 1);
          const urlY = safeBottom - 12;

          // Compact scannable QR card in the exact remaining vertical space
          const availQrH = Math.max(190, urlY - 22 - cursorY);
          const pad = 16;
          const ctaH = 44;
          const qrSize = Math.max(145, Math.min(255, availQrH - pad * 2 - ctaH));
          const cardW = qrSize + pad * 2;
          const cardH = qrSize + pad * 2 + ctaH;
          const cardX = (w - cardW) / 2;
          const cardY = cursorY + (availQrH - cardH) / 2;

          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.34)';
          ctx.shadowBlur = 28;
          ctx.shadowOffsetY = 10;
          ctx.fillStyle = '#FFFFFF';
          drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
          ctx.fill();
          ctx.restore();

          if (qrCanvasRef.current) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(qrCanvasRef.current, cardX + pad, cardY + pad, qrSize, qrSize);
            ctx.imageSmoothingEnabled = true;
          }

          ctx.save();
          ctx.translate(w / 2, cardY + pad + qrSize + ctaH / 2 + 2);
          ctx.scale(pulse, pulse);
          const pillW = Math.min(cardW - 22, 224);
          ctx.fillStyle = '#1B4332';
          drawRoundedRect(ctx, -pillW / 2, -16, pillW, 32, 16);
          ctx.fill();
          ctx.fillStyle = '#D8F3DC';
          ctx.font = '800 13px system-ui, sans-serif';
          ctx.fillText('SCAN NOW · UMAY KAYON!', 0, 0);
          ctx.restore();

          ctx.fillStyle = '#D8F3DC';
          ctx.font = `600 ${urlFit.fontSize}px system-ui, sans-serif`;
          ctx.fillText(urlFit.lines[0] ?? safeQrUrl, w / 2, urlY);
        } else {
          // Landscape 2-column: Left = Kuya watering the big Ugat ng Lakbay logo + Wordmark | Right = QR
          const leftW = contentW * 0.6;
          const rightX = sidePad + leftW + 34;
          const rightW = contentW - leftW - 34;

          const logoR = 112;
          const logoCx = sidePad + leftW * 0.67;
          const logoCy = safeTop + safeH * 0.36;
          const kCx = sidePad + leftW * 0.27;
          const kBaseY = logoCy + 128;

          drawUgatLogoEmblem({
            ctx,
            cx: logoCx,
            cy: logoCy,
            radius: logoR,
            growthProgress: waterGrowth,
            time: clampedT,
          });

          const spout = drawKuyaLakbayOnCanvas({
            ctx,
            cx: kCx,
            baseY: kBaseY,
            scale: 1.56,
            outfit: kuyaOutfit,
            action: isWateringNow ? 'water' : 'wave',
            time: clampedT,
            isSpeaking: isKuyaSpeaking,
            mouthLevel: kuyaMouthLevel,
            suppressGroundProp: true,
          });

          if (isWateringNow && spout) {
            drawWateringStream({
              ctx,
              fromX: spout.x,
              fromY: spout.y,
              toX: logoCx,
              toY: logoCy + 12,
              time: clampedT,
              intensity: Math.min(1, (localT - wateringStartSec) * 2.2),
            });
          }

          // Official Wordmark proudly beneath the watered logo!
          const brandCenterX = sidePad + leftW / 2;
          const wordmarkY = Math.min(safeBottom - 54, kBaseY + 42);
          ctx.save();
          ctx.globalAlpha = revealAlpha;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 48px Fraunces, Georgia, serif';
          ctx.fillText(settings.appName || 'Ugat ng Lakbay', brandCenterX, wordmarkY);
          ctx.fillStyle = '#D8F3DC';
          ctx.font = 'italic 500 19px Fraunces, Georgia, serif';
          ctx.fillText('Every step leaves a root. Every root builds a future.', brandCenterX, wordmarkY + 34);
          ctx.restore();

          // Right column: Ilocano CTA + Scannable QR Card
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const qrCenterX = rightX + rightW / 2;

          const pad = 18;
          const ctaH = 48;
          const headerH = 68;
          const urlH = 26;
          const qrSize = Math.max(160, Math.min(278, rightW - pad * 2, safeH - headerH - urlH - pad * 2 - ctaH - 18));
          const cardW = qrSize + pad * 2;
          const cardH = qrSize + pad * 2 + ctaH;
          const totalRightH = headerH + cardH + 16 + urlH;
          const ry = safeTop + Math.max(0, (safeH - totalRightH) / 2);

          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 15px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, qrCenterX, ry + 12);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 32px Fraunces, Georgia, serif';
          ctx.fillText('Agyamanak Unay!', qrCenterX, ry + 44);

          const cardX = qrCenterX - cardW / 2;
          const cardY = ry + headerH;
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.34)';
          ctx.shadowBlur = 28;
          ctx.shadowOffsetY = 10;
          ctx.fillStyle = '#FFFFFF';
          drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
          ctx.fill();
          ctx.restore();

          if (qrCanvasRef.current) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(qrCanvasRef.current, cardX + pad, cardY + pad, qrSize, qrSize);
            ctx.imageSmoothingEnabled = true;
          }

          ctx.save();
          ctx.translate(qrCenterX, cardY + pad + qrSize + ctaH / 2);
          ctx.scale(pulse, pulse);
          const pillW = Math.min(cardW - 24, 232);
          ctx.fillStyle = '#1B4332';
          drawRoundedRect(ctx, -pillW / 2, -16, pillW, 32, 16);
          ctx.fill();
          ctx.fillStyle = '#D8F3DC';
          ctx.font = '800 13px system-ui, sans-serif';
          ctx.fillText('SCAN NOW · SIGN UP', 0, 0);
          ctx.restore();

          const urlFit = fitWrappedFont(ctx, safeQrUrl, (sz) => `600 ${sz}px system-ui, sans-serif`, rightW, 14, 11, 2);
          ctx.fillStyle = 'rgba(255,255,255,0.82)';
          ctx.font = `600 ${urlFit.fontSize}px system-ui, sans-serif`;
          ctx.fillText(urlFit.lines[0] ?? safeQrUrl, qrCenterX, cardY + cardH + 22);
        }
      }

      // ─── SCENE 0: HOOK (CLASSIC EDITION) ─────────────────────────────
      else if (current.id === 'hook') {
        drawCoverImage(ctx, imgs.hero, w, h, 1.04 + p * 0.07, 0, -0.02 * p);
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, 'rgba(10, 30, 22, 0.74)');
        grad.addColorStop(0.5, 'rgba(18, 46, 34, 0.56)');
        grad.addColorStop(1, 'rgba(9, 25, 20, 0.9)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        drawParticles(ctx, w, h, clampedT, 0.9);

        const iconSize = portrait ? 108 : 82;
        const eyebrowH = portrait ? 38 : 34;
        const titleFit = fitWrappedFont(
          ctx,
          current.headline,
          (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
          contentW * 0.92,
          portrait ? 74 : 68,
          44,
          2
        );
        const titleLineH = titleFit.fontSize * 1.1;
        const taglineText = `“${settings.tagline || current.subline}”`;
        const tagFit = fitWrappedFont(
          ctx,
          taglineText,
          (sz) => `italic 500 ${sz}px Fraunces, Georgia, serif`,
          contentW * 0.88,
          portrait ? 30 : 26,
          20,
          3
        );
        const tagLineH = tagFit.fontSize * 1.28;

        const gap1 = portrait ? 30 : 20;
        const gap2 = portrait ? 28 : 18;
        const gap3 = portrait ? 24 : 16;
        const totalStackH =
          iconSize +
          gap1 +
          eyebrowH +
          gap2 +
          titleFit.lines.length * titleLineH +
          gap3 +
          tagFit.lines.length * tagLineH;

        let cursorY = safeTop + Math.max(0, (safeH - totalStackH) / 2);
        const cx = w / 2;

        ctx.save();
        ctx.globalAlpha = easeOut;
        const lift = (1 - easeOut) * 20;

        // App icon
        if (imgs.icon && imgs.icon.complete) {
          ctx.save();
          drawRoundedRect(ctx, cx - iconSize / 2, cursorY + lift, iconSize, iconSize, portrait ? 26 : 20);
          ctx.clip();
          ctx.drawImage(imgs.icon, cx - iconSize / 2, cursorY + lift, iconSize, iconSize);
          ctx.restore();
          ctx.strokeStyle = 'rgba(216, 243, 220, 0.72)';
          ctx.lineWidth = 3.5;
          drawRoundedRect(ctx, cx - iconSize / 2, cursorY + lift, iconSize, iconSize, portrait ? 26 : 20);
          ctx.stroke();
        }
        cursorY += iconSize + gap1;

        // Eyebrow pill
        ctx.font = `700 ${portrait ? 18 : 15}px system-ui, -apple-system, sans-serif`;
        const pillW = Math.min(contentW, ctx.measureText(current.eyebrow).width + 40);
        ctx.fillStyle = 'rgba(216, 243, 220, 0.18)';
        ctx.strokeStyle = 'rgba(216, 243, 220, 0.45)';
        ctx.lineWidth = 1.5;
        drawRoundedRect(ctx, cx - pillW / 2, cursorY + lift, pillW, eyebrowH, eyebrowH / 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#D8F3DC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(current.eyebrow, cx, cursorY + lift + eyebrowH / 2);
        cursorY += eyebrowH + gap2;

        // Title
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
        titleFit.lines.forEach((line, i) => {
          ctx.fillText(line, cx, cursorY + lift + titleLineH * i + titleLineH / 2);
        });
        cursorY += titleFit.lines.length * titleLineH + gap3;

        // Wrapped tagline
        ctx.fillStyle = '#99F6E4';
        ctx.font = `italic 500 ${tagFit.fontSize}px Fraunces, Georgia, serif`;
        tagFit.lines.forEach((line, i) => {
          ctx.fillText(line, cx, cursorY + lift + tagLineH * i + tagLineH / 2);
        });
        ctx.restore();
      }

      // ─── SCENE 1: WHY IT WAS BUILT (Before → After Wipe) ─────────────
      else if (current.id === 'why') {
        const splitPos = Math.max(0.12, Math.min(0.88, 0.2 + Math.sin(p * Math.PI * 0.85) * 0.62));
        drawCoverImage(ctx, imgs.debris, w, h, 1.04 + p * 0.04);
        ctx.save();
        ctx.beginPath();
        ctx.rect(w * splitPos, 0, w * (1 - splitPos), h);
        ctx.clip();
        drawCoverImage(ctx, imgs.viganClean, w, h, 1.04 + p * 0.04);
        ctx.restore();

        // Divider + tasteful handle dot
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fillRect(w * splitPos - 2, 0, 4, h);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(w * splitPos, safeTop + safeH * 0.3, portrait ? 18 : 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F766E';
        ctx.font = '700 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⇄', w * splitPos, safeTop + safeH * 0.3);

        // BEFORE / AFTER pills placed strictly inside safeTop
        const badgeY = safeTop + 6;
        const badgeW = 122;
        const badgeH = 34;
        ctx.font = '700 15px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        drawRoundedRect(ctx, sidePad, badgeY, badgeW, badgeH, 17);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.fillText('BEFORE', sidePad + badgeW / 2, badgeY + badgeH / 2);

        ctx.fillStyle = 'rgba(15, 118, 110, 0.9)';
        drawRoundedRect(ctx, w - sidePad - badgeW, badgeY, badgeW, badgeH, 17);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('AFTER', w - sidePad - badgeW / 2, badgeY + badgeH / 2);

        // Readability gradient anchored smoothly over lower half
        const scrim = ctx.createLinearGradient(0, safeTop + safeH * 0.25, 0, h);
        scrim.addColorStop(0, 'rgba(10, 30, 22, 0)');
        scrim.addColorStop(0.42, 'rgba(10, 30, 22, 0.68)');
        scrim.addColorStop(1, 'rgba(9, 24, 18, 0.94)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, w, h);

        // Bottom-anchored text block strictly above safeBottom
        const titleFit = fitWrappedFont(
          ctx,
          current.headline,
          (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
          contentW * 0.94,
          portrait ? 62 : 56,
          36,
          2
        );
        const subFit = fitWrappedFont(
          ctx,
          current.subline,
          (sz) => `500 ${sz}px system-ui, sans-serif`,
          contentW * 0.9,
          portrait ? 26 : 22,
          17,
          2
        );
        const tLH = titleFit.fontSize * 1.12;
        const sLH = subFit.fontSize * 1.3;
        const blockH = 28 + 12 + titleFit.lines.length * tLH + 14 + subFit.lines.length * sLH;
        let y = safeBottom - blockH - (portrait ? 26 : 16);

        ctx.save();
        ctx.globalAlpha = easeOut;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#99F6E4';
        ctx.font = `700 ${portrait ? 18 : 16}px system-ui, sans-serif`;
        ctx.fillText(current.eyebrow, w / 2, y + 12);
        y += 38;

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
        titleFit.lines.forEach((line, i) => ctx.fillText(line, w / 2, y + tLH * i + tLH / 2));
        y += titleFit.lines.length * tLH + 14;

        ctx.fillStyle = '#D8F3DC';
        ctx.font = `500 ${subFit.fontSize}px system-ui, sans-serif`;
        subFit.lines.forEach((line, i) => ctx.fillText(line, w / 2, y + sLH * i + sLH / 2));
        ctx.restore();
      }

      // ─── SCENE 2: INTERACTIVE MAP & RSVP ─────────────────────────────
      else if (current.id === 'map') {
        drawCoverImage(ctx, imgs.cabugao, w, h, 1.07 + p * 0.05, -0.02 * p, 0);
        const scrim = ctx.createLinearGradient(0, 0, 0, h);
        scrim.addColorStop(0, 'rgba(10, 30, 22, 0.78)');
        scrim.addColorStop(0.6, 'rgba(15, 48, 38, 0.68)');
        scrim.addColorStop(1, 'rgba(9, 24, 18, 0.94)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, w, h);
        drawParticles(ctx, w, h, clampedT, 0.7);

        const titleFit = fitWrappedFont(
          ctx,
          current.headline,
          (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
          contentW * 0.94,
          portrait ? 60 : 52,
          36,
          2
        );
        const tLH = titleFit.fontSize * 1.1;
        const headBlockH = 30 + 10 + titleFit.lines.length * tLH;

        const cards = [
          { tag: 'COASTAL CLEANUP', title: 'Vigan Shoreline Sweep', sub: '1-Tap RSVP · Chat Unlocked' },
          { tag: 'MANGROVE PLANTING', title: 'Cabugao Estuary Drive', sub: 'Pinned on Live Map' },
          { tag: 'REFORESTATION', title: 'Bantay Watershed Ridge', sub: 'Crew Updates in Real Time' },
        ];

        const gapHeaderCards = portrait ? 42 : 28;
        const cardGap = portrait ? 20 : 20;
        const cardW = portrait ? contentW : (contentW - cardGap * 2) / 3;
        const cardH = portrait
          ? Math.min(138, (safeH - headBlockH - gapHeaderCards - cardGap * 2) / 3)
          : Math.min(196, safeH - headBlockH - gapHeaderCards - 12);
        const cardsBlockH = portrait ? cardH * 3 + cardGap * 2 : cardH;
        const totalH = headBlockH + gapHeaderCards + cardsBlockH;

        let y = safeTop + Math.max(0, (safeH - totalH) / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#99F6E4';
        ctx.font = `700 ${portrait ? 18 : 16}px system-ui, sans-serif`;
        ctx.fillText(current.eyebrow, w / 2, y + 12);
        y += 38;

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
        titleFit.lines.forEach((line, i) => ctx.fillText(line, w / 2, y + tLH * i + tLH / 2));
        y += titleFit.lines.length * tLH + gapHeaderCards;

        cards.forEach((c, idx) => {
          const slideIn = Math.max(0, Math.min(1, (localT - idx * 0.28) / 0.52));
          const easeCard = 1 - Math.pow(1 - slideIn, 3);
          const x = portrait ? sidePad : sidePad + idx * (cardW + cardGap);
          const cy = portrait ? y + idx * (cardH + cardGap) : y;

          ctx.save();
          ctx.globalAlpha = easeCard;
          ctx.translate(0, (1 - easeCard) * 24);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
          drawRoundedRect(ctx, x, cy, cardW, cardH, 22);
          ctx.fill();

          if (portrait) {
            ctx.fillStyle = idx === 1 ? '#1B4332' : '#0F766E';
            ctx.beginPath();
            ctx.arc(x + 38, cy + cardH / 2, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(x + 38, cy + cardH / 2, 6, 0, Math.PI * 2);
            ctx.fill();

            const tx = x + 74;
            const tw = cardW - 94;
            ctx.textAlign = 'left';
            ctx.fillStyle = '#0F766E';
            ctx.font = '700 13px system-ui, sans-serif';
            ctx.fillText(c.tag, tx, cy + cardH * 0.26);

            const ctFit = fitWrappedFont(ctx, c.title, (sz) => `700 ${sz}px Fraunces, Georgia, serif`, tw, 24, 17, 1);
            ctx.fillStyle = '#122E22';
            ctx.font = `700 ${ctFit.fontSize}px Fraunces, Georgia, serif`;
            ctx.fillText(ctFit.lines[0] ?? c.title, tx, cy + cardH * 0.53);

            ctx.fillStyle = '#475569';
            ctx.font = '500 15px system-ui, sans-serif';
            ctx.fillText(c.sub, tx, cy + cardH * 0.78);
          } else {
            const padX = 24;
            const tw = cardW - padX * 2;
            ctx.fillStyle = idx === 1 ? '#1B4332' : '#0F766E';
            ctx.beginPath();
            ctx.arc(x + padX + 14, cy + 34, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(x + padX + 14, cy + 34, 4.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.textAlign = 'left';
            ctx.fillStyle = '#0F766E';
            ctx.font = '700 13px system-ui, sans-serif';
            ctx.fillText(c.tag, x + padX + 38, cy + 34);

            const ctFit = fitWrappedFont(ctx, c.title, (sz) => `700 ${sz}px Fraunces, Georgia, serif`, tw, 25, 18, 2);
            ctx.fillStyle = '#122E22';
            ctx.font = `700 ${ctFit.fontSize}px Fraunces, Georgia, serif`;
            const ctLH = ctFit.fontSize * 1.18;
            ctFit.lines.forEach((line, li) => ctx.fillText(line, x + padX, cy + 78 + li * ctLH));

            ctx.fillStyle = '#475569';
            ctx.font = '500 15px system-ui, sans-serif';
            ctx.fillText(c.sub, x + padX, cy + cardH - 26);
          }
          ctx.restore();
        });
      }

      // ─── SCENE 3: LIVE IMPACT TRACKER ────────────────────────────────
      else if (current.id === 'impact') {
        drawCoverImage(ctx, imgs.hero, w, h, 1.1 - p * 0.04);
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, 'rgba(10, 32, 22, 0.9)');
        grad.addColorStop(1, 'rgba(15, 76, 70, 0.88)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        drawParticles(ctx, w, h, clampedT, 0.55);

        const titleFit = fitWrappedFont(
          ctx,
          current.headline,
          (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
          contentW * 0.94,
          portrait ? 58 : 52,
          34,
          2
        );
        const tLH = titleFit.fontSize * 1.12;
        const headBlockH = 34 + 10 + titleFit.lines.length * tLH;

        // If the live database is still near launch/zero, animate engaging rising showcase numbers
        // so the video unmistakably demonstrates how the live tracker surges upward in real time!
        const useDemoSurge =
          metrics.trashKg < 50 &&
          metrics.seedlingsPlanted < 50 &&
          metrics.drivesCompleted < 5;

        // Fast continuous ramp that keeps climbing smoothly across the full scene (no flat stall!)
        const activeT = Math.max(0, localT - 0.15);
        const rampSpan = Math.max(4.5, current.duration - 0.9);
        const linearP = Math.min(1, activeT / rampSpan);
        // Quick initial burst + lively continuous climb right to the end of the scene
        const surgeP = 0.72 * (1 - Math.pow(1 - linearP, 2.2)) + 0.28 * linearP;
        // Subtle rhythmic odometer step tick
        const tickPulse = Math.abs(Math.sin(localT * 6.5));

        const targetTrash = useDemoSurge ? 1280 : Math.max(metrics.trashKg, 1);
        const targetSeedlings = useDemoSurge ? 2450 : Math.max(metrics.seedlingsPlanted, 1);
        const targetVolunteers = useDemoSurge ? Math.max(metrics.activeVolunteers, 380) : Math.max(metrics.activeVolunteers, 1);
        const targetDrives = useDemoSurge ? 24 : Math.max(metrics.drivesCompleted, 1);

        const curTrash = Math.round(targetTrash * surgeP);
        const curSeedlings = Math.round(targetSeedlings * surgeP);
        const curVolunteers = Math.round(targetVolunteers * surgeP);
        const curDrives = Math.round(targetDrives * surgeP);

        const stats = [
          {
            label: 'Trash Collected',
            value: `${curTrash.toLocaleString()} kg`,
            note: 'Weighed & logged',
            delta: useDemoSurge ? '+14 kg' : `+${Math.max(1, Math.round(targetTrash * 0.04))} kg`,
            fill: surgeP,
          },
          {
            label: 'Seedlings Planted',
            value: curSeedlings.toLocaleString(),
            note: 'Mangroves & trees',
            delta: useDemoSurge ? '+28' : `+${Math.max(1, Math.round(targetSeedlings * 0.04))}`,
            fill: Math.min(1, surgeP * 1.04),
          },
          {
            label: 'Active Volunteers',
            value: curVolunteers.toLocaleString(),
            note: 'Joined drives',
            delta: useDemoSurge ? '+6' : `+${Math.max(1, Math.round(targetVolunteers * 0.03))}`,
            fill: Math.min(1, surgeP * 0.96),
          },
          {
            label: 'Drives Done',
            value: curDrives.toLocaleString(),
            note: 'Verified sites',
            delta: '+1',
            fill: Math.min(1, surgeP * 1.02),
          },
        ];

        const cols = portrait ? 2 : 4;
        const rows = Math.ceil(stats.length / cols);
        const gap = 18;
        const gapHeaderGrid = portrait ? 38 : 28;
        const demoNoteH = useDemoSurge ? 28 : 0;
        const cardW = (contentW - gap * (cols - 1)) / cols;
        const cardH = Math.min(
          portrait ? 196 : 202,
          (safeH - headBlockH - gapHeaderGrid - demoNoteH - gap * (rows - 1)) / rows
        );
        const gridH = cardH * rows + gap * (rows - 1);
        const totalH = headBlockH + gapHeaderGrid + gridH + demoNoteH;

        let y = safeTop + Math.max(0, (safeH - totalH) / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Eyebrow with pulsing LIVE dot
        const eyebrowText = current.eyebrow;
        ctx.font = `700 ${portrait ? 18 : 16}px system-ui, sans-serif`;
        const ew = ctx.measureText(eyebrowText).width;
        const dotX = w / 2 - ew / 2 - 14;
        ctx.save();
        ctx.fillStyle = `rgba(94, 234, 212, ${0.45 + 0.55 * tickPulse})`;
        ctx.beginPath();
        ctx.arc(dotX, y + 12, 5 + tickPulse * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#99F6E4';
        ctx.fillText(eyebrowText, w / 2 + 6, y + 12);
        y += 40;

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
        titleFit.lines.forEach((line, i) => ctx.fillText(line, w / 2, y + tLH * i + tLH / 2));
        y += titleFit.lines.length * tLH + gapHeaderGrid;

        stats.forEach((st, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const x = sidePad + col * (cardW + gap);
          const cy = y + row * (cardH + gap);
          const pop = Math.max(0, Math.min(1, (localT - idx * 0.09) / 0.35));

          // Rhythmic floating "+delta" burst per card while counter is rising
          const cycle = (localT * 1.15 + idx * 0.37) % 1;
          const deltaAlpha = linearP < 0.98 ? Math.sin(cycle * Math.PI) * 0.95 : 0;
          const deltaLift = cycle * 16;

          ctx.save();
          ctx.globalAlpha = pop;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.strokeStyle =
            linearP < 0.98
              ? `rgba(94, 234, 212, ${0.3 + 0.35 * Math.sin(cycle * Math.PI)})`
              : 'rgba(216, 243, 220, 0.38)';
          ctx.lineWidth = 2;
          drawRoundedRect(ctx, x, cy, cardW, cardH, 24);
          ctx.fill();
          ctx.stroke();

          // Live rising progress bar clipped neatly along bottom inside card
          ctx.save();
          drawRoundedRect(ctx, x, cy, cardW, cardH, 24);
          ctx.clip();
          ctx.fillStyle = 'rgba(94, 234, 212, 0.18)';
          ctx.fillRect(x, cy + cardH - 6, cardW, 6);
          ctx.fillStyle = '#5EEAD4';
          ctx.fillRect(x, cy + cardH - 6, cardW * st.fill, 6);
          ctx.restore();

          // Floating "+XX" live update badge
          if (deltaAlpha > 0.05) {
            ctx.save();
            ctx.globalAlpha = pop * deltaAlpha;
            ctx.font = '700 13px system-ui, sans-serif';
            const dw = ctx.measureText(st.delta).width + 16;
            const dx = x + cardW - dw - 12;
            const dy = cy + 12 - deltaLift * 0.35;
            ctx.fillStyle = 'rgba(15, 118, 110, 0.92)';
            drawRoundedRect(ctx, dx, dy, dw, 22, 11);
            ctx.fill();
            ctx.fillStyle = '#CCFBF1';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(st.delta, dx + dw / 2, dy + 11);
            ctx.restore();
          }

          ctx.textAlign = 'center';
          ctx.fillStyle = '#D8F3DC';
          ctx.font = '600 16px system-ui, sans-serif';
          ctx.fillText(st.label, x + cardW / 2, cy + cardH * 0.25);

          const valFit = fitWrappedFont(
            ctx,
            st.value,
            (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
            cardW - 22,
            portrait ? 46 : 44,
            24,
            1
          );
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${valFit.fontSize}px Fraunces, Georgia, serif`;
          ctx.fillText(st.value, x + cardW / 2, cy + cardH * 0.54);

          ctx.fillStyle = '#99F6E4';
          ctx.font = '500 14px system-ui, sans-serif';
          ctx.fillText(st.note, x + cardW / 2, cy + cardH * 0.79);
          ctx.restore();
        });

        if (useDemoSurge) {
          ctx.save();
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(216, 243, 220, 0.72)';
          ctx.font = '500 13px system-ui, sans-serif';
          ctx.fillText(
            'Animated preview example · real tallies update live in the app',
            w / 2,
            y + gridH + 18
          );
          ctx.restore();
        }
      }

      // ─── SCENE 4: COMMUNITY & LIVING TREE (Zero Overlap Both Modes) ──
      else if (current.id === 'community') {
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#0C241B');
        bg.addColorStop(0.52, '#1B4332');
        bg.addColorStop(1, '#0F766E');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        drawParticles(ctx, w, h, clampedT, 0.85);

        const treeStageP = Math.min(1, p * 1.15);
        const activeStageIdx = Math.min(5, Math.floor(treeStageP * 6));
        const pulse = 1 + Math.sin(clampedT * 4.5) * 0.035;
        const badges = [
          { label: 'Grow Boost', bg: '#ECFDF3', color: '#1B4332' },
          { label: 'Water Tree', bg: '#E0F2FE', color: '#0369A1' },
        ];

        if (portrait) {
          // Strict vertical 3-zone stack: Header+Badges -> Tree -> 6-stage Strip
          let topCursor = safeTop + 8;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 18px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, w / 2, topCursor + 12);
          topCursor += 38;

          const titleFit = fitWrappedFont(
            ctx,
            current.headline,
            (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
            contentW * 0.94,
            56,
            34,
            2
          );
          const tLH = titleFit.fontSize * 1.12;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
          titleFit.lines.forEach((line, i) => ctx.fillText(line, w / 2, topCursor + tLH * i + tLH / 2));
          topCursor += titleFit.lines.length * tLH + 24;

          const bw = 158;
          const bh = 44;
          const bGap = 16;
          badges.forEach((b, i) => {
            const bx = w / 2 - bw - bGap / 2 + i * (bw + bGap);
            ctx.save();
            ctx.translate(bx + bw / 2, topCursor + bh / 2);
            ctx.scale(i === 0 ? pulse : 1, i === 0 ? pulse : 1);
            ctx.fillStyle = b.bg;
            drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
            ctx.fill();
            ctx.fillStyle = b.color;
            ctx.font = '700 16px system-ui, sans-serif';
            ctx.fillText(b.label, 0, 0);
            ctx.restore();
          });
          topCursor += bh + 24;

          // Bottom 6-stage strip strictly above safeBottom
          const stripH = 44;
          const stripY = safeBottom - stripH - 6;
          const stripGap = 8;
          const pillW = (contentW - stripGap * 5) / 6;
          TREE_LABELS.forEach((lbl, idx) => {
            const active = idx <= activeStageIdx;
            const px = sidePad + idx * (pillW + stripGap);
            ctx.fillStyle = active ? '#D8F3DC' : 'rgba(255,255,255,0.14)';
            drawRoundedRect(ctx, px, stripY, pillW, stripH, 12);
            ctx.fill();
            ctx.fillStyle = active ? '#122E22' : 'rgba(255,255,255,0.75)';
            ctx.font = '700 13px system-ui, sans-serif';
            ctx.fillText(lbl, px + pillW / 2, stripY + stripH / 2);
          });

          // Tree strictly fits inside [topCursor, stripY - 20]
          const treeZoneH = Math.max(180, stripY - 20 - topCursor);
          const treeScale = Math.min(1.65, treeZoneH / 230, contentW / 210);
          const treeBaseY = topCursor + treeZoneH * 0.84;
          drawGrowingTreeVector(ctx, w / 2, treeBaseY, treeScale, treeStageP);
        } else {
          // Strict 2-column landscape layout with generous gutter
          const gutter = 48;
          const leftW = contentW * 0.45;
          const rightX = sidePad + leftW + gutter;
          const rightW = contentW - leftW - gutter;

          // Left column centered vertically in [safeTop, safeBottom]
          const titleFit = fitWrappedFont(
            ctx,
            current.headline,
            (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
            leftW,
            54,
            34,
            2
          );
          const subFit = fitWrappedFont(
            ctx,
            current.subline,
            (sz) => `500 ${sz}px system-ui, sans-serif`,
            leftW,
            21,
            16,
            2
          );
          const tLH = titleFit.fontSize * 1.12;
          const sLH = subFit.fontSize * 1.32;
          const bh = 42;
          const leftBlockH =
            26 + 14 + titleFit.lines.length * tLH + 16 + subFit.lines.length * sLH + 26 + bh;
          let ly = safeTop + Math.max(0, (safeH - leftBlockH) / 2);

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 16px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, sidePad, ly + 10);
          ly += 36;

          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
          titleFit.lines.forEach((line, i) => ctx.fillText(line, sidePad, ly + tLH * i + tLH / 2));
          ly += titleFit.lines.length * tLH + 16;

          ctx.fillStyle = '#D8F3DC';
          ctx.font = `500 ${subFit.fontSize}px system-ui, sans-serif`;
          subFit.lines.forEach((line, i) => ctx.fillText(line, sidePad, ly + sLH * i + sLH / 2));
          ly += subFit.lines.length * sLH + 26;

          const bw = Math.min(168, (leftW - 14) / 2);
          badges.forEach((b, i) => {
            const bx = sidePad + i * (bw + 14);
            ctx.save();
            ctx.translate(bx + bw / 2, ly + bh / 2);
            ctx.scale(i === 0 ? pulse : 1, i === 0 ? pulse : 1);
            ctx.fillStyle = b.bg;
            drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
            ctx.fill();
            ctx.fillStyle = b.color;
            ctx.textAlign = 'center';
            ctx.font = '700 16px system-ui, sans-serif';
            ctx.fillText(b.label, 0, 0);
            ctx.restore();
          });

          // Right column: Tree above 6-stage strip
          const stripH = 42;
          const stripY = safeBottom - stripH - 8;
          const stripGap = 7;
          const pillW = (rightW - stripGap * 5) / 6;
          TREE_LABELS.forEach((lbl, idx) => {
            const active = idx <= activeStageIdx;
            const px = rightX + idx * (pillW + stripGap);
            ctx.fillStyle = active ? '#D8F3DC' : 'rgba(255,255,255,0.14)';
            drawRoundedRect(ctx, px, stripY, pillW, stripH, 11);
            ctx.fill();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = active ? '#122E22' : 'rgba(255,255,255,0.75)';
            ctx.font = '700 12px system-ui, sans-serif';
            ctx.fillText(lbl, px + pillW / 2, stripY + stripH / 2);
          });

          const treeZoneTop = safeTop + 10;
          const treeZoneH = Math.max(160, stripY - 22 - treeZoneTop);
          const treeScale = Math.min(1.42, treeZoneH / 225, rightW / 215);
          drawGrowingTreeVector(
            ctx,
            rightX + rightW / 2,
            treeZoneTop + treeZoneH * 0.85,
            treeScale,
            treeStageP
          );
        }
      }

      // ─── SCENE 5: SHARE & INSTALL ────────────────────────────────────
      else if (current.id === 'share') {
        drawCoverImage(ctx, imgs.bantay, w, h, 1.05 + p * 0.05);
        const scrim = ctx.createLinearGradient(0, 0, 0, h);
        scrim.addColorStop(0, 'rgba(10, 30, 22, 0.84)');
        scrim.addColorStop(1, 'rgba(10, 40, 38, 0.92)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, w, h);
        drawParticles(ctx, w, h, clampedT, 0.65);

        const titleFit = fitWrappedFont(
          ctx,
          current.headline,
          (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
          contentW * 0.94,
          portrait ? 58 : 52,
          34,
          2
        );
        const tLH = titleFit.fontSize * 1.12;
        const headBlockH = 30 + 10 + titleFit.lines.length * tLH;

        const tiles = [
          { title: 'Facebook & IG', sub: '1-tap ready captions' },
          { title: 'Android App', sub: 'Install to home screen' },
          { title: 'iPhone / iOS', sub: 'Add via Safari anytime' },
          { title: 'Eco-Safe Feed', sub: 'AI keeps posts green' },
        ];
        const cols = portrait ? 2 : 4;
        const rows = Math.ceil(tiles.length / cols);
        const gap = 18;
        const gapHeaderGrid = portrait ? 40 : 32;
        const tw = (contentW - gap * (cols - 1)) / cols;
        const th = Math.min(
          portrait ? 164 : 182,
          (safeH - headBlockH - gapHeaderGrid - gap * (rows - 1)) / rows
        );
        const gridH = th * rows + gap * (rows - 1);
        const totalH = headBlockH + gapHeaderGrid + gridH;

        let y = safeTop + Math.max(0, (safeH - totalH) / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#99F6E4';
        ctx.font = `700 ${portrait ? 18 : 16}px system-ui, sans-serif`;
        ctx.fillText(current.eyebrow, w / 2, y + 12);
        y += 38;

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
        titleFit.lines.forEach((line, i) => ctx.fillText(line, w / 2, y + tLH * i + tLH / 2));
        y += titleFit.lines.length * tLH + gapHeaderGrid;

        tiles.forEach((t, i) => {
          const x = sidePad + (i % cols) * (tw + gap);
          const cy = y + Math.floor(i / cols) * (th + gap);
          const pop = Math.max(0, Math.min(1, (localT - i * 0.14) / 0.42));

          ctx.save();
          ctx.globalAlpha = pop;
          ctx.fillStyle = 'rgba(255,255,255,0.96)';
          drawRoundedRect(ctx, x, cy, tw, th, 22);
          ctx.fill();

          const tf = fitWrappedFont(ctx, t.title, (sz) => `700 ${sz}px Fraunces, Georgia, serif`, tw - 24, 24, 17, 2);
          ctx.fillStyle = '#1B4332';
          ctx.font = `700 ${tf.fontSize}px Fraunces, Georgia, serif`;
          const tfLH = tf.fontSize * 1.15;
          const titleStartY = cy + th * 0.36 - ((tf.lines.length - 1) * tfLH) / 2;
          tf.lines.forEach((line, li) => ctx.fillText(line, x + tw / 2, titleStartY + li * tfLH));

          const sf = fitWrappedFont(ctx, t.sub, (sz) => `600 ${sz}px system-ui, sans-serif`, tw - 24, 15, 12, 2);
          ctx.fillStyle = '#0F766E';
          ctx.font = `600 ${sf.fontSize}px system-ui, sans-serif`;
          sf.lines.forEach((line, li) => ctx.fillText(line, x + tw / 2, cy + th * 0.72 + li * (sf.fontSize * 1.2)));
          ctx.restore();
        });
      }

      // ─── SCENE 6: SCANNABLE QR FINALE (Guaranteed Zero Overlap) ──────
      else if (current.id === 'qr') {
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#0B241A');
        bg.addColorStop(0.5, '#1B4332');
        bg.addColorStop(1, '#0F766E');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        drawParticles(ctx, w, h, clampedT, 0.85);

        const pulse = 1 + Math.sin(clampedT * 3.8) * 0.035;

        if (portrait) {
          let cursorY = safeTop + 12;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 18px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, w / 2, cursorY + 10);
          cursorY += 36;

          const titleFit = fitWrappedFont(
            ctx,
            current.headline,
            (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
            contentW * 0.92,
            58,
            34,
            2
          );
          const tLH = titleFit.fontSize * 1.1;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
          titleFit.lines.forEach((line, i) => ctx.fillText(line, w / 2, cursorY + tLH * i + tLH / 2));
          cursorY += titleFit.lines.length * tLH + 26;

          // URL anchored neatly above safeBottom
          const urlFit = fitWrappedFont(ctx, safeQrUrl, (sz) => `600 ${sz}px system-ui, sans-serif`, contentW, 18, 12, 2);
          const urlH = urlFit.lines.length * (urlFit.fontSize * 1.25);
          const urlStartY = safeBottom - urlH - 6;

          // QR card dynamically sized to fit exact vertical gap
          const availH = Math.max(220, urlStartY - 22 - cursorY);
          const pad = 22;
          const ctaArea = 64;
          const qrSize = Math.max(180, Math.min(390, contentW - pad * 2 - 20, availH - pad * 2 - ctaArea));
          const cardW = qrSize + pad * 2;
          const cardH = qrSize + pad * 2 + ctaArea;
          const cardX = (w - cardW) / 2;
          const cardY = cursorY + (availH - cardH) / 2;

          // Soft halo behind card
          const halo = ctx.createRadialGradient(w / 2, cardY + cardH / 2, 30, w / 2, cardY + cardH / 2, cardW * 0.85);
          halo.addColorStop(0, 'rgba(153, 246, 228, 0.3)');
          halo.addColorStop(1, 'rgba(153, 246, 228, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(w / 2, cardY + cardH / 2, cardW * 0.85, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
          ctx.shadowBlur = 36;
          ctx.shadowOffsetY = 14;
          ctx.fillStyle = '#FFFFFF';
          drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 30);
          ctx.fill();
          ctx.restore();

          if (qrCanvasRef.current) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(qrCanvasRef.current, cardX + pad, cardY + pad, qrSize, qrSize);
            ctx.imageSmoothingEnabled = true;
          }

          ctx.save();
          ctx.translate(w / 2, cardY + pad + qrSize + ctaArea / 2 + 2);
          ctx.scale(pulse, pulse);
          const pillW = Math.min(cardW - 36, 250);
          ctx.fillStyle = '#1B4332';
          drawRoundedRect(ctx, -pillW / 2, -20, pillW, 40, 20);
          ctx.fill();
          ctx.fillStyle = '#D8F3DC';
          ctx.font = '800 16px system-ui, sans-serif';
          ctx.fillText('SCAN NOW TO JOIN', 0, 0);
          ctx.restore();

          ctx.fillStyle = '#D8F3DC';
          ctx.font = `600 ${urlFit.fontSize}px system-ui, sans-serif`;
          urlFit.lines.forEach((line, i) =>
            ctx.fillText(line, w / 2, urlStartY + i * (urlFit.fontSize * 1.25) + urlFit.fontSize * 0.5)
          );
        } else {
          // Strict 2-column landscape layout: Left copy | Right QR card
          const gutter = 52;
          const leftW = contentW * 0.5;
          const rightW = contentW - leftW - gutter;
          const rightX = sidePad + leftW + gutter;

          const titleFit = fitWrappedFont(
            ctx,
            current.headline,
            (sz) => `700 ${sz}px Fraunces, Georgia, serif`,
            leftW,
            58,
            34,
            2
          );
          const tagFit = fitWrappedFont(
            ctx,
            `“${settings.tagline || current.subline}”`,
            (sz) => `italic 500 ${sz}px Fraunces, Georgia, serif`,
            leftW,
            24,
            17,
            3
          );
          const urlFit = fitWrappedFont(ctx, safeQrUrl, (sz) => `600 ${sz}px system-ui, sans-serif`, leftW, 17, 13, 2);

          const tLH = titleFit.fontSize * 1.12;
          const tagLH = tagFit.fontSize * 1.3;
          const urlLH = urlFit.fontSize * 1.28;
          const leftH =
            26 + 14 + titleFit.lines.length * tLH + 20 + tagFit.lines.length * tagLH + 22 + urlFit.lines.length * urlLH;
          let ly = safeTop + Math.max(0, (safeH - leftH) / 2);

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#99F6E4';
          ctx.font = '700 17px system-ui, sans-serif';
          ctx.fillText(current.eyebrow, sidePad, ly + 10);
          ly += 38;

          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${titleFit.fontSize}px Fraunces, Georgia, serif`;
          titleFit.lines.forEach((line, i) => ctx.fillText(line, sidePad, ly + tLH * i + tLH / 2));
          ly += titleFit.lines.length * tLH + 20;

          ctx.fillStyle = '#D8F3DC';
          ctx.font = `italic 500 ${tagFit.fontSize}px Fraunces, Georgia, serif`;
          tagFit.lines.forEach((line, i) => ctx.fillText(line, sidePad, ly + tagLH * i + tagLH / 2));
          ly += tagFit.lines.length * tagLH + 22;

          ctx.fillStyle = 'rgba(255,255,255,0.82)';
          ctx.font = `600 ${urlFit.fontSize}px system-ui, sans-serif`;
          urlFit.lines.forEach((line, i) => ctx.fillText(line, sidePad, ly + urlLH * i + urlLH / 2));

          // Right QR card strictly inside [rightX, rightX + rightW] & [safeTop, safeBottom]
          const pad = 20;
          const ctaArea = 56;
          const qrSize = Math.max(170, Math.min(316, rightW - pad * 2, safeH - pad * 2 - ctaArea - 16));
          const cardW = qrSize + pad * 2;
          const cardH = qrSize + pad * 2 + ctaArea;
          const cardX = rightX + (rightW - cardW) / 2;
          const cardY = safeTop + (safeH - cardH) / 2;

          const haloX = cardX + cardW / 2;
          const haloY = cardY + cardH / 2;
          const halo = ctx.createRadialGradient(haloX, haloY, 30, haloX, haloY, cardW * 0.8);
          halo.addColorStop(0, 'rgba(153, 246, 228, 0.3)');
          halo.addColorStop(1, 'rgba(153, 246, 228, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(haloX, haloY, cardW * 0.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
          ctx.shadowBlur = 32;
          ctx.shadowOffsetY = 12;
          ctx.fillStyle = '#FFFFFF';
          drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 26);
          ctx.fill();
          ctx.restore();

          if (qrCanvasRef.current) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(qrCanvasRef.current, cardX + pad, cardY + pad, qrSize, qrSize);
            ctx.imageSmoothingEnabled = true;
          }

          ctx.save();
          ctx.translate(haloX, cardY + pad + qrSize + ctaArea / 2);
          ctx.scale(pulse, pulse);
          const pillW = Math.min(cardW - 32, 224);
          ctx.fillStyle = '#1B4332';
          drawRoundedRect(ctx, -pillW / 2, -18, pillW, 36, 18);
          ctx.fill();
          ctx.fillStyle = '#D8F3DC';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '800 14px system-ui, sans-serif';
          ctx.fillText('SCAN NOW TO JOIN', 0, 0);
          ctx.restore();
        }
      }

      // ─── Smooth Cross-fade Transition ────────────────────────────────
      if (localT < 0.38 && current.idx > 0) {
        ctx.fillStyle = `rgba(11, 36, 26, ${(1 - localT / 0.38) * 0.55})`;
        ctx.fillRect(0, 0, w, h);
      }

      // ─── Burned-in Subtitles (Measured First!) ───────────────────────
      ctx.save();
      ctx.fillStyle = 'rgba(8, 22, 16, 0.78)';
      drawRoundedRect(ctx, capBoxX, capBoxY, capBoxW, capBoxH, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(216, 243, 220, 0.16)';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, capBoxX, capBoxY, capBoxW, capBoxH, 16);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${capFontSize}px system-ui, -apple-system, sans-serif`;
      capLines.forEach((line, i) => {
        ctx.fillText(line, w / 2, capBoxY + capPadY + capLineH * i + capLineH / 2);
      });
      ctx.restore();

      // ─── Subtle Top Watermark + Bottom Progress Bar ──────────────────
      if (
        current.id !== 'hook' &&
        current.id !== 'qr' &&
        current.id !== 'kuya_welcome' &&
        current.id !== 'kuya_finale'
      ) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.font = `700 ${portrait ? 20 : 18}px Fraunces, Georgia, serif`;
        ctx.fillText(settings.appName || 'Ugat ng Lakbay', sidePad, portrait ? 48 : 30);
      }

      const progress = totalDuration > 0 ? clampedT / totalDuration : 0;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(0, h - 7, w, 7);
      ctx.fillStyle = '#5EEAD4';
      ctx.fillRect(0, h - 7, w * progress, 7);
    },
    [
      dimensions,
      totalDuration,
      sceneTimeline,
      settings.appName,
      settings.tagline,
      metrics,
      safeQrUrl,
      kuyaOutfit,
      hasEmbeddedVoice,
      edition,
      customVoiceBuffer,
      isBundledRecording,
      activeAiBuffers,
    ]
  );

  // Immediately re-render after canvas dimensions switch between portrait & landscape
  useEffect(() => {
    if (!isOpen || !assetsReady || isPlaying || isRecording) return;
    const id = window.requestAnimationFrame(() => renderFrame(elapsedSec));
    return () => window.cancelAnimationFrame(id);
  }, [isOpen, assetsReady, elapsedSec, isPlaying, isRecording, renderFrame, format, safeQrUrl]);

  const handleGenerateAiVoice = async () => {
    if (!supabase) {
      setVoiceNotice(
        'Voiceover service is not connected right now. Preview uses your browser’s best natural male voice, or upload a recorded voiceover file.'
      );
      return;
    }

    stopAllPlayback();
    setIsGeneratingVoice(true);
    setVoiceNotice(null);

    try {
      const ctx = ensureAudioContext();
      const buffers: AudioBuffer[] = [];

      for (let i = 0; i < scenes.length; i++) {
        setVoiceProgress(
          accent === 'en-PH'
            ? `Generating Filipino accent ${i + 1} / ${scenes.length}...`
            : `Generating natural voice ${i + 1} / ${scenes.length}...`
        );
        const stylePrompt =
          edition === 'kuya' && accent === 'en-PH'
            ? 'Warm, charismatic young Filipino man from Ilocos Sur speaking as Kuya Lakbay, the friendly mascot inviting his townmates. Authentic Philippine English accent with natural, proud Ilocano pronunciation of phrases like "Naimbag nga aldaw", "kakabsat", "Agkaykaysa tayo", "Nalaka laeng", "Maysa a bukel", "Umay kayon", "Agyamanak unay", and "Ugat ng Lakbay". Relaxed human pacing, gentle smile in voice, sincere warmth, and zero robotic stiffness.'
            : edition === 'kuya'
            ? 'Warm, enthusiastic young male host speaking as Kuya Lakbay, inviting friends to join an environmental community app. Pronounce Ilocano greetings warmly and clearly ("Naimbag nga aldaw", "kakabsat", "nalaka laeng", "umay kayon", "agyamanak unay"). Natural human pacing and sincere friendliness.'
            : accent === 'en-PH'
            ? 'Natural, authentic Filipino male accent speaking warm, clear Philippine English. Sounds like a genuine, charismatic young Filipino advocacy host from Luzon — natural Filipino pronunciation of names like Ugat ng Lakbay, Ilocos Sur, and barangay; relaxed syllable-timed rhythm; gentle breaths and pauses after commas and em-dashes; sincere, respectful, never caricatured, and zero robotic announcer stiffness.'
            : 'Genuine, warm, conversational male storyteller speaking naturally to a friend. Relaxed human pacing with natural breaths, soft pauses after commas and em-dashes, sincere warmth, and zero robotic announcer stiffness.';
        const { data, error } = await supabase.functions.invoke('generate-promo-voiceover', {
          body: {
            text: scenes[i].voiceover,
            voice,
            language: accent,
            style: stylePrompt,
          },
        });

        if (error || !data?.ok || !data?.audioBase64) {
          const msg =
            data?.error ||
            error?.message ||
            'AI voiceover function is not deployed yet.';
          throw new Error(msg);
        }

        const arrBuf = base64ToArrayBuffer(data.audioBase64 as string);
        const decoded = await ctx.decodeAudioData(arrBuf.slice(0));
        buffers.push(decoded);
      }

      aiEnvelopesRef.current = buffers.map((b) => computeLipSyncEnvelope(b, LIP_SYNC_FPS));
      setAiBuffersByVoice((prev) => ({ ...prev, [voiceCacheKey]: buffers }));
      customEnvelopeRef.current = null;
      setCustomVoiceBuffer(null);
      setCustomVoiceName('');
      setIsBundledRecording(false);
      setElapsedSec(0);
      setVoiceNotice(
        accent === 'en-PH'
          ? `Filipino-accent male voice (${voice}) is ready! Every scene fits the full narration cleanly.`
          : `Natural male voice (${voice}) is ready! Every scene fits the full narration cleanly.`
      );
      onNotify(
        accent === 'en-PH'
          ? `Filipino-accent narration (${voice}) generated!`
          : `Natural male voiceover (${voice}) generated!`
      );
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Unable to reach voiceover endpoint.';
      const needsDeploy =
        /failed to send|404|not found|not configured|gemini_api_key|sign in/i.test(raw);
      setVoiceNotice(
        needsDeploy
          ? `${raw} You can still preview immediately with your browser’s natural male voice, or upload a recorded .mp3/.wav voiceover to bake into the download.`
          : raw
      );
    } finally {
      setIsGeneratingVoice(false);
      setVoiceProgress('');
    }
  };

  const handleUploadVoiceFile = async (file: File | null) => {
    if (!file) return;
    stopAllPlayback();
    try {
      const ctx = ensureAudioContext();
      const arr = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      customEnvelopeRef.current = computeLipSyncEnvelope(decoded, LIP_SYNC_FPS);
      const isMatchingKuyaTake =
        edition === 'kuya' && Math.abs(decoded.duration - 83.8) < 1.5;
      setCustomVoiceBuffer(decoded);
      setCustomVoiceName(file.name);
      setIsBundledRecording(isMatchingKuyaTake);
      setElapsedSec(0);
      setVoiceNotice(
        `Loaded "${file.name}" (${decoded.duration.toFixed(1)}s). Scenes, captions, and Kuya Lakbay's lip-sync are aligned directly to your voice waveform!`
      );
      onNotify('Voiceover synced with lip-sync and scene timing.');
    } catch {
      onNotify('Could not read that audio file. Please use MP3, WAV, or M4A.');
    }
  };

  /**
   * Builds a warm broadcast voice chain (highpass + gentle presence + soft compressor)
   * mixed cleanly above the ducked acoustic backing track.
   */
  const startAudioMix = useCallback(
    (offsetSec: number, destNode?: MediaStreamAudioDestinationNode) => {
      const ctx = ensureAudioContext();
      const masterOut = ctx.createGain();
      masterOut.gain.setValueAtTime(1, ctx.currentTime);
      masterOut.connect(ctx.destination);
      if (destNode) masterOut.connect(destNode);

      // Warm voice clarity chain
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(80, ctx.currentTime);

      const presence = ctx.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.setValueAtTime(3000, ctx.currentTime);
      presence.Q.setValueAtTime(1.1, ctx.currentTime);
      presence.gain.setValueAtTime(2.2, ctx.currentTime);

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-18, ctx.currentTime);
      comp.knee.setValueAtTime(12, ctx.currentTime);
      comp.ratio.setValueAtTime(3, ctx.currentTime);
      comp.attack.setValueAtTime(0.006, ctx.currentTime);
      comp.release.setValueAtTime(0.18, ctx.currentTime);

      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(1.08, ctx.currentTime);

      hp.connect(presence);
      presence.connect(comp);
      comp.connect(voiceGain);
      voiceGain.connect(masterOut);

      const startAt = ctx.currentTime + 0.05;
      const sourceNodes: AudioScheduledSourceNode[] = [];
      const voiceIntervals: Array<{ start: number; end: number }> = [];

      if (customVoiceBuffer) {
        if (offsetSec < customVoiceBuffer.duration) {
          const src = ctx.createBufferSource();
          src.buffer = customVoiceBuffer;
          src.connect(hp);
          src.start(startAt, offsetSec);
          sourceNodes.push(src);
          voiceIntervals.push({ start: 0, end: customVoiceBuffer.duration - offsetSec });
        }
      } else if (activeAiBuffers && activeAiBuffers.length === scenes.length) {
        sceneTimeline.forEach((sc, idx) => {
          const buf = activeAiBuffers[idx];
          if (!buf) return;
          const voiceStart = sc.start + SPEECH_LEAD_IN;
          const voiceEnd = voiceStart + buf.duration;
          if (voiceEnd <= offsetSec) return;
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(hp);
          if (voiceStart >= offsetSec) {
            src.start(startAt + (voiceStart - offsetSec));
            voiceIntervals.push({ start: voiceStart - offsetSec, end: voiceEnd - offsetSec });
          } else {
            const skip = offsetSec - voiceStart;
            src.start(startAt, skip);
            voiceIntervals.push({ start: 0, end: buf.duration - skip });
          }
          sourceNodes.push(src);
        });
      } else {
        sceneTimeline.forEach((sc) => {
          if (sc.end > offsetSec) {
            voiceIntervals.push({
              start: Math.max(0, sc.start + SPEECH_LEAD_IN - offsetSec),
              end: Math.max(0, sc.end - 0.8 - offsetSec),
            });
          }
        });
      }

      const musicHandle = musicEnabled
        ? scheduleAcousticMusic(ctx, masterOut, startAt, totalDuration - offsetSec, voiceIntervals)
        : null;

      activeAudioStopRef.current = () => {
        musicHandle?.stop();
        for (const n of sourceNodes) {
          try {
            n.stop();
          } catch {
            // ignore
          }
        }
        try {
          hp.disconnect();
          presence.disconnect();
          comp.disconnect();
          voiceGain.disconnect();
          masterOut.disconnect();
        } catch {
          // ignore
        }
      };
    },
    [
      ensureAudioContext,
      customVoiceBuffer,
      activeAiBuffers,
      scenes.length,
      sceneTimeline,
      musicEnabled,
      totalDuration,
    ]
  );

  // Live preview fallback: natural rate/pitch and waits cleanly for utterance to finish
  const speakBrowserScene = useCallback(
    (sceneIdx: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const text = scenes[sceneIdx]?.voiceover;
      if (!text) return;
      speechFinishedRef.current = false;
      activeSpeechSceneRef.current = sceneIdx;

      const utt = new SpeechSynthesisUtterance(text);
      const male = pickNaturalMaleBrowserVoice(accent === 'en-PH');
      if (male) utt.voice = male;
      utt.lang = accent === 'en-PH' ? 'en-PH' : 'en-US';
      utt.rate = 0.94; // natural, unhurried storytelling pace
      utt.pitch = 0.98; // human pitch without synthetic pitch-shift artifacts
      utt.onend = () => {
        if (activeSpeechSceneRef.current === sceneIdx) {
          speechFinishedRef.current = true;
        }
      };
      utt.onerror = () => {
        if (activeSpeechSceneRef.current === sceneIdx) {
          speechFinishedRef.current = true;
        }
      };
      window.speechSynthesis.speak(utt);
    },
    [scenes, accent]
  );

  const startPreviewLoop = useCallback(
    (startOffset: number) => {
      setElapsedSec(startOffset);
      isPlayingOrRecordingRef.current = true;
      setIsPlaying(true);
      playStartWallRef.current = performance.now() - startOffset * 1000;
      activeSpeechSceneRef.current = -1;
      speechFinishedRef.current = true;

      startAudioMix(startOffset);

      const tick = () => {
        let nowSec = (performance.now() - playStartWallRef.current) / 1000;

        // If browser speech fallback is still finishing a sentence, gently hold on the current scene
        // instead of cutting the narrator off mid-word!
        if (!hasEmbeddedVoice && !speechFinishedRef.current && activeSpeechSceneRef.current >= 0) {
          const speakingScene = sceneTimeline[activeSpeechSceneRef.current];
          if (speakingScene && nowSec >= speakingScene.end - 0.12) {
            const heldTime = speakingScene.end - 0.12;
            playStartWallRef.current = performance.now() - heldTime * 1000;
            nowSec = heldTime;
          }
        }

        if (nowSec >= totalDuration && (hasEmbeddedVoice || speechFinishedRef.current)) {
          renderFrame(totalDuration);
          setElapsedSec(totalDuration);
          stopAllPlayback();
          return;
        }

        setElapsedSec(nowSec);
        renderFrame(nowSec);

        if (!hasEmbeddedVoice) {
          const sc = sceneTimeline.find((s) => nowSec >= s.start && nowSec < s.end);
          if (
            sc &&
            sc.idx !== activeSpeechSceneRef.current &&
            nowSec - sc.start >= SPEECH_LEAD_IN &&
            speechFinishedRef.current
          ) {
            speakBrowserScene(sc.idx);
          }
        }

        rafRef.current = window.requestAnimationFrame(tick);
      };
      rafRef.current = window.requestAnimationFrame(tick);
    },
    [hasEmbeddedVoice, renderFrame, sceneTimeline, speakBrowserScene, startAudioMix, stopAllPlayback, totalDuration]
  );

  const handleTogglePlay = () => {
    if (isRecording) return;
    if (isPlaying) {
      stopAllPlayback();
      return;
    }
    const startOffset = elapsedSec >= totalDuration - 0.3 ? 0 : elapsedSec;
    startPreviewLoop(startOffset);
  };

  const handleReplay = () => {
    if (isRecording) return;
    stopAllPlayback();
    window.setTimeout(() => startPreviewLoop(0), 50);
  };

  const handleDownloadVideo = async () => {
    if (isRecording || !canvasRef.current) return;
    stopAllPlayback();
    isPlayingOrRecordingRef.current = true;
    setIsRecording(true);
    setElapsedSec(0);

    try {
      const ctx = ensureAudioContext();
      const audioDest = ctx.createMediaStreamDestination();
      const canvasStream = canvasRef.current.captureStream(30);
      const tracks = [
        ...canvasStream.getVideoTracks(),
        ...(musicEnabled || hasEmbeddedVoice ? audioDest.stream.getAudioTracks() : []),
      ];
      const combined = new MediaStream(tracks);
      const { mimeType, ext } = pickSupportedRecorderMime();

      const recorder = new MediaRecorder(combined, {
        mimeType,
        videoBitsPerSecond: 5_000_000,
      });
      recorderRef.current = recorder;

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        if (activeAudioStopRef.current) {
          activeAudioStopRef.current();
          activeAudioStopRef.current = null;
        }
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        isPlayingOrRecordingRef.current = false;
        setIsRecording(false);
        setIsPlaying(false);

        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedUrl(url);
        setRecordedExt(ext);

        const link = document.createElement('a');
        link.href = url;
        link.download = `${edition === 'kuya' ? 'kuya-lakbay-ilocos-sur-invite' : 'ugat-ng-lakbay-promo'}-${format === '9:16' ? 'vertical' : 'widescreen'}.${ext}`;
        link.click();

        onNotify(
          hasEmbeddedVoice
            ? 'Full promo video with natural male narration downloaded!'
            : 'Full promo video downloaded! Generate AI Voice or upload audio to embed narration.'
        );
      };

      renderFrame(0);
      recorder.start(250);
      startAudioMix(0, audioDest);
      playStartWallRef.current = performance.now();

      const tick = () => {
        const nowSec = (performance.now() - playStartWallRef.current) / 1000;
        if (nowSec >= totalDuration) {
          renderFrame(totalDuration);
          setElapsedSec(totalDuration);
          window.setTimeout(() => {
            if (recorder.state !== 'inactive') recorder.stop();
          }, 300);
          return;
        }
        setElapsedSec(nowSec);
        renderFrame(nowSec);
        rafRef.current = window.requestAnimationFrame(tick);
      };
      rafRef.current = window.requestAnimationFrame(tick);
    } catch {
      isPlayingOrRecordingRef.current = false;
      setIsRecording(false);
      onNotify('Video recording is not supported in this browser. Try Chrome or Edge.');
    }
  };

  const handleCopyScript = async () => {
    const fullScript = scenes
      .map((s, i) => `Scene ${i + 1} (${s.eyebrow}):\n${s.voiceover}`)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(fullScript);
      setScriptCopied(true);
      onNotify('Full voiceover script copied.');
      window.setTimeout(() => setScriptCopied(false), 2000);
    } catch {
      onNotify('Could not copy script automatically.');
    }
  };

  if (!isOpen) return null;

  const pct = totalDuration > 0 ? Math.min(100, (elapsedSec / totalDuration) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Ugat ng Lakbay Promo Video Studio"
    >
      <div className="w-full max-w-6xl rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-[#122E22] to-[#0F766E] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-white/15 inline-flex items-center justify-center shrink-0">
              <Film className="w-5 h-5 text-[#D8F3DC]" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-semibold leading-tight truncate">
                Promo Video Studio
              </h2>
              <p className="text-xs text-[#D8F3DC]/90 truncate">
                Full-script endorsement video · balanced portrait &amp; landscape layouts · scannable QR finale
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopAllPlayback();
              onClose();
            }}
            aria-label="Close promo video studio"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-6">
          {/* Left: Live Canvas Stage */}
          <div className="lg:col-span-7 flex flex-col items-center gap-3">
            <div className="w-full rounded-2xl bg-[#0B241A] p-3 sm:p-4 flex items-center justify-center relative">
              <canvas
                ref={canvasRef}
                width={dimensions.w}
                height={dimensions.h}
                className={`rounded-xl shadow-xl bg-[#0B241A] ${
                  format === '9:16'
                    ? 'max-h-[54vh] w-auto aspect-[9/16]'
                    : 'w-full h-auto aspect-[16/9]'
                }`}
              />
              {isRecording && (
                <div className="absolute top-6 left-6 px-3 py-1.5 rounded-full bg-red-600 text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  <span>Recording {Math.round(pct)}%</span>
                </div>
              )}
            </div>

            {/* Playback & Export Bar */}
            <div className="w-full flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={isRecording || isGeneratingVoice}
                className="min-h-[44px] px-5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'Pause' : 'Preview Full Video'}</span>
              </button>

              <button
                type="button"
                onClick={handleReplay}
                disabled={isRecording || isGeneratingVoice}
                aria-label="Replay promo video"
                className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span className="hidden sm:inline">Replay</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadVideo}
                disabled={isRecording || isGeneratingVoice}
                className="flex-1 min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {isRecording ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>
                  {isRecording
                    ? `Exporting… ${Math.round(pct)}%`
                    : `Download Video (${format})`}
                </span>
              </button>
            </div>

            <div className="w-full flex items-center justify-between text-xs text-slate-500 tabular-nums px-0.5">
              <span>{elapsedSec.toFixed(1)}s / {totalDuration.toFixed(1)}s</span>
              <span>
                {hasEmbeddedVoice
                  ? customVoiceBuffer
                    ? `Audio: ${customVoiceName} + music`
                    : `Audio: Natural male (${voice}) + music`
                  : 'Preview waits for each full sentence · Music embedded on export'}
              </span>
            </div>

            {recordedUrl && (
              <div className="w-full rounded-2xl border border-[#0F766E]/25 bg-[#F0FDFA] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#1B4332]">
                    Saved clip ready — watch or share it
                  </p>
                  <a
                    href={recordedUrl}
                    download={`${edition === 'kuya' ? 'kuya-lakbay-ilocos-sur-invite' : 'ugat-ng-lakbay-promo'}-${format === '9:16' ? 'vertical' : 'widescreen'}.${recordedExt}`}
                    className="text-xs font-semibold text-[#0F766E] hover:underline"
                  >
                    Save again
                  </a>
                </div>
                <video
                  src={recordedUrl}
                  controls
                  playsInline
                  className="w-full max-h-56 rounded-xl bg-black"
                />
              </div>
            )}
          </div>

          {/* Right: Controls */}
          <div className="lg:col-span-5 space-y-5">
            {/* Edition Selector: Kuya Lakbay Invitation vs Classic Promo */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Video Edition
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {([
                  { id: 'kuya', title: 'Kuya Lakbay', sub: 'Ilocano invite + logo watering' },
                  { id: 'classic', title: 'Classic Promo', sub: 'Advocacy feature showcase' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isRecording || isGeneratingVoice}
                    onClick={() => {
                      stopAllPlayback();
                      if (opt.id === 'classic' && isBundledRecording) {
                        customEnvelopeRef.current = null;
                        setCustomVoiceBuffer(null);
                        setCustomVoiceName('');
                        setIsBundledRecording(false);
                        setVoiceNotice(null);
                        bundledLoadedAttemptedRef.current = false;
                      }
                      setEdition(opt.id);
                      setElapsedSec(0);
                    }}
                    className={`rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                      edition === opt.id
                        ? 'bg-[#ECFDF3] border-[#1B4332] text-[#1B4332]'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <p className="text-sm font-semibold">{opt.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{opt.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Kuya Lakbay Outfit Switcher (only for Kuya Lakbay edition) */}
            {edition === 'kuya' && (
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Kuya Lakbay Attire
                </label>
                <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                  {MASCOT_OUTFITS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isRecording}
                      onClick={() => setKuyaOutfit(opt.id)}
                      className={`min-h-[34px] px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        kuyaOutfit === opt.id
                          ? 'bg-white text-[#1B4332] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
                        style={{ backgroundColor: opt.swatchPrimary }}
                      />
                      <span className="truncate">{opt.shortLabel}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Format Toggle */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Video Format
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {([
                  { id: '9:16', title: '9:16 Portrait', sub: 'Reels / TikTok / Stories' },
                  { id: '16:9', title: '16:9 Landscape', sub: 'Stage / Facebook / TV' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isRecording}
                    onClick={() => {
                      stopAllPlayback();
                      setFormat(opt.id);
                    }}
                    className={`rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                      format === opt.id
                        ? 'bg-[#ECFDF3] border-[#1B4332] text-[#1B4332]'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <p className="text-sm font-semibold">{opt.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{opt.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Male Voiceover Studio */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1B4332] inline-flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-[#0F766E]" />
                  Natural Male Voice
                </span>
                <button
                  type="button"
                  onClick={() => setMusicEnabled((m) => !m)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer border ${
                    musicEnabled
                      ? 'bg-[#ECFDF3] border-[#1B4332]/20 text-[#1B4332]'
                      : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  {musicEnabled ? <Music className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                  {musicEnabled ? 'Music On' : 'Music Off'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
                {([
                  { id: 'en-PH', label: 'Filipino Accent' },
                  { id: 'en-US', label: 'Neutral English' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isGeneratingVoice || isRecording}
                    onClick={() => {
                      stopAllPlayback();
                      setAccent(opt.id);
                    }}
                    className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      accent === opt.id
                        ? 'bg-[#1B4332] text-white'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {MALE_VOICES.map((mv) => (
                  <button
                    key={mv.id}
                    type="button"
                    disabled={isGeneratingVoice || isRecording}
                    onClick={() => {
                      stopAllPlayback();
                      setVoice(mv.id);
                    }}
                    className={`rounded-xl border px-3 py-2 text-left cursor-pointer transition-colors ${
                      voice === mv.id
                        ? 'bg-white border-[#0F766E] ring-1 ring-[#0F766E]/25'
                        : 'bg-white/70 border-slate-200 hover:bg-white'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#1B4332] flex items-center justify-between">
                      <span>{mv.label}</span>
                      {aiBuffersByVoice[`${mv.id}:${accent}`]?.length === scenes.length && (
                        <Check className="w-3.5 h-3.5 text-[#0F766E]" />
                      )}
                    </p>
                    <p className="text-[10px] text-slate-500">{mv.tone}</p>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleGenerateAiVoice}
                disabled={isGeneratingVoice || isRecording}
                className="w-full min-h-[42px] px-4 rounded-xl bg-[#1B4332] hover:bg-[#122E22] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {isGeneratingVoice ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-[#D8F3DC]" />
                )}
                <span>
                  {isGeneratingVoice
                    ? voiceProgress || 'Generating...'
                    : accent === 'en-PH'
                    ? `Generate Filipino Voice (${voice})`
                    : `Generate Natural Voice (${voice})`}
                </span>
              </button>

              <div className="flex items-center gap-2">
                <label className="flex-1 min-h-[36px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{customVoiceName ? 'Replace Audio' : 'Upload Voice (.mp3/.wav)'}</span>
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => void handleUploadVoiceFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="min-h-[36px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {scriptCopied ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{scriptCopied ? 'Copied' : 'Script'}</span>
                </button>
              </div>

              {voiceNotice && (
                <p className="text-[11px] leading-relaxed text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">
                  {voiceNotice}
                </p>
              )}
            </div>

            {/* Editable QR URL */}
            <div className="space-y-1.5">
              <label htmlFor="promo-qr-url" className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Finale QR Destination URL
              </label>
              <input
                id="promo-qr-url"
                type="url"
                value={localQrUrl}
                onChange={(e) => {
                  setLocalQrUrl(e.target.value);
                  onQrUrlChange?.(e.target.value);
                }}
                placeholder="https://ugat-ng-lakbay-drab.vercel.app"
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>

            {/* Scene List */}
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {scenes.length} Full Scenes (Tap to Jump)
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {sceneTimeline.map((sc) => {
                  const active = elapsedSec >= sc.start && elapsedSec < sc.end;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      disabled={isRecording}
                      onClick={() => {
                        stopAllPlayback();
                        setElapsedSec(sc.start + 0.5);
                      }}
                      className={`w-full rounded-xl px-3 py-2 text-left border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#ECFDF3] border-[#1B4332]/30 text-[#1B4332]'
                          : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span>
                          0{sc.idx + 1}. {sc.eyebrow}
                        </span>
                        <span className="tabular-nums text-slate-400">{sc.duration.toFixed(1)}s</span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{sc.voiceover}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
