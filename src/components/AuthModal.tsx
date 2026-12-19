import { FormEvent, useState } from 'react';
import { Shield, Sprout, User, Users, X } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import { UserProfile, UserRole } from '../types/advocacy';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSignIn: (
    previewRole?: UserRole,
    previewEmail?: string,
    previewName?: string
  ) => Promise<UserProfile | null>;
  onNotify: (msg: string) => void;
}

export function AuthModal({ isOpen, onClose, onSignIn, onNotify }: AuthModalProps) {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleGoogleReal = async () => {
    try {
      setLoading(true);
      setError('');
      await onSignIn();
      if (!isSupabaseConfigured) {
        onNotify('Signed in to preview Volunteer account.');
      }
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to start Google sign-in.');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomEmailSignIn = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Enter a valid Gmail or email address.');
      return;
    }
    setLoading(true);
    setError('');
    const user = await onSignIn(undefined, trimmed, fullName.trim() || undefined);
    setLoading(false);
    if (user) {
      onNotify(`Signed in as ${user.fullName} (${user.role}).`);
      setEmail('');
      setFullName('');
      onClose();
    }
  };

  const handleRolePreview = async (role: UserRole) => {
    setLoading(true);
    const user = await onSignIn(role);
    setLoading(false);
    if (user) {
      onNotify(`Switched to ${role} view (${user.fullName}).`);
      onClose();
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
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#1B4332] text-[#D8F3DC] inline-flex items-center justify-center shrink-0">
              <Sprout className="w-5 h-5" />
            </span>
            <div>
              <h3 id="auth-modal-title" className="font-display text-xl font-semibold text-[#1B4332]">
                Sign in to Ugat ng Lakbay
              </h3>
              <p className="text-xs text-slate-500">
                {isSupabaseConfigured
                  ? 'Connected to Supabase Auth (Google OAuth)'
                  : 'Preview mode — connect Supabase keys anytime'}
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

        <div className="p-6 space-y-5">
          {error && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleReal}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <span>{isSupabaseConfigured ? 'Continue with Google' : 'Continue with Google (Preview)'}</span>
          </button>

          {!isSupabaseConfigured && (
            <>
              <form onSubmit={handleCustomEmailSignIn} className="space-y-3 pt-4 border-t border-slate-100">
                <p className="text-xs font-medium text-slate-500">
                  Or create/sign in with a volunteer Gmail (local preview)
                </p>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full name (optional)"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F766E]"
                />
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F766E]"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="min-h-[44px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-sm font-semibold cursor-pointer"
                  >
                    Enter
                  </button>
                </div>
              </form>

              <div className="pt-4 border-t border-slate-100 space-y-2">
                <p className="text-xs font-medium text-slate-500">
                  Quick preview as a role (disabled once live Supabase is connected):
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRolePreview('volunteer')}
                    className="min-h-[44px] px-2 py-2 rounded-xl border border-slate-200 hover:bg-[#D8F3DC]/40 text-xs font-semibold text-slate-800 inline-flex flex-col items-center justify-center gap-1 cursor-pointer"
                  >
                    <User className="w-4 h-4 text-[#0F766E]" />
                    <span>Volunteer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRolePreview('organizer')}
                    className="min-h-[44px] px-2 py-2 rounded-xl border border-slate-200 hover:bg-[#D8F3DC]/40 text-xs font-semibold text-slate-800 inline-flex flex-col items-center justify-center gap-1 cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-[#1B4332]" />
                    <span>Organizer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRolePreview('admin')}
                    className="min-h-[44px] px-2 py-2 rounded-xl border border-slate-200 hover:bg-[#D8F3DC]/40 text-xs font-semibold text-slate-800 inline-flex flex-col items-center justify-center gap-1 cursor-pointer"
                  >
                    <Shield className="w-4 h-4 text-[#1B4332]" />
                    <span>Super Admin</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
