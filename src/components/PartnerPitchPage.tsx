import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Camera,
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  Filter,
  Globe,
  GraduationCap,
  Handshake,
  Layers,
  Leaf,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Minimize2,
  Printer,
  QrCode,
  Satellite,
  Share2,
  ShieldCheck,
  Smartphone,
  Sprout,
  Trees,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import partnerHeroCoast from '../assets/images/partner_hero_coast_1797963286781.jpg';
import partnerFieldWeighIn from '../assets/images/partner_field_weighin_1797963289506.jpg';
import partnerBeforeAfterDocs from '../assets/images/partner_before_after_docs_1797963289726.jpg';
import partnerCommunityPlanting from '../assets/images/partner_community_planting_1797963291787.jpg';
import partnerSatelliteCoast from '../assets/images/partner_satellite_coast_1798188999363.jpg';
import { ILOCOS_SUR_PRIORITY_AREAS } from '../data/priorityAreas';
import { ILOCOS_SUR_LGUS, isCoverageRestricted, isMunicipalityActive } from '../lib/coverage';
import { downloadPartnerDeckPdf } from '../lib/partnerDeckPdf';
import { isSafeImageSrc } from '../lib/supabase';
import { DriveEvent, ImpactMetrics, SiteSettings } from '../types/advocacy';
import { TREE_STAGES } from './LivingTreeCard';

const DEFAULT_LIVE_URL = 'https://ugat-ng-lakbay-drab.vercel.app';
const TOTAL_SLIDES = 9;

const SLIDE_TITLES = [
  'Overview',
  'Why Us',
  'Free Benefits',
  'Group Tracking',
  'Documentation',
  'Satellite & Coverage',
  'All Features',
  'Partnerships',
  'Get Started',
];

function getBaseLiveUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_LIVE_URL;
  const host = window.location.hostname;
  const isInternalPreview =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.includes('.run.app') ||
    host.includes('ais-');
  return isInternalPreview ? DEFAULT_LIVE_URL : window.location.origin;
}

interface PartnerPitchPageProps {
  settings: SiteSettings;
  metrics: ImpactMetrics;
  events: DriveEvent[];
  availableGroups: string[];
  communityPostsCount: number;
  activeMunicipalities?: string[];
  coverageLabel?: string;
  coverageLocationLine?: string;
  onExit: () => void;
  onOpenPartnerModal: () => void;
  onOpenEmailComposer?: () => void;
  onNotify: (msg: string) => void;
}

export function PartnerPitchPage({
  settings,
  metrics,
  events,
  availableGroups,
  communityPostsCount,
  activeMunicipalities = [],
  coverageLabel = 'Ilocos Sur',
  coverageLocationLine = 'Ilocos Sur, Philippines',
  onExit,
  onOpenPartnerModal,
  onOpenEmailComposer,
  onNotify,
}: PartnerPitchPageProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrTarget, setQrTarget] = useState<'deck' | 'app'>('deck');
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const downloadableQrRef = useRef<SVGSVGElement | null>(null);

  const baseLiveUrl = useMemo(() => getBaseLiveUrl(), []);
  const deckUrl = `${baseLiveUrl}/partners`;
  const activeQrUrl = qrTarget === 'deck' ? deckUrl : baseLiveUrl;

  const coverageRestricted = isCoverageRestricted(activeMunicipalities);
  const upcomingCount = useMemo(() => events.filter((e) => !e.isCompleted).length, [events]);
  const completedCount = useMemo(() => events.filter((e) => e.isCompleted).length, [events]);
  const activePriorityAreas = useMemo(
    () =>
      ILOCOS_SUR_PRIORITY_AREAS.filter((area) =>
        isMunicipalityActive(area.municipality, activeMunicipalities)
      ),
    [activeMunicipalities]
  );
  const santaMariaCount = useMemo(
    () =>
      ILOCOS_SUR_PRIORITY_AREAS.filter((area) => area.municipality === 'Santa Maria').length,
    []
  );

  const goNext = useCallback(() => {
    setSlideIndex((prev) => Math.min(TOTAL_SLIDES - 1, prev + 1));
  }, []);

  const goPrev = useCallback(() => {
    setSlideIndex((prev) => Math.max(0, prev - 1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape' && qrModalOpen) {
        setQrModalOpen(false);
        return;
      }
      if (qrModalOpen) return;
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
  }, [goNext, goPrev, qrModalOpen]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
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

  const handleCopyDeckLink = async (url = deckUrl, label = 'Partner deck link copied.') => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      onNotify(label);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Could not copy link automatically.');
    }
  };

  const handlePrintPdf = () => {
    onNotify('Choose "Save as PDF" and enable "Background graphics" for best results.');
    window.setTimeout(() => {
      window.print();
    }, 200);
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const filename = await downloadPartnerDeckPdf({
        settings,
        metrics,
        events,
        availableGroups,
        communityPostsCount,
        activeMunicipalities,
        coverageLabel,
        coverageLocationLine,
        liveBaseUrl: baseLiveUrl,
      });
      onNotify(`Downloaded ${filename}!`);
    } catch {
      handlePrintPdf();
    } finally {
      setDownloadingPdf(false);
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

      ctx.fillStyle = '#1B4332';
      ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        qrTarget === 'deck' ? `${settings.appName} — Partner Deck` : settings.appName,
        size / 2,
        size - 28
      );

      URL.revokeObjectURL(url);
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download =
        qrTarget === 'deck'
          ? 'ugat-ng-lakbay-partner-deck-qr.png'
          : 'ugat-ng-lakbay-app-qr.png';
      link.click();
      onNotify('QR code PNG downloaded.');
    };
    img.src = url;
  };

  const renderSlide = (idx: number, isPrint = false): ReactNode => {
    const headingClass = isPrint
      ? 'font-display text-4xl font-semibold tracking-tight text-[#1B4332] leading-[1.08]'
      : 'font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#1B4332] leading-[1.08]';

    switch (idx) {
      /* SLIDE 1 — Cover */
      case 0:
        return (
          <div className="relative overflow-hidden rounded-3xl bg-[#122E22] text-white min-h-[470px] sm:min-h-[540px] flex items-end">
            <img
              src={partnerHeroCoast}
              alt="Volunteers walking along an Ilocos Sur coastline at sunrise"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0C2118]/92 via-[#122E22]/78 to-[#122E22]/25"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0C2118]/85 via-transparent to-[#0C2118]/30"
            />

            <div className="relative z-10 w-full p-7 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-8 space-y-5">
                <p className="text-xs sm:text-sm font-medium text-[#D8F3DC] tracking-wide">
                  Partnership Proposal <span className="mx-2 opacity-60">·</span> {coverageLocationLine} <span className="mx-2 opacity-60">·</span> 100% Free Platform
                </p>
                <h1
                  className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.04] text-white"
                  style={{ textWrap: 'balance' }}
                >
                  One free home for every cleanup, planting, and report.
                </h1>
                <p className="text-base sm:text-lg text-[#ECFDF3]/90 max-w-2xl leading-relaxed">
                  {settings.appName} helps barangay councils, SK youth groups, schools, NGOs, and corporate sponsors scout priority sites with free satellite views, organize drives locally or province-wide, track impact by group, and keep permanent photo proof—at zero cost.
                </p>

                {!isPrint && (
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onOpenPartnerModal}
                      className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#D8F3DC] hover:bg-white text-[#122E22] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Handshake className="w-4 h-4" />
                      <span>Partner With Us</span>
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white/12 hover:bg-white/22 border border-white/25 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Explore Features</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className="pt-2 text-xs text-[#D8F3DC]/80 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-semibold text-white">₱0 Free Forever</span>
                  <span aria-hidden="true">·</span>
                  <span>Free satellite site scouting</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {coverageRestricted
                      ? `Focused on ${coverageLabel}`
                      : `All ${ILOCOS_SUR_LGUS.length} Ilocos Sur cities & towns`}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-4 flex lg:justify-end">
                <div className="rounded-2xl bg-white p-4 text-center shadow-lg max-w-[196px]">
                  <QRCodeSVG
                    value={deckUrl}
                    size={132}
                    level="H"
                    bgColor="#FFFFFF"
                    fgColor="#122E22"
                  />
                  <p className="mt-2.5 text-xs font-semibold text-[#1B4332]">Scan to view deck</p>
                  <p className="text-[10px] text-slate-500 mt-0.5 break-all leading-tight">
                    /partners
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      /* SLIDE 2 — Why Ugat ng Lakbay */
      case 1:
        return (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
              <div className="lg:col-span-8">
                <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-2">
                  01. Why {settings.appName}
                </p>
                <h2 className={headingClass} style={{ textWrap: 'balance' }}>
                  Great community drives deserve more than a one-day post.
                </h2>
              </div>
              <p className="lg:col-span-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                Most environmental efforts start strong in group chats—then photos, attendance lists, and real totals get buried after the event ends.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-slate-200 pt-7">
              {[
                {
                  index: '01.',
                  problem: 'Scattered coordination',
                  solution:
                    'Event posters, assembly points, maps, and RSVP counts live in one shareable drive link—with a private group chat created automatically for attendees.',
                },
                {
                  index: '02.',
                  problem: 'Missing event proof',
                  solution:
                    'Before-and-after photos, trash weigh-ins, seedling counts, and digital attendance badges stay organized together for barangay, school, or CSR reporting.',
                },
                {
                  index: '03.',
                  problem: 'Short-lived momentum',
                  solution:
                    'Between drives, volunteers stay connected through an eco-only community feed, local updates, and a shared Living Tree that grows with real attendance.',
                },
              ].map((item) => (
                <div
                  key={item.index}
                  className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <span className="font-mono text-xs font-semibold text-[#0F766E]">
                      {item.index}
                    </span>
                    <h3 className="font-display text-2xl font-semibold text-[#1B4332]">
                      {item.problem}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                      {item.solution}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-[#1B4332] text-white px-6 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="font-display text-xl sm:text-2xl text-[#D8F3DC]">
                {settings.tagline}
              </p>
              <p className="text-xs sm:text-sm text-[#ECFDF3]/80 whitespace-nowrap shrink-0">
                Ready for one pilot town or all {ILOCOS_SUR_LGUS.length} Ilocos Sur LGUs
              </p>
            </div>
          </div>
        );

      /* SLIDE 3 — 100% Free Benefits */
      case 2:
        return (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 rounded-3xl bg-[#122E22] text-white p-7 sm:p-9 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs sm:text-sm font-medium text-[#D8F3DC]">
                    02. Partner Benefits
                  </p>
                  <p className="font-display text-6xl sm:text-7xl font-semibold tabular-nums text-white leading-none">
                    ₱0
                  </p>
                  <p className="font-display text-2xl text-[#D8F3DC]">
                    Free for partners. No hidden fees.
                  </p>
                </div>

                <div className="border-t border-white/15 pt-5 space-y-2.5 text-sm text-[#ECFDF3]/90">
                  <p className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#D8F3DC] mt-0.5 shrink-0" />
                    <span>Zero subscription cost, setup fee, or per-volunteer charge</span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#D8F3DC] mt-0.5 shrink-0" />
                    <span>No coding or technical team needed to launch a drive</span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#D8F3DC] mt-0.5 shrink-0" />
                    <span>Open to barangays, SK councils, schools, NGOs, and CSR sponsors</span>
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    icon: Satellite,
                    title: 'Free Satellite Site Scouting',
                    desc: 'Inspect suggested coastal, mangrove, and upland barangays up close with zoom-21 satellite, NASA imagery, Street View (360°), and 3D aerial links.',
                  },
                  {
                    icon: Filter,
                    title: 'Your Own Group Impact View',
                    desc: 'Every drive you lead adds your organization name to the directory. Filter Measured Progress anytime to see your group’s exact totals.',
                  },
                  {
                    icon: Camera,
                    title: 'Permanent Event Documentation',
                    desc: 'Keep before-and-after photos, dates, coordinates, weigh-in numbers, and notes archived together for accomplishment and liquidation reports.',
                  },
                  {
                    icon: Share2,
                    title: 'Ready-Made Drive Page & Turnout',
                    desc: 'Publish event pins, RSVP badges, one-tap Facebook & Instagram sharing, QR posters, and live broadcast alerts to rally local volunteers.',
                  },
                ].map(({ icon: Icon, title, desc }) => (
                  <div
                    key={title}
                    className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col justify-between gap-3"
                  >
                    <span className="w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#0F766E] inline-flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="space-y-1.5">
                      <h3 className="font-display text-xl font-semibold text-[#1B4332]">
                        {title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      /* SLIDE 4 — Track Drives & Activities by Group */
      case 3:
        return (
          <div className="space-y-7">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
              <div className="lg:col-span-6 space-y-5 flex flex-col justify-between">
                <div className="space-y-3">
                  <p className="text-xs sm:text-sm font-medium text-[#0F766E]">
                    03. Group Activity Tracking
                  </p>
                  <h2 className={headingClass} style={{ textWrap: 'balance' }}>
                    Track every drive under your organization’s name.
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Whether you run one cleanup a quarter or monthly plantings across municipalities, {settings.appName} keeps your group’s contribution measurable and easy to verify.
                  </p>
                </div>

                <div className="divide-y divide-slate-200 bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
                  {[
                    {
                      step: '01.',
                      title: 'Enter your Lead Group on drive creation',
                      desc: 'Organizers tag the barangay, school, SK council, or company leading the drive—it is automatically added to the shared group list.',
                    },
                    {
                      step: '02.',
                      title: 'Volunteers link their profile to your group',
                      desc: 'Members pick your group right inside My Account. Independent participants can always choose “No group / Individual volunteer.”',
                    },
                    {
                      step: '03.',
                      title: 'Filter Measured Progress by group anytime',
                      desc: 'Switch one dropdown to view your group’s exact trash collected (kg), seedlings planted, registered members, drives led, and field logs.',
                    },
                  ].map((row) => (
                    <div key={row.step} className="px-5 py-4 flex items-start gap-4">
                      <span className="font-mono text-xs font-semibold text-[#0F766E] pt-0.5 shrink-0">
                        {row.step}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#1B4332]">{row.title}</p>
                        <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                          {row.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col gap-4">
                <div className="relative rounded-3xl overflow-hidden bg-[#122E22] flex-1 min-h-[260px]">
                  <img
                    src={partnerFieldWeighIn}
                    alt="Volunteers weighing and logging recyclables on the beach"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0C2118]/80 via-transparent to-transparent"
                  />
                  <p className="absolute bottom-4 left-5 right-5 text-xs sm:text-sm text-[#ECFDF3]">
                    Live field weigh-ins update your group totals and recent activity logs in real time.
                  </p>
                </div>

                {/* Live Snapshot Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white rounded-2xl border border-slate-200/90 p-4">
                  {[
                    { label: 'Trash Logged', value: `${metrics.trashKg.toLocaleString()} kg` },
                    { label: 'Seedlings', value: metrics.seedlingsPlanted.toLocaleString() },
                    { label: 'Volunteers', value: metrics.activeVolunteers.toLocaleString() },
                    {
                      label: 'Groups · Priority Sites',
                      value: `${availableGroups.length} · ${activePriorityAreas.length}`,
                    },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <p className="text-[11px] text-slate-500">{stat.label}</p>
                      <p className="font-display text-lg sm:text-xl font-semibold text-[#1B4332] tabular-nums mt-0.5">
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      /* SLIDE 5 — Built-In Event Documentation */
      case 4:
        return (
          <div className="space-y-7">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <p className="text-xs sm:text-sm font-medium text-[#0F766E]">
                    04. Event Documentation
                  </p>
                  <h2 className={headingClass} style={{ textWrap: 'balance' }}>
                    Every drive documents itself as it happens.
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Stop chasing photos and numbers across phones after an event. {settings.appName} serves as a permanent, verifiable digital record ready for LGU reports, school credits, and sponsor updates.
                  </p>
                </div>

                <div className="rounded-2xl overflow-hidden bg-[#122E22] aspect-[16/10] relative">
                  <img
                    src={partnerBeforeAfterDocs}
                    alt="Clean shoreline and newly planted mangrove saplings documented from above"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0C2118]/80 via-transparent to-transparent"
                  />
                  <p className="absolute bottom-3 left-4 right-4 text-xs text-[#ECFDF3]">
                    Before-and-after site imagery paired with coordinates and verified totals
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    icon: Camera,
                    title: 'Before & After Photo Archive',
                    desc: 'Attach cover, before, and after photos directly to each drive so anyone reviewing your report can visually verify the site transformation.',
                    use: 'Liquidation & grant proof',
                  },
                  {
                    icon: FileCheck2,
                    title: 'Digital RSVP Badges',
                    desc: 'Each volunteer receives a unique confirmation code (e.g., UNL-XXXXXX) with barangay and group size recorded for clean attendance tracking.',
                    use: 'NSTP, CWTS & SK records',
                  },
                  {
                    icon: Filter,
                    title: 'Timestamped Field Logs',
                    desc: 'Every weigh-in and planting entry saves the exact date, location, lead group, trash kg, seedlings planted, volunteer count, and field notes.',
                    use: 'Monthly & annual audits',
                  },
                  {
                    icon: Globe,
                    title: 'Permanent Map History',
                    desc: `Completed drives stay pinned on the ${coverageLabel} map with final totals and close-up satellite imagery—building a public timeline of restored areas.`,
                    use: 'Public & CSR transparency',
                  },
                ].map(({ icon: Icon, title, desc, use }) => (
                  <div
                    key={title}
                    className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <span className="w-10 h-10 rounded-xl bg-[#1B4332] text-[#D8F3DC] inline-flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </span>
                      <h3 className="font-display text-xl font-semibold text-[#1B4332]">
                        {title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{desc}</p>
                    </div>
                    <p className="text-xs font-medium text-[#0F766E] pt-3 border-t border-slate-100">
                      Ideal for: {use}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      /* SLIDE 6 — Free Satellite Scouting & Flexible Local Rollout */
      case 5:
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-6 flex flex-col gap-4">
                <div className="space-y-2.5">
                  <p className="text-xs sm:text-sm font-medium text-[#0F766E]">
                    05. Smart Site Scouting &amp; Flexible Rollout
                  </p>
                  <h2 className={headingClass} style={{ textWrap: 'balance' }}>
                    See where help is needed from space—then launch in one tap.
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Partners never have to guess where to hold their next cleanup or planting. Explore suggested barangays in free high-res satellite view and focus the platform on one pilot town or all {ILOCOS_SUR_LGUS.length} municipalities.
                  </p>
                </div>

                <div className="relative rounded-3xl overflow-hidden bg-[#122E22] flex-1 min-h-[225px]">
                  <img
                    src={partnerSatelliteCoast}
                    alt="Aerial satellite view of Ilocos Sur shoreline, mangrove estuary, and upland hills"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0C2118]/85 via-[#0C2118]/15 to-transparent"
                  />
                  <div className="absolute bottom-4 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white">
                    <div>
                      <p className="text-[11px] font-mono text-[#D8F3DC]">
                        {coverageRestricted ? `ACTIVE COVERAGE: ${coverageLabel.toUpperCase()}` : `ALL ${ILOCOS_SUR_LGUS.length} ILOCOS SUR LGUs`}
                      </p>
                      <p className="text-sm font-semibold">
                        Free multi-layer satellite scouting up to zoom level 21
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#D8F3DC] whitespace-nowrap shrink-0">
                      {activePriorityAreas.length} mapped sites
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col justify-between gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {[
                    {
                      icon: ZoomIn,
                      title: 'Close-Up Satellite Zoom',
                      desc: 'Switch seamlessly between Esri High-Res (zoom 21), Close-Up Google Maps satellite, NASA daily view, and topographic terrain.',
                    },
                    {
                      icon: Eye,
                      title: 'Street View & 3D Aerial',
                      desc: 'Expand any site into a full-screen aerial inspector and open real 360° Street View or 3D view links to preview access roads before mobilizing.',
                    },
                    {
                      icon: Compass,
                      title: 'One-Tap Drive Launch',
                      desc: 'Click any suggested coastal, mangrove, tree-planting, or erosion site to auto-fill exact GPS coordinates and barangay details into Create Drive.',
                    },
                    {
                      icon: Layers,
                      title: 'Start Local, Scale Anytime',
                      desc: `Admins can focus the entire app on one pilot town—like Santa Maria (${santaMariaCount} coastal & upland barangays ready)—multi-select towns, or enable Whole Ilocos Sur.`,
                    },
                  ].map(({ icon: Icon, title, desc }) => (
                    <div
                      key={title}
                      className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-2.5"
                    >
                      <span className="w-9 h-9 rounded-xl bg-[#ECFDF3] text-[#0F766E] inline-flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </span>
                      <h3 className="font-display text-lg font-semibold text-[#1B4332]">
                        {title}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                        {desc}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Live Active Priority Sites Strip */}
                <div className="rounded-2xl bg-[#ECFDF3] border border-[#D8F3DC] px-5 py-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1B4332]">
                      Dynamic headings, maps &amp; barangays update automatically
                    </p>
                    <p className="font-mono text-[11px] text-[#0F766E]">
                      Zero paid map API fees
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {activePriorityAreas.length > 0 ? (
                      <>
                        Featured {coverageLabel} sites include{' '}
                        <span className="font-medium text-[#1B4332]">
                          {activePriorityAreas
                            .slice(0, 4)
                            .map((a) => `${a.name} (${a.municipality})`)
                            .join(' · ')}
                        </span>
                        {activePriorityAreas.length > 4
                          ? ` and ${activePriorityAreas.length - 4} more.`
                          : '.'}
                      </>
                    ) : (
                      `Ready to map priority barangays across ${coverageLabel} as drives launch.`
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      /* SLIDE 7 — Complete Feature Showcase */
      case 6:
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-3xl">
                <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-1.5">
                  06. Full Platform Showcase
                </p>
                <h2 className={headingClass} style={{ textWrap: 'balance' }}>
                  Everything built in to mobilize and retain volunteers.
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                {upcomingCount} upcoming · {completedCount} completed · {activePriorityAreas.length} priority · {communityPostsCount} eco-posts
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                {
                  index: '01.',
                  icon: MapPin,
                  title: 'High-Res Map (Zoom 21)',
                  desc: `Browse ${coverageLabel} drives and restored sites with Esri satellite, Close-Up view, Street View (360°), and 3D aerial links.`,
                },
                {
                  index: '02.',
                  icon: MessageCircle,
                  title: 'Drive Group Chats',
                  desc: 'Private chat room auto-created per drive for carpools, updates, photo sharing, and delete-for-everyone.',
                },
                {
                  index: '03.',
                  icon: Leaf,
                  title: 'Eco-Only Feed',
                  desc: 'Moderated community feed with threaded comments, Grow & Water boosts, and protected photos.',
                },
                {
                  index: '04.',
                  icon: Trees,
                  title: 'Living Tree Challenge',
                  desc: 'Volunteers grow a tree from seed to fruit as teammates water it once per shared drive.',
                },
                {
                  index: '05.',
                  icon: Users,
                  title: 'Kuya Lakbay Guide',
                  desc: 'Lip-synced mascot with natural human-like conversation in English, Tagalog & spelling-tolerant Ilocano.',
                },
                {
                  index: '06.',
                  icon: Layers,
                  title: 'Pilot-to-Province Filter',
                  desc: `Admin toggle focuses every map, drive, site, and heading on one town, multi-selected towns, or all ${ILOCOS_SUR_LGUS.length} LGUs.`,
                },
                {
                  index: '07.',
                  icon: Smartphone,
                  title: 'Web, Mobile & Alerts',
                  desc: 'Install on Android and iOS home screens with live broadcast notifications, QR posters, and offline indicator.',
                },
                {
                  index: '08.',
                  icon: Lock,
                  title: 'RA 10173 Privacy',
                  desc: 'Philippine Data Privacy Act compliant: private emails, JSON data export, and self-service account deletion.',
                },
              ].map(({ index, icon: Icon, title, desc }) => (
                <div
                  key={index}
                  className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#0F766E]">{index}</span>
                    <Icon className="w-4 h-4 text-[#1B4332]" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#1B4332]">{title}</h3>
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>

            {/* Compact Living Tree Progression Strip */}
            <div className="rounded-2xl bg-[#ECFDF3] border border-[#D8F3DC] px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="shrink-0">
                <p className="text-xs font-semibold text-[#1B4332]">
                  Living Tree Growth Stages
                </p>
                <p className="text-xs text-slate-600">
                  Teammates water each other’s trees once per shared drive
                </p>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 flex-1 lg:max-w-2xl">
                {TREE_STAGES.map((m, i) => (
                  <div
                    key={m.stage}
                    className="rounded-xl bg-white border border-[#D8F3DC] px-2.5 py-2 text-center"
                  >
                    <p className="text-[10px] font-mono text-[#0F766E]">0{i + 1}</p>
                    <p className="text-xs font-semibold text-[#1B4332] truncate">{m.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      /* SLIDE 8 — Who Should Partner & 3-Step Onboarding */
      case 7:
        return (
          <div className="space-y-7">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
              <div className="lg:col-span-5 relative rounded-3xl overflow-hidden bg-[#122E22] min-h-[280px]">
                <img
                  src={partnerCommunityPlanting}
                  alt="Barangay leaders, students, and fisherfolk planting mangrove propagules together"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0C2118]/85 via-[#0C2118]/25 to-transparent"
                />
                <div className="absolute bottom-5 left-6 right-6 text-white space-y-1">
                  <p className="text-xs font-medium text-[#D8F3DC]">Built for collaboration</p>
                  <p className="font-display text-2xl font-semibold leading-snug">
                    One shared record for every partner on the shore.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <p className="text-xs sm:text-sm font-medium text-[#0F766E]">
                    07. Who It’s Built For
                  </p>
                  <h2 className={headingClass} style={{ textWrap: 'balance' }}>
                    Designed for every group protecting {coverageLabel}.
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {[
                    {
                      icon: Building2,
                      title: 'Barangay Councils & LGUs',
                      desc: 'Launch a focused municipal pilot, scout priority barangays via satellite, and archive official cleanup outcomes.',
                    },
                    {
                      icon: GraduationCap,
                      title: 'SK Youth & Schools',
                      desc: 'Track student attendance via digital badges and log NSTP, CWTS, or campus eco-club hours under your school name.',
                    },
                    {
                      icon: Handshake,
                      title: 'Corporate CSR Sponsors',
                      desc: 'Sponsor seedlings or sacks and receive transparent before-and-after documentation tied directly to your organization.',
                    },
                    {
                      icon: ShieldCheck,
                      title: 'NGOs & Fisherfolk Groups',
                      desc: 'Keep restoration sites visible in close-up satellite view year-round and rally volunteers whenever shorelines need care.',
                    },
                  ].map(({ icon: Icon, title, desc }) => (
                    <div
                      key={title}
                      className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-2"
                    >
                      <span className="inline-flex items-center gap-2 text-[#1B4332]">
                        <Icon className="w-4 h-4 text-[#0F766E]" />
                        <h3 className="font-display text-lg font-semibold">{title}</h3>
                      </span>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 3-Step Onboarding Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-200 pt-5">
              {[
                {
                  num: 'Step 01',
                  title: 'Send a free partnership inquiry',
                  desc: 'Tell us your group name, target town (or barangay), and preferred drive—takes under a minute.',
                },
                {
                  num: 'Step 02',
                  title: 'Scout your site & publish under your group',
                  desc: 'Pick a suggested satellite site or drop your own pin; your group joins the shared volunteer directory automatically.',
                },
                {
                  num: 'Step 03',
                  title: 'Share your link & track proof live',
                  desc: 'Watch RSVPs, chats, before/after photos, Street View links, and group totals build automatically.',
                },
              ].map((step) => (
                <div key={step.num} className="space-y-1">
                  <p className="font-mono text-xs font-semibold text-[#0F766E]">{step.num}</p>
                  <p className="text-sm font-semibold text-[#1B4332]">{step.title}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>

            {(settings.partners ?? []).filter((p) => p.name.trim() && isSafeImageSrc(p.logoUrl))
              .length > 0 && (
              <div className="rounded-2xl bg-white border border-slate-200/90 px-5 py-4 space-y-3">
                <p className="text-xs font-semibold text-[#1B4332]">
                  Current Official Partners &amp; Collaborators
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  {(settings.partners ?? [])
                    .filter((p) => p.name.trim() && isSafeImageSrc(p.logoUrl))
                    .slice(0, 8)
                    .map((partner) => (
                      <div
                        key={partner.id}
                        className="h-12 px-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80 inline-flex items-center gap-2.5"
                      >
                        <img
                          src={partner.logoUrl}
                          alt={`${partner.name} logo`}
                          className="h-7 w-auto max-w-[72px] object-contain"
                        />
                        <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
                          {partner.name}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        );

      /* SLIDE 9 — Finale CTA & Shareable QR */
      case 8:
      default:
        return (
          <div className="rounded-3xl bg-gradient-to-br from-[#122E22] via-[#1B4332] to-[#0F766E] text-white p-8 sm:p-12 lg:p-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-5">
                <p className="text-xs sm:text-sm font-medium text-[#D8F3DC]">
                  08. Let’s Work Together · Free Forever
                </p>
                <h2
                  className="font-display text-3xl sm:text-5xl font-semibold leading-[1.08]"
                  style={{ textWrap: 'balance' }}
                >
                  Bring {settings.appName} to {coverageLabel}.
                </h2>
                <p className="text-base sm:text-lg text-[#ECFDF3]/90 leading-relaxed max-w-xl">
                  Start documenting your environmental impact, scouting priority sites via free satellite, and tracking group progress at zero cost. Partner with us today—no fees, no technical hurdles.
                </p>

                {!isPrint && (
                  <div className="pt-2 flex flex-wrap gap-3">
                    {onOpenEmailComposer && (
                      <button
                        type="button"
                        onClick={onOpenEmailComposer}
                        className="min-h-[48px] px-6 rounded-xl bg-[#D8F3DC] hover:bg-white text-[#122E22] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Mail className="w-4 h-4" />
                        <span>Email Prospect Partner</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onOpenPartnerModal}
                      className={`min-h-[48px] px-5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        onOpenEmailComposer
                          ? 'bg-white/15 hover:bg-white/25 text-white'
                          : 'bg-[#D8F3DC] hover:bg-white text-[#122E22]'
                      }`}
                    >
                      <Handshake className="w-4 h-4" />
                      <span>Send Partnership Inquiry</span>
                    </button>
                    <button
                      type="button"
                      disabled={downloadingPdf}
                      onClick={handleDownloadPdf}
                      className="min-h-[48px] px-5 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {downloadingPdf ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>{downloadingPdf ? 'Building PDF...' : 'Download Deck PDF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyDeckLink(deckUrl, 'Partner deck link copied.')}
                      className="min-h-[48px] px-5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span>{copied ? 'Link Copied' : 'Copy Deck Link'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onExit}
                      className="min-h-[48px] px-5 rounded-xl border border-white/25 hover:bg-white/10 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Open Live App</span>
                    </button>
                  </div>
                )}

                <div className="pt-3 border-t border-white/15 text-xs sm:text-sm text-[#D8F3DC]/85 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{settings.contactEmail}</span>
                  <span aria-hidden="true">·</span>
                  <span>{coverageLocationLine}</span>
                  <span aria-hidden="true">·</span>
                  <span className="break-all">{baseLiveUrl}</span>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col items-center">
                <div className="rounded-3xl bg-white p-6 sm:p-7 shadow-xl text-center">
                  <QRCodeSVG
                    value={activeQrUrl}
                    size={220}
                    level="H"
                    bgColor="#FFFFFF"
                    fgColor="#122E22"
                  />
                  <p className="mt-4 text-sm font-display font-semibold text-[#1B4332]">
                    {settings.appName}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 break-all max-w-[240px]">
                    {activeQrUrl}
                  </p>
                  {!isPrint && (
                    <button
                      type="button"
                      onClick={handleDownloadQrPng}
                      className="mt-3 w-full min-h-[38px] px-3 rounded-lg bg-[#ECFDF3] hover:bg-[#D8F3DC] text-[#1B4332] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download QR PNG</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <>
      {/* Hidden high-res SVG for crisp PNG downloads */}
      <div className="hidden" aria-hidden="true">
        <QRCodeSVG
          ref={downloadableQrRef}
          value={activeQrUrl}
          size={800}
          level="H"
          bgColor="#FFFFFF"
          fgColor="#122E22"
        />
      </div>

      {/* Interactive Screen Deck */}
      <div
        className="fixed inset-0 z-50 bg-[#F8FAFC] text-slate-900 flex flex-col overflow-hidden print:hidden"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || qrModalOpen) return;
          const deltaX = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
          if (deltaX < -60) goNext();
          else if (deltaX > 60) goPrev();
          touchStartX.current = null;
        }}
      >
        {/* Top Deck Bar */}
        <header className="h-16 px-4 sm:px-8 border-b border-slate-200/80 bg-white/95 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExit}
              className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back to App</span>
            </button>
            <div className="hidden md:flex items-center gap-2 min-w-0">
              <Sprout className="w-4 h-4 text-[#0F766E] shrink-0" />
              <span className="text-sm font-display font-semibold text-[#1B4332] truncate">
                {settings.appName}
              </span>
              <span aria-hidden="true" className="text-slate-300 text-xs">·</span>
              <span className="text-xs text-slate-500 whitespace-nowrap">Partner Deck</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="text-xs font-semibold text-slate-500 tabular-nums px-2 whitespace-nowrap">
              {slideIndex + 1} / {TOTAL_SLIDES}
            </span>
            {onOpenEmailComposer && (
              <button
                type="button"
                onClick={onOpenEmailComposer}
                className="min-h-[38px] px-3 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5 text-[#D8F3DC]" />
                <span className="hidden sm:inline">Email Partner</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleCopyDeckLink(deckUrl, 'Partner deck link copied.')}
              className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy Link'}</span>
            </button>
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={handleDownloadPdf}
              className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {downloadingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0F766E]" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">{downloadingPdf ? 'PDF...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              aria-label="Print slides"
              className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="min-h-[38px] px-3 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Share QR</span>
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Active Slide Stage */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-8 lg:px-14 py-6 sm:py-8 flex items-center justify-center">
          <div key={slideIndex} className="w-full max-w-6xl animate-modal-enter">
            {renderSlide(slideIndex, false)}
          </div>
        </main>

        {/* Bottom Slide Controls */}
        <footer className="h-16 px-4 sm:px-8 border-t border-slate-200/80 bg-white flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={goPrev}
            disabled={slideIndex === 0}
            className="min-h-[40px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Previous</span>
          </button>

          <nav
            aria-label="Partner pitch slides"
            className="flex items-center gap-1.5 overflow-x-auto max-w-full"
          >
            {SLIDE_TITLES.map((title, idx) => {
              const active = idx === slideIndex;
              return (
                <button
                  key={title}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-current={active ? 'step' : undefined}
                  aria-label={`Slide ${idx + 1}: ${title}`}
                  className={`transition-all cursor-pointer shrink-0 ${
                    active
                      ? 'px-3 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold whitespace-nowrap'
                      : 'w-2.5 h-2.5 rounded-full bg-slate-300 hover:bg-[#0F766E]/70 mx-0.5'
                  }`}
                >
                  {active ? `${idx + 1}. ${title}` : null}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={slideIndex === TOTAL_SLIDES - 1 ? onOpenPartnerModal : goNext}
            className="min-h-[40px] px-5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{slideIndex === TOTAL_SLIDES - 1 ? 'Partner Now' : 'Next'}</span>
            {slideIndex === TOTAL_SLIDES - 1 ? (
              <Handshake className="w-4 h-4" />
            ) : (
              <ArrowRight className="w-4 h-4" />
            )}
          </button>
        </footer>

        {/* Share QR Popup */}
        {qrModalOpen && (
          <div
            className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-modal-enter"
            role="dialog"
            aria-modal="true"
            aria-label="Share partner deck QR code"
            onClick={() => setQrModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 text-center space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="text-left">
                  <p className="text-xs font-medium text-[#0F766E]">Share With Partners</p>
                  <h3 className="font-display text-xl font-semibold text-[#1B4332]">
                    {qrTarget === 'deck' ? 'Partner Pitch Deck QR' : 'Live App QR'}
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

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100">
                <button
                  type="button"
                  onClick={() => setQrTarget('deck')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    qrTarget === 'deck'
                      ? 'bg-white text-[#1B4332] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Partner Deck
                </button>
                <button
                  type="button"
                  onClick={() => setQrTarget('app')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    qrTarget === 'app'
                      ? 'bg-white text-[#1B4332] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Live App
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 inline-flex">
                <QRCodeSVG
                  value={activeQrUrl}
                  size={224}
                  level="H"
                  bgColor="#F8FAFC"
                  fgColor="#122E22"
                />
              </div>

              <p className="text-xs text-slate-500 break-all">{activeQrUrl}</p>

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
                  onClick={() =>
                    handleCopyDeckLink(
                      activeQrUrl,
                      qrTarget === 'deck' ? 'Partner deck link copied.' : 'Live app link copied.'
                    )
                  }
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-[#0F766E]" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Print-only 9-Page Landscape PDF Export Layout */}
      <div className="hidden print:block partner-print-deck bg-white text-slate-900">
        {SLIDE_TITLES.map((title, idx) => (
          <section key={title} className="partner-print-slide">
            <div className="partner-print-slide-inner">{renderSlide(idx, true)}</div>
            <div className="partner-print-slide-footer">
              <span>
                {settings.appName} · Partner Pitch Deck · {settings.contactEmail}
              </span>
              <span>
                Slide {idx + 1} of {TOTAL_SLIDES}
              </span>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
