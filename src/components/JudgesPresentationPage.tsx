import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
  Handshake,
  Leaf,
  MapPin,
  Maximize2,
  MessageSquareText,
  Minimize2,
  QrCode,
  Share2,
  ShieldCheck,
  Smartphone,
  Sprout,
  Trees,
  Users,
  Waves,
  X,
} from 'lucide-react';
import {
  DriveEvent,
  ImpactMetrics,
  SiteSettings,
} from '../types/advocacy';
import { TREE_STAGES } from './LivingTreeCard';
import { ImageWithFallback } from './ImageWithFallback';
import { PromoVideoModal } from './PromoVideoModal';

const DEFAULT_LIVE_URL = 'https://ugat-ng-lakbay-drab.vercel.app';
const QR_URL_STORAGE_KEY = 'ugat_present_qr_url_v1';

function getInitialQrUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_LIVE_URL;
  try {
    const saved = window.localStorage.getItem(QR_URL_STORAGE_KEY);
    if (saved && /^https?:\/\//i.test(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  const host = window.location.hostname;
  const isInternalPreview =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.includes('.run.app') ||
    host.includes('ais-');
  return isInternalPreview ? DEFAULT_LIVE_URL : window.location.origin;
}

interface JudgesPresentationPageProps {
  settings: SiteSettings;
  metrics: ImpactMetrics;
  events: DriveEvent[];
  communityPostsCount: number;
  treeWateringsCount: number;
  isAdmin?: boolean;
  onExit: () => void;
  onNotify: (msg: string) => void;
}

const TOTAL_SLIDES = 7;

const SPEAKER_NOTES: string[] = [
  '“Good day, esteemed judges. I’m here to share Ugat ng Lakbay—a live environmental web and mobile app built for Ilocos Sur. You may scan this QR code right now to follow along on your phones.”',
  '“Many advocacies inspire people for one night, then fade when the spotlight moves on. We built Ugat ng Lakbay to solve three real gaps: lasting continuity, transparent proof, and making it easy for every youth volunteer to join.”',
  '“Our platform turns advocacy into three simple steps: anyone can organize a coastal cleanup or planting drive, every kilogram and seedling is tracked live, and volunteers stay connected in one eco-focused community.”',
  '“Every drive updates our live numbers in real time—trash collected, seedlings planted, active volunteers, and completed drives—so partners, barangays, and judges can see real, verifiable impact at any moment.”',
  '“To keep young people excited to come back, we built an interactive Ilocos Sur map, one-tap Facebook & Instagram sharing, an AI-moderated eco-only feed, and a Living Tree challenge that grows from a seed into a fruiting tree as teammates water it once per shared drive.”',
  '“Most importantly, Ugat ng Lakbay is built to outlast the pageant. Barangay councils, SK youth, and schools can collaborate directly, everything is documented before and after, and it installs right on Android and iOS phones.”',
  '“Thank you, judges. Please scan this QR code to explore Ugat ng Lakbay live. Every step leaves a root—and every root builds a future for Ilocos Sur.”',
];

export function JudgesPresentationPage({
  settings,
  metrics,
  events,
  communityPostsCount,
  treeWateringsCount,
  isAdmin = false,
  onExit,
  onNotify,
}: JudgesPresentationPageProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(false);

  useEffect(() => {
    if (!isAdmin && showNotes) {
      setShowNotes(false);
    }
  }, [isAdmin, showNotes]);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [promoVideoOpen, setPromoVideoOpen] = useState(false);

  useEffect(() => {
    if (!isAdmin && promoVideoOpen) {
      setPromoVideoOpen(false);
    }
  }, [isAdmin, promoVideoOpen]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [qrUrl, setQrUrl] = useState<string>(getInitialQrUrl);
  const [copied, setCopied] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const downloadableQrRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(QR_URL_STORAGE_KEY, qrUrl);
    } catch {
      // ignore storage errors
    }
  }, [qrUrl]);

  const goNext = useCallback(() => {
    setSlideIndex((prev) => Math.min(TOTAL_SLIDES - 1, prev + 1));
  }, []);

  const goPrev = useCallback(() => {
    setSlideIndex((prev) => Math.max(0, prev - 1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return;
      if (e.key === 'Escape') {
        if (promoVideoOpen) {
          setPromoVideoOpen(false);
          return;
        }
        if (qrModalOpen) setQrModalOpen(false);
        return;
      }
      if (qrModalOpen || promoVideoOpen) return;
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, qrModalOpen, promoVideoOpen]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      onNotify('Fullscreen is not available in this browser window.');
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(qrUrl);
      setCopied(true);
      onNotify('Live app link copied.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Could not copy link automatically.');
    }
  };

  const handleDownloadQrPng = () => {
    const svgEl = downloadableQrRef.current;
    if (!svgEl) return;

    const svgData = new XMLSerializer().serializeToString(svgEl);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 1024;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, size, size);
      const padding = 88;
      ctx.drawImage(img, padding, padding, size - padding * 2, size - padding * 2);

      // Subtle footer label on exported PNG for printed cards
      ctx.fillStyle = '#1B4332';
      ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(settings.appName || 'Ugat ng Lakbay', size / 2, size - 28);

      URL.revokeObjectURL(url);
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = 'ugat-ng-lakbay-judges-qr.png';
      link.click();
      onNotify('QR code PNG downloaded.');
    };
    img.src = url;
  };

  const safeQrValue = useMemo(() => {
    const trimmed = qrUrl.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return DEFAULT_LIVE_URL;
  }, [qrUrl]);

  const advocateLabel =
    settings.advocateName && settings.advocateName !== "[Client's Name]"
      ? settings.advocateName
      : 'Mr. Ilocos Sur Candidate';

  const upcomingCount = events.filter((e) => !e.isCompleted).length;
  const isFreshLaunch =
    metrics.trashKg === 0 &&
    metrics.seedlingsPlanted === 0 &&
    metrics.activeVolunteers === 0 &&
    metrics.drivesCompleted === 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F8FAFC] text-slate-900 flex flex-col overflow-hidden select-none"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null || qrModalOpen || promoVideoOpen) return;
        const deltaX = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        if (deltaX < -60) goNext();
        else if (deltaX > 60) goPrev();
        touchStartX.current = null;
      }}
    >
      {/* Hidden high-res SVG strictly used for crisp PNG downloads */}
      <div className="hidden" aria-hidden="true">
        <QRCodeSVG
          ref={downloadableQrRef}
          value={safeQrValue}
          size={800}
          level="H"
          bgColor="#FFFFFF"
          fgColor="#122E22"
        />
      </div>

      {/* Top Minimal Stage Control Bar */}
      <header className="h-16 px-4 sm:px-8 border-b border-slate-200/80 bg-white/95 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Exit to App</span>
          </button>
          <div className="hidden md:flex items-center gap-2 min-w-0">
            <Sprout className="w-4 h-4 text-[#0F766E] shrink-0" />
            <span className="text-sm font-display font-semibold text-[#1B4332] truncate">
              {settings.appName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="text-xs font-semibold text-slate-500 tabular-nums px-2">
            {slideIndex + 1} / {TOTAL_SLIDES}
          </span>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowNotes((prev) => !prev)}
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                showNotes
                  ? 'bg-[#ECFDF3] border-[#1B4332]/25 text-[#1B4332]'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Notes</span>
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setPromoVideoOpen(true)}
              className="min-h-[38px] px-3 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Promo Video</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            className="min-h-[38px] px-3 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">QR Code</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center justify-center cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Slide Stage */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-8 lg:px-14 py-6 sm:py-10 flex items-center justify-center">
        <div
          key={slideIndex}
          className="w-full max-w-6xl animate-modal-enter"
        >
          {/* SLIDE 1: Hero Title + Instant Scan QR */}
          {slideIndex === 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-5">
                <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#0F766E]">
                  <Sprout className="w-4 h-4" />
                  <span>Mr. Ilocos Sur · Advocacy Showcase</span>
                </p>
                <h1
                  className="font-display text-4xl sm:text-6xl font-semibold tracking-tight text-[#1B4332] leading-[1.06]"
                  style={{ textWrap: 'balance' }}
                >
                  {settings.appName}
                </h1>
                <p className="font-display text-xl sm:text-2xl text-[#0F766E] italic leading-snug">
                  “{settings.tagline}”
                </p>
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  A live, community-powered web and mobile app turning environmental advocacy into real coastal cleanups, mangrove planting, and measurable impact across Ilocos Sur.
                </p>

                <div className="pt-2 flex items-center gap-3.5">
                  {settings.advocateImageUrl && (
                    <ImageWithFallback
                      src={settings.advocateImageUrl}
                      alt={advocateLabel}
                      fallbackLabel={advocateLabel}
                      className="w-12 h-12 rounded-2xl object-cover object-top border-2 border-white shadow-sm shrink-0"
                    />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-[#1B4332]">{advocateLabel}</p>
                    <p className="text-xs text-slate-500">
                      {settings.advocateRole || 'Environmental Advocate · Ilocos Sur'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div className="w-full max-w-xs rounded-3xl bg-white border border-slate-200 shadow-lg p-6 text-center">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] mb-3">
                    Judges · Scan to Explore Live
                  </p>
                  <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 inline-flex">
                    <QRCodeSVG
                      value={safeQrValue}
                      size={196}
                      level="H"
                      bgColor="#F8FAFC"
                      fgColor="#122E22"
                    />
                  </div>
                  <p className="mt-3 text-xs text-slate-500 break-all">{safeQrValue}</p>
                  <p className="mt-1 text-[11px] font-medium text-[#1B4332]">
                    Open on any phone camera — no app store needed
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 2: Why We Built This */}
          {slideIndex === 1 && (
            <div className="space-y-8">
              <div className="max-w-3xl">
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#0F766E] mb-2">
                  The Purpose
                </p>
                <h2
                  className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#1B4332]"
                  style={{ textWrap: 'balance' }}
                >
                  Why we built {settings.appName}
                </h2>
                <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed">
                  Good intentions are easy to post online—but real change for our coasts and forests needs structure, proof, and a home that keeps going.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  {
                    number: '01',
                    title: 'Awareness fades fast',
                    body: 'A single stage speech or photo-op lasts one evening. We needed a system that keeps drives active month after month.',
                    accent: 'bg-[#FEF3C7]/60 border-amber-200/80 text-amber-900',
                  },
                  {
                    number: '02',
                    title: 'No clear proof of impact',
                    body: 'People want to know what actually changed. Every cleanup weigh-in and seedling planted needs honest, visible records.',
                    accent: 'bg-[#E0F2FE]/60 border-sky-200/80 text-sky-900',
                  },
                  {
                    number: '03',
                    title: 'Hard for youth to join',
                    body: 'Volunteers shouldn’t have to dig through scattered group chats just to find the next cleanup date, location, or assembly point.',
                    accent: 'bg-[#ECFDF3] border-[#D8F3DC] text-[#1B4332]',
                  },
                ].map((item) => (
                  <div
                    key={item.number}
                    className={`rounded-3xl border p-6 sm:p-7 space-y-3 ${item.accent}`}
                  >
                    <span className="font-mono text-xs font-bold opacity-65">{item.number}</span>
                    <h3 className="font-display text-2xl font-semibold text-[#1B4332]">
                      {item.title}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-[#1B4332] text-white px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="font-display text-lg sm:text-2xl text-[#D8F3DC]">
                  Our answer: turn advocacy into action anyone can see, join, and verify.
                </p>
                <ArrowRight className="w-6 h-6 text-[#D8F3DC] shrink-0 hidden sm:block" />
              </div>
            </div>
          )}

          {/* SLIDE 3: How It Works (3 Simple Steps) */}
          {slideIndex === 2 && (
            <div className="space-y-8">
              <div className="max-w-3xl">
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#0F766E] mb-2">
                  The Solution
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#1B4332]">
                  From a step on shore to lasting roots
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  {
                    icon: MapPin,
                    step: 'Step 1 · Mobilize',
                    title: 'Create & Join Real Drives',
                    desc: 'Volunteers and organizers post coastal cleanups and tree/mangrove plantings pinned directly on the Ilocos Sur map. One tap reserves a spot and unlocks the event group chat.',
                    color: 'bg-[#0F766E] text-white',
                  },
                  {
                    icon: Waves,
                    step: 'Step 2 · Measure',
                    title: 'Track Transparent Impact',
                    desc: 'After every drive, teams log trash collected (kg), seedlings planted, volunteer count, and before/after site photos so every barangay sees real progress.',
                    color: 'bg-[#1B4332] text-[#D8F3DC]',
                  },
                  {
                    icon: Trees,
                    step: 'Step 3 · Sustain',
                    title: 'Grow a Living Community',
                    desc: 'Volunteers stay motivated between drives through an eco-only community feed, shared stories, and their own animated Living Tree that grows with every drive.',
                    color: 'bg-[#2D6A4F] text-white',
                  },
                ].map(({ icon: Icon, step, title, desc, color }) => (
                  <div
                    key={step}
                    className="rounded-3xl bg-white border border-slate-200/85 p-7 shadow-xs flex flex-col gap-4"
                  >
                    <span className={`w-12 h-12 rounded-2xl inline-flex items-center justify-center ${color}`}>
                      <Icon className="w-6 h-6" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                        {step}
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-semibold text-[#1B4332]">
                        {title}
                      </h3>
                    </div>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 4: Live Impact Numbers */}
          {slideIndex === 3 && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="max-w-2xl">
                  <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#0F766E] mb-2">
                    Live Accountability
                  </p>
                  <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#1B4332]">
                    Every action counts in real time
                  </h2>
                </div>
                <span className="self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-[#ECFDF3] border border-[#1B4332]/20 text-xs font-semibold text-[#1B4332]">
                  {isFreshLaunch ? 'Launch-ready · Starting from zero' : 'Live from Supabase database'}
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {[
                  {
                    label: 'Trash Collected',
                    value: `${metrics.trashKg.toLocaleString()} kg`,
                    note: 'Weighed & logged per drive',
                    bg: 'bg-[#F0FDFA] border-[#CCFBF1]',
                    numColor: 'text-[#0F766E]',
                  },
                  {
                    label: 'Seedlings Planted',
                    value: metrics.seedlingsPlanted.toLocaleString(),
                    note: 'Mangroves & native trees',
                    bg: 'bg-[#ECFDF3] border-[#D8F3DC]',
                    numColor: 'text-[#1B4332]',
                  },
                  {
                    label: 'Active Volunteers',
                    value: metrics.activeVolunteers.toLocaleString(),
                    note: 'Confirmed drive sign-ups',
                    bg: 'bg-white border-slate-200',
                    numColor: 'text-[#1B4332]',
                  },
                  {
                    label: 'Drives Completed',
                    value: metrics.drivesCompleted.toLocaleString(),
                    note: `${upcomingCount} upcoming scheduled`,
                    bg: 'bg-white border-slate-200',
                    numColor: 'text-[#0F766E]',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className={`rounded-3xl border p-6 sm:p-7 flex flex-col justify-between gap-3 ${stat.bg}`}
                  >
                    <p className="text-xs sm:text-sm font-semibold text-slate-600">{stat.label}</p>
                    <p className={`font-display text-3xl sm:text-5xl font-semibold tabular-nums ${stat.numColor}`}>
                      {stat.value}
                    </p>
                    <p className="text-xs text-slate-500">{stat.note}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-3xl bg-white border border-slate-200/85 p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#D8F3DC] text-[#1B4332] inline-flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </span>
                  <p className="text-sm sm:text-base text-slate-700">
                    <strong className="font-semibold text-[#1B4332]">Before &amp; After Proof:</strong>{' '}
                    Every completed site documents real cleanup photos, coordinates, and tallies—plus{' '}
                    <strong className="tabular-nums">{communityPostsCount}</strong> community eco-posts and{' '}
                    <strong className="tabular-nums">{treeWateringsCount}</strong> tree waterings recorded.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 5: Exciting Features & Living Tree */}
          {slideIndex === 4 && (
            <div className="space-y-7">
              <div className="max-w-3xl">
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#0F766E] mb-2">
                  Built to Keep People Coming Back
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#1B4332]">
                  Turning eco-action into a shared habit
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {[
                  {
                    icon: MapPin,
                    title: 'Interactive Ilocos Sur Map',
                    desc: 'Pinpoints upcoming cleanups and restored sites across municipalities—easy to browse, RSVP, and view meetup spots.',
                  },
                  {
                    icon: Share2,
                    title: 'One-Tap Social Sharing',
                    desc: 'Every drive includes instant Facebook & Instagram sharing with ready-made captions so every volunteer amplifies the mission.',
                  },
                  {
                    icon: Leaf,
                    title: 'Eco-Only Community Feed',
                    desc: 'Volunteers share photos, reply in threads, and react with Grow & Water boosts—while off-topic posts are automatically removed.',
                  },
                  {
                    icon: Users,
                    title: 'Private Drive Group Chats',
                    desc: 'RSVPing unlocks a real-time chat room for that specific drive to coordinate carpools, weather updates, and reminders.',
                  },
                ].map(({ icon: Icon, title, desc }) => (
                  <div
                    key={title}
                    className="rounded-3xl bg-white border border-slate-200/85 p-6 flex items-start gap-4 shadow-xs"
                  >
                    <span className="w-11 h-11 rounded-2xl bg-[#ECFDF3] text-[#0F766E] inline-flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="font-display text-xl font-semibold text-[#1B4332]">{title}</h3>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Signature Living Tree Strip */}
              <div className="rounded-3xl bg-gradient-to-r from-[#1B4332] to-[#0F766E] text-white p-6 sm:p-7">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#D8F3DC]">
                      Signature Feature · Living Tree Challenge
                    </p>
                    <h3 className="font-display text-2xl font-semibold mt-0.5">
                      Every volunteer grows a tree by joining drives together
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-[#D8F3DC]/90 max-w-xs">
                    Teammates can water each other’s trees once per shared drive—rewarding real participation!
                  </p>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {TREE_STAGES.map((m, idx) => (
                    <div
                      key={m.stage}
                      className="rounded-2xl bg-white/12 border border-white/15 px-3 py-3 text-center"
                    >
                      <p className="text-[11px] font-mono text-[#D8F3DC]/80">0{idx + 1}</p>
                      <p className="text-sm font-semibold mt-0.5">{m.label}</p>
                      <p className="text-[10px] text-white/70 mt-0.5">
                        {m.min === 0 ? '1st drive' : `${m.min}+ waters`}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 6: Long-Term Sustainability & Trust */}
          {slideIndex === 5 && (
            <div className="space-y-8">
              <div className="max-w-3xl">
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#0F766E] mb-2">
                  Built Beyond Pageant Night
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#1B4332]">
                  Sustainable, safe, and ready to scale
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  {
                    icon: Handshake,
                    title: 'Open to Local Partners',
                    desc: 'Barangay councils, SK youth groups, schools, and fisherfolk associations can submit partnership inquiries directly inside the app.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Safe & Eco-Verified Community',
                    desc: 'AI moderation checks new community posts to keep content strictly environmental, while public profiles never expose private email addresses.',
                  },
                  {
                    icon: Smartphone,
                    title: 'Installable on Android & iOS',
                    desc: 'Runs right in the browser with zero friction, installs to phone home screens as a Progressive Web App, and supports Android app packaging.',
                  },
                  {
                    icon: Trees,
                    title: 'Built for Any Municipality',
                    desc: 'Designed for Ilocos Sur from day one, with a simple admin CMS to update content, launch alerts, and manage drives without coding.',
                  },
                ].map(({ icon: Icon, title, desc }) => (
                  <div
                    key={title}
                    className="rounded-3xl bg-white border border-slate-200/85 p-7 space-y-3 shadow-xs"
                  >
                    <span className="w-11 h-11 rounded-2xl bg-[#1B4332] text-[#D8F3DC] inline-flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <h3 className="font-display text-2xl font-semibold text-[#1B4332]">{title}</h3>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 7: Hero QR Finale */}
          {slideIndex === 6 && (
            <div className="rounded-3xl bg-gradient-to-br from-[#122E22] via-[#1B4332] to-[#0F766E] text-white p-8 sm:p-12 shadow-xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-6 space-y-5">
                  <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#D8F3DC]">
                    Try It Live Right Now
                  </p>
                  <h2
                    className="font-display text-3xl sm:text-5xl font-semibold leading-tight"
                    style={{ textWrap: 'balance' }}
                  >
                    Scan to step into {settings.appName}
                  </h2>
                  <p className="text-base sm:text-lg text-[#D8F3DC]/90 leading-relaxed">
                    Open your phone camera and point it at the QR code to explore upcoming drives, the interactive map, our eco-community, and volunteer profiles.
                  </p>

                  <div className="pt-2 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleDownloadQrPng}
                      className="min-h-[46px] px-5 rounded-xl bg-[#D8F3DC] hover:bg-white text-[#122E22] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download QR (PNG)</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="min-h-[46px] px-5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span>{copied ? 'Copied' : 'Copy Link'}</span>
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setPromoVideoOpen(true)}
                        className="min-h-[46px] px-5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Film className="w-4 h-4" />
                        <span>Promo Video</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onExit}
                      className="min-h-[46px] px-5 rounded-xl border border-white/25 hover:bg-white/10 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Open App</span>
                    </button>
                  </div>

                  <p className="text-xs text-[#D8F3DC]/75 pt-1">
                    “{settings.tagline}”
                  </p>
                </div>

                <div className="lg:col-span-6 flex flex-col items-center">
                  <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xl text-center">
                    <QRCodeSVG
                      value={safeQrValue}
                      size={260}
                      level="H"
                      bgColor="#FFFFFF"
                      fgColor="#122E22"
                    />
                    <p className="mt-4 text-sm font-display font-semibold text-[#1B4332]">
                      {settings.appName}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 break-all max-w-[260px]">
                      {safeQrValue}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Optional Rehearsal Speaker Notes Drawer (Admin only) */}
      {isAdmin && showNotes && (
        <div className="px-4 sm:px-8 py-3 bg-[#122E22] text-[#D8F3DC] border-t border-white/10 shrink-0">
          <div className="max-w-5xl mx-auto flex items-start justify-between gap-4">
            <div className="text-xs sm:text-sm leading-relaxed">
              <span className="font-semibold text-white uppercase tracking-wider text-[11px] mr-2">
                Speaker Note (Slide {slideIndex + 1}):
              </span>
              {SPEAKER_NOTES[slideIndex]}
            </div>
            <button
              type="button"
              aria-label="Hide speaker notes"
              onClick={() => setShowNotes(false)}
              className="text-[#D8F3DC]/75 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Bottom Slide Navigation */}
      <footer className="h-16 px-4 sm:px-8 border-t border-slate-200/80 bg-white flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={goPrev}
          disabled={slideIndex === 0}
          className="min-h-[42px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Previous</span>
        </button>

        <div className="flex items-center gap-2" role="tablist" aria-label="Presentation slides">
          {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={idx === slideIndex}
              aria-label={`Go to slide ${idx + 1}`}
              onClick={() => setSlideIndex(idx)}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                idx === slideIndex
                  ? 'w-8 bg-[#1B4332]'
                  : 'w-2.5 bg-slate-300 hover:bg-[#0F766E]/60'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={slideIndex === TOTAL_SLIDES - 1 ? onExit : goNext}
          className="min-h-[42px] px-5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>{slideIndex === TOTAL_SLIDES - 1 ? 'Done' : 'Next'}</span>
          {slideIndex === TOTAL_SLIDES - 1 ? (
            <Check className="w-4 h-4" />
          ) : (
            <ArrowRight className="w-4 h-4" />
          )}
        </button>
      </footer>

      {/* Quick QR Code Popup (accessible on every slide during Q&A) */}
      {qrModalOpen && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-modal-enter"
          role="dialog"
          aria-modal="true"
          aria-label="Scannable QR code for judges"
          onClick={() => setQrModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 text-center space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="text-left">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E]">
                  Judges Live Access
                </p>
                <h3 className="font-display text-xl font-semibold text-[#1B4332]">
                  Scan to open {settings.appName}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close QR popup"
                onClick={() => setQrModalOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-slate-100 text-slate-500 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 inline-flex">
              <QRCodeSVG
                value={safeQrValue}
                size={240}
                level="H"
                bgColor="#F8FAFC"
                fgColor="#122E22"
              />
            </div>

            <div className="text-left space-y-1.5">
              <label htmlFor="qr-live-url" className="block text-[11px] font-semibold text-slate-500">
                QR Destination URL
              </label>
              <input
                id="qr-live-url"
                type="url"
                value={qrUrl}
                onChange={(e) => setQrUrl(e.target.value)}
                placeholder="https://ugat-ng-lakbay-drab.vercel.app"
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleDownloadQrPng}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download PNG</span>
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-[#0F766E]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {isAdmin && (
        <PromoVideoModal
          isOpen={promoVideoOpen}
          settings={settings}
          metrics={metrics}
          qrUrl={safeQrValue}
          onQrUrlChange={setQrUrl}
          onClose={() => setPromoVideoOpen(false)}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
