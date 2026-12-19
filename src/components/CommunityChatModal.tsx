import { FormEvent, useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { ChatMessage, ChatRoom, UserProfile } from '../types/advocacy';

interface CommunityChatModalProps {
  isOpen: boolean;
  initialEventId: string | null;
  chatRooms: ChatRoom[];
  chatMessages: ChatMessage[];
  currentUser: UserProfile | null;
  onClose: () => void;
  onSendMessage: (roomId: string, body: string, senderName?: string) => void;
  onPromptSignIn: () => void;
}

export function CommunityChatModal({
  isOpen,
  initialEventId,
  chatRooms,
  chatMessages,
  currentUser,
  onClose,
  onSendMessage,
  onPromptSignIn,
}: CommunityChatModalProps) {
  const [activeRoomId, setActiveRoomId] = useState<string>('');
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initialEventId) {
      const match = chatRooms.find((r) => r.eventId === initialEventId);
      if (match) {
        setActiveRoomId(match.id);
        return;
      }
    }
    if (!activeRoomId && chatRooms.length > 0) {
      setActiveRoomId(chatRooms[0].id);
    }
  }, [isOpen, initialEventId, chatRooms, activeRoomId]);

  const roomMessages = chatMessages.filter((m) => m.roomId === activeRoomId);
  const activeRoom = chatRooms.find((r) => r.id === activeRoomId) ?? null;

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [roomMessages.length, isOpen, activeRoomId]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeRoomId || !draft.trim()) return;
    onSendMessage(activeRoomId, draft);
    setDraft('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl h-[88vh] sm:h-[620px] bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 flex flex-col overflow-hidden animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#0F766E]/10 text-[#0F766E] inline-flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </span>
            <div>
              <h3 id="chat-modal-title" className="font-display text-lg font-semibold text-[#1B4332]">
                Community Group Chats
              </h3>
              <p className="text-xs text-slate-500">
                Auto-created for every drive · coordinate carpools &amp; tips
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close community chat"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 flex flex-col sm:flex-row min-h-0">
          {/* Rooms list */}
          <aside className="sm:w-64 border-b sm:border-b-0 sm:border-r border-slate-200 bg-[#F8FAFC] overflow-x-auto sm:overflow-y-auto shrink-0">
            <div className="flex sm:flex-col p-2 gap-1">
              {chatRooms.map((room) => {
                const isSelected = room.id === activeRoomId;
                const count = chatMessages.filter((m) => m.roomId === room.id).length;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setActiveRoomId(room.id)}
                    className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left transition-colors whitespace-nowrap sm:whitespace-normal shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#1B4332] text-white'
                        : 'text-slate-700 hover:bg-slate-200/70'
                    }`}
                  >
                    <p className="text-xs sm:text-sm font-semibold leading-snug line-clamp-1">
                      {room.name.replace(' — Community Chat', '')}
                    </p>
                    <p className={`text-[11px] mt-0.5 tabular-nums ${isSelected ? 'text-[#D8F3DC]' : 'text-slate-500'}`}>
                      {room.memberIds.length} members · {count} msgs
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Active room feed */}
          <div className="flex-1 flex flex-col min-h-0 bg-white">
            {activeRoom && (
              <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/70">
                <p className="text-xs font-semibold text-[#1B4332] truncate">{activeRoom.name}</p>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {roomMessages.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  No messages yet. Say hello or coordinate a meetup time!
                </p>
              ) : (
                roomMessages.map((msg) => {
                  const isMine =
                    (currentUser && msg.senderId === currentUser.id) ||
                    (!currentUser && msg.senderId === 'guest-volunteer');
                  return (
                    <div
                      key={msg.id}
                      className={`max-w-[82%] flex flex-col ${
                        isMine ? 'ml-auto items-end' : 'mr-auto items-start'
                      }`}
                    >
                      {!isMine && (
                        <p className="text-[11px] text-slate-500 mb-1 px-1">
                          <span className="font-semibold text-slate-700">{msg.senderName}</span>
                          {msg.senderRole !== 'volunteer' && (
                            <span> · {msg.senderRole === 'admin' ? 'Lead' : 'Host'}</span>
                          )}
                        </p>
                      )}
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          isMine
                            ? 'bg-[#1B4332] text-white rounded-br-sm'
                            : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                        }`}
                      >
                        {msg.body}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
            >
              {!currentUser && (
                <button
                  type="button"
                  onClick={onPromptSignIn}
                  className="hidden sm:inline-flex min-h-[44px] px-3 rounded-xl border border-slate-200 text-xs font-medium text-[#0F766E] hover:bg-slate-50 items-center shrink-0 cursor-pointer"
                >
                  Sign in
                </button>
              )}
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={2000}
                placeholder={
                  currentUser
                    ? `Message as ${currentUser.fullName}...`
                    : 'Share a carpool note or question...'
                }
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-slate-100 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send message"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white inline-flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
