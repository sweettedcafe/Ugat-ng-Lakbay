import { MascotAction, MascotOutfit } from '../types/mascot';

export interface DrawKuyaLakbayOptions {
  ctx: CanvasRenderingContext2D;
  /** Horizontal center of Kuya Lakbay in canvas pixels */
  cx: number;
  /** Ground contact Y coordinate (bottom of shoes) */
  baseY: number;
  /** Scale relative to Kuya Lakbay's native 180x180 coordinate rig */
  scale: number;
  outfit: MascotOutfit;
  action: MascotAction;
  /** Animation clock in seconds */
  time: number;
  /** Whether Kuya Lakbay's mouth should animate as if speaking (fallback when no waveform) */
  isSpeaking?: boolean;
  /** Exact normalized audio amplitude (0..1) from the real recording for accurate lip-sync */
  mouthLevel?: number;
  /** Flip horizontally (face left instead of right) */
  facingLeft?: boolean;
  /** When true, skips drawing the small ground sprout/mound (used when watering the logo plant!) */
  suppressGroundProp?: boolean;
}

export interface SpoutTipResult {
  x: number;
  y: number;
}

/**
 * Extracts a smooth 60fps normalized speech-energy envelope (0..1) directly from
 * a decoded AudioBuffer so Kuya Lakbay's mouth opens/closes in exact sync with
 * every spoken syllable and closes cleanly during pauses.
 */
export function computeLipSyncEnvelope(buffer: AudioBuffer, fps = 60): Float32Array {
  const sampleRate = buffer.sampleRate;
  const totalSamples = buffer.length;
  const channels = buffer.numberOfChannels;
  const frames = Math.max(1, Math.ceil((totalSamples / sampleRate) * fps));
  const raw = new Float32Array(frames);

  const chData: Float32Array[] = [];
  for (let c = 0; c < channels; c++) {
    chData.push(buffer.getChannelData(c));
  }

  let peak = 0;
  for (let f = 0; f < frames; f++) {
    const start = Math.floor((f / fps) * sampleRate);
    const end = Math.min(totalSamples, Math.floor(((f + 1) / fps) * sampleRate));
    if (end <= start) continue;

    let sumSq = 0;
    const step = Math.max(1, Math.floor((end - start) / 256));
    let count = 0;
    for (let i = start; i < end; i += step) {
      let s = 0;
      for (let c = 0; c < channels; c++) s += chData[c][i];
      s /= channels;
      sumSq += s * s;
      count++;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    raw[f] = rms;
    if (rms > peak) peak = rms;
  }

  const envelope = new Float32Array(frames);
  const normBase = peak > 0.01 ? peak * 0.78 : 0.1;
  const noiseGate = 0.08;
  let smooth = 0;

  for (let f = 0; f < frames; f++) {
    const normalized = Math.min(1, raw[f] / normBase);
    const gated = normalized < noiseGate ? 0 : Math.min(1, (normalized - noiseGate) / (1 - noiseGate));
    // Fast attack when syllables begin, gentle natural close on consonants/pauses
    const coeff = gated > smooth ? 0.68 : 0.34;
    smooth = smooth + (gated - smooth) * coeff;
    envelope[f] = smooth < 0.04 ? 0 : smooth;
  }

  return envelope;
}

function getOutfitPalette(outfit: MascotOutfit) {
  if (outfit === 'filipino') {
    return {
      top: '#F5EFE1',
      topShade: '#E2D8BF',
      sleeve: '#F2EBD9',
      bottom: '#1F2937',
      bottomShade: '#111827',
      shoe: '#4A2C1A',
      shoeSole: '#2D1A0E',
    };
  }
  if (outfit === 'katutubo') {
    return {
      top: '#1E3A5F',
      topShade: '#152A46',
      sleeve: '#C68652',
      bottom: '#262323',
      bottomShade: '#171414',
      shoe: '#6B4226',
      shoeSole: '#3D2414',
    };
  }
  return {
    top: '#1B4332',
    topShade: '#122E22',
    sleeve: '#2D6A4F',
    bottom: '#8C7A5B',
    bottomShade: '#6E5F45',
    shoe: '#5C4028',
    shoeSole: '#E5DFD3',
  };
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Draws Kuya Lakbay cleanly onto a 2D HTML5 Canvas using exact anatomical
 * shoulder/hip pivots matching KuyaLakbayCharacter.tsx, with natural blinking
 * and optional lip-synced speaking animation.
 *
 * Returns the canvas-space coordinates of the watering can spout tip when
 * action === 'water' so callers can aim falling droplets straight onto a target.
 */
export function drawKuyaLakbayOnCanvas({
  ctx,
  cx,
  baseY,
  scale,
  outfit,
  action,
  time,
  isSpeaking = false,
  mouthLevel,
  facingLeft = false,
  suppressGroundProp = false,
}: DrawKuyaLakbayOptions): SpoutTipResult | null {
  const skinMain = '#C68652';
  const skinShadow = '#AC6E3E';
  const hairDark = '#1E1916';
  const hairSheen = '#3B3028';
  const palette = getOutfitPalette(outfit);

  // Coordinate offset so (83, 160) aligns directly with (cx, baseY)
  const originOffsetX = -83;
  const originOffsetY = -160;

  const breathY = Math.sin(time * 2.1) * 1.4;
  const dipAngle =
    action === 'plant' || action === 'cleanup' ? Math.max(0, Math.sin(time * 3.1)) * 0.08 : 0;

  // Natural blinking cycle (~every 4.2s)
  const blinkPhase = time % 4.2;
  const isBlinking = blinkPhase > 4.02;

  // Use real audio amplitude when available; otherwise fall back to gentle synthetic cycle
  const hasRealAudioLevel = typeof mouthLevel === 'number';
  const speakOpen = hasRealAudioLevel
    ? Math.max(0, Math.min(1, mouthLevel))
    : isSpeaking
    ? Math.max(0.16, Math.abs(Math.sin(time * 13.5)) * 0.72 + Math.abs(Math.sin(time * 7.2)) * 0.28)
    : 0;
  const activelyVocalizing = speakOpen > 0.06;

  let spoutWorld: SpoutTipResult | null = null;

  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(facingLeft ? -scale : scale, scale);
  ctx.translate(originOffsetX, originOffsetY);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(84, 161, action === 'plant' || action === 'cleanup' ? 42 : 33, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Optional eco-sack behind character during cleanup scene
  if (action === 'cleanup' && !suppressGroundProp) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(36, 158);
    ctx.bezierCurveTo(34, 142, 36, 132, 42, 127);
    ctx.lineTo(54, 127);
    ctx.bezierCurveTo(60, 132, 62, 142, 60, 158);
    ctx.closePath();
    ctx.fillStyle = '#B08968';
    ctx.fill();
    ctx.strokeStyle = '#7F5539';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.strokeStyle = '#1B4332';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(43, 141);
    ctx.lineTo(53, 141);
    ctx.moveTo(42, 147);
    ctx.lineTo(54, 147);
    ctx.stroke();
    ctx.restore();
  }

  // Optional small ground mound during plant scene
  if (action === 'plant' && !suppressGroundProp) {
    ctx.fillStyle = '#5C3B24';
    ctx.beginPath();
    ctx.ellipse(131, 158, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7C5438';
    ctx.beginPath();
    ctx.ellipse(131, 155, 18, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const spS = 0.92 + Math.sin(time * 2.8) * 0.08;
    ctx.save();
    ctx.translate(131, 154);
    ctx.scale(spS, spS);
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-1, -14, 0, -24);
    ctx.stroke();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.ellipse(-9, -18, 9, 5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(9, -20, 9, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ── Legs ──────────────────────────────────────────────────────────
  const drawLeg = (hipX: number, bottomColor: string, skinColor: string, sandalX: number) => {
    if (outfit === 'volunteer' || outfit === 'katutubo') {
      ctx.fillStyle = bottomColor;
      roundedRect(ctx, hipX, 118, 14, 17, 5);
      ctx.fill();
      if (outfit === 'katutubo') {
        ctx.fillStyle = '#991B1B';
        ctx.fillRect(hipX, 129, 14, 3.2);
        ctx.fillStyle = '#EAB308';
        ctx.fillRect(hipX, 132, 14, 1.6);
      }
      ctx.fillStyle = skinColor;
      roundedRect(ctx, hipX + 1.5, 133, 11, 20, 5);
      ctx.fill();
      if (outfit === 'volunteer') {
        ctx.fillStyle = '#E5DFD3';
        roundedRect(ctx, hipX, 146, 14, 5, 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = bottomColor;
      roundedRect(ctx, hipX - 0.5, 118, 15, 35, 6);
      ctx.fill();
    }

    ctx.fillStyle = palette.shoe;
    ctx.beginPath();
    ctx.ellipse(sandalX, 156, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.shoeSole;
    roundedRect(ctx, sandalX - 9.5, 156.5, 19, 3.2, 1.6);
    ctx.fill();

    if (outfit === 'katutubo') {
      ctx.strokeStyle = skinColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sandalX - 5, 153);
      ctx.quadraticCurveTo(sandalX, 149, sandalX + 5, 153);
      ctx.stroke();
    }
  };

  drawLeg(67, palette.bottom, skinMain, 73);
  drawLeg(85, palette.bottomShade, skinShadow, 93);

  // ── Upper body pivoted strictly at waist (83, 123) ───────────────
  ctx.save();
  ctx.translate(83, 123 + breathY);
  ctx.rotate(dipAngle);
  ctx.translate(-83, -123);

  // Left supporting arm pivoted at (64, 82)
  ctx.save();
  ctx.translate(64, 82);
  ctx.rotate(
    activelyVocalizing
      ? Math.sin(time * 4.8) * (0.05 + speakOpen * 0.12)
      : Math.sin(time * 2) * 0.04
  );
  ctx.fillStyle = palette.sleeve;
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = palette.sleeve;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-10, 7, -13, 20, -9, 31);
  ctx.stroke();
  ctx.fillStyle = outfit === 'volunteer' && action === 'cleanup' ? '#0F766E' : skinMain;
  ctx.beginPath();
  ctx.arc(-9, 33, 5.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Torso
  ctx.fillStyle = palette.top;
  roundedRect(ctx, 61, 73, 44, 50, 15);
  ctx.fill();
  if (outfit === 'filipino') {
    ctx.strokeStyle = '#D6CAAE';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Outfit details
  if (outfit === 'filipino') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(77, 73);
    ctx.lineTo(83, 80);
    ctx.lineTo(89, 73);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#D1C4A4';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(73, 72);
    ctx.quadraticCurveTo(83, 77, 93, 72);
    ctx.stroke();

    ctx.fillStyle = 'rgba(237, 227, 203, 0.85)';
    roundedRect(ctx, 75, 79, 16, 31, 3);
    ctx.fill();

    ctx.strokeStyle = '#B8A782';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(83, 77);
    ctx.lineTo(83, 112);
    ctx.stroke();

    for (const y of [83, 91, 99]) {
      ctx.fillStyle = '#FDFCF7';
      ctx.strokeStyle = '#A59268';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(83, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (outfit === 'katutubo') {
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(61, 88, 44, 10);
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(61, 90.5, 44, 2);
    ctx.fillStyle = '#FAF5EB';
    ctx.fillRect(61, 94.5, 44, 1.8);

    // Woven sash
    ctx.fillStyle = 'rgba(153, 27, 27, 0.92)';
    ctx.beginPath();
    ctx.moveTo(64, 75);
    ctx.lineTo(103, 114);
    ctx.lineTo(96, 121);
    ctx.lineTo(61, 85);
    ctx.closePath();
    ctx.fill();

    // Beaded necklace
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(72, 75);
    ctx.quadraticCurveTo(83, 88, 94, 75);
    ctx.stroke();
    const beads: Array<[number, number, string]> = [
      [74, 78, '#D97706'],
      [78.5, 81, '#FAF5EB'],
      [83, 82, '#991B1B'],
      [87.5, 81, '#FAF5EB'],
      [92, 78, '#D97706'],
    ];
    for (const [bx, by, bc] of beads) {
      ctx.fillStyle = bc;
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Belt + woven flap
    ctx.fillStyle = '#991B1B';
    roundedRect(ctx, 61, 111, 44, 11, 4);
    ctx.fill();
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(61, 114.5, 44, 2);
    ctx.fillStyle = '#991B1B';
    roundedRect(ctx, 78, 118, 10, 14, 2);
    ctx.fill();
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(78, 125, 10, 2);
  } else {
    // Eco-volunteer teal neckerchief + leaf badge + field belt
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.moveTo(72, 74);
    ctx.lineTo(83, 87);
    ctx.lineTo(94, 74);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#D8F3DC';
    ctx.beginPath();
    ctx.moveTo(76, 74);
    ctx.lineTo(83, 83);
    ctx.lineTo(90, 74);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#14B8A6';
    ctx.beginPath();
    ctx.arc(83, 83, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(81, 85);
    ctx.lineTo(79, 92);
    ctx.lineTo(85, 90);
    ctx.closePath();
    ctx.fill();

    // Sprout pin
    ctx.fillStyle = '#D8F3DC';
    ctx.beginPath();
    ctx.arc(91, 90, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1B4332';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(91, 93.5);
    ctx.lineTo(91, 88.5);
    ctx.stroke();

    ctx.fillStyle = '#4A3728';
    roundedRect(ctx, 61, 114, 44, 6, 2);
    ctx.fill();
    ctx.fillStyle = '#D97706';
    roundedRect(ctx, 79, 113.5, 8, 7, 1.5);
    ctx.fill();
  }

  // Neck
  ctx.fillStyle = skinShadow;
  roundedRect(ctx, 76.5, 65, 13, 12, 5);
  ctx.fill();

  // Head (gentle nod driven by real speech cadence)
  ctx.save();
  const headTilt = activelyVocalizing
    ? Math.sin(time * 5.2) * (0.02 + speakOpen * 0.04)
    : Math.sin(time * 1.6) * 0.018;
  ctx.translate(83, 66);
  ctx.rotate(headTilt);
  ctx.translate(-83, -66);

  // Ears
  ctx.fillStyle = skinShadow;
  ctx.beginPath();
  ctx.arc(57, 48, 6, 0, Math.PI * 2);
  ctx.arc(109, 48, 6, 0, Math.PI * 2);
  ctx.fill();

  // Face
  ctx.fillStyle = skinMain;
  ctx.beginPath();
  ctx.ellipse(83, 46, 26.5, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm cheeks
  ctx.fillStyle = 'rgba(217, 119, 102, 0.32)';
  ctx.beginPath();
  ctx.ellipse(67.5, 53, 4.5, 2.6, 0, 0, Math.PI * 2);
  ctx.ellipse(98.5, 53, 4.5, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive eyebrows rise subtly with voice emphasis!
  const browLift = activelyVocalizing ? -2.2 * speakOpen : 0;
  ctx.strokeStyle = hairDark;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(68, 38.5 + browLift);
  ctx.quadraticCurveTo(73, 35.5 + browLift, 78, 38 + browLift);
  ctx.moveTo(88, 38 + browLift);
  ctx.quadraticCurveTo(93, 35.5 + browLift, 98, 38.5 + browLift);
  ctx.stroke();

  // Eyes (with blink)
  if (isBlinking) {
    ctx.strokeStyle = '#1E1916';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(69.5, 45.5);
    ctx.lineTo(76.5, 45.5);
    ctx.moveTo(89.5, 45.5);
    ctx.lineTo(96.5, 45.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1E1916';
    ctx.beginPath();
    ctx.ellipse(73, 45.5, 3.4, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(93, 45.5, 3.4, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(74.2, 44, 1.25, 0, Math.PI * 2);
    ctx.arc(94.2, 44, 1.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nose
  ctx.strokeStyle = skinShadow;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(83, 48);
  ctx.quadraticCurveTo(86, 52, 82.5, 53.5);
  ctx.stroke();

  // Mouth (real waveform-driven lip-sync when vocalizing, warm closed smile on pauses!)
  if (activelyVocalizing) {
    const openH = 2.6 + speakOpen * 8.2;
    const widthFactor = 6.2 + (1 - Math.abs(speakOpen - 0.55)) * 2.2;
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.ellipse(83, 58.3, widthFactor, openH * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle upper teeth highlight on clearer vowels
    if (speakOpen > 0.22) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(83, 56.9 - speakOpen * 0.6, widthFactor * 0.68, Math.min(1.9, openH * 0.24), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#F87171';
    ctx.beginPath();
    ctx.ellipse(83, 59.5 + openH * 0.16, widthFactor * 0.48, Math.min(2.4, openH * 0.28), 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (action === 'wave' || action === 'water' || action === 'recycle') {
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.moveTo(74, 56);
    ctx.quadraticCurveTo(83, 65, 92, 56);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(76, 56.8);
    ctx.quadraticCurveTo(83, 59, 90, 56.8);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#6B3226';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(74, 56.5);
    ctx.quadraticCurveTo(83, 63.5, 92, 56.5);
    ctx.stroke();
  }

  // Hair
  ctx.fillStyle = hairDark;
  ctx.beginPath();
  ctx.moveTo(55.5, 44);
  ctx.bezierCurveTo(54, 25, 67, 16, 84, 16);
  ctx.bezierCurveTo(100, 16, 112, 25, 110.5, 44);
  ctx.bezierCurveTo(106, 34, 98, 28, 86, 28);
  ctx.bezierCurveTo(77, 28, 70, 33, 66, 36);
  ctx.bezierCurveTo(62, 34, 58, 38, 55.5, 44);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = hairSheen;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(68, 23);
  ctx.quadraticCurveTo(81, 19, 96, 24);
  ctx.stroke();

  // Headgear
  if (outfit === 'katutubo') {
    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.moveTo(56, 32);
    ctx.quadraticCurveTo(83, 25, 110, 32);
    ctx.lineTo(110, 39);
    ctx.quadraticCurveTo(83, 32, 56, 39);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(57, 35);
    ctx.quadraticCurveTo(83, 28.5, 109, 35);
    ctx.stroke();
  } else if (outfit === 'volunteer') {
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.moveTo(56, 34);
    ctx.bezierCurveTo(56, 17, 110, 17, 110, 34);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1B4332';
    ctx.beginPath();
    ctx.moveTo(54, 34);
    ctx.quadraticCurveTo(83, 26, 112, 34);
    ctx.lineTo(117, 37);
    ctx.quadraticCurveTo(88, 33, 54, 36);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#D8F3DC';
    ctx.beginPath();
    ctx.arc(83, 24, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore(); // end head

  // ── Right Action Arm pivoted strictly at shoulder (101, 82) ──────
  ctx.save();
  ctx.translate(101, 82);

  if (action === 'wave') {
    ctx.rotate(Math.sin(time * 6.5) * 0.28);
    ctx.fillStyle = palette.sleeve;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.sleeve;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(12, -6, 18, -18, 22, -30);
    ctx.stroke();
    ctx.fillStyle = skinMain;
    ctx.beginPath();
    ctx.arc(23, -33, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = skinMain;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(19, -37);
    ctx.lineTo(18, -41);
    ctx.moveTo(23, -39);
    ctx.lineTo(23, -43);
    ctx.moveTo(27, -37);
    ctx.lineTo(29, -41);
    ctx.stroke();
  } else if (action === 'water') {
    // Tilt forward smoothly to pour onto the Ugat ng Lakbay logo plant!
    const pourAngle = 0.04 + Math.sin(time * 2.8) * 0.1 + 0.14;
    ctx.rotate(pourAngle);

    ctx.fillStyle = palette.sleeve;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.sleeve;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(11, 6, 18, 14, 21, 24);
    ctx.stroke();

    // Watering can handle + body + spout
    ctx.strokeStyle = '#115E59';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(18, 24);
    ctx.bezierCurveTo(11, 24, 11, 33, 18, 33);
    ctx.stroke();

    ctx.fillStyle = '#0F766E';
    roundedRect(ctx, 18, 20, 22, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(19, 20, 20, 3);

    // Spout
    ctx.fillStyle = '#14B8A6';
    ctx.beginPath();
    ctx.moveTo(39, 28);
    ctx.lineTo(52, 20);
    ctx.lineTo(54, 23.5);
    ctx.lineTo(40, 32.5);
    ctx.closePath();
    ctx.fill();

    // Nozzle rose
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.arc(53.5, 22, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Hand gripping handle
    ctx.fillStyle = skinMain;
    ctx.beginPath();
    ctx.arc(21, 26, 5.6, 0, Math.PI * 2);
    ctx.fill();

    // Compute exact world/canvas coordinates of spout nozzle!
    const matrix = ctx.getTransform();
    spoutWorld = {
      x: matrix.a * 55 + matrix.c * 22 + matrix.e,
      y: matrix.b * 55 + matrix.d * 22 + matrix.f,
    };
  } else if (action === 'plant') {
    ctx.rotate(-0.1 + Math.sin(time * 3.5) * 0.22);
    ctx.fillStyle = palette.sleeve;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.sleeve;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(11, 10, 18, 22, 22, 36);
    ctx.stroke();

    // Trowel
    ctx.save();
    ctx.translate(22, 38);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#8B5A2B';
    roundedRect(ctx, -2.5, 0, 5, 12, 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(21, 48);
    ctx.lineTo(31, 62);
    ctx.lineTo(24, 66);
    ctx.lineTo(15, 52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = skinMain;
    ctx.beginPath();
    ctx.arc(23, 38, 5.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (action === 'cleanup') {
    ctx.rotate(-0.08 + Math.sin(time * 3.1) * 0.18);
    ctx.fillStyle = palette.sleeve;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.sleeve;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(12, 8, 18, 18, 22, 30);
    ctx.stroke();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(22, 30);
    ctx.lineTo(38, 62);
    ctx.stroke();
    ctx.strokeStyle = '#0F766E';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(36, 60);
    ctx.lineTo(42, 66);
    ctx.moveTo(38, 58);
    ctx.lineTo(33, 65);
    ctx.stroke();

    ctx.fillStyle = outfit === 'volunteer' ? '#0F766E' : skinMain;
    ctx.beginPath();
    ctx.arc(23, 32, 5.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (action === 'sweep') {
    ctx.rotate(Math.sin(time * 5.2) * 0.2);
    ctx.fillStyle = palette.sleeve;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.sleeve;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(10, 10, 14, 20, 16, 28);
    ctx.stroke();

    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(12, 22);
    ctx.lineTo(32, 54);
    ctx.stroke();
    ctx.fillStyle = '#C9A25B';
    ctx.strokeStyle = '#8F6A2E';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(29, 50);
    ctx.lineTo(48, 71);
    ctx.lineTo(24, 72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = skinMain;
    ctx.beginPath();
    ctx.arc(16, 30, 5.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // recycle
    ctx.rotate(Math.sin(time * 3.5) * 0.08);
    ctx.fillStyle = palette.sleeve;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.sleeve;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(10, 6, 15, 16, 17, 24);
    ctx.stroke();

    ctx.fillStyle = '#15803D';
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 1.5;
    roundedRect(ctx, 6, 16, 28, 30, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#16A34A';
    roundedRect(ctx, 4, 13, 32, 6, 2.5);
    ctx.fill();

    ctx.strokeStyle = '#ECFDF3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 25);
    ctx.lineTo(26, 35);
    ctx.lineTo(14, 35);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = skinMain;
    ctx.beginPath();
    ctx.arc(17, 24, 5.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // end right arm
  ctx.restore(); // end upper body
  ctx.restore(); // end character root

  return spoutWorld;
}

/**
 * Draws the official Ugat ng Lakbay circular sprout logo mark (matching
 * src/assets/images/ugat_app_icon_1797668151916.jpg) with live watering glow,
 * expanding ripples, and vibrant growth pulse!
 */
export function drawUgatLogoEmblem({
  ctx,
  cx,
  cy,
  radius,
  growthProgress,
  time,
}: {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  radius: number;
  /** 0 = initial sprout, 1 = fully watered & flourishing */
  growthProgress: number;
  time: number;
}) {
  const gp = Math.max(0, Math.min(1, growthProgress));
  const shimmer = Math.sin(time * 4.2) * 0.5 + 0.5;

  ctx.save();

  // Outer radiant halo as the logo plant gets watered
  const haloRad = radius * (1.25 + gp * 0.48);
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.45, cx, cy, haloRad);
  halo.addColorStop(0, `rgba(94, 234, 212, ${0.12 + gp * 0.3})`);
  halo.addColorStop(0.6, `rgba(216, 243, 220, ${0.06 + gp * 0.14})`);
  halo.addColorStop(1, 'rgba(94, 234, 212, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, haloRad, 0, Math.PI * 2);
  ctx.fill();

  // Outer deep forest green disc (matches the app icon backdrop)
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#183F2C';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Inner circle emblem badge (exact color match to ugat_app_icon)
  ctx.fillStyle = '#25503A';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.78, 0, Math.PI * 2);
  ctx.fill();

  // Crisp glowing ring border
  ctx.strokeStyle =
    gp > 0.1
      ? `rgba(153, 246, 228, ${0.38 + gp * 0.45})`
      : 'rgba(216, 243, 220, 0.32)';
  ctx.lineWidth = Math.max(2.5, radius * 0.036);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Water ripple rings expanding inside the logo when watered
  if (gp > 0.05) {
    for (let i = 0; i < 2; i++) {
      const rp = (time * 0.95 + i * 0.5) % 1;
      const rr = radius * (0.14 + rp * 0.52);
      ctx.strokeStyle = `rgba(125, 211, 252, ${(1 - rp) * 0.5 * gp})`;
      ctx.lineWidth = Math.max(1.5, radius * 0.02);
      ctx.beginPath();
      ctx.ellipse(cx, cy + radius * 0.34, rr, rr * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Exact iconic two-leaf Ugat ng Lakbay sprout vector (grows plump & bright as watered!)
  const sproutScale = (radius / 100) * (0.86 + gp * 0.24 + Math.sin(time * 3.4) * 0.015 * gp);
  ctx.save();
  ctx.translate(cx, cy + radius * 0.33);
  ctx.scale(sproutScale, sproutScale);
  ctx.translate(0, -34);

  const sproutColor = gp > 0.55 ? '#ECFEFF' : '#DCFCE7';
  const strokeGlow = gp > 0.25 ? '#99F6E4' : '#BBF7D0';
  ctx.strokeStyle = sproutColor;
  ctx.lineWidth = 7.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = strokeGlow;
  ctx.shadowBlur = 4 + gp * 14 * (0.7 + shimmer * 0.3);

  // Main stem splitting into left & right veins
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.lineTo(0, 8);
  ctx.moveTo(0, 12);
  ctx.quadraticCurveTo(-8, -8, -28, -14);
  ctx.moveTo(0, 12);
  ctx.quadraticCurveTo(8, -12, 28, -18);
  ctx.stroke();

  // Left leaf outline
  ctx.beginPath();
  ctx.moveTo(-2, -1);
  ctx.bezierCurveTo(-6, -24, -26, -29, -46, -24);
  ctx.bezierCurveTo(-44, -2, -30, 14, -12, 10);
  ctx.stroke();

  // Right leaf outline
  ctx.beginPath();
  ctx.moveTo(2, -4);
  ctx.bezierCurveTo(6, -30, 26, -36, 46, -30);
  ctx.bezierCurveTo(44, -6, 30, 10, 12, 6);
  ctx.stroke();

  // Subtle translucent fresh green leaf fill appearing as the sprout drinks water
  if (gp > 0.2) {
    ctx.fillStyle = `rgba(134, 239, 172, ${(gp - 0.2) * 0.35})`;
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.bezierCurveTo(-6, -24, -26, -29, -46, -24);
    ctx.bezierCurveTo(-44, -2, -30, 14, -12, 10);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(2, -4);
    ctx.bezierCurveTo(6, -30, 26, -36, 46, -30);
    ctx.bezierCurveTo(44, -6, 30, 10, 12, 6);
    ctx.fill();
  }

  ctx.restore();

  // Fresh sparkle stars blooming around the watered logo
  if (gp > 0.3) {
    const sparkles = [
      { ang: -2.2, dist: 0.72, ph: 0 },
      { ang: -0.7, dist: 0.78, ph: 1.4 },
      { ang: 0.3, dist: 0.84, ph: 2.3 },
      { ang: 2.4, dist: 0.75, ph: 3.7 },
    ];
    for (const sp of sparkles) {
      const a = Math.max(0, Math.sin(time * 4.5 + sp.ph)) * (gp - 0.2);
      if (a <= 0.05) continue;
      const sx = cx + Math.cos(sp.ang) * radius * sp.dist;
      const sy = cy + Math.sin(sp.ang) * radius * sp.dist;
      const sr = radius * 0.095 * (0.6 + a * 0.6);
      ctx.save();
      ctx.globalAlpha = Math.min(1, a);
      ctx.translate(sx, sy);
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(0, -sr);
      ctx.lineTo(sr * 0.32, -sr * 0.32);
      ctx.lineTo(sr, 0);
      ctx.lineTo(sr * 0.32, sr * 0.32);
      ctx.lineTo(0, sr);
      ctx.lineTo(-sr * 0.32, sr * 0.32);
      ctx.lineTo(-sr, 0);
      ctx.lineTo(-sr * 0.32, -sr * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Draws a crisp stream of arcing blue water droplets falling from the spout tip
 * directly into the sprout plant inside the Ugat ng Lakbay logo.
 */
export function drawWateringStream({
  ctx,
  fromX,
  fromY,
  toX,
  toY,
  time,
  intensity = 1,
}: {
  ctx: CanvasRenderingContext2D;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  time: number;
  intensity?: number;
}) {
  if (intensity <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, intensity);

  // Subtle translucent water arc guide
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const ctrlX = (fromX + toX) / 2 + 12;
  const ctrlY = Math.min(fromY, toY) - 18;
  ctx.moveTo(fromX, fromY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, toX, toY);
  ctx.stroke();

  // Animated droplets arcing smoothly from spout to sprout
  const dropCount = 9;
  for (let i = 0; i < dropCount; i++) {
    const t = ((time * 1.85 + i / dropCount) % 1 + 1) % 1;
    const inv = 1 - t;
    const px = inv * inv * fromX + 2 * inv * t * ctrlX + t * t * toX;
    const py = inv * inv * fromY + 2 * inv * t * ctrlY + t * t * toY;
    const spread = Math.sin(i * 4.7) * 5 * t;
    const r = 3.2 + (1 - Math.abs(t - 0.5)) * 2.2;

    ctx.fillStyle = i % 2 === 0 ? '#38BDF8' : '#7DD3FC';
    ctx.beginPath();
    ctx.ellipse(px + spread, py, r * 0.78, r * 1.18, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
