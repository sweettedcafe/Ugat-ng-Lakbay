import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { ImagePlus, Lock, MessageCircle, Send, Trash2, X } from 'lucide-react';
import { ChatMessage, ChatRoom, UserProfile } from '../types/advocacy';

interface CommunityChatModalProps {
  isOpen: boolean;
  initialEventId: string | null;
  myChatRooms: ChatRoom[];
  chatMessages: ChatMessage[];
  currentUser: UserProfile | null;
  onClose: () => void;
  onSendMessage: (roomId: string, body: string, imageFile?: File | null) => Promise<ChatMessage | null>;
  onDeleteMessage: (messageId: string) => Promise<boolean>;
  onSelectVolunteer?: (volunteerId: string) => void;
  onPromptSignIn: () => void;
  onNotify: (msg: string) => void;
}

export function CommunityChatModal({
  isOpen,
  initialEventId,
  myChatRooms,
  chatMessages,
  currentUser,
  onClose,
  onSendMessage,
  onDeleteMessage,
  onSelectVolunteer,
  onPromptSignIn,
  onNotify,
}: CommunityChatModalProps) {
  const [activeRoomId, setActiveRoomId] = useState<string>('');
  const [draft, setDraft] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initialEventId) {
      const match = myChatRooms.find((r) => r.eventId === initialEventId);
      if (match) {
        setActiveRoomId(match.id);
        return;
      }
    }
    if (myChatRooms.length > 0 && !myChatRooms.some((r) => r.id === activeRoomId)) {
      setActiveRoomId(myChatRooms[0].id);
    } else if (myChatRooms.length === 0) {
      setActiveRoomId('');
    }
  }, [isOpen, initialEventId, myChatRooms, activeRoomId]);

  const roomMessages = chatMessages.filter((m) => m.roomId === activeRoomId);
  const activeRoom = myChatRooms.find((r) => r.id === activeRoomId) ?? null;

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [roomMessages.length, isOpen, activeRoomId]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  if (!isOpen) return null;

  const handlePickImage = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please pick an image file (JPG, PNG, WebP, or GIF).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      onNotify('Image must be smaller than 4 MB.');
      return;
    }
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setSelectedImage(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setSelectedImage(null);
    setImagePreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeRoomId || (!draft.trim() && !selectedImage) || sending) return;
    try {
      setSending(true);
      await onSendMessage(activeRoomId, draft, selectedImage);
      setDraft('');
      clearImage();
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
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
        className="w-full sm:max-w-3xl h-[88vh] sm:h-[640px] bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 flex flex-col overflow-hidden animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#0F766E]/10 text-[#0F766E] inline-flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </span>
            <div>
              <h3 id="chat-modal-title" className="font-display text-lg font-semibold text-[#1B4332]">
                My Drive Group Chats
              </h3>
              <p className="text-xs text-slate-500">
                Real-time chat · Only drives you joined appear here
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

        {!currentUser ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
            <span className="w-12 h-12 rounded-2xl bg-[#ECFDF3] text-[#1B4332] inline-flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </span>
            <h4 className="font-display text-xl font-semibold text-[#1B4332]">
              Sign in with Google to view your chats
            </h4>
            <p className="text-sm text-slate-600 max-w-sm">
              For member privacy, group chats are visible only to volunteers who have signed in and RSVPed to (or created) that drive.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onPromptSignIn();
              }}
              className="min-h-[44px] px-6 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold cursor-pointer"
            >
              Sign in with Google
            </button>
          </div>
        ) : myChatRooms.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-[#ECFDF3] text-[#0F766E] inline-flex items-center justify-center">
              <MessageCircle className="w-6 h-6" />
            </span>
            <h4 className="font-display text-xl font-semibold text-[#1B4332]">
              No joined drives yet
            </h4>
            <p className="text-sm text-slate-600 max-w-sm">
              RSVP to an upcoming coastal cleanup or tree planting drive (or create your own) to automatically unlock its real-time group chat here.
            </p>
            <a
              href="#events"
              onClick={onClose}
              className="min-h-[44px] px-6 inline-flex items-center rounded-xl bg-[#1B4332] text-white text-sm font-semibold"
            >
              Browse Drives
            </a>
          </div>
        ) : (
          <div className="flex-1 flex flex-col sm:flex-row min-h-0">
            {/* Strict member-only rooms list */}
            <aside className="sm:w-64 border-b sm:border-b-0 sm:border-r border-slate-200 bg-[#F8FAFC] overflow-x-auto sm:overflow-y-auto shrink-0">
              <div className="flex sm:flex-col p-2 gap-1">
                {myChatRooms.map((room) => {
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
                        {room.name.replace(' — Group Chat', '')}
                      </p>
                      <p className={`text-[11px] mt-0.5 tabular-nums ${isSelected ? 'text-[#D8F3DC]' : 'text-slate-500'}`}>
                        {room.memberIds.length || 1} members · {count} msgs
                      </p>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Active chat messages */}
            <div className="flex-1 flex flex-col min-h-0 bg-white">
              {activeRoom && (
                <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/70">
                  <p className="text-xs font-semibold text-[#1B4332] truncate">{activeRoom.name}</p>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {roomMessages.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-8">
                    No messages yet. Share a photo, meetup detail, or carpool note!
                  </p>
                ) : (
                  roomMessages.map((msg) => {
                    const isMine = msg.senderId === currentUser.id;
                    return (
                      <div
                        key={msg.id}
                        className={`max-w-[82%] flex flex-col ${
                          isMine ? 'ml-auto items-end' : 'mr-auto items-start'
                        }`}
                      >
                        {!isMine && (
                          <p className="text-[11px] text-slate-500 mb-1 px-1">
                            {onSelectVolunteer ? (
                              <button
                                type="button"
                                onClick={() => onSelectVolunteer(msg.senderId)}
                                className="font-semibold text-[#1B4332] hover:text-[#0F766E] hover:underline cursor-pointer"
                              >
                                {msg.senderName}
                              </button>
                            ) : (
                              <span className="font-semibold text-slate-700">{msg.senderName}</span>
                            )}
                            {msg.senderRole === 'admin' && <span> · Admin</span>}
                          </p>
                        )}
                        <div
                          className={`group flex items-end gap-1.5 ${
                            isMine ? 'flex-row' : 'flex-row-reverse'
                          }`}
                        >
                          {isMine && confirmDeleteId !== msg.id && (
                            <button
                              type="button"
                              aria-label="Delete message for everyone"
                              title="Delete for everyone"
                              onClick={() => setConfirmDeleteId(msg.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <div
                            className={`rounded-2xl overflow-hidden text-sm leading-relaxed ${
                              isMine
                                ? 'bg-[#1B4332] text-white rounded-br-sm'
                                : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                            }`}
                          >
                            {msg.imageUrl && (
                              <button
                                type="button"
                                onClick={() => setLightboxUrl(msg.imageUrl!)}
                                onContextMenu={(e) => e.preventDefault()}
                                onDragStart={(e) => e.preventDefault()}
                                className="relative block cursor-zoom-in select-none"
                                style={{ WebkitTouchCallout: 'none' }}
                              >
                                <img
                                  src={msg.imageUrl}
                                  alt="Shared in group chat"
                                  draggable={false}
                                  onContextMenu={(e) => e.preventDefault()}
                                  onDragStart={(e) => e.preventDefault()}
                                  className="max-h-60 w-auto object-cover pointer-events-none select-none"
                                />
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-0 z-10"
                                />
                              </button>
                            )}
                            {msg.body && (
                              <p className="px-4 py-2.5 whitespace-pre-wrap break-words">{msg.body}</p>
                            )}
                          </div>
                        </div>
                        {isMine && confirmDeleteId === msg.id && (
                          <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                            <span className="text-slate-500">Delete for everyone?</span>
                            <button
                              type="button"
                              disabled={deletingId === msg.id}
                              onClick={async () => {
                                setDeletingId(msg.id);
                                const ok = await onDeleteMessage(msg.id);
                                setDeletingId(null);
                                setConfirmDeleteId(null);
                                onNotify(
                                  ok
                                    ? 'Message deleted for everyone.'
                                    : 'Could not delete message. You can only delete your own messages.'
                                );
                              }}
                              className="px-2 py-0.5 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold cursor-pointer"
                            >
                              {deletingId === msg.id ? 'Deleting...' : 'Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-0.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>

              {/* Pending image preview */}
              {imagePreviewUrl && (
                <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 flex items-center gap-3">
                  <img
                    src={imagePreviewUrl}
                    alt="Attachment preview"
                    className="w-14 h-14 rounded-lg object-cover border border-slate-200"
                  />
                  <span className="text-xs text-slate-600 flex-1 truncate">
                    {selectedImage?.name}
                  </span>
                  <button
                    type="button"
                    onClick={clearImage}
                    className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-200 inline-flex items-center justify-center text-slate-600 cursor-pointer"
                    aria-label="Remove attached image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
              >
                <label
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 hover:bg-slate-50 text-[#0F766E] inline-flex items-center justify-center cursor-pointer shrink-0"
                  aria-label="Attach photo to message"
                >
                  <ImagePlus className="w-5 h-5" />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePickImage}
                  />
                </label>

                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={2000}
                  placeholder="Write a message..."
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-slate-100 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30"
                />

                <button
                  type="submit"
                  disabled={(!draft.trim() && !selectedImage) || sending}
                  aria-label="Send message"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white inline-flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Protected Image Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/88 flex items-center justify-center p-4 select-none"
          style={{ WebkitTouchCallout: 'none' }}
          onContextMenu={(e) => e.preventDefault()}
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            aria-label="Close photo preview"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="relative max-h-[90vh] max-w-[92vw] rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
          >
            <img
              src={lightboxUrl}
              alt="Full size chat image"
              draggable={false}
              className="max-h-[90vh] max-w-[92vw] object-contain pointer-events-none select-none"
            />
            <div aria-hidden="true" className="absolute inset-0 z-10" />
            <span
              aria-hidden="true"
              className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-full bg-slate-950/55 text-white/85 text-[11px] font-medium pointer-events-none"
            >
              © Ugat ng Lakbay
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
