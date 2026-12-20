import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Footprints,
  Loader2,
  MessageCircle,
  Minus,
  Send,
  X,
} from 'lucide-react';
import {
  buildVerifiedGuideAnswer,
  detectSuggestedAction,
  EMPTY_MASCOT_MEMORY,
  MASCOT_LANGUAGE_OPTIONS,
  MASCOT_SAMPLE_QUESTIONS,
  MascotLanguage,
  MascotMemory,
  updateMascotMemoryFromUserMessage,
} from '../data/mascotKnowledge';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  MASCOT_ACTIONS,
  MASCOT_NAME,
  MASCOT_OUTFITS,
  MascotAction,
  MascotAppContext,
  MascotChatMessage,
  MascotOutfit,
} from '../types/mascot';
import { KuyaLakbayCharacter } from './KuyaLakbayCharacter';

const STORAGE_OUTFIT_KEY = 'ugat_mascot_outfit_v1';
const STORAGE_MINIMIZED_KEY = 'ugat_mascot_minimized_v1';
const STORAGE_AUTOROAM_KEY = 'ugat_mascot_autoroam_v1';
const STORAGE_MEMORY_KEY = 'ugat_mascot_memory_v1';

interface MascotGuideProps {
  appContext: Omit<MascotAppContext, 'outfit'>;
}

function readStoredOutfit(): MascotOutfit {
  if (typeof window === 'undefined') return 'volunteer';
  const raw = window.localStorage.getItem(STORAGE_OUTFIT_KEY);
  if (raw === 'filipino' || raw === 'katutubo' || raw === 'volunteer') return raw;
  return 'volunteer';
}

function readStoredBool(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  const raw = window.localStorage.getItem(key);
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return fallback;
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function readStoredMemory(): MascotMemory {
  if (typeof window === 'undefined') return EMPTY_MASCOT_MEMORY;
  try {
    const raw = window.localStorage.getItem(STORAGE_MEMORY_KEY);
    if (!raw) return EMPTY_MASCOT_MEMORY;
    const parsed = JSON.parse(raw) as Partial<MascotMemory>;
    const learnedTerms: Record<string, string> = {};
    if (parsed.learnedTerms && typeof parsed.learnedTerms === 'object') {
      for (const [k, v] of Object.entries(parsed.learnedTerms).slice(0, 40)) {
        if (typeof k === 'string' && typeof v === 'string' && k.trim() && v.trim()) {
          learnedTerms[k.trim().slice(0, 40)] = v.trim().slice(0, 100);
        }
      }
    }
    const userName =
      typeof parsed.userName === 'string' && parsed.userName.trim()
        ? parsed.userName.trim().slice(0, 24)
        : undefined;
    const preferredLanguage =
      parsed.preferredLanguage === 'en' ||
      parsed.preferredLanguage === 'tl' ||
      parsed.preferredLanguage === 'ilo'
        ? parsed.preferredLanguage
        : undefined;
    return { userName, preferredLanguage, learnedTerms };
  } catch {
    return EMPTY_MASCOT_MEMORY;
  }
}

function createGreetingMessage(_appName: string, memory?: MascotMemory): MascotChatMessage {
  const name = memory?.userName;
  const greeting = name
    ? `Hey ${name}! Welcome back — komusta ka today?`
    : `Hey! Naimbag nga aldaw! I'm ${MASCOT_NAME} — how are you doing today?`;
  return {
    id: 'greeting-init',
    role: 'assistant',
    source: 'guide',
    suggestedAction: 'wave',
    timestamp: formatTimeNow(),
    text: greeting,
  };
}

export function MascotGuide({ appContext }: MascotGuideProps) {
  const [outfit, setOutfit] = useState<MascotOutfit>(readStoredOutfit);
  const [minimized, setMinimized] = useState<boolean>(() =>
    readStoredBool(STORAGE_MINIMIZED_KEY, false)
  );
  const [autoRoam, setAutoRoam] = useState<boolean>(() =>
    readStoredBool(STORAGE_AUTOROAM_KEY, true)
  );
  const [chatOpen, setChatOpen] = useState(false);

  const [action, setAction] = useState<MascotAction>('wave');
  const [roamFactor, setRoamFactor] = useState<number>(0.08);
  const [isWalking, setIsWalking] = useState(false);
  const [facingLeft, setFacingLeft] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [showHintLabel, setShowHintLabel] = useState(false);

  const [memory, setMemory] = useState<MascotMemory>(readStoredMemory);
  const [messages, setMessages] = useState<MascotChatMessage[]>(() => [
    createGreetingMessage(appContext.appName, readStoredMemory()),
  ]);
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);
  const [sampleLang, setSampleLang] = useState<MascotLanguage>('ilo');
  const [showSamples, setShowSamples] = useState(true);

  const walkTimerRef = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const fullContext: MascotAppContext = useMemo(
    () => ({ ...appContext, outfit }),
    [appContext, outfit]
  );

  const currentActionMeta = useMemo(
    () => MASCOT_ACTIONS.find((item) => item.id === action) ?? MASCOT_ACTIONS[0],
    [action]
  );

  const currentOutfitMeta = useMemo(
    () => MASCOT_OUTFITS.find((item) => item.id === outfit) ?? MASCOT_OUTFITS[2],
    [outfit]
  );

  // Sync preferences to localStorage
  useEffect(() => {
    window.localStorage.setItem(STORAGE_OUTFIT_KEY, outfit);
  }, [outfit]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_MINIMIZED_KEY, String(minimized));
  }, [minimized]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_AUTOROAM_KEY, String(autoRoam));
  }, [autoRoam]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_MEMORY_KEY, JSON.stringify(memory));
    } catch {
      // Ignore storage quota errors
    }
  }, [memory]);

  // Responsive travel distance so Kuya Lakbay stays comfortably inside the corner
  useEffect(() => {
    const handleResize = () => setIsCompactViewport(window.innerWidth < 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Subtle greeting label appears briefly after initial dwell (no arrival popup modal)
  useEffect(() => {
    if (minimized || chatOpen) {
      setShowHintLabel(false);
      return;
    }
    const showTimer = window.setTimeout(() => setShowHintLabel(true), 2200);
    const hideTimer = window.setTimeout(() => setShowHintLabel(false), 9500);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [minimized, chatOpen]);

  // Smooth walk-to-action transition
  const triggerAction = useCallback(
    (nextAction: MascotAction) => {
      const target = MASCOT_ACTIONS.find((item) => item.id === nextAction) ?? MASCOT_ACTIONS[0];
      const delta = target.roamFactor - roamFactor;

      if (walkTimerRef.current) {
        window.clearTimeout(walkTimerRef.current);
        walkTimerRef.current = null;
      }

      if (Math.abs(delta) > 0.06) {
        // Increasing roamFactor moves leftward (negative translateX)
        setFacingLeft(delta > 0);
        setIsWalking(true);
        setRoamFactor(target.roamFactor);

        walkTimerRef.current = window.setTimeout(() => {
          setIsWalking(false);
          setFacingLeft(false);
          setAction(nextAction);
        }, 1250);
      } else {
        setIsWalking(false);
        setFacingLeft(false);
        setAction(nextAction);
      }
    },
    [roamFactor]
  );

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
    };
  }, []);

  // Autonomous roaming cycle through environmental activities when idle
  useEffect(() => {
    if (!autoRoam || minimized || chatOpen) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      const candidates = MASCOT_ACTIONS.filter((a) => a.id !== action);
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      if (next) triggerAction(next.id);
    }, 8200);

    return () => window.clearInterval(timer);
  }, [autoRoam, minimized, chatOpen, action, triggerAction]);

  // Close drawer with Escape key
  useEffect(() => {
    if (!chatOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setChatOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chatOpen]);

  // Auto-scroll chat to newest message
  useEffect(() => {
    if (!chatOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending, chatOpen]);

  // Focus text input when opening chat on desktop
  useEffect(() => {
    if (chatOpen && !isCompactViewport) {
      window.setTimeout(() => inputRef.current?.focus(), 140);
    }
  }, [chatOpen, isCompactViewport]);

  const handleOpenChat = () => {
    setMinimized(false);
    setChatOpen(true);
    setShowHintLabel(false);
    setIsWalking(false);
    setFacingLeft(false);
  };

  const handleOutfitSelect = (nextOutfit: MascotOutfit) => {
    setOutfit(nextOutfit);
    if (action !== 'wave') {
      setAction('wave');
    }
  };

  const askQuestion = useCallback(
    async (rawText: string) => {
      const question = rawText.trim();
      if (!question || sending) return;

      const userMsg: MascotChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: question.slice(0, 500),
        timestamp: formatTimeNow(),
      };

      const historyForServer = messages
        .filter((m) => m.source !== 'notice')
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      const lastAssistantText =
        [...messages].reverse().find((m) => m.role === 'assistant')?.text ?? '';
      const { nextMemory } = updateMascotMemoryFromUserMessage(
        memory,
        userMsg.text,
        lastAssistantText
      );
      setMemory(nextMemory);

      setMessages((prev) => [...prev, userMsg]);
      setInputValue('');
      setSending(true);
      setShowSamples(false);
      triggerAction(detectSuggestedAction(question));

      try {
        if (isSupabaseConfigured && supabase) {
          const invokePromise = supabase.functions.invoke('ask-mascot', {
            body: {
              message: userMsg.text,
              history: historyForServer,
              appContext: fullContext,
              memory: nextMemory,
            },
          });

          // Ensure Kuya Lakbay always responds promptly even if the edge function is slow or not deployed yet
          const timeoutPromise = new Promise<never>((_, reject) => {
            window.setTimeout(() => reject(new Error('mascot_timeout')), 5500);
          });

          const { data, error } = await Promise.race([invokePromise, timeoutPromise]);

          const payload = data as
            | { ok?: boolean; reply?: string; action?: string; error?: string }
            | null;

          if (!error && payload?.ok && typeof payload.reply === 'string' && payload.reply.trim()) {
            const nextAction = MASCOT_ACTIONS.some((a) => a.id === payload.action)
              ? (payload.action as MascotAction)
              : detectSuggestedAction(payload.reply);

            setMessages((prev) => [
              ...prev,
              {
                id: `a-${Date.now()}`,
                role: 'assistant',
                text: payload.reply!.trim(),
                source: 'ai',
                suggestedAction: nextAction,
                timestamp: formatTimeNow(),
              },
            ]);
            triggerAction(nextAction);
            return;
          }
        }

        // Instant multilingual App Guide fallback powered by live in-app data + fuzzy Ilocano + learned memory
        const guide = buildVerifiedGuideAnswer(
          userMsg.text,
          fullContext,
          historyForServer,
          memory
        );
        setMessages((prev) => [
          ...prev,
          {
            id: `g-${Date.now()}`,
            role: 'assistant',
            text: guide.text,
            source: 'guide',
            suggestedAction: guide.action,
            timestamp: formatTimeNow(),
          },
        ]);
        triggerAction(guide.action);
      } catch {
        const guide = buildVerifiedGuideAnswer(
          userMsg.text,
          fullContext,
          historyForServer,
          memory
        );
        setMessages((prev) => [
          ...prev,
          {
            id: `g-${Date.now()}`,
            role: 'assistant',
            text: guide.text,
            source: 'guide',
            suggestedAction: guide.action,
            timestamp: formatTimeNow(),
          },
        ]);
        triggerAction(guide.action);
      } finally {
        setSending(false);
      }
    },
    [sending, messages, fullContext, memory, triggerAction]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void askQuestion(inputValue);
  };

  // Horizontal roaming offset in pixels inside the lower-right safe corner
  const maxTravelPx = isCompactViewport ? 44 : 150;
  const translateX = -Math.round((chatOpen ? 0 : roamFactor) * maxTravelPx);

  if (minimized) {
    return (
      <div className="fixed bottom-4 right-4 z-40">
        <button
          type="button"
          onClick={handleOpenChat}
          aria-label={`Open ${MASCOT_NAME} mascot guide`}
          title={`Ask ${MASCOT_NAME}`}
          className="group relative w-14 h-14 rounded-full bg-[#1B4332] hover:bg-[#122E22] border-2 border-[#D8F3DC] shadow-xl flex items-center justify-center overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 transition-transform hover:scale-105"
        >
          <KuyaLakbayCharacter
            outfit={outfit}
            action="wave"
            className="w-14 h-14 translate-y-2.5"
          />
          <span
            aria-hidden="true"
            className="sr-only"
          >
            {MASCOT_NAME}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-2 right-2 sm:bottom-3 sm:right-4 z-40 pointer-events-none flex flex-col items-end gap-2">
      {/* Interactive Chatbot & Wardrobe Panel */}
      {chatOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={`${MASCOT_NAME} guide chat`}
          className="pointer-events-auto w-[min(94vw,382px)] max-h-[min(74vh,590px)] bg-white rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden animate-mascot-chat"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-[#122E22] to-[#0F766E] text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#ECFDF3] border border-white/25 overflow-hidden shrink-0 flex items-end justify-center">
                <KuyaLakbayCharacter
                  outfit={outfit}
                  action={isWalking ? 'wave' : action}
                  className="w-12 h-12 translate-y-1.5"
                />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base font-semibold leading-tight truncate">
                  {MASCOT_NAME}
                </h2>
                <p className="text-[11px] text-[#D8F3DC] truncate">
                  {currentOutfitMeta.shortLabel} · {isWalking ? 'Walking over' : currentActionMeta.statusLine}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setChatOpen(false);
                  setMinimized(true);
                }}
                aria-label={`Hide ${MASCOT_NAME}`}
                title="Minimize mascot"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                aria-label="Close chat"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Outfit Switcher */}
          <div className="px-3.5 py-2.5 bg-[#F8FAFC] border-b border-slate-200/80 space-y-2 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-600">Attire</span>
              <button
                type="button"
                onClick={() => setAutoRoam((prev) => !prev)}
                className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                  autoRoam
                    ? 'bg-[#D8F3DC] text-[#1B4332]'
                    : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Footprints className="w-3 h-3" />
                <span className="whitespace-nowrap">Auto-walk: {autoRoam ? 'On' : 'Off'}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/65 rounded-xl">
              {MASCOT_OUTFITS.map((opt) => {
                const active = outfit === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleOutfitSelect(opt.id)}
                    title={opt.description}
                    className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-[#1B4332] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full border border-slate-300/80 shrink-0"
                      style={{ backgroundColor: opt.swatchPrimary }}
                    />
                    <span className="truncate">{opt.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Action Switcher */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
              {MASCOT_ACTIONS.map((item) => {
                const active = action === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => triggerAction(item.id)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1B4332] text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-[#ECFDF3] hover:border-[#0F766E]/40'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chat Message Thread */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 bg-white min-h-[160px]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      isUser
                        ? 'bg-[#1B4332] text-white rounded-br-sm'
                        : 'bg-[#ECFDF3] text-slate-800 border border-[#D8F3DC] rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <div className="mt-1 px-1 text-[10px] text-slate-400 flex items-center gap-1.5">
                    <span>{isUser ? 'You' : MASCOT_NAME}</span>
                    {!isUser && msg.source && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{msg.source === 'ai' ? 'Live Reply' : 'App Guide'}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{msg.timestamp}</span>
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm bg-[#ECFDF3] border border-[#D8F3DC] px-3.5 py-2.5 text-xs text-[#1B4332] inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0F766E]" />
                  <span>{MASCOT_NAME} is thinking...</span>
                </div>
              </div>
            )}

            {/* Multilingual Sample Questions (English / Tagalog / Ilocano) */}
            {showSamples && !sending && (
              <div className="pt-1 space-y-2 border-t border-slate-100 mt-2">
                <div className="flex items-center justify-between gap-2 pt-1.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Try asking in:
                  </p>
                  <div
                    className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80"
                    role="tablist"
                    aria-label="Sample question language"
                  >
                    {MASCOT_LANGUAGE_OPTIONS.map((lang) => {
                      const active = sampleLang === lang.id;
                      return (
                        <button
                          key={lang.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setSampleLang(lang.id)}
                          className={`px-2 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1B4332] text-white shadow-xs'
                              : 'text-slate-600 hover:text-[#1B4332]'
                          }`}
                        >
                          {lang.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MASCOT_SAMPLE_QUESTIONS[sampleLang].map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => void askQuestion(q.prompt)}
                      title={q.prompt}
                      className="min-h-[34px] px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] hover:bg-[#ECFDF3] border border-slate-200 hover:border-[#0F766E]/40 text-[11px] font-medium text-[#1B4332] transition-colors cursor-pointer text-left"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-[#F8FAFC] border-t border-slate-200/80 flex items-center gap-1.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => setShowSamples((prev) => !prev)}
              aria-label={showSamples ? 'Hide sample questions' : 'Show sample questions'}
              title="Sample questions (EN / Tagalog / Ilocano)"
              className={`min-h-[42px] px-2.5 rounded-xl border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                showSamples
                  ? 'bg-[#D8F3DC] border-[#0F766E]/40 text-[#1B4332]'
                  : 'bg-white border-slate-300 text-slate-600 hover:bg-[#ECFDF3] hover:text-[#1B4332]'
              }`}
            >
              Samples
            </button>
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              maxLength={500}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={`Ask ${MASCOT_NAME} (EN / Tagalog / Ilocano)...`}
              aria-label={`Ask ${MASCOT_NAME} a question`}
              className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-white border border-slate-300 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
            />
            <button
              type="submit"
              disabled={sending || !inputValue.trim()}
              aria-label="Send question"
              className="min-h-[42px] min-w-[42px] rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] disabled:opacity-50 text-white inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Roaming Animated Character Trigger */}
      <div
        className="pointer-events-none relative flex flex-col items-end"
        style={{
          transform: `translateX(${translateX}px)`,
          transition: 'transform 1250ms cubic-bezier(0.42, 0, 0.58, 1)',
        }}
      >
        {/* Brief friendly callout before chat is opened */}
        {!chatOpen && showHintLabel && (
          <button
            type="button"
            onClick={handleOpenChat}
            className="pointer-events-auto mb-0.5 mr-2 px-3 py-1.5 rounded-2xl rounded-br-sm bg-white border border-slate-200 shadow-lg text-xs font-medium text-[#1B4332] whitespace-nowrap cursor-pointer hover:bg-[#ECFDF3] transition-colors inline-flex items-center gap-1.5 animate-modal-enter"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>Ask {MASCOT_NAME}!</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => (chatOpen ? setChatOpen(false) : handleOpenChat())}
          aria-label={chatOpen ? `Close ${MASCOT_NAME} chat` : `Ask ${MASCOT_NAME}`}
          title={`${MASCOT_NAME} — ${currentOutfitMeta.label} (${currentActionMeta.label})`}
          className="pointer-events-auto group relative flex flex-col items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-2xl"
        >
          <div className="w-[88px] h-[88px] sm:w-[116px] sm:h-[116px] drop-shadow-[0_6px_12px_rgba(18,46,34,0.2)] transition-transform duration-200 group-hover:scale-105">
            <KuyaLakbayCharacter
              outfit={outfit}
              action={action}
              isWalking={isWalking}
              facingLeft={facingLeft}
              className="w-full h-full"
            />
          </div>
          <span className="-mt-2 px-2.5 py-0.5 rounded-full bg-[#122E22]/92 text-[#ECFDF3] text-[10px] sm:text-[11px] font-semibold shadow-sm whitespace-nowrap border border-[#D8F3DC]/25">
            {MASCOT_NAME}
          </span>
        </button>
      </div>
    </div>
  );
}
