import { FormEvent, useEffect, useState } from 'react';
import { Bell, Save, ShieldCheck, X } from 'lucide-react';
import {
  BroadcastNotification,
  SiteSettings,
  UserProfile,
  UserRole,
} from '../types/advocacy';

interface AdminConsoleModalProps {
  isOpen: boolean;
  settings: SiteSettings;
  users: UserProfile[];
  notifications: BroadcastNotification[];
  currentUser: UserProfile | null;
  onClose: () => void;
  onSaveSettings: (patch: Partial<SiteSettings>) => boolean;
  onSendBroadcast: (title: string, body: string) => Promise<BroadcastNotification | null>;
  onUpdateUserRole: (userId: string, role: UserRole) => boolean;
  onNotify: (msg: string) => void;
}

export function AdminConsoleModal({
  isOpen,
  settings,
  users,
  notifications,
  currentUser,
  onClose,
  onSaveSettings,
  onSendBroadcast,
  onUpdateUserRole,
  onNotify,
}: AdminConsoleModalProps) {
  const [tab, setTab] = useState<'cms' | 'broadcast' | 'roles'>('cms');
  const [form, setForm] = useState<SiteSettings>(settings);
  const [pushTitle, setPushTitle] = useState('');
  const [pushBody, setPushBody] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (isOpen) setForm(settings);
  }, [isOpen, settings]);

  if (!isOpen || currentUser?.role !== 'admin') return null;

  const filteredUsers = users.filter(
    (u) =>
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.fullName.toLowerCase().includes(search.toLowerCase())
  );

  const handleSaveCms = (e: FormEvent) => {
    e.preventDefault();
    if (form.facebookUrl && !/^https?:\/\//i.test(form.facebookUrl.trim())) {
      onNotify('Facebook URL must start with https://');
      return;
    }
    const ok = onSaveSettings(form);
    if (ok) onNotify('Live site content updated!');
  };

  const handleBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    if (!pushTitle.trim() || !pushBody.trim()) return;
    const sent = await onSendBroadcast(pushTitle, pushBody);
    if (sent) {
      setPushTitle('');
      setPushBody('');
      onNotify(`Alert broadcast to ${sent.recipientCount}+ active volunteers.`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div>
            <h3 id="admin-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332]">
              Super Admin Console
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live CMS content editor, push alert broadcasts, and role permissions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin console"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-100 gap-1">
            <button
              type="button"
              onClick={() => setTab('cms')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'cms' ? 'bg-[#1B4332] text-white' : 'text-slate-600'
              }`}
            >
              CMS Content
            </button>
            <button
              type="button"
              onClick={() => setTab('broadcast')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'broadcast' ? 'bg-[#1B4332] text-white' : 'text-slate-600'
              }`}
            >
              Push Broadcast
            </button>
            <button
              type="button"
              onClick={() => setTab('roles')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'roles' ? 'bg-[#1B4332] text-white' : 'text-slate-600'
              }`}
            >
              Role Manager
            </button>
          </div>
        </div>

        {tab === 'cms' && (
          <form onSubmit={handleSaveCms} className="p-6 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Advocate Name</label>
              <input
                type="text"
                value={form.advocateName}
                onChange={(e) => setForm((f) => ({ ...f, advocateName: e.target.value }))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Hero Headline</label>
              <input
                type="text"
                value={form.heroHeadline}
                onChange={(e) => setForm((f) => ({ ...f, heroHeadline: e.target.value }))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">About Mission</label>
              <textarea
                rows={3}
                value={form.aboutMission}
                onChange={(e) => setForm((f) => ({ ...f, aboutMission: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm resize-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Facebook URL</label>
                <input
                  type="url"
                  value={form.facebookUrl}
                  onChange={(e) => setForm((f) => ({ ...f, facebookUrl: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Contact Email</label>
                <input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Footer Text</label>
              <input
                type="text"
                value={form.footerText}
                onChange={(e) => setForm((f) => ({ ...f, footerText: e.target.value }))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Publish Live Changes</span>
            </button>
          </form>
        )}

        {tab === 'broadcast' && (
          <div className="p-6 space-y-5">
            <form onSubmit={handleBroadcast} className="space-y-3">
              <input
                required
                type="text"
                value={pushTitle}
                onChange={(e) => setPushTitle(e.target.value)}
                placeholder="Alert title (e.g., Cabugao Planting Reminder)"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
              <textarea
                required
                rows={3}
                value={pushBody}
                onChange={(e) => setPushBody(e.target.value)}
                placeholder="Message to send to all active volunteers..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm resize-none"
              />
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span>Send to All Active Volunteers</span>
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <p className="text-xs font-semibold text-slate-500">Recent Broadcasts</p>
              {notifications.map((n) => (
                <div key={n.id} className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5">
                  <p className="text-sm font-semibold text-[#1B4332]">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-1">{n.body}</p>
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    Sent to {n.recipientCount}+ volunteers · {n.sentByName}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'roles' && (
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <ShieldCheck className="w-4 h-4 text-[#1B4332]" />
              <span>Promote members to Drive Organizer or Super Admin</span>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
            />
            <div className="divide-y divide-slate-100">
              {filteredUsers.map((u) => (
                <div key={u.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{u.fullName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['volunteer', 'organizer', 'admin'] as UserRole[]).map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          onUpdateUserRole(u.id, role);
                          onNotify(`${u.fullName} set to ${role}.`);
                        }}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                          u.role === role
                            ? 'bg-[#1B4332] text-white border-[#1B4332]'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
