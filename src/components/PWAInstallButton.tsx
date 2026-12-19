import { useState } from 'react';
import { Check, Copy, Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface InstallGuideModalProps {
  isOpen: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isInAppBrowser: boolean;
  onClose: () => void;
}

function InstallGuideModal({
  isOpen,
  isIOS,
  isAndroid,
  isInAppBrowser,
  onClose,
}: InstallGuideModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  const title = isIOS
    ? 'Install on iPhone or iPad'
    : isAndroid
      ? 'Install on Android'
      : 'Install Ugat ng Lakbay App';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200 animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#1B4332] text-[#D8F3DC] inline-flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4" />
            </span>
            <h3 id="install-guide-title" className="font-display text-lg font-semibold text-[#1B4332]">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isInAppBrowser && (
          <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 space-y-2.5">
            <p className="leading-relaxed">
              You opened this inside an in-app browser (like Facebook, Messenger, or TikTok). For one-tap installation, open this link in{' '}
              <strong>{isIOS ? 'Safari' : 'Chrome'}</strong>.
            </p>
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full min-h-[38px] px-3 rounded-lg bg-white border border-amber-300 text-amber-950 font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-amber-100/60 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Link copied!' : 'Copy App Link'}</span>
            </button>
          </div>
        )}

        {isIOS ? (
          <ol className="mt-4 space-y-2.5 text-sm text-slate-600 leading-relaxed list-decimal list-inside">
            <li>
              Open this page in <strong className="text-slate-900">Safari</strong>.
            </li>
            <li>
              Tap the{' '}
              <strong className="text-slate-900 inline-flex items-center gap-1">
                Share <Share className="w-3.5 h-3.5 inline" />
              </strong>{' '}
              button at the bottom of Safari.
            </li>
            <li>
              Scroll down and tap <strong className="text-slate-900">Add to Home Screen</strong>, then tap <strong className="text-slate-900">Add</strong>.
            </li>
          </ol>
        ) : isAndroid ? (
          <ol className="mt-4 space-y-2.5 text-sm text-slate-600 leading-relaxed list-decimal list-inside">
            <li>
              Open this page in <strong className="text-slate-900">Google Chrome</strong>.
            </li>
            <li>
              Tap the menu icon{' '}
              <strong className="text-slate-900 inline-flex items-center">
                <MoreVertical className="w-3.5 h-3.5 inline" />
              </strong>{' '}
              at the top right.
            </li>
            <li>
              Tap <strong className="text-slate-900">Install app</strong> (or <strong className="text-slate-900">Add to Home screen</strong>) and confirm.
            </li>
          </ol>
        ) : (
          <p className="mt-4 text-sm text-slate-600 leading-relaxed">
            In <strong className="text-slate-900">Chrome</strong> or <strong className="text-slate-900">Edge</strong>, click the install icon in the right side of the address bar, or open this page on your phone to install it directly to your home screen.
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[44px] rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInAppBrowser, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome !== 'unavailable') return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#1B4332]/20 bg-[#D8F3DC]/50 hover:bg-[#D8F3DC] text-[#1B4332] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-4 h-4" />
        <span>Install App</span>
      </button>

      <InstallGuideModal
        isOpen={showGuide}
        isIOS={isIOS}
        isAndroid={isAndroid}
        isInAppBrowser={isInAppBrowser}
        onClose={() => setShowGuide(false)}
      />
    </>
  );
}

export function InstallAppBanner() {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    bannerDismissed,
    install,
    dismissBanner,
  } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled || bannerDismissed) return null;

  const handleInstallClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome !== 'unavailable') return;
    }
    setShowGuide(true);
  };

  const subtitle = isIOS
    ? 'Tap here to add Ugat ng Lakbay to your iPhone or iPad Home Screen.'
    : isAndroid
      ? 'Tap Install App to add Ugat ng Lakbay straight to your Android phone.'
      : 'Install Ugat ng Lakbay on your phone or computer for fast access to drives and chats.';

  return (
    <>
      <div className="bg-[#ECFDF3] border-b border-[#D8F3DC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="Ugat ng Lakbay app icon"
              className="w-8 h-8 rounded-lg shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-[#1B4332] leading-tight">
                Get the Ugat ng Lakbay App
              </p>
              <p className="text-[11px] sm:text-xs text-[#1B4332]/80 truncate">
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleInstallClick}
              className="min-h-[36px] px-3.5 rounded-lg bg-[#1B4332] hover:bg-[#122E22] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isIOS ? 'How to Install' : 'Install App'}</span>
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss install banner"
              className="min-h-[36px] min-w-[36px] rounded-lg text-[#1B4332]/65 hover:text-[#1B4332] hover:bg-[#D8F3DC]/60 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <InstallGuideModal
        isOpen={showGuide}
        isIOS={isIOS}
        isAndroid={isAndroid}
        isInAppBrowser={isInAppBrowser}
        onClose={() => setShowGuide(false)}
      />
    </>
  );
}
