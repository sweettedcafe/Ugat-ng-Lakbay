import { useState } from 'react';
import { Check, Copy, Download, MapPin, Sprout } from 'lucide-react';
import { ADVOCACY_NAME, ADVOCACY_TAGLINE } from '../data/seedData';
import { RsvpRecord } from '../types/advocacy';

interface VolunteerBadgeProps {
  rsvp: RsvpRecord;
  onNotify?: (message: string) => void;
}

function drawBadgePng(rsvp: RsvpRecord): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Deep forest gradient background
  const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
  grad.addColorStop(0, '#122E22');
  grad.addColorStop(0.55, '#1B4332');
  grad.addColorStop(1, '#0F766E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1350);

  // Subtle geometric root rings
  ctx.strokeStyle = 'rgba(216, 243, 220, 0.08)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(900, 180, 320, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(180, 1210, 260, 0, Math.PI * 2);
  ctx.stroke();

  // Inner crisp card frame
  ctx.strokeStyle = 'rgba(216, 243, 220, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(72, 72, 936, 1206);

  // Brand header
  ctx.fillStyle = '#D8F3DC';
  ctx.font = '600 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OFFICIAL ECO-VOLUNTEER', 540, 195);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 68px Georgia, serif';
  ctx.fillText(ADVOCACY_NAME, 540, 285);

  ctx.fillStyle = 'rgba(216, 243, 220, 0.85)';
  ctx.font = '400 28px sans-serif';
  ctx.fillText(ADVOCACY_TAGLINE, 540, 342);

  // Divider line
  ctx.strokeStyle = 'rgba(216, 243, 220, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, 415);
  ctx.lineTo(860, 415);
  ctx.stroke();

  // Volunteer Name
  ctx.fillStyle = 'rgba(216, 243, 220, 0.85)';
  ctx.font = '500 26px sans-serif';
  ctx.fillText('PROUDLY REGISTERED', 540, 520);

  ctx.fillStyle = '#FFFFFF';
  const nameFontSize = rsvp.fullName.length > 22 ? 54 : 68;
  ctx.font = `bold ${nameFontSize}px Georgia, serif`;
  ctx.fillText(rsvp.fullName, 540, 610);

  ctx.fillStyle = '#D8F3DC';
  ctx.font = '500 30px sans-serif';
  ctx.fillText(`${rsvp.barangay}`, 540, 668);

  // Event box
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(140, 760, 800, 310);
  ctx.strokeStyle = 'rgba(216, 243, 220, 0.25)';
  ctx.strokeRect(140, 760, 800, 310);

  ctx.fillStyle = '#D8F3DC';
  ctx.font = '600 24px sans-serif';
  ctx.fillText(rsvp.eventCategory.toUpperCase(), 540, 830);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText(rsvp.eventTitle, 540, 898);

  ctx.fillStyle = '#F1F5F9';
  ctx.font = '500 30px sans-serif';
  ctx.fillText(rsvp.eventDate, 540, 962);

  ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.font = '400 25px sans-serif';
  const loc =
    rsvp.eventLocation.length > 44
      ? `${rsvp.eventLocation.slice(0, 41)}...`
      : rsvp.eventLocation;
  ctx.fillText(loc, 540, 1018);

  // Footer serial & hashtag
  ctx.fillStyle = '#D8F3DC';
  ctx.font = '600 28px monospace';
  ctx.fillText(rsvp.badgeCode, 540, 1152);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.font = '400 26px sans-serif';
  ctx.fillText('#UgatNgLakbay  ·  Ilocos Sur', 540, 1214);

  return canvas.toDataURL('image/png');
}

export function VolunteerBadge({ rsvp, onNotify }: VolunteerBadgeProps) {
  const [copied, setCopied] = useState(false);

  const shareText = `I am an Official ${ADVOCACY_NAME} Eco-Volunteer! Joining ${rsvp.eventTitle} on ${rsvp.eventDate} at ${rsvp.eventLocation}. ${ADVOCACY_TAGLINE} #UgatNgLakbay #IlocosSur`;

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      onNotify?.('Share caption copied for Facebook or Instagram.');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      onNotify?.('Could not copy automatically. Take a screenshot of your badge!');
    }
  };

  const handleDownloadPng = () => {
    try {
      const dataUrl = drawBadgePng(rsvp);
      if (!dataUrl) return;
      const link = document.createElement('a');
      link.download = `ugat-ng-lakbay-${rsvp.badgeCode.toLowerCase()}.png`;
      link.href = dataUrl;
      link.click();
      onNotify?.('Badge image downloaded. Ready for Stories!');
    } catch {
      onNotify?.('Screenshot the badge above to share it on Stories.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Screenshot-ready vertical badge */}
      <div
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#122E22] via-[#1B4332] to-[#0F766E] text-white p-6 sm:p-7 border border-[#D8F3DC]/25 shadow-lg"
        aria-label="Official Ugat ng Lakbay Eco-Volunteer Badge"
      >
        {/* Subtle decorative rings */}
        <div
          className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full border border-[#D8F3DC]/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 w-48 h-48 rounded-full border border-[#D8F3DC]/10"
          aria-hidden="true"
        />

        <div className="relative z-10 text-center">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#D8F3DC] text-[#122E22] mb-3">
            <Sprout className="w-6 h-6" strokeWidth={2} />
          </div>

          <p className="text-[11px] sm:text-xs font-semibold tracking-[0.16em] uppercase text-[#D8F3DC]">
            Official {ADVOCACY_NAME} Eco-Volunteer
          </p>

          <h4 className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            {rsvp.fullName}
          </h4>

          <p className="mt-1 text-xs sm:text-sm text-[#D8F3DC]/90">
            {rsvp.barangay}
            {rsvp.groupSize > 1 ? ` · Group of ${rsvp.groupSize}` : ''}
          </p>

          <div className="my-5 h-px bg-[#D8F3DC]/20" />

          <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-4 text-left sm:text-center">
            <p className="text-[11px] font-medium text-[#D8F3DC] mb-1">
              {rsvp.eventCategory}
            </p>
            <p className="font-display text-lg sm:text-xl font-semibold text-white leading-snug">
              {rsvp.eventTitle}
            </p>
            <p className="mt-1.5 text-sm font-medium text-slate-100 tabular-nums">
              {rsvp.eventDate}
            </p>
            <p className="mt-1 text-xs text-slate-200/90 inline-flex sm:justify-center items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#D8F3DC]" />
              <span>{rsvp.eventLocation}</span>
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between text-[11px] text-[#D8F3DC]/80">
            <span className="font-mono tracking-wider tabular-nums">{rsvp.badgeCode}</span>
            <span>#UgatNgLakbay · Ilocos Sur</span>
          </div>
        </div>
      </div>

      <p className="text-xs text-center text-slate-500">
        Screenshot this badge or save the PNG to post on Facebook or Instagram Stories.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleDownloadPng}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Save Badge (PNG)</span>
        </button>

        <button
          type="button"
          onClick={handleCopyCaption}
          className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4 text-[#0F766E]" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Caption Copied' : 'Copy Story Caption'}</span>
        </button>
      </div>
    </div>
  );
}
