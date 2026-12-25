import { ChangeEvent, PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  ImagePlus,
  Loader2,
  LogOut,
  Mail,
  PenTool,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  GmailAuthError,
  GmailSignInError,
  connectGmailAccount,
  createGmailDraft,
  disconnectGmailAccount,
  getFirebaseAuthorizedDomainsUrl,
  initGmailAuth,
  sendGmailMessage,
  validateEmailList,
} from '../lib/gmailIntegration';
import {
  downloadPartnerDeckPdf,
  generatePartnerDeckPdfBlob,
  getPartnerDeckFilename,
} from '../lib/partnerDeckPdf';
import { isSafeImageSrc } from '../lib/supabase';
import { DriveEvent, ImpactMetrics, SiteSettings } from '../types/advocacy';

export type EmailAudience = 'lgu' | 'school_sk' | 'corporate' | 'ngo' | 'custom';

export interface PartnerEmailPrefill {
  toEmail?: string;
  organization?: string;
  contactName?: string;
  audience?: EmailAudience;
}

interface SignatureConfig {
  name: string;
  title: string;
  phone: string;
  email: string;
  imageDataUrl: string;
}

const SIGNATURE_STORAGE_KEY = 'ugat_partner_email_signature_v1';
const DEFAULT_LIVE_URL = 'https://ugat-ng-lakbay-drab.vercel.app';

const AUDIENCE_OPTIONS: { key: EmailAudience; label: string }[] = [
  { key: 'lgu', label: 'Barangay / LGU' },
  { key: 'school_sk', label: 'SK Youth / School' },
  { key: 'corporate', label: 'Corporate / CSR' },
  { key: 'ngo', label: 'NGO / Fisherfolk' },
  { key: 'custom', label: 'Custom' },
];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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

function buildDefaultSignature(settings: SiteSettings): SignatureConfig {
  const defaultName =
    settings.advocateName && settings.advocateName !== "[Client's Name]"
      ? settings.advocateName
      : 'Patrick';
  return {
    name: defaultName,
    title: settings.advocateRole || `Environmental Advocate · ${settings.appName}`,
    phone: '',
    email: settings.contactEmail || '',
    imageDataUrl: '',
  };
}

function readStoredSignature(settings: SiteSettings): SignatureConfig {
  const fallback = buildDefaultSignature(settings);
  try {
    const raw = window.localStorage.getItem(SIGNATURE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SignatureConfig>;
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : fallback.name,
      title: typeof parsed.title === 'string' ? parsed.title : fallback.title,
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
      email: typeof parsed.email === 'string' ? parsed.email : fallback.email,
      imageDataUrl:
        typeof parsed.imageDataUrl === 'string' && isSafeImageSrc(parsed.imageDataUrl)
          ? parsed.imageDataUrl
          : '',
    };
  } catch {
    return fallback;
  }
}

function buildTemplateCopy(params: {
  audience: EmailAudience;
  organization: string;
  contactName: string;
  appName: string;
  coverageLabel: string;
  includeDeckLink: boolean;
  includePilotNote: boolean;
  liveBaseUrl: string;
}): { subject: string; body: string } {
  const {
    audience,
    organization,
    contactName,
    appName,
    coverageLabel,
    includeDeckLink,
    includePilotNote,
    liveBaseUrl,
  } = params;

  const org = organization.trim();
  const greetingName = contactName.trim();
  const salutation = greetingName
    ? `Dear ${greetingName},`
    : org
      ? `Dear ${org} Team,`
      : 'Dear Partner,';
  const orgSuffix = org ? ` for ${org}` : '';
  const deckLine = includeDeckLink
    ? `\n\nYou may also explore the live platform here: ${liveBaseUrl}`
    : '';
  const pilotLine = includePilotNote
    ? `\n\nWe are currently focusing our rollout in ${coverageLabel} so every participating barangay, school, and community group receives hands-on support—and it can scale across all 34 cities and municipalities of Ilocos Sur anytime.`
    : '';

  switch (audience) {
    case 'lgu':
      return {
        subject: `Free Environmental Drive & Documentation Platform — Partnership Proposal${orgSuffix}`,
        body: `${salutation}

Warm greetings from ${appName}!

I am reaching out to invite ${org || `your office in ${coverageLabel}`} to partner with us on our free community platform built to help barangays and LGUs organize coastal cleanups, mangrove plantings, and upland reforestation drives—while keeping complete, verified event documentation in one place.

Everything is 100% free (no subscription, setup, or per-volunteer fees) and includes:
• Free satellite site scouting (zoom up to level 21, Street View 360°, and 3D aerial links) to inspect priority barangays before mobilizing
• Dedicated drive pages with online RSVPs, digital attendance badges, and private volunteer group chats
• Before-and-after photo documentation, waste weigh-ins, seedling counts, and timestamped field logs ready for official LGU reports
• Group-level impact tracking so your municipality or barangay can filter all results under your own name${pilotLine}

I have attached our Partner Pitch Deck (PDF) with a complete overview of the features and how easy it is to launch our first joint drive.${deckLine}

Would you or your MENRO/barangay focal person be open to a quick call or short meeting this week to discuss how we can support your upcoming environmental activities?

Thank you very much for your service to our community.`,
      };

    case 'school_sk':
      return {
        subject: `Free Environmental Drive & Volunteer Tracking Partner${orgSuffix} (${coverageLabel})`,
        body: `${salutation}

Warm greetings from ${appName}!

We would love to invite ${org || 'your school or SK council'} to collaborate with us using our 100% free environmental advocacy platform designed for youth-led cleanups, tree plantings, and NSTP/CWTS community service activities.

What your organization gets at zero cost:
• Ready-made event links with online RSVPs and unique digital badges for clean student/youth attendance tracking
• Automatic private group chat for each drive to coordinate meetup times, reminders, and photos
• Before-and-after photo archives and exact group impact totals (kg of trash collected, seedlings planted, and volunteers)
• Free satellite scouting of local barangays plus an engaging Living Tree challenge that keeps youth active between drives${pilotLine}

I have attached our Partner Pitch Deck (PDF) for your review.${deckLine}

If this fits your upcoming campus, SK, or NSTP/CWTS plans, we would be happy to help you post your first drive in just a few minutes. Let us know a convenient time to connect!

Maraming salamat and hope to work with your youth leaders soon.`,
      };

    case 'corporate':
      return {
        subject: `Zero-Cost CSR Environmental Partnership & Impact Documentation${orgSuffix}`,
        body: `${salutation}

Warm greetings from ${appName}!

I am writing to share a free partnership opportunity for ${org || 'your organization'}'s environmental CSR initiatives in ${coverageLabel}. Our platform connects local cleanups and tree/mangrove plantings directly with verifiable, transparent reporting.

Why partners collaborate with us (at zero platform fee):
• Transparent impact tracking filtered under your company or sponsor name—trash weigh-ins, seedlings planted, volunteers, and dates
• Permanent before-and-after photo documentation and map coordinates ideal for CSR summaries and stakeholder reports
• Official partner logo placement in our public Partnership section and event sharing links
• Free satellite imagery and Street View links to scout high-need coastal and upland areas before every drive${pilotLine}

Please find our Partner Pitch Deck (PDF) attached for a full feature overview.${deckLine}

I would appreciate the chance to schedule a brief 15-minute conversation to explore how we can highlight and document your next sustainability drive in ${coverageLabel}.

Thank you for your time and commitment to a cleaner, greener community.`,
      };

    case 'ngo':
      return {
        subject: `Collaborating for Cleaner Coasts & Stronger Roots${orgSuffix} — ${appName}`,
        body: `${salutation}

Warm greetings from ${appName}!

We deeply admire the grassroots environmental work happening across ${coverageLabel}, and we would love to invite ${org || 'your group'} to use our completely free platform to amplify your drives, mobilize more volunteers, and keep permanent site documentation.

Built for local environmental groups at ₱0 cost:
• Interactive map with free high-res satellite scouting (zoom 21, NASA daily imagery, Street View 360°, and 3D aerial view)
• One-tap drive creation linked to your group name so all your drives and totals stay grouped together
• Private group chats per drive, live broadcast alerts, and a moderated eco-only community feed
• Before-and-after photo proof and timestamped field logs ready for grant or partner reporting${pilotLine}

I have attached our Partner Pitch Deck (PDF) so your team can review everything we offer.${deckLine}

Let us know if you would like to walk through the app together or co-host an upcoming cleanup or mangrove planting!

Agbiag ti aglawlaw—looking forward to hearing from you.`,
      };

    case 'custom':
    default:
      return {
        subject: `Partnership Invitation: ${appName} — Free Environmental Drive Platform${orgSuffix}`,
        body: `${salutation}

Warm greetings from ${appName}!

I would like to invite ${org || 'your team'} to partner with us on our 100% free platform for organizing coastal cleanups and tree/mangrove plantings, scouting priority sites using free satellite views, tracking impact under your group name, and keeping permanent before-and-after event documentation.${pilotLine}

I have attached our Partner Pitch Deck (PDF) for a quick look at all features and benefits.${deckLine}

Would you be open to a short chat this week to explore how we can work together?

Thank you very much and hope to hear from you soon.`,
      };
  }
}

function formatSignaturePlainText(sig: SignatureConfig): string {
  const lines = ['Best regards,', '', sig.name.trim() || 'Patrick'];
  if (sig.title.trim()) lines.push(sig.title.trim());
  const contactParts = [sig.phone.trim(), sig.email.trim()].filter(Boolean);
  if (contactParts.length > 0) lines.push(contactParts.join(' · '));
  return lines.join('\n');
}

function buildRichEmailHtml(body: string, sig: SignatureConfig): string {
  const bodyHtml = body
    .split(/\n{2,}/)
    .map((paragraph) => `<p style="margin:0 0 12px 0;line-height:1.55;">${escapeHtml(paragraph).replace(/\n/g, '<br />')}</p>`)
    .join('');

  const sigImgHtml =
    sig.imageDataUrl && isSafeImageSrc(sig.imageDataUrl)
      ? `<div style="margin:10px 0 8px 0;"><img src="${escapeHtml(sig.imageDataUrl)}" alt="${escapeHtml(sig.name || 'Patrick')} signature" style="max-height:72px;max-width:240px;width:auto;height:auto;display:block;" /></div>`
      : '';

  const contactLine = [sig.phone.trim(), sig.email.trim()].filter(Boolean).join(' &middot; ');

  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1e293b;">${bodyHtml}<div style="margin-top:20px;"><p style="margin:0 0 4px 0;">Best regards,</p>${sigImgHtml}<p style="margin:0;font-weight:700;color:#1b4332;">${escapeHtml(sig.name.trim() || 'Patrick')}</p>${sig.title.trim() ? `<p style="margin:2px 0 0 0;font-size:13px;color:#475569;">${escapeHtml(sig.title.trim())}</p>` : ''}${contactLine ? `<p style="margin:2px 0 0 0;font-size:12px;color:#0f766e;">${contactLine}</p>` : ''}</div></div>`;
}

interface PartnerEmailModalProps {
  isOpen: boolean;
  settings: SiteSettings;
  metrics: ImpactMetrics;
  events: DriveEvent[];
  availableGroups: string[];
  communityPostsCount: number;
  activeMunicipalities?: string[];
  coverageLabel?: string;
  coverageLocationLine?: string;
  prefill?: PartnerEmailPrefill | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function PartnerEmailModal({
  isOpen,
  settings,
  metrics,
  events,
  availableGroups,
  communityPostsCount,
  activeMunicipalities = [],
  coverageLabel = 'Ilocos Sur',
  coverageLocationLine = 'Ilocos Sur, Philippines',
  prefill = null,
  onClose,
  onNotify,
}: PartnerEmailModalProps) {
  const baseLiveUrl = useMemo(() => getBaseLiveUrl(), []);
  const expectedPdfName = useMemo(() => getPartnerDeckFilename(coverageLabel), [coverageLabel]);

  const [audience, setAudience] = useState<EmailAudience>('lgu');
  const [toEmail, setToEmail] = useState('');
  const [ccEmail, setCcEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [contactName, setContactName] = useState('');
  const [includeDeckLink, setIncludeDeckLink] = useState(true);
  const [includePilotNote, setIncludePilotNote] = useState(true);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [manualEdited, setManualEdited] = useState(false);

  const [signature, setSignature] = useState<SignatureConfig>(() =>
    readStoredSignature(settings)
  );
  const [showDrawPad, setShowDrawPad] = useState(false);
  const [hasDrawnStroke, setHasDrawnStroke] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [copiedRich, setCopiedRich] = useState(false);
  const [copiedPlain, setCopiedPlain] = useState(false);

  // Connected Gmail API state (access token is kept in memory only, never persisted)
  const [gmailToken, setGmailToken] = useState<string | null>(null);
  const [gmailAccountEmail, setGmailAccountEmail] = useState<string | null>(null);
  const [gmailConnecting, setGmailConnecting] = useState(false);
  const [gmailNotice, setGmailNotice] = useState<{
    tone: 'error' | 'success' | 'info';
    text: string;
  } | null>(null);
  const [creatingDraft, setCreatingDraft] = useState(false);
  const [createdDraft, setCreatedDraft] = useState<{
    url: string;
    filename: string;
    hasSigImage: boolean;
  } | null>(null);
  const [showSendConfirm, setShowSendConfirm] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sentEmailInfo, setSentEmailInfo] = useState<{
    toList: string[];
    filename: string;
  } | null>(null);
  const [showManualOptions, setShowManualOptions] = useState(false);
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);

  const sigFileInputRef = useRef<HTMLInputElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const wasOpenRef = useRef(false);

  // Listen to Firebase Auth state so token is cleared automatically on sign-out
  useEffect(() => {
    const unsubscribe = initGmailAuth(
      (signedInUser, accessToken) => {
        setGmailAccountEmail(signedInUser.email ?? null);
        setGmailToken(accessToken);
      },
      () => {
        setGmailToken(null);
        setGmailAccountEmail(null);
      }
    );
    return unsubscribe;
  }, []);

  // Sync signature settings safely to localStorage whenever updated
  useEffect(() => {
    try {
      window.localStorage.setItem(SIGNATURE_STORAGE_KEY, JSON.stringify(signature));
    } catch {
      // Ignore quota errors if very large image
    }
  }, [signature]);

  // Apply prefill on open
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const nextAudience = prefill?.audience ?? 'lgu';
      const nextOrg = prefill?.organization ?? '';
      const nextContact = prefill?.contactName ?? '';
      setAudience(nextAudience);
      setToEmail(prefill?.toEmail ?? '');
      setCcEmail('');
      setOrganization(nextOrg);
      setContactName(nextContact);
      setManualEdited(false);
      setPdfDownloaded(false);
      setShowDrawPad(false);
      setCreatedDraft(null);
      setSentEmailInfo(null);
      setShowSendConfirm(false);
      setGmailNotice(null);
      setUnauthorizedHost(null);
      setSignature(readStoredSignature(settings));
      const tpl = buildTemplateCopy({
        audience: nextAudience,
        organization: nextOrg,
        contactName: nextContact,
        appName: settings.appName,
        coverageLabel,
        includeDeckLink,
        includePilotNote,
        liveBaseUrl: baseLiveUrl,
      });
      setSubject(tpl.subject);
      setBody(tpl.body);
    }
    wasOpenRef.current = isOpen;
  }, [
    isOpen,
    prefill,
    settings,
    coverageLabel,
    includeDeckLink,
    includePilotNote,
    baseLiveUrl,
  ]);

  // Auto-update subject/body when switching preset or metadata until manually edited
  useEffect(() => {
    if (!isOpen || manualEdited) return;
    const tpl = buildTemplateCopy({
      audience,
      organization,
      contactName,
      appName: settings.appName,
      coverageLabel,
      includeDeckLink,
      includePilotNote,
      liveBaseUrl: baseLiveUrl,
    });
    setSubject(tpl.subject);
    setBody(tpl.body);
  }, [
    isOpen,
    manualEdited,
    audience,
    organization,
    contactName,
    settings.appName,
    coverageLabel,
    includeDeckLink,
    includePilotNote,
    baseLiveUrl,
  ]);

  // Initialize signature drawing canvas when opened
  useEffect(() => {
    if (!showDrawPad || !drawCanvasRef.current) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#1B4332';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setHasDrawnStroke(false);
  }, [showDrawPad]);

  if (!isOpen) return null;

  const fullPlainTextBody = `${body.trim()}\n\n${formatSignaturePlainText(signature)}`;

  // Gmail compose URL — opens directly in user's currently logged-in Gmail tab
  const gmailParams = new URLSearchParams();
  gmailParams.set('view', 'cm');
  gmailParams.set('fs', '1');
  if (toEmail.trim()) gmailParams.set('to', toEmail.trim());
  if (ccEmail.trim()) gmailParams.set('cc', ccEmail.trim());
  if (subject.trim()) gmailParams.set('su', subject.trim());
  gmailParams.set('body', fullPlainTextBody);
  const gmailComposeUrl = `https://mail.google.com/mail/?${gmailParams.toString()}`;

  const mailtoParams = new URLSearchParams();
  if (ccEmail.trim()) mailtoParams.set('cc', ccEmail.trim());
  if (subject.trim()) mailtoParams.set('subject', subject.trim());
  mailtoParams.set('body', fullPlainTextBody);
  const mailtoHref = `mailto:${encodeURIComponent(toEmail.trim())}?${mailtoParams.toString()}`;

  const handleResetTemplate = () => {
    setManualEdited(false);
    const tpl = buildTemplateCopy({
      audience,
      organization,
      contactName,
      appName: settings.appName,
      coverageLabel,
      includeDeckLink,
      includePilotNote,
      liveBaseUrl: baseLiveUrl,
    });
    setSubject(tpl.subject);
    setBody(tpl.body);
    onNotify('Email template refreshed.');
  };

  const handleConnectGmail = async () => {
    setGmailConnecting(true);
    setGmailNotice(null);
    setUnauthorizedHost(null);
    try {
      const { user, accessToken } = await connectGmailAccount();
      setGmailToken(accessToken);
      setGmailAccountEmail(user.email ?? null);
      onNotify(
        user.email
          ? `Connected Gmail (${user.email}) — ready to attach PDF & signature automatically!`
          : 'Gmail connected — ready to attach PDF & signature automatically!'
      );
    } catch (err) {
      if (err instanceof GmailSignInError && err.code === 'auth/unauthorized-domain') {
        setUnauthorizedHost(err.hostname || window.location.hostname);
        setShowManualOptions(true);
        setGmailNotice({ tone: 'error', text: err.message });
      } else {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Google sign-in was cancelled or blocked. Please allow pop-ups and try again.';
        setGmailNotice({ tone: 'error', text: message });
      }
    } finally {
      setGmailConnecting(false);
    }
  };

  const handleCopyUnauthorizedHost = async () => {
    if (!unauthorizedHost) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHost);
      setCopiedHost(true);
      onNotify(`Copied "${unauthorizedHost}" — paste it into Firebase Authorized domains.`);
      window.setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      onNotify('Could not copy automatically — please highlight and copy the domain name.');
    }
  };

  const handleDisconnectGmail = async () => {
    try {
      await disconnectGmailAccount();
    } catch {
      // Ignore sign-out error
    }
    setGmailToken(null);
    setGmailAccountEmail(null);
    setCreatedDraft(null);
    setSentEmailInfo(null);
    setUnauthorizedHost(null);
    setGmailNotice({ tone: 'info', text: 'Gmail disconnected.' });
  };

  const validateRecipientsForGmail = (requireTo: boolean) => {
    const toCheck = validateEmailList(toEmail);
    const ccCheck = validateEmailList(ccEmail);
    if (toCheck.invalid.length > 0) {
      setGmailNotice({
        tone: 'error',
        text: `Please fix invalid recipient email: ${toCheck.invalid.join(', ')}`,
      });
      return null;
    }
    if (ccCheck.invalid.length > 0) {
      setGmailNotice({
        tone: 'error',
        text: `Please fix invalid CC email: ${ccCheck.invalid.join(', ')}`,
      });
      return null;
    }
    if (requireTo && toCheck.valid.length === 0) {
      setGmailNotice({
        tone: 'error',
        text: 'Please enter a valid recipient email address (To) before sending.',
      });
      return null;
    }
    if (!subject.trim()) {
      setGmailNotice({ tone: 'error', text: 'Please add an email subject first.' });
      return null;
    }
    return { toList: toCheck.valid, ccList: ccCheck.valid };
  };

  const buildPdfPayloadForGmail = () =>
    generatePartnerDeckPdfBlob({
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

  const handleCreateGmailDraft = async () => {
    if (!gmailToken) {
      setGmailNotice({ tone: 'info', text: 'Please sign in with Google first.' });
      return;
    }
    const recipients = validateRecipientsForGmail(false);
    if (!recipients) return;

    setCreatingDraft(true);
    setGmailNotice(null);
    setSentEmailInfo(null);
    setCreatedDraft(null);
    try {
      const { blob, filename } = await buildPdfPayloadForGmail();
      const draft = await createGmailDraft(
        {
          to: recipients.toList,
          cc: recipients.ccList,
          subject: subject.trim(),
          bodyText: body.trim(),
          signature,
          pdfBlob: blob,
          pdfFilename: filename,
        },
        gmailToken,
        gmailAccountEmail
      );
      setCreatedDraft({
        url: draft.openDraftUrl,
        filename,
        hasSigImage: Boolean(signature.imageDataUrl && isSafeImageSrc(signature.imageDataUrl)),
      });
      setGmailNotice({
        tone: 'success',
        text: 'Draft saved in your Gmail with the PDF attached and signature embedded.',
      });
      onNotify('Gmail draft ready with PDF attachment and signature!');
    } catch (err) {
      if (err instanceof GmailAuthError) {
        setGmailToken(null);
        setGmailAccountEmail(null);
        setGmailNotice({ tone: 'error', text: err.message });
      } else {
        setGmailNotice({
          tone: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'Could not create the Gmail draft. Please try again.',
        });
      }
    } finally {
      setCreatingDraft(false);
    }
  };

  const handleRequestSendEmail = () => {
    if (!gmailToken) {
      setGmailNotice({ tone: 'info', text: 'Please sign in with Google first.' });
      return;
    }
    const recipients = validateRecipientsForGmail(true);
    if (!recipients) return;
    setGmailNotice(null);
    setShowSendConfirm(true);
  };

  const handleConfirmSendEmail = async () => {
    if (!gmailToken) {
      setShowSendConfirm(false);
      setGmailNotice({ tone: 'error', text: 'Please sign in with Google again.' });
      return;
    }
    const recipients = validateRecipientsForGmail(true);
    if (!recipients) {
      setShowSendConfirm(false);
      return;
    }

    setSendingEmail(true);
    setGmailNotice(null);
    try {
      const { blob, filename } = await buildPdfPayloadForGmail();
      await sendGmailMessage(
        {
          to: recipients.toList,
          cc: recipients.ccList,
          subject: subject.trim(),
          bodyText: body.trim(),
          signature,
          pdfBlob: blob,
          pdfFilename: filename,
        },
        gmailToken
      );
      setShowSendConfirm(false);
      setCreatedDraft(null);
      setSentEmailInfo({ toList: recipients.toList, filename });
      setGmailNotice({
        tone: 'success',
        text: `Email sent via Gmail to ${recipients.toList.join(', ')} with the PDF and signature included.`,
      });
      onNotify(`Email sent to ${recipients.toList.join(', ')}!`);
    } catch (err) {
      setShowSendConfirm(false);
      if (err instanceof GmailAuthError) {
        setGmailToken(null);
        setGmailAccountEmail(null);
        setGmailNotice({ tone: 'error', text: err.message });
      } else {
        setGmailNotice({
          tone: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'Could not send the email via Gmail. Please try again.',
        });
      }
    } finally {
      setSendingEmail(false);
    }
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
      setPdfDownloaded(true);
      onNotify(`Downloaded ${filename} — attach it to your Gmail draft!`);
    } catch {
      onNotify('Could not generate the PDF deck. Please try again.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleCopyPlainText = async () => {
    try {
      await navigator.clipboard.writeText(fullPlainTextBody);
      setCopiedPlain(true);
      onNotify('Email text copied to clipboard.');
      window.setTimeout(() => setCopiedPlain(false), 2000);
    } catch {
      onNotify('Could not copy automatically.');
    }
  };

  const handleCopyRichEmail = async () => {
    const html = buildRichEmailHtml(body.trim(), signature);
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        const item = new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([fullPlainTextBody], { type: 'text/plain' }),
        });
        await navigator.clipboard.write([item]);
      } else {
        await navigator.clipboard.writeText(fullPlainTextBody);
      }
      setCopiedRich(true);
      onNotify(
        signature.imageDataUrl
          ? 'Email + signature image copied! Paste (Ctrl+V / Cmd+V) directly inside Gmail.'
          : 'Formatted email copied! Paste directly inside Gmail.'
      );
      window.setTimeout(() => setCopiedRich(false), 2600);
    } catch {
      onNotify('Could not copy formatted signature—plain text copied if permitted.');
    }
  };

  const handleSignatureUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select a PNG, JPG, WebP, or GIF image of the signature.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      onNotify('Signature image must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) return;
      // Resize cleanly to keep localStorage fast and Gmail clipboard lightweight
      const img = new Image();
      img.onload = () => {
        const maxW = 480;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/png');
        setSignature((prev) => ({ ...prev, imageDataUrl: compressed }));
        onNotify('Signature image saved for future emails.');
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const getCanvasPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePadDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawingRef.current = true;
  };

  const handlePadMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const ctx = drawCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hasDrawnStroke) setHasDrawnStroke(true);
  };

  const handlePadUp = () => {
    isDrawingRef.current = false;
  };

  const handleClearPad = () => {
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasDrawnStroke(false);
  };

  const handleSaveDrawnSignature = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas || !hasDrawnStroke) {
      onNotify('Draw a signature first before saving.');
      return;
    }
    const dataUrl = canvas.toDataURL('image/png');
    setSignature((prev) => ({ ...prev, imageDataUrl: dataUrl }));
    setShowDrawPad(false);
    onNotify('Drawn signature saved for future emails.');
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="partner-email-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-4xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[93vh] overflow-y-auto animate-modal-enter"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-6 pt-5 pb-4 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#0F766E] flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" />
              <span>Admin Outreach Composer</span>
            </p>
            <h3
              id="partner-email-modal-title"
              className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332]"
            >
              Prepare Partnership Email
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Customize by recipient, then create a ready Gmail draft (or send directly) with {signature.name.trim() || 'Patrick'}’s signature image embedded and the 9-slide PDF deck automatically attached.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close email composer"
            className="min-h-[42px] min-w-[42px] rounded-xl text-slate-500 hover:bg-slate-100 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Audience Templates */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#1B4332]">
                Choose Recipient Type
              </label>
              {manualEdited && (
                <button
                  type="button"
                  onClick={handleResetTemplate}
                  className="text-xs font-semibold text-[#0F766E] hover:text-[#1B4332] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to template</span>
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-100">
              {AUDIENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setAudience(opt.key);
                    setManualEdited(false);
                  }}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    audience === opt.key
                      ? 'bg-[#1B4332] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Recipient & Message */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Recipient Email (To)
                  </label>
                  <input
                    type="email"
                    value={toEmail}
                    onChange={(e) => setToEmail(e.target.value)}
                    placeholder="partner@municipality.gov.ph"
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    CC <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="email"
                    value={ccEmail}
                    onChange={(e) => setCcEmail(e.target.value)}
                    placeholder="office@example.com"
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Organization / Municipality / School
                  </label>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder={`e.g., Municipality of ${coverageLabel === 'Ilocos Sur' ? 'Santa Maria' : coverageLabel}`}
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Contact Name / Greeting <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g., Hon. Maria Santos"
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-700">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includePilotNote}
                    onChange={(e) => setIncludePilotNote(e.target.checked)}
                    className="h-4 w-4 accent-[#1B4332]"
                  />
                  <span>Highlight active area ({coverageLabel})</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeDeckLink}
                    onChange={(e) => setIncludeDeckLink(e.target.checked)}
                    className="h-4 w-4 accent-[#1B4332]"
                  />
                  <span>Include live platform link</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Email Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => {
                    setManualEdited(true);
                    setSubject(e.target.value);
                  }}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm font-medium text-[#1B4332]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Email Message
                </label>
                <textarea
                  rows={11}
                  value={body}
                  onChange={(e) => {
                    setManualEdited(true);
                    setBody(e.target.value);
                  }}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm leading-relaxed resize-y"
                />
              </div>
            </div>

            {/* Right: Patrick's Signature + PDF Attachment Card */}
            <div className="lg:col-span-5 space-y-4">
              {/* Signature Card */}
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-[#1B4332]">
                      Sender Signature (Saved Automatically)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Attach {signature.name.trim() || 'Patrick'}’s handwritten signature image or draw one below.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  <input
                    type="text"
                    value={signature.name}
                    onChange={(e) => setSignature((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Patrick"
                    aria-label="Signature full name"
                    className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                  <input
                    type="text"
                    value={signature.title}
                    onChange={(e) => setSignature((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Title / Role"
                    aria-label="Signature title"
                    className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={signature.phone}
                      onChange={(e) => setSignature((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="Phone / Viber"
                      aria-label="Signature phone"
                      className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="email"
                      value={signature.email}
                      onChange={(e) => setSignature((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="Reply email"
                      aria-label="Signature email"
                      className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                </div>

                {/* Signature Image Preview */}
                <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                  <p className="text-[11px] font-medium text-slate-500">Signature Preview</p>
                  <div className="text-xs text-slate-700 space-y-1">
                    <p>Best regards,</p>
                    {signature.imageDataUrl && isSafeImageSrc(signature.imageDataUrl) && (
                      <div className="py-1 flex items-center justify-between gap-2">
                        <img
                          src={signature.imageDataUrl}
                          alt={`${signature.name || 'Patrick'} signature`}
                          className="max-h-14 max-w-[200px] w-auto h-auto object-contain"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setSignature((prev) => ({ ...prev, imageDataUrl: '' }))
                          }
                          aria-label="Remove signature image"
                          className="min-h-[32px] min-w-[32px] rounded-lg border border-red-200 text-red-600 hover:bg-red-50 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <p className="font-semibold text-[#1B4332]">
                      {signature.name.trim() || 'Patrick'}
                    </p>
                    {signature.title.trim() && (
                      <p className="text-slate-600">{signature.title.trim()}</p>
                    )}
                    {(signature.phone.trim() || signature.email.trim()) && (
                      <p className="text-[11px] text-[#0F766E]">
                        {[signature.phone.trim(), signature.email.trim()]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Upload or Draw Controls */}
                <input
                  ref={sigFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSignatureUpload}
                  className="hidden"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => sigFileInputRef.current?.click()}
                    className="min-h-[38px] px-3 rounded-xl border border-[#1B4332]/25 bg-white hover:bg-[#ECFDF3] text-[#1B4332] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-[#0F766E]" />
                    <span>Upload Signature</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDrawPad((prev) => !prev)}
                    className="min-h-[38px] px-3 rounded-xl border border-[#1B4332]/25 bg-white hover:bg-[#ECFDF3] text-[#1B4332] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <PenTool className="w-3.5 h-3.5 text-[#0F766E]" />
                    <span>{showDrawPad ? 'Hide Pad' : 'Draw Signature'}</span>
                  </button>
                </div>

                {showDrawPad && (
                  <div className="space-y-2 pt-1">
                    <canvas
                      ref={drawCanvasRef}
                      width={460}
                      height={140}
                      onPointerDown={handlePadDown}
                      onPointerMove={handlePadMove}
                      onPointerUp={handlePadUp}
                      onPointerCancel={handlePadUp}
                      className="w-full h-28 rounded-xl border border-slate-300 bg-white touch-none cursor-crosshair"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={handleClearPad}
                        className="min-h-[34px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eraser className="w-3.5 h-3.5" />
                        <span>Clear</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveDrawnSignature}
                        className="min-h-[34px] px-3.5 rounded-lg bg-[#1B4332] hover:bg-[#122E22] text-white text-xs font-semibold cursor-pointer"
                      >
                        Use Signature
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Primary Automatic Gmail Draft & Send Card */}
              <div className="rounded-2xl border border-[#D8F3DC] bg-[#ECFDF3]/75 p-4 space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#1B4332]">
                    Auto-Attach PDF &amp; Embed Signature in Gmail
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Connect Gmail once per session to automatically embed{' '}
                    <strong>{signature.name.trim() || 'Patrick'}’s signature</strong> and attach{' '}
                    <strong>{expectedPdfName}</strong>.
                  </p>
                </div>

                {!gmailToken ? (
                  <button
                    type="button"
                    disabled={gmailConnecting}
                    onClick={handleConnectGmail}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 shadow-xs text-slate-800 text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {gmailConnecting ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" />
                    ) : (
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        className="w-[18px] h-[18px] shrink-0"
                        aria-hidden="true"
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                      </svg>
                    )}
                    <span>{gmailConnecting ? 'Connecting Gmail...' : 'Sign in with Google'}</span>
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-[#1B4332]/15 px-3 py-2 text-xs">
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium text-[#0F766E]">Connected Gmail</p>
                        <p className="font-semibold text-[#1B4332] truncate">
                          {gmailAccountEmail || 'Google Account'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDisconnectGmail}
                        className="shrink-0 min-h-[30px] px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <LogOut className="w-3 h-3" />
                        <span>Switch</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={creatingDraft || sendingEmail}
                      onClick={handleCreateGmailDraft}
                      className="w-full min-h-[46px] px-4 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {creatingDraft ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-[#D8F3DC]" />
                          <span>Saving Draft With PDF &amp; Signature...</span>
                        </>
                      ) : (
                        <>
                          <Mail className="w-4 h-4 text-[#D8F3DC]" />
                          <span>Create Draft in Gmail</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={creatingDraft || sendingEmail}
                      onClick={handleRequestSendEmail}
                      className="w-full min-h-[40px] px-4 rounded-xl bg-white hover:bg-[#D8F3DC]/60 border border-[#1B4332]/25 text-[#1B4332] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Send className="w-3.5 h-3.5 text-[#0F766E]" />
                      <span>Send Email Directly Now</span>
                    </button>
                  </div>
                )}

                {unauthorizedHost ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2 text-[11px] text-amber-950 leading-relaxed">
                    <p className="font-semibold">One-time domain setup needed for Google Sign-In</p>
                    <p>
                      Add this website domain to <strong>Authorized domains</strong> inside Firebase Authentication, save, wait a few seconds, then click <strong>Sign in with Google</strong> again:
                    </p>
                    <div className="flex items-center gap-1.5 rounded-lg bg-white border border-amber-200 px-2.5 py-1.5">
                      <code className="flex-1 min-w-0 truncate text-[11px] font-mono text-slate-800">
                        {unauthorizedHost}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyUnauthorizedHost}
                        className="shrink-0 min-h-[26px] px-2 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedHost ? (
                          <>
                            <Check className="w-3 h-3 text-[#0F766E]" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <a
                      href={getFirebaseAuthorizedDomainsUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[34px] px-3 rounded-lg bg-amber-900 hover:bg-amber-950 text-white font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Open Firebase Authorized Domains</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <p className="text-[10px] text-amber-900/80">
                      Path: Authentication → Settings → Authorized domains → Add domain. You can also use the manual options below right now.
                    </p>
                  </div>
                ) : (
                  gmailNotice && (
                    <p
                      className={`rounded-xl px-3 py-2 text-[11px] leading-relaxed ${
                        gmailNotice.tone === 'error'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : gmailNotice.tone === 'success'
                            ? 'bg-white text-[#1B4332] border border-[#0F766E]/30'
                            : 'bg-slate-50 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {gmailNotice.text}
                    </p>
                  )
                )}

                {createdDraft && (
                  <div className="rounded-xl bg-white border border-[#0F766E]/35 p-3 space-y-2">
                    <div className="flex items-start gap-2 text-xs text-[#1B4332]">
                      <Check className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="font-semibold">Ready inside your Gmail Drafts!</p>
                        <p className="text-[11px] text-slate-600">
                          Attached: <strong>{createdDraft.filename}</strong>
                          <br />
                          Signature:{' '}
                          <strong>
                            {createdDraft.hasSigImage
                              ? 'Handwritten image embedded inline'
                              : 'Formatted text signature'}
                          </strong>
                        </p>
                      </div>
                    </div>
                    <a
                      href={createdDraft.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[40px] px-3.5 rounded-xl bg-[#0F766E] hover:bg-[#0D625B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Open Ready Draft in Gmail</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                {sentEmailInfo && (
                  <div className="rounded-xl bg-white border border-[#0F766E]/35 p-3 flex items-start gap-2 text-xs text-[#1B4332]">
                    <Check className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Email sent successfully</p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Sent to <strong>{sentEmailInfo.toList.join(', ')}</strong> with{' '}
                        <strong>{sentEmailInfo.filename}</strong> and signature included.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Collapsible Manual Download / Copy Fallback */}
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowManualOptions((prev) => !prev)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <span>Manual Download &amp; Copy Options</span>
                  {showManualOptions ? (
                    <ChevronUp className="w-4 h-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500" />
                  )}
                </button>
                {showManualOptions && (
                  <div className="px-4 pb-4 pt-1 border-t border-slate-100 space-y-2">
                    <button
                      type="button"
                      disabled={downloadingPdf}
                      onClick={handleDownloadPdf}
                      className="w-full min-h-[38px] px-3 rounded-xl bg-[#ECFDF3] hover:bg-[#D8F3DC] border border-[#1B4332]/20 text-[#1B4332] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {downloadingPdf ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0F766E]" />
                      ) : pdfDownloaded ? (
                        <Check className="w-3.5 h-3.5 text-[#0F766E]" />
                      ) : (
                        <Download className="w-3.5 h-3.5 text-[#0F766E]" />
                      )}
                      <span>
                        {downloadingPdf
                          ? 'Building PDF...'
                          : pdfDownloaded
                            ? 'PDF Downloaded — Redownload'
                            : 'Download Deck PDF'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyRichEmail}
                      className="w-full min-h-[36px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedRich ? (
                        <Check className="w-3.5 h-3.5 text-[#0F766E]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedRich
                          ? 'Copied With Signature!'
                          : 'Copy Email + Signature Image'}
                      </span>
                    </button>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyPlainText}
                        className="min-h-[34px] px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        {copiedPlain ? (
                          <Check className="w-3 h-3 text-[#0F766E]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedPlain ? 'Copied' : 'Text'}</span>
                      </button>
                      <a
                        href={gmailComposeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[34px] px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-[11px] font-medium inline-flex items-center justify-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Gmail Link</span>
                      </a>
                      <a
                        href={mailtoHref}
                        className="min-h-[34px] px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-[11px] font-medium inline-flex items-center justify-center gap-1"
                      >
                        <Mail className="w-3 h-3" />
                        <span>Mail App</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Explicit Send Confirmation Dialog (Mandatory before sending email via Gmail API) */}
      {showSendConfirm && (
        <div
          className="fixed inset-0 z-[85] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-send-partner-email-title"
          onClick={() => !sendingEmail && setShowSendConfirm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 p-6 space-y-4 animate-modal-enter"
          >
            <div className="space-y-1">
              <h4
                id="confirm-send-partner-email-title"
                className="font-display text-xl font-semibold text-[#1B4332]"
              >
                Send Partnership Email?
              </h4>
              <p className="text-xs text-slate-500">
                Please double-check the details before sending from{' '}
                <strong>{gmailAccountEmail || 'your Gmail account'}</strong>.
              </p>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5 text-xs space-y-2 text-slate-700">
              <div>
                <span className="text-slate-400">To: </span>
                <span className="font-semibold text-[#1B4332]">{toEmail.trim()}</span>
              </div>
              {ccEmail.trim() && (
                <div>
                  <span className="text-slate-400">CC: </span>
                  <span className="font-medium">{ccEmail.trim()}</span>
                </div>
              )}
              <div>
                <span className="text-slate-400">Subject: </span>
                <span className="font-medium text-slate-900">{subject.trim()}</span>
              </div>
              <div>
                <span className="text-slate-400">Attachment: </span>
                <span className="font-medium text-[#0F766E]">{expectedPdfName}</span>
              </div>
              <div>
                <span className="text-slate-400">Signature: </span>
                <span className="font-medium">
                  {signature.name.trim() || 'Patrick'}
                  {signature.imageDataUrl ? ' (with embedded signature image)' : ' (text only)'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={sendingEmail}
                onClick={() => setShowSendConfirm(false)}
                className="min-h-[42px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sendingEmail}
                onClick={handleConfirmSendEmail}
                className="min-h-[42px] px-5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {sendingEmail ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#D8F3DC]" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5 text-[#D8F3DC]" />
                    <span>Confirm &amp; Send Email</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
