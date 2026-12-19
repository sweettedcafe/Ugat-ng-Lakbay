import { CSSProperties, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  CornerDownRight,
  Droplets,
  Leaf,
  MapPin,
  MessageCircle,
  Plus,
  Send,
  Sprout,
  Trash2,
  Trees,
  Users,
  X,
} from 'lucide-react';
import {
  CommunityComment,
  CommunityCommentReaction,
  CommunityPost,
  CommunityReaction,
  CommunityReactionType,
  CommunityTopic,
  PublicVolunteerProfile,
  UserProfile,
} from '../types/advocacy';
import { COMMUNITY_TOPICS, CommunityPostModal } from './CommunityPostModal';
import { ImageWithFallback } from './ImageWithFallback';

type FeedScope = 'all' | 'mine';

const PAGE_SIZE = 8;

const BURST_PARTICLES: Array<{ x: string; y: string; rot: string }> = [
  { x: '-26px', y: '-40px', rot: '-20deg' },
  { x: '-8px', y: '-50px', rot: '14deg' },
  { x: '12px', y: '-48px', rot: '-12deg' },
  { x: '28px', y: '-36px', rot: '22deg' },
];

interface EcoBurstState {
  type: CommunityReactionType;
  id: number;
}

interface EcoReactionButtonProps {
  type: CommunityReactionType;
  count: number;
  active: boolean;
  compact?: boolean;
  burstKey?: number;
  label?: string;
  onClick: () => void;
}

function EcoReactionButton({
  type,
  count,
  active,
  compact = false,
  burstKey = 0,
  label,
  onClick,
}: EcoReactionButtonProps) {
  const isGrow = type === 'tree';
  const showBurst = burstKey > 0;
  const displayLabel = label ?? (isGrow ? 'Grow' : 'Water');

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`${isGrow ? 'Grow tree' : 'Water drop'} reaction (${count})`}
      onClick={onClick}
      className={`relative overflow-visible select-none inline-flex items-center gap-1.5 font-semibold transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
        compact
          ? 'min-h-[30px] px-2.5 rounded-lg text-[11px]'
          : 'min-h-[38px] px-3.5 rounded-xl text-xs sm:text-sm'
      } ${
        isGrow
          ? active
            ? 'bg-[#D8F3DC] text-[#1B4332] border border-[#1B4332]/30 shadow-xs'
            : 'bg-slate-50 hover:bg-[#ECFDF3] text-slate-600 hover:text-[#1B4332] border border-slate-200/80'
          : active
            ? 'bg-[#CCFBF1] text-[#0F766E] border border-[#0F766E]/35 shadow-xs'
            : 'bg-slate-50 hover:bg-[#F0FDFA] text-slate-600 hover:text-[#0F766E] border border-slate-200/80'
      }`}
    >
      {/* Animated floating sprout / droplet burst */}
      {showBurst && (
        <span
          key={burstKey}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 z-20"
        >
          {BURST_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="absolute left-0 top-0 animate-eco-burst"
              style={
                {
                  '--burst-x': p.x,
                  '--burst-y': p.y,
                  '--burst-rot': p.rot,
                  animationDelay: `${idx * 45}ms`,
                } as CSSProperties
              }
            >
              {isGrow ? (
                idx % 2 === 0 ? (
                  <Sprout className="w-3.5 h-3.5 text-[#1B4332]" />
                ) : (
                  <Leaf className="w-3 h-3 text-[#2D6A4F] fill-[#D8F3DC]" />
                )
              ) : (
                <Droplets className="w-3.5 h-3.5 text-[#0F766E] fill-[#99F6E4]" />
              )}
            </span>
          ))}
        </span>
      )}

      <span
        key={burstKey > 0 ? `pop-${burstKey}` : 'idle'}
        className={`inline-flex items-center gap-1 ${
          burstKey > 0
            ? isGrow
              ? 'animate-eco-pop-grow'
              : 'animate-eco-pop-water'
            : ''
        }`}
      >
        {isGrow ? (
          <Trees
            className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} ${
              active ? 'text-[#1B4332]' : 'text-[#1B4332]/75'
            }`}
            strokeWidth={active ? 2.4 : 1.9}
          />
        ) : (
          <Droplets
            className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} ${
              active ? 'text-[#0F766E] fill-[#0F766E]/25' : 'text-[#0F766E]/75'
            }`}
            strokeWidth={active ? 2.4 : 1.9}
          />
        )}
        {!compact && <span>{displayLabel}</span>}
        <span className="tabular-nums">{count}</span>
      </span>
    </button>
  );
}

function getEcoEnergyMeta(totalBoosts: number): {
  label: string;
  barPct: number;
  toneClass: string;
} | null {
  if (totalBoosts <= 0) return null;
  if (totalBoosts >= 12) {
    return {
      label: 'Forest energy',
      barPct: 100,
      toneClass: 'text-[#1B4332] bg-[#D8F3DC] border-[#1B4332]/20',
    };
  }
  if (totalBoosts >= 5) {
    return {
      label: 'Growing strong',
      barPct: Math.min(92, Math.round((totalBoosts / 12) * 100)),
      toneClass: 'text-[#0F766E] bg-[#CCFBF1] border-[#0F766E]/25',
    };
  }
  return {
    label: 'Sprouting',
    barPct: Math.max(18, Math.round((totalBoosts / 12) * 100)),
    toneClass: 'text-[#2D6A4F] bg-[#ECFDF3] border-[#2D6A4F]/20',
  };
}

interface CommunitySectionProps {
  posts: CommunityPost[];
  reactions: CommunityReaction[];
  comments: CommunityComment[];
  commentReactions: CommunityCommentReaction[];
  publicProfiles: PublicVolunteerProfile[];
  currentUser: UserProfile | null;
  selectedAuthorFilter: { id: string; name: string } | null;
  onBackHome: () => void;
  onSelectAuthor: (authorId: string) => void;
  onClearAuthorFilter: () => void;
  onPromptSignIn: () => void;
  onCreatePost: (input: {
    topic: CommunityTopic;
    location: string;
    body: string;
    imageFile?: File | null;
  }) => Promise<{
    ok: boolean;
    removed: boolean;
    aiChecked: boolean;
    reason?: string;
    error?: string;
    post?: CommunityPost;
  }>;
  onDeletePost: (postId: string) => Promise<boolean>;
  onToggleReaction: (postId: string, type: CommunityReactionType) => Promise<boolean>;
  onAddComment: (
    postId: string,
    body: string,
    parentCommentId?: string | null
  ) => Promise<CommunityComment | null>;
  onDeleteComment: (commentId: string) => Promise<boolean>;
  onToggleCommentReaction: (commentId: string, type: CommunityReactionType) => Promise<boolean>;
  onNotify: (msg: string) => void;
}

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  try {
    return new Intl.DateTimeFormat('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function CommunitySection({
  posts,
  reactions,
  comments,
  commentReactions,
  publicProfiles,
  currentUser,
  selectedAuthorFilter,
  onBackHome,
  onSelectAuthor,
  onClearAuthorFilter,
  onPromptSignIn,
  onCreatePost,
  onDeletePost,
  onToggleReaction,
  onAddComment,
  onDeleteComment,
  onToggleCommentReaction,
  onNotify,
}: CommunitySectionProps) {
  const [scope, setScope] = useState<FeedScope>('all');
  const [topicFilter, setTopicFilter] = useState<'All' | CommunityTopic>('All');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [composerOpen, setComposerOpen] = useState(false);
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [postingCommentId, setPostingCommentId] = useState<string | null>(null);
  const [replyTargetByPost, setReplyTargetByPost] = useState<
    Record<string, { parentCommentId: string; replyToName: string } | null>
  >({});
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);
  const [bursts, setBursts] = useState<Record<string, EcoBurstState>>({});
  const commentInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Reset pagination whenever filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [scope, topicFilter, selectedAuthorFilter?.id]);

  // If filtering to a specific volunteer from a profile modal, switch scope to 'all'
  useEffect(() => {
    if (selectedAuthorFilter) {
      setScope('all');
    }
  }, [selectedAuthorFilter?.id]);

  const myPostCount = useMemo(
    () => (currentUser ? posts.filter((p) => p.authorId === currentUser.id).length : 0),
    [posts, currentUser]
  );

  const uniqueVolunteersCount = useMemo(() => {
    const ids = new Set<string>();
    for (const p of posts) ids.add(p.authorId);
    for (const prof of publicProfiles) ids.add(prof.id);
    return ids.size;
  }, [posts, publicProfiles]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (selectedAuthorFilter && post.authorId !== selectedAuthorFilter.id) {
        return false;
      }
      if (!selectedAuthorFilter && scope === 'mine') {
        if (!currentUser || post.authorId !== currentUser.id) return false;
      }
      if (topicFilter !== 'All' && post.topic !== topicFilter) return false;
      return true;
    });
  }, [posts, scope, topicFilter, currentUser, selectedAuthorFilter]);

  const visiblePosts = useMemo(
    () => filteredPosts.slice(0, visibleCount),
    [filteredPosts, visibleCount]
  );

  const remainingCount = Math.max(0, filteredPosts.length - visiblePosts.length);

  const reactionsByPost = useMemo(() => {
    const map = new Map<
      string,
      { tree: number; water: number; myTree: boolean; myWater: boolean }
    >();
    for (const r of reactions) {
      const entry = map.get(r.postId) ?? { tree: 0, water: 0, myTree: false, myWater: false };
      if (r.reactionType === 'tree') {
        entry.tree += 1;
        if (currentUser && r.userId === currentUser.id) entry.myTree = true;
      } else if (r.reactionType === 'water') {
        entry.water += 1;
        if (currentUser && r.userId === currentUser.id) entry.myWater = true;
      }
      map.set(r.postId, entry);
    }
    return map;
  }, [reactions, currentUser]);

  const reactionsByComment = useMemo(() => {
    const map = new Map<
      string,
      { tree: number; water: number; myTree: boolean; myWater: boolean }
    >();
    for (const r of commentReactions) {
      const entry = map.get(r.commentId) ?? { tree: 0, water: 0, myTree: false, myWater: false };
      if (r.reactionType === 'tree') {
        entry.tree += 1;
        if (currentUser && r.userId === currentUser.id) entry.myTree = true;
      } else if (r.reactionType === 'water') {
        entry.water += 1;
        if (currentUser && r.userId === currentUser.id) entry.myWater = true;
      }
      map.set(r.commentId, entry);
    }
    return map;
  }, [commentReactions, currentUser]);

  const commentsByPost = useMemo(() => {
    const map = new Map<string, CommunityComment[]>();
    for (const c of comments) {
      const list = map.get(c.postId) ?? [];
      list.push(c);
      map.set(c.postId, list);
    }
    return map;
  }, [comments]);

  const totalBoostsAll = reactions.length + commentReactions.length;

  const triggerBurst = (key: string, type: CommunityReactionType) => {
    const burstId = Date.now() + Math.floor(Math.random() * 1000);
    setBursts((prev) => ({ ...prev, [key]: { type, id: burstId } }));
    window.setTimeout(() => {
      setBursts((prev) => {
        if (prev[key]?.id !== burstId) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, 780);
  };

  const handleOpenComposer = () => {
    if (!currentUser) {
      onPromptSignIn();
      onNotify('Please sign in with Google to share a community post.');
      return;
    }
    setComposerOpen(true);
  };

  const handleSelectScope = (nextScope: FeedScope) => {
    if (nextScope === 'mine' && !currentUser) {
      onPromptSignIn();
      onNotify('Sign in with Google to view your posts.');
      return;
    }
    if (selectedAuthorFilter) {
      onClearAuthorFilter();
    }
    setScope(nextScope);
  };

  const handleReactPost = async (
    postId: string,
    type: CommunityReactionType,
    currentlyActive: boolean
  ) => {
    if (!currentUser) {
      onPromptSignIn();
      onNotify('Sign in with Google to send an eco-reaction.');
      return;
    }
    if (!currentlyActive) {
      triggerBurst(`post-${postId}-${type}`, type);
    }
    await onToggleReaction(postId, type);
  };

  const handleReactComment = async (
    commentId: string,
    type: CommunityReactionType,
    currentlyActive: boolean
  ) => {
    if (!currentUser) {
      onPromptSignIn();
      onNotify('Sign in with Google to react to comments.');
      return;
    }
    if (!currentlyActive) {
      triggerBurst(`comment-${commentId}-${type}`, type);
    }
    await onToggleCommentReaction(commentId, type);
  };

  const handleStartReply = (postId: string, comment: CommunityComment, isNestedReply: boolean) => {
    if (!currentUser) {
      onPromptSignIn();
      onNotify('Sign in with Google to reply to comments.');
      return;
    }
    // Keep threading at a clean 2 levels
    const parentCommentId = isNestedReply && comment.parentCommentId
      ? comment.parentCommentId
      : comment.id;

    setExpandedComments((prev) => ({ ...prev, [postId]: true }));
    setReplyTargetByPost((prev) => ({
      ...prev,
      [postId]: { parentCommentId, replyToName: comment.authorName },
    }));

    if (isNestedReply) {
      const mentionPrefix = `@${comment.authorName.split(' ')[0]} `;
      setCommentDrafts((prev) => {
        const existing = prev[postId] || '';
        return {
          ...prev,
          [postId]: existing.startsWith('@') ? existing : `${mentionPrefix}${existing}`,
        };
      });
    }

    window.setTimeout(() => {
      commentInputRefs.current[postId]?.focus();
    }, 30);
  };

  const handleCancelReply = (postId: string) => {
    setReplyTargetByPost((prev) => ({ ...prev, [postId]: null }));
  };

  const handleSubmitComment = async (e: FormEvent, postId: string) => {
    e.preventDefault();
    if (!currentUser) {
      onPromptSignIn();
      return;
    }
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;

    const replyTarget = replyTargetByPost[postId] ?? null;

    setPostingCommentId(postId);
    const saved = await onAddComment(postId, text, replyTarget?.parentCommentId ?? null);
    setPostingCommentId(null);
    if (saved) {
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
      setReplyTargetByPost((prev) => ({ ...prev, [postId]: null }));
      setExpandedComments((prev) => ({ ...prev, [postId]: true }));
    } else {
      onNotify('Could not post comment. Please try again.');
    }
  };

  const renderCommentCard = (
    postId: string,
    comment: CommunityComment,
    isNestedReply: boolean
  ) => {
    const canDeleteComment = Boolean(currentUser) && comment.authorId === currentUser!.id;
    const cStats = reactionsByComment.get(comment.id) ?? {
      tree: 0,
      water: 0,
      myTree: false,
      myWater: false,
    };

    return (
      <div key={comment.id} className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={() => onSelectAuthor(comment.authorId)}
          aria-label={`View ${comment.authorName}'s profile`}
          className="shrink-0 mt-0.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] cursor-pointer"
        >
          {comment.authorAvatarUrl ? (
            <img
              src={comment.authorAvatarUrl}
              alt={comment.authorName}
              className={`${
                isNestedReply ? 'w-7 h-7' : 'w-8 h-8'
              } rounded-lg object-cover border border-slate-200 hover:ring-2 hover:ring-[#0F766E]/40 transition`}
            />
          ) : (
            <span
              className={`${
                isNestedReply ? 'w-7 h-7 text-[11px]' : 'w-8 h-8 text-xs'
              } rounded-lg bg-[#D8F3DC] text-[#1B4332] font-bold inline-flex items-center justify-center hover:ring-2 hover:ring-[#0F766E]/40 transition`}
            >
              {(comment.authorName || 'V').slice(0, 1).toUpperCase()}
            </span>
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/75 px-3.5 py-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <button
                  type="button"
                  onClick={() => onSelectAuthor(comment.authorId)}
                  className="text-xs font-semibold text-[#1B4332] hover:text-[#0F766E] hover:underline cursor-pointer text-left"
                >
                  {comment.authorName}
                </button>
                {comment.authorRole === 'admin' && (
                  <span className="text-[10px] font-semibold text-[#0F766E]">Admin</span>
                )}
                <span className="text-[10px] text-slate-400">
                  {formatRelativeTime(comment.createdAt)}
                </span>
              </div>
              {canDeleteComment &&
                (confirmDeleteCommentId === comment.id ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await onDeleteComment(comment.id);
                        setConfirmDeleteCommentId(null);
                        onNotify(ok ? 'Comment deleted.' : 'Could not delete comment.');
                      }}
                      className="px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCommentId(null)}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 text-[10px] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label="Delete own comment"
                    title="Delete comment"
                    onClick={() => setConfirmDeleteCommentId(comment.id)}
                    className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0 p-0.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                ))}
            </div>
            <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {comment.body}
            </p>
          </div>

          {/* Comment Grow / Water Reactions + Reply button */}
          <div className="mt-1.5 pl-1 flex flex-wrap items-center gap-2">
            <EcoReactionButton
              type="tree"
              compact
              count={cStats.tree}
              active={cStats.myTree}
              burstKey={bursts[`comment-${comment.id}-tree`]?.id ?? 0}
              onClick={() => handleReactComment(comment.id, 'tree', cStats.myTree)}
            />
            <EcoReactionButton
              type="water"
              compact
              count={cStats.water}
              active={cStats.myWater}
              burstKey={bursts[`comment-${comment.id}-water`]?.id ?? 0}
              onClick={() => handleReactComment(comment.id, 'water', cStats.myWater)}
            />
            <button
              type="button"
              onClick={() => handleStartReply(postId, comment, isNestedReply)}
              className="min-h-[30px] px-2 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-[#1B4332] hover:bg-slate-100 inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <CornerDownRight className="w-3 h-3" />
              <span>Reply</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      id="community"
      className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] py-8 sm:py-12"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back to Home */}
        <button
          type="button"
          onClick={onBackHome}
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:text-[#1B4332] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        {/* Dedicated Community Page Header Card */}
        <div className="rounded-3xl bg-white border border-slate-200/85 p-6 sm:p-8 mb-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="max-w-xl">
              <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-1.5">
                Dedicated Community Space
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1B4332]"
                style={{ textWrap: 'balance' }}
              >
                Volunteer &amp; organizer feed
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                Share cleanup wins, mangrove updates, and eco-habits. Tap Grow or Water to cheer each other on—off-topic posts are automatically removed.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenComposer}
              className="self-start md:self-auto min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#122E22] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
            >
              <Plus className="w-4 h-4" />
              <span>New Post</span>
            </button>
          </div>

          {/* Quiet community counters */}
          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Trees className="w-4 h-4 text-[#1B4332]" />
              <strong className="font-semibold text-[#1B4332] tabular-nums">{posts.length}</strong>{' '}
              eco-posts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-[#0F766E]" />
              <strong className="font-semibold text-[#0F766E] tabular-nums">{totalBoostsAll}</strong>{' '}
              grow &amp; water boosts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#0F766E]" />
              <strong className="font-semibold text-[#1B4332] tabular-nums">
                {uniqueVolunteersCount}
              </strong>{' '}
              active volunteers
            </span>
          </div>
        </div>

        {/* Toggle: Everyone's Posts / My Posts + Topic Filter */}
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter community feed scope"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'all' && !selectedAuthorFilter}
              onClick={() => handleSelectScope('all')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'all' && !selectedAuthorFilter
                  ? 'bg-[#1B4332] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#1B4332]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Everyone&apos;s Posts</span>
              <span
                className={`text-[11px] tabular-nums ${
                  scope === 'all' && !selectedAuthorFilter ? 'text-[#D8F3DC]' : 'text-slate-400'
                }`}
              >
                ({posts.length})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={scope === 'mine' && !selectedAuthorFilter}
              onClick={() => handleSelectScope('mine')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'mine' && !selectedAuthorFilter
                  ? 'bg-[#1B4332] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#1B4332]'
              }`}
            >
              <Leaf className="w-3.5 h-3.5" />
              <span>My Posts</span>
              {currentUser && (
                <span
                  className={`text-[11px] tabular-nums ${
                    scope === 'mine' && !selectedAuthorFilter ? 'text-[#D8F3DC]' : 'text-slate-400'
                  }`}
                >
                  ({myPostCount})
                </span>
              )}
            </button>
          </div>

          <select
            aria-label="Filter community posts by eco topic"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value as 'All' | CommunityTopic)}
            className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 self-start sm:self-auto focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
          >
            <option value="All">All eco topics</option>
            {COMMUNITY_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Selected Volunteer Filter Banner */}
        {selectedAuthorFilter && (
          <div className="mb-5 px-4 py-2.5 rounded-2xl bg-[#ECFDF3] border border-[#1B4332]/15 flex items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#1B4332]">
              Showing posts by{' '}
              <strong className="font-semibold">{selectedAuthorFilter.name}</strong>
              <span className="ml-1.5 text-[#1B4332]/65 tabular-nums">
                ({filteredPosts.length})
              </span>
            </p>
            <button
              type="button"
              onClick={onClearAuthorFilter}
              aria-label="Clear volunteer filter"
              className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-[#1B4332]/15 text-xs font-semibold text-[#1B4332] inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>Show all</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Feed Stream */}
        <div className="space-y-5">
          {visiblePosts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <Trees className="w-10 h-10 text-[#0F766E]/55 mx-auto mb-3" />
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#1B4332]">
                {selectedAuthorFilter
                  ? `No posts found for ${selectedAuthorFilter.name}`
                  : scope === 'mine'
                    ? "You haven't shared any eco-posts yet"
                    : topicFilter !== 'All'
                      ? `No posts under "${topicFilter}" yet`
                      : 'No community posts yet'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
                {scope === 'mine'
                  ? 'Post a photo from your next cleanup, mangrove planting, or daily green habit.'
                  : 'Be the first volunteer or organizer to share an environmental update with Ilocos Sur.'}
              </p>
              <button
                type="button"
                onClick={handleOpenComposer}
                className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Post</span>
              </button>
            </div>
          ) : (
            <>
              {visiblePosts.map((post) => {
                const postStats = reactionsByPost.get(post.id) ?? {
                  tree: 0,
                  water: 0,
                  myTree: false,
                  myWater: false,
                };
                const totalBoosts = postStats.tree + postStats.water;
                const ecoEnergy = getEcoEnergyMeta(totalBoosts);

                const allPostComments = commentsByPost.get(post.id) ?? [];
                const topLevelComments = allPostComments.filter((c) => !c.parentCommentId);
                const repliesByParent = new Map<string, CommunityComment[]>();
                for (const c of allPostComments) {
                  if (c.parentCommentId) {
                    const arr = repliesByParent.get(c.parentCommentId) ?? [];
                    arr.push(c);
                    repliesByParent.set(c.parentCommentId, arr);
                  }
                }
                // Any orphaned reply whose parent was removed falls back to top-level display
                const topLevelIds = new Set(topLevelComments.map((c) => c.id));
                const orphanedReplies = allPostComments.filter(
                  (c) => c.parentCommentId && !topLevelIds.has(c.parentCommentId)
                );
                const displayTopLevel = [...topLevelComments, ...orphanedReplies];

                const isCommentsOpen = Boolean(expandedComments[post.id]);
                const replyTarget = replyTargetByPost[post.id] ?? null;
                const canDelete =
                  Boolean(currentUser) &&
                  (currentUser!.role === 'admin' || post.authorId === currentUser!.id);

                return (
                  <article
                    key={post.id}
                    className="bg-white rounded-3xl border border-slate-200/85 overflow-hidden shadow-xs"
                  >
                    {/* Author Header */}
                    <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectAuthor(post.authorId)}
                          aria-label={`View ${post.authorName}'s profile`}
                          className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] cursor-pointer"
                        >
                          {post.authorAvatarUrl ? (
                            <img
                              src={post.authorAvatarUrl}
                              alt={post.authorName}
                              className="w-11 h-11 rounded-xl object-cover border border-slate-200 hover:ring-2 hover:ring-[#0F766E]/40 transition"
                            />
                          ) : (
                            <span className="w-11 h-11 rounded-xl bg-[#1B4332] text-[#D8F3DC] text-sm font-bold inline-flex items-center justify-center hover:ring-2 hover:ring-[#0F766E]/40 transition">
                              {(post.authorName || 'V').slice(0, 1).toUpperCase()}
                            </span>
                          )}
                        </button>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <button
                              type="button"
                              onClick={() => onSelectAuthor(post.authorId)}
                              className="text-sm font-semibold text-[#1B4332] hover:text-[#0F766E] hover:underline truncate cursor-pointer text-left"
                            >
                              {post.authorName}
                            </button>
                            <span className="text-[11px] font-medium text-[#0F766E]">
                              {post.authorRole === 'admin' ? 'Admin' : 'Volunteer · Organizer'}
                            </span>
                            {post.moderationStatus === 'approved' && (
                              <span
                                title="Verified environmental post"
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1B4332]"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E]" />
                                <span>Eco-verified</span>
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span>{post.topic}</span>
                            {post.location && (
                              <>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span className="inline-flex items-center gap-0.5">
                                  <MapPin className="w-3 h-3 text-slate-400" />
                                  {post.location}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span>{formatRelativeTime(post.createdAt)}</span>
                          </p>
                        </div>
                      </div>

                      {canDelete &&
                        (confirmDeletePostId === post.id ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await onDeletePost(post.id);
                                setConfirmDeletePostId(null);
                                onNotify(ok ? 'Post removed.' : 'Could not remove post.');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePostId(null)}
                              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 text-[11px] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePostId(post.id)}
                            aria-label="Delete post"
                            className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ))}
                    </div>

                    {/* Body Text */}
                    {post.body && (
                      <p className="px-5 pb-4 text-sm sm:text-[15px] text-slate-800 leading-relaxed whitespace-pre-line">
                        {post.body}
                      </p>
                    )}

                    {/* Attached Protected Photo (downloads & long-press save disabled) */}
                    {post.imageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxImage({
                            src: post.imageUrl!,
                            alt: post.body || `${post.topic} by ${post.authorName}`,
                          })
                        }
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
                        className="relative block w-full bg-slate-200 overflow-hidden cursor-zoom-in select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E]"
                      >
                        <ImageWithFallback
                          src={post.imageUrl}
                          alt={post.body || `${post.topic} photo`}
                          fallbackLabel={post.topic}
                          className="w-full max-h-[500px] object-cover pointer-events-none select-none"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 z-10 bg-transparent"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute bottom-2.5 right-3 z-20 px-2 py-0.5 rounded-full bg-slate-950/45 text-white/85 text-[10px] font-medium tracking-wide pointer-events-none backdrop-blur-[2px]"
                        >
                          © Ugat ng Lakbay
                        </span>
                      </button>
                    )}

                    {/* Fun Eco-Energy Progress Strip */}
                    {ecoEnergy && (
                      <div className="px-5 py-2 bg-[#F8FAFC] border-t border-slate-100 flex items-center justify-between gap-3">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#2D6A4F] to-[#0F766E] transition-all duration-500"
                            style={{ width: `${ecoEnergy.barPct}%` }}
                          />
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 shrink-0 ${ecoEnergy.toneClass}`}
                        >
                          <Sprout className="w-3 h-3" />
                          <span>{ecoEnergy.label}</span>
                        </span>
                      </div>
                    )}

                    {/* Grow & Water Reaction Bar (zero hearts!) + Comments toggle */}
                    <div className="px-4 sm:px-5 py-3 bg-white border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <EcoReactionButton
                          type="tree"
                          label="Grow"
                          count={postStats.tree}
                          active={postStats.myTree}
                          burstKey={bursts[`post-${post.id}-tree`]?.id ?? 0}
                          onClick={() => handleReactPost(post.id, 'tree', postStats.myTree)}
                        />
                        <EcoReactionButton
                          type="water"
                          label="Water"
                          count={postStats.water}
                          active={postStats.myWater}
                          burstKey={bursts[`post-${post.id}-water`]?.id ?? 0}
                          onClick={() => handleReactPost(post.id, 'water', postStats.myWater)}
                        />
                      </div>

                      <button
                        type="button"
                        aria-expanded={isCommentsOpen}
                        onClick={() =>
                          setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                        }
                        className="min-h-[38px] px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4 text-[#0F766E]" />
                        <span>
                          {allPostComments.length === 1
                            ? '1 Comment'
                            : `${allPostComments.length} Comments`}
                        </span>
                      </button>
                    </div>

                    {/* Comments & Threaded Replies Drawer */}
                    {isCommentsOpen && (
                      <div className="px-4 sm:px-5 py-4 bg-white border-t border-slate-100 space-y-4">
                        {displayTopLevel.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            No comments yet. Leave a note of encouragement or share a tip.
                          </p>
                        ) : (
                          <div className="space-y-4">
                            {displayTopLevel.map((comment) => {
                              const childReplies = repliesByParent.get(comment.id) ?? [];
                              return (
                                <div key={comment.id} className="space-y-2.5">
                                  {renderCommentCard(post.id, comment, false)}

                                  {childReplies.length > 0 && (
                                    <div className="ml-5 sm:ml-10 pl-3.5 sm:pl-4 border-l-2 border-[#D8F3DC] space-y-2.5">
                                      {childReplies.map((reply) =>
                                        renderCommentCard(post.id, reply, true)
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {currentUser ? (
                          <div className="pt-1 space-y-2">
                            {replyTarget && (
                              <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#ECFDF3] border border-[#1B4332]/15 text-xs text-[#1B4332]">
                                <span className="inline-flex items-center gap-1.5 truncate">
                                  <CornerDownRight className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                                  <span>
                                    Replying to{' '}
                                    <strong className="font-semibold">
                                      {replyTarget.replyToName}
                                    </strong>
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCancelReply(post.id)}
                                  className="text-slate-500 hover:text-[#1B4332] cursor-pointer shrink-0 font-semibold"
                                >
                                  Cancel
                                </button>
                              </div>
                            )}

                            <form
                              onSubmit={(e) => handleSubmitComment(e, post.id)}
                              className="flex items-center gap-2"
                            >
                              <input
                                ref={(el) => {
                                  commentInputRefs.current[post.id] = el;
                                }}
                                type="text"
                                maxLength={800}
                                value={commentDrafts[post.id] || ''}
                                onChange={(e) =>
                                  setCommentDrafts((prev) => ({
                                    ...prev,
                                    [post.id]: e.target.value,
                                  }))
                                }
                                placeholder={
                                  replyTarget
                                    ? `Reply to ${replyTarget.replyToName.split(' ')[0]}...`
                                    : 'Write a comment...'
                                }
                                className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
                              />
                              <button
                                type="submit"
                                disabled={
                                  postingCommentId === post.id ||
                                  !(commentDrafts[post.id] || '').trim()
                                }
                                className="min-h-[42px] px-3.5 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">
                                  {replyTarget ? 'Reply' : 'Send'}
                                </span>
                              </button>
                            </form>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={onPromptSignIn}
                            className="text-xs font-semibold text-[#0F766E] hover:text-[#1B4332] cursor-pointer"
                          >
                            Sign in with Google to leave a comment or reply &rarr;
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}

              {/* Load More Pagination */}
              {remainingCount > 0 && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="min-h-[46px] px-6 rounded-xl bg-white hover:bg-[#ECFDF3] border border-slate-200 hover:border-[#1B4332]/25 text-[#1B4332] text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-xs cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4 text-[#0F766E]" />
                    <span>
                      Load more posts ({remainingCount} remaining)
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <CommunityPostModal
        isOpen={composerOpen}
        defaultLocation={currentUser?.municipality || ''}
        onClose={() => setComposerOpen(false)}
        onSubmitPost={onCreatePost}
        onNotify={onNotify}
      />

      {lightboxImage && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-4 select-none"
          style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
          role="dialog"
          aria-modal="true"
          onContextMenu={(e) => e.preventDefault()}
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            aria-label="Close photo preview"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="relative max-w-full max-h-[88vh] rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
          >
            <img
              src={lightboxImage.src}
              alt={lightboxImage.alt}
              draggable={false}
              className="max-w-full max-h-[88vh] object-contain pointer-events-none select-none"
            />
            <span aria-hidden="true" className="absolute inset-0 z-10 bg-transparent" />
            <span
              aria-hidden="true"
              className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-full bg-slate-950/55 text-white/85 text-[11px] font-medium pointer-events-none"
            >
              © Ugat ng Lakbay · Protected
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
