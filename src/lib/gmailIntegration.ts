import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { isSafeImageSrc, isValidEmail } from './supabase';

export const GMAIL_SCOPES = ['https://www.googleapis.com/auth/gmail.compose'] as const;

let cachedAccessToken: string | null = null;
let cachedUserEmail: string | null = null;
let isSigningIn = false;

function getFirebaseApp(): FirebaseApp {
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

function getGmailAuth(): Auth {
  return getAuth(getFirebaseApp());
}

function buildGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  for (const scope of GMAIL_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

export class GmailAuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = 'GmailAuthError';
    this.status = status;
  }
}

export class GmailSignInError extends Error {
  code: string;
  hostname: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'GmailSignInError';
    this.code = code;
    this.hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  }
}

export function getFirebaseProjectId(): string {
  return firebaseConfig.projectId || '';
}

export function getFirebaseAuthorizedDomainsUrl(): string {
  const projectId = getFirebaseProjectId();
  return projectId
    ? `https://console.firebase.google.com/project/${encodeURIComponent(projectId)}/authentication/settings`
    : 'https://console.firebase.google.com/';
}

function mapFirebaseSignInError(err: unknown): GmailSignInError {
  const rawCode =
    err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (rawCode) {
    case 'auth/unauthorized-domain':
      return new GmailSignInError(
        rawCode,
        `Google sign-in is not yet allowed on "${host}". Add it under Firebase Authentication → Settings → Authorized domains, then try again.`
      );
    case 'auth/popup-blocked':
      return new GmailSignInError(
        rawCode,
        'Your browser blocked the Google sign-in pop-up. Allow pop-ups for this site and click Sign in with Google again.'
      );
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return new GmailSignInError(
        rawCode,
        'Google sign-in was closed before finishing. Click Sign in with Google to try again.'
      );
    case 'auth/operation-not-allowed':
      return new GmailSignInError(
        rawCode,
        'Google Sign-In provider is not enabled in Firebase Authentication yet.'
      );
    case 'auth/network-request-failed':
      return new GmailSignInError(
        rawCode,
        'Network error while connecting to Google. Check your connection and try again.'
      );
    default: {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Could not connect to Google. Please try again.';
      return new GmailSignInError(rawCode || 'auth/unknown', msg);
    }
  }
}

export function initGmailAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
): () => void {
  const auth = getGmailAuth();
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedAccessToken) {
      cachedUserEmail = user.email ?? null;
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!user) {
      cachedAccessToken = null;
      cachedUserEmail = null;
      onAuthFailure?.();
    } else if (!isSigningIn) {
      // Signed in to Firebase from an earlier reload, but in-memory OAuth token is gone
      cachedAccessToken = null;
      cachedUserEmail = user.email ?? null;
      onAuthFailure?.();
    }
  });
}

export async function connectGmailAccount(): Promise<{
  user: User;
  accessToken: string;
}> {
  const auth = getGmailAuth();
  const provider = buildGoogleProvider();
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new GmailSignInError(
        'auth/missing-access-token',
        'Could not obtain Gmail access permission. Please try signing in again.'
      );
    }
    cachedAccessToken = credential.accessToken;
    cachedUserEmail = result.user.email ?? null;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err) {
    if (err instanceof GmailSignInError) throw err;
    throw mapFirebaseSignInError(err);
  } finally {
    isSigningIn = false;
  }
}

export async function disconnectGmailAccount(): Promise<void> {
  const auth = getGmailAuth();
  cachedAccessToken = null;
  cachedUserEmail = null;
  await signOut(auth);
}

export function clearCachedGmailToken(): void {
  cachedAccessToken = null;
}

export function getGmailAccessToken(): string | null {
  return cachedAccessToken;
}

export function getGmailUserEmail(): string | null {
  return cachedUserEmail;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Strips CR, LF, and NUL characters to prevent email header injection.
 */
function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n\0]+/g, ' ').trim();
}

function sanitizeFilename(filename: string): string {
  const clean = filename.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return clean || 'partner-pitch-deck.pdf';
}

export function parseEmailList(raw: string): string[] {
  return raw
    .split(/[;,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function validateEmailList(raw: string): { valid: string[]; invalid: string[] } {
  const entries = parseEmailList(raw);
  const valid: string[] = [];
  const invalid: string[] = [];
  for (const email of entries) {
    if (isValidEmail(email)) {
      valid.push(email);
    } else {
      invalid.push(email);
    }
  }
  return { valid, invalid };
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return bytesToBase64(bytes);
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToBase64Url(b64: string): string {
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function wrapBase64(b64: string, width = 76): string {
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += width) {
    lines.push(b64.slice(i, i + width));
  }
  return lines.join('\r\n');
}

function encodeHeaderUtf8(value: string): string {
  const clean = sanitizeHeaderValue(value);
  if (!clean) return '';
  // Pure printable ASCII needs no RFC 2047 encoding
  if (/^[\x20-\x7E]*$/.test(clean)) return clean;
  return `=?UTF-8?B?${utf8ToBase64(clean)}?=`;
}

function makeBoundary(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  return `${prefix}_${rand}`;
}

function parseDataUrlImage(dataUrl: string): {
  mimeType: string;
  extension: string;
  base64Data: string;
} | null {
  if (!isSafeImageSrc(dataUrl)) return null;
  const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl.trim()
  );
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const extMap: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };
  return {
    mimeType,
    extension: extMap[mimeType] || 'png',
    base64Data: match[2],
  };
}

export interface GmailSignaturePayload {
  name: string;
  title: string;
  phone: string;
  email: string;
  imageDataUrl: string;
}

export interface GmailComposePayload {
  to: string[];
  cc: string[];
  subject: string;
  bodyText: string;
  signature: GmailSignaturePayload;
  pdfBlob: Blob;
  pdfFilename: string;
}

function buildHtmlWithInlineSignature(
  bodyText: string,
  sig: GmailSignaturePayload,
  signatureCid: string | null
): string {
  const paragraphs = bodyText
    .trim()
    .split(/\n{2,}/)
    .map(
      (p) =>
        `<p style="margin:0 0 12px 0;line-height:1.55;">${escapeHtml(p).replace(/\n/g, '<br />')}</p>`
    )
    .join('');

  const sigImgHtml = signatureCid
    ? `<div style="margin:10px 0 8px 0;"><img src="cid:${signatureCid}" alt="${escapeHtml(sig.name.trim() || 'Patrick')} signature" style="max-height:76px;max-width:240px;width:auto;height:auto;display:block;border:0;" /></div>`
    : '';

  const contactParts = [sig.phone.trim(), sig.email.trim()].filter(Boolean).map(escapeHtml);
  const contactHtml =
    contactParts.length > 0
      ? `<p style="margin:2px 0 0 0;font-size:12px;color:#0f766e;">${contactParts.join(' &middot; ')}</p>`
      : '';

  return [
    '<!DOCTYPE html>',
    '<html><body style="margin:0;padding:0;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1e293b;">',
    paragraphs,
    '<div style="margin-top:22px;">',
    '<p style="margin:0 0 4px 0;">Best regards,</p>',
    sigImgHtml,
    `<p style="margin:0;font-weight:700;color:#1b4332;">${escapeHtml(sig.name.trim() || 'Patrick')}</p>`,
    sig.title.trim()
      ? `<p style="margin:2px 0 0 0;font-size:13px;color:#475569;">${escapeHtml(sig.title.trim())}</p>`
      : '',
    contactHtml,
    '</div>',
    '</body></html>',
  ].join('');
}

function buildPlainWithSignature(bodyText: string, sig: GmailSignaturePayload): string {
  const lines = [bodyText.trim(), '', 'Best regards,', '', sig.name.trim() || 'Patrick'];
  if (sig.title.trim()) lines.push(sig.title.trim());
  const contact = [sig.phone.trim(), sig.email.trim()].filter(Boolean);
  if (contact.length > 0) lines.push(contact.join(' · '));
  return lines.join('\r\n');
}

async function buildRawMimeMessage(payload: GmailComposePayload): Promise<string> {
  const mixedBoundary = makeBoundary('ugat_mixed');
  const relatedBoundary = makeBoundary('ugat_related');
  const altBoundary = makeBoundary('ugat_alt');

  const safePdfName = sanitizeFilename(payload.pdfFilename);
  const parsedSigImage = parseDataUrlImage(payload.signature.imageDataUrl);
  const signatureCid = parsedSigImage ? `signature-${makeBoundary('cid')}` : null;

  const plainBody = buildPlainWithSignature(payload.bodyText, payload.signature);
  const htmlBody = buildHtmlWithInlineSignature(
    payload.bodyText,
    payload.signature,
    signatureCid
  );

  const pdfBytes = new Uint8Array(await payload.pdfBlob.arrayBuffer());
  const pdfBase64 = wrapBase64(bytesToBase64(pdfBytes));

  const lines: string[] = [];

  if (payload.to.length > 0) {
    lines.push(`To: ${payload.to.map(sanitizeHeaderValue).join(', ')}`);
  }
  if (payload.cc.length > 0) {
    lines.push(`Cc: ${payload.cc.map(sanitizeHeaderValue).join(', ')}`);
  }
  lines.push(`Subject: ${encodeHeaderUtf8(payload.subject)}`);
  lines.push('MIME-Version: 1.0');
  lines.push(`Content-Type: multipart/mixed; boundary="${mixedBoundary}"`);
  lines.push('');

  // Part 1: multipart/related (email content + optional inline CID signature image)
  lines.push(`--${mixedBoundary}`);
  lines.push(`Content-Type: multipart/related; boundary="${relatedBoundary}"`);
  lines.push('');

  // Sub-part 1a: multipart/alternative (plain text + HTML)
  lines.push(`--${relatedBoundary}`);
  lines.push(`Content-Type: multipart/alternative; boundary="${altBoundary}"`);
  lines.push('');

  lines.push(`--${altBoundary}`);
  lines.push('Content-Type: text/plain; charset="UTF-8"');
  lines.push('Content-Transfer-Encoding: base64');
  lines.push('');
  lines.push(wrapBase64(utf8ToBase64(plainBody)));
  lines.push('');

  lines.push(`--${altBoundary}`);
  lines.push('Content-Type: text/html; charset="UTF-8"');
  lines.push('Content-Transfer-Encoding: base64');
  lines.push('');
  lines.push(wrapBase64(utf8ToBase64(htmlBody)));
  lines.push('');
  lines.push(`--${altBoundary}--`);
  lines.push('');

  // Sub-part 1b: inline signature image via Content-ID (renders directly in Gmail!)
  if (parsedSigImage && signatureCid) {
    const sigFilename = `signature.${parsedSigImage.extension}`;
    lines.push(`--${relatedBoundary}`);
    lines.push(`Content-Type: ${parsedSigImage.mimeType}; name="${sigFilename}"`);
    lines.push('Content-Transfer-Encoding: base64');
    lines.push(`Content-ID: <${signatureCid}>`);
    lines.push(`Content-Disposition: inline; filename="${sigFilename}"`);
    lines.push('');
    lines.push(wrapBase64(parsedSigImage.base64Data));
    lines.push('');
  }

  lines.push(`--${relatedBoundary}--`);
  lines.push('');

  // Part 2: Partner Pitch Deck PDF Attachment
  lines.push(`--${mixedBoundary}`);
  lines.push(`Content-Type: application/pdf; name="${safePdfName}"`);
  lines.push('Content-Transfer-Encoding: base64');
  lines.push(`Content-Disposition: attachment; filename="${safePdfName}"`);
  lines.push('');
  lines.push(pdfBase64);
  lines.push('');
  lines.push(`--${mixedBoundary}--`);

  const mimeString = lines.join('\r\n');
  return base64ToBase64Url(utf8ToBase64(mimeString));
}

export interface CreateGmailDraftResult {
  draftId: string;
  messageId: string;
  openDraftUrl: string;
}

export async function createGmailDraft(
  payload: GmailComposePayload,
  accessToken: string,
  accountEmail?: string | null
): Promise<CreateGmailDraftResult> {
  const raw = await buildRawMimeMessage(payload);
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/drafts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message: { raw } }),
  });

  if (res.status === 401 || res.status === 403) {
    clearCachedGmailToken();
    throw new GmailAuthError(
      'Your Gmail session expired or needs permission again. Please sign in with Google to reconnect.',
      res.status
    );
  }

  if (!res.ok) {
    let detail = 'Gmail could not save the draft.';
    try {
      const errJson = (await res.json()) as { error?: { message?: string } };
      if (errJson.error?.message) detail = errJson.error.message;
    } catch {
      // Keep default error text
    }
    throw new Error(detail);
  }

  const data = (await res.json()) as {
    id?: string;
    message?: { id?: string };
  };
  const draftId = data.id || '';
  const messageId = data.message?.id || '';
  const accountBase = accountEmail
    ? `https://mail.google.com/mail/?authuser=${encodeURIComponent(accountEmail)}`
    : 'https://mail.google.com/mail/u/0/';
  const openDraftUrl = messageId
    ? `${accountBase}#drafts?compose=${encodeURIComponent(messageId)}`
    : `${accountBase}#drafts`;

  return { draftId, messageId, openDraftUrl };
}

export async function sendGmailMessage(
  payload: GmailComposePayload,
  accessToken: string
): Promise<{ messageId: string }> {
  const raw = await buildRawMimeMessage(payload);
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (res.status === 401 || res.status === 403) {
    clearCachedGmailToken();
    throw new GmailAuthError(
      'Your Gmail session expired or needs permission again. Please sign in with Google to reconnect.',
      res.status
    );
  }

  if (!res.ok) {
    let detail = 'Gmail could not send the email.';
    try {
      const errJson = (await res.json()) as { error?: { message?: string } };
      if (errJson.error?.message) detail = errJson.error.message;
    } catch {
      // Keep default error text
    }
    throw new Error(detail);
  }

  const data = (await res.json()) as { id?: string };
  return { messageId: data.id || '' };
}
