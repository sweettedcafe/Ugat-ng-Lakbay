import { useEffect, useRef, useState } from 'react';
import { Bell, LogIn, Menu, MessageCircle, Sprout, X } from 'lucide-react';
import { ADVOCACY_NAME } from '../data/seedData';
import { BroadcastNotification, UserProfile } from '../types/advocacy';

export type AppPage = 'home' | 'community' | 'present' | 'partners';

interface NavbarProps {
  currentUser: UserProfile | null;
  joinedChatsCount: number;
  notifications: BroadcastNotification[];
  unreadCount: number;
  activePage?: AppPage;
  onNavigate?: (page: AppPage, hash?: string) => void;
  onOpenChats: () => void;
  onMarkNotificationsRead: () => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
}

const NAV_LINKS: Array<{ label: string; href: string; page: AppPage }> = [
  { label: 'Impact', href: '#impact', page: 'home' },
  { label: 'Events', href: '#events', page: 'home' },
  { label: 'Community', href: '/community', page: 'community' },
  { label: 'Map', href: '#map', page: 'home' },
  { label: 'Sites', href: '#sites', page: 'home' },
  { label: 'About', href: '#about', page: 'home' },
];

function formatShortTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-PH', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function Navbar({
  currentUser,
  joinedChatsCount,
  notifications,
  unreadCount,
  activePage = 'home',
  onNavigate,
  onOpenChats,
  onMarkNotificationsRead,
  onOpenAuth,
  onOpenProfile,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen]);

  const toggleNotifications = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && unreadCount > 0) {
      onMarkNotificationsRead();
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            if (onNavigate) {
              e.preventDefault();
              setMobileMenuOpen(false);
              onNavigate('home', '#top');
            }
          }}
          className="inline-flex items-center gap-2 font-display text-base sm:text-xl font-semibold tracking-tight text-[#1B4332] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-md"
        >
          <span className="w-8 h-8 rounded-lg bg-[#1B4332] text-[#D8F3DC] inline-flex items-center justify-center shrink-0">
            <Sprout className="w-4 h-4" strokeWidth={2} />
          </span>
          <span className="hidden xs:inline sm:inline">{ADVOCACY_NAME}</span>
        </a>

        {/* Zone 2: Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {NAV_LINKS.map((link) => {
            const isActive = link.page === 'community' && activePage === 'community';
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  if (onNavigate) {
                    e.preventDefault();
                    onNavigate(link.page, link.page === 'home' ? link.href : undefined);
                  }
                }}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:transition-all after:duration-200 ${
                  isActive
                    ? 'text-[#1B4332] font-semibold after:w-full after:bg-[#0F766E]'
                    : 'hover:text-[#1B4332] after:w-0 after:bg-[#1B4332] hover:after:w-full'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Chats, Notifications, Sign In / Sign Up */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Group Chats Button */}
          <button
            type="button"
            onClick={onOpenChats}
            aria-label="Open group chats"
            className="relative min-h-[40px] px-2.5 sm:px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 text-[#0F766E]" />
            <span className="hidden sm:inline">Chats</span>
            {currentUser && joinedChatsCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0F766E] text-white text-[10px] font-semibold inline-flex items-center justify-center tabular-nums">
                {joinedChatsCount}
              </span>
            )}
          </button>

          {/* Notifications Bell + Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={toggleNotifications}
              aria-label="Open notifications"
              aria-expanded={notifOpen}
              className="relative min-h-[40px] min-w-[40px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4 text-[#1B4332]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-[300px] sm:w-[340px] rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden z-50 animate-modal-enter">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#1B4332]">Alerts &amp; Updates</p>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {notifications.length} total
                  </span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-xs text-slate-500 text-center">
                      No announcements yet. New admin alerts will pop up here in real time.
                    </p>
                  ) : (
                    notifications.slice(0, 12).map((n) => (
                      <div key={n.id} className="px-4 py-3 hover:bg-slate-50/70">
                        <p className="text-xs font-semibold text-[#1B4332]">{n.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.body}</p>
                        <p className="text-[10px] text-slate-400 mt-1">
                          {n.sentByName} · {formatShortTime(n.createdAt)}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sign In / Sign Up OR User Profile */}
          {currentUser ? (
            <button
              type="button"
              onClick={onOpenProfile}
              className="min-h-[40px] pl-1.5 pr-3 rounded-lg bg-[#ECFDF3] border border-[#D8F3DC] hover:bg-[#D8F3DC] text-[#1B4332] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName}
                  className="w-7 h-7 rounded-md object-cover"
                />
              ) : (
                <span className="w-7 h-7 rounded-md bg-[#1B4332] text-[#D8F3DC] text-xs font-bold inline-flex items-center justify-center">
                  {(currentUser.fullName || 'U').slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="hidden sm:inline max-w-[110px] truncate">
                {currentUser.fullName.split(' ')[0] || 'Account'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="min-h-[40px] px-3 sm:px-4 rounded-lg bg-[#1B4332] hover:bg-[#122E22] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden bg-white border-t border-slate-200/80 px-4 py-3 animate-modal-enter"
        >
          <div className="flex flex-col divide-y divide-slate-100">
            {NAV_LINKS.map((link) => {
              const isActive = link.page === 'community' && activePage === 'community';
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate(link.page, link.page === 'home' ? link.href : undefined);
                    }
                  }}
                  className={`min-h-[44px] flex items-center justify-between text-base font-medium ${
                    isActive ? 'text-[#0F766E] font-semibold' : 'text-slate-800 hover:text-[#1B4332]'
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && <span className="w-2 h-2 rounded-full bg-[#0F766E]" />}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
