import { useState } from 'react';
import { Sprout, X } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSignInWithGoogle: () => Promise<void>;
}

export function AuthModal({ isOpen, onClose, onSignInWithGoogle }: AuthModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleGoogleAuth = async () => {
    try {
      setLoading(true);
      setError('');
      await onSignInWithGoogle();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to Google Sign-In. Please check your Supabase setup.'
      );
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#1B4332] text-[#D8F3DC] inline-flex items-center justify-center shrink-0">
              <Sprout className="w-5 h-5" />
            </span>
            <div>
              <h3 id="auth-modal-title" className="font-display text-xl font-semibold text-[#1B4332]">
                Sign in or Sign up
              </h3>
              <p className="text-xs text-slate-500">
                Join as a Volunteer / Organizer with Google
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            Use your Google account to RSVP to drives, create and manage community events, upload photos, and join real-time group chats for drives you join.
          </p>

          {error && (
            <div className="text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3 leading-relaxed">
              {error}
            </div>
          )}

          {!isSupabaseConfigured && (
            <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 leading-relaxed">
              Connect your Supabase project by adding <code className="font-mono font-semibold">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono font-semibold">VITE_SUPABASE_ANON_KEY</code> in Secrets, running{' '}
              <code className="font-mono font-semibold">supabase/schema.sql</code> in SQL Editor, and enabling Google under{' '}
              <strong>Authentication → Providers → Google</strong>.
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleAuth}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 shadow-xs text-sm font-semibold inline-flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>{loading ? 'Redirecting to Google...' : 'Continue with Google'}</span>
          </button>

          <p className="text-[11px] text-center text-slate-500">
            New accounts start as Volunteer / Organizer. Admins manage site settings and roles.
          </p>
        </div>
      </div>
    </div>
  );
}
