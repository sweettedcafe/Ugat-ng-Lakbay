import { FormEvent, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Droplets,
  Leaf,
  MapPin,
  MessageCircle,
  Plus,
  Send,
  Trash2,
  Trees,
  Users,
  X,
} from 'lucide-react';
import {
  CommunityComment,
  CommunityPost,
  CommunityReaction,
  CommunityReactionType,
  CommunityTopic,
  UserProfile,
} from '../types/advocacy';
import { COMMUNITY_TOPICS, CommunityPostModal } from './CommunityPostModal';
import { ImageWithFallback } from './ImageWithFallback';

type FeedScope = 'all' | 'mine';

interface CommunitySectionProps {
  posts: CommunityPost[];
  reactions: CommunityReaction[];
  comments: CommunityComment[];
  currentUser: UserProfile | null;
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
  onAddComment: (postId: string, body: string) => Promise<CommunityComment | null>;
  onDeleteComment: (commentId: string) => Promise<boolean>;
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
  currentUser,
  onPromptSignIn,
  onCreatePost,
  onDeletePost,
  onToggleReaction,
  onAddComment,
  onDeleteComment,
  onNotify,
}: CommunitySectionProps) {
  const [scope, setScope] = useState<FeedScope>('all');
  const [topicFilter, setTopicFilter] = useState<'All' | CommunityTopic>('All');
  const [composerOpen, setComposerOpen] = useState(false);
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [postingCommentId, setPostingCommentId] = useState<string | null>(null);
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);

  const myPostCount = useMemo(
    () => (currentUser ? posts.filter((p) => p.authorId === currentUser.id).length : 0),
    [posts, currentUser]
  );

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (scope === 'mine') {
        if (!currentUser || post.authorId !== currentUser.id) return false;
      }
      if (topicFilter !== 'All' && post.topic !== topicFilter) return false;
      return true;
    });
  }, [posts, scope, topicFilter, currentUser]);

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

  const commentsByPost = useMemo(() => {
    const map = new Map<string, CommunityComment[]>();
    for (const c of comments) {
      const list = map.get(c.postId) ?? [];
      list.push(c);
      map.set(c.postId, list);
    }
    return map;
  }, [comments]);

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
    setScope(nextScope);
  };

  const handleReact = async (postId: string, type: CommunityReactionType) => {
    if (!currentUser) {
      onPromptSignIn();
      onNotify('Sign in with Google to send an eco-reaction.');
      return;
    }
    await onToggleReaction(postId, type);
  };

  const handleSubmitComment = async (e: FormEvent, postId: string) => {
    e.preventDefault();
    if (!currentUser) {
      onPromptSignIn();
      return;
    }
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;

    setPostingCommentId(postId);
    const saved = await onAddComment(postId, text);
    setPostingCommentId(null);
    if (saved) {
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
      setExpandedComments((prev) => ({ ...prev, [postId]: true }));
    } else {
      onNotify('Could not post comment. Please try again.');
    }
  };

  return (
    <section
      id="community"
      className="bg-white border-y border-slate-200/80 py-14 sm:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#0F766E] mb-1.5">
              Community Feed
            </p>
            <h2
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#1B4332]"
              style={{ textWrap: 'balance' }}
            >
              Stories from volunteers &amp; organizers
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
              Share cleanup photos, mangrove milestones, and green habits. Only environmental posts stay live—off-topic posts are automatically removed.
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

        {/* Toggle: Everyone's Posts / My Posts + Topic Filter */}
        <div className="max-w-3xl mx-auto mb-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter community feed scope"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'all'}
              onClick={() => handleSelectScope('all')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'all'
                  ? 'bg-[#1B4332] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#1B4332]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Everyone&apos;s Posts</span>
              <span
                className={`text-[11px] tabular-nums ${
                  scope === 'all' ? 'text-[#D8F3DC]' : 'text-slate-400'
                }`}
              >
                ({posts.length})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={scope === 'mine'}
              onClick={() => handleSelectScope('mine')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'mine'
                  ? 'bg-[#1B4332] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#1B4332]'
              }`}
            >
              <Leaf className="w-3.5 h-3.5" />
              <span>My Posts</span>
              {currentUser && (
                <span
                  className={`text-[11px] tabular-nums ${
                    scope === 'mine' ? 'text-[#D8F3DC]' : 'text-slate-400'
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

        {/* Feed Stream */}
        <div className="max-w-3xl mx-auto space-y-5">
          {filteredPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] px-6 py-14 text-center">
              <Trees className="w-9 h-9 text-[#0F766E]/55 mx-auto mb-3" />
              <h3 className="font-display text-lg sm:text-xl font-semibold text-[#1B4332]">
                {scope === 'mine'
                  ? "You haven't shared any eco-posts yet"
                  : topicFilter !== 'All'
                    ? `No posts under "${topicFilter}" yet`
                    : 'No community posts yet'}
              </h3>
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
            filteredPosts.map((post) => {
              const postStats = reactionsByPost.get(post.id) ?? {
                tree: 0,
                water: 0,
                myTree: false,
                myWater: false,
              };
              const postComments = commentsByPost.get(post.id) ?? [];
              const isCommentsOpen = Boolean(expandedComments[post.id]);
              const canDelete =
                Boolean(currentUser) &&
                (currentUser!.role === 'admin' || post.authorId === currentUser!.id);

              return (
                <article
                  key={post.id}
                  className="bg-[#F8FAFC] rounded-2xl border border-slate-200/85 overflow-hidden"
                >
                  {/* Author Header */}
                  <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {post.authorAvatarUrl ? (
                        <img
                          src={post.authorAvatarUrl}
                          alt={post.authorName}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <span className="w-10 h-10 rounded-xl bg-[#1B4332] text-[#D8F3DC] text-sm font-bold inline-flex items-center justify-center shrink-0">
                          {(post.authorName || 'V').slice(0, 1).toUpperCase()}
                        </span>
                      )}

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <p className="text-sm font-semibold text-[#1B4332] truncate">
                            {post.authorName}
                          </p>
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

                  {/* Attached Photo */}
                  {post.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({
                          src: post.imageUrl!,
                          alt: post.body || `${post.topic} by ${post.authorName}`,
                        })
                      }
                      className="block w-full bg-slate-200 overflow-hidden cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E]"
                    >
                      <ImageWithFallback
                        src={post.imageUrl}
                        alt={post.body || `${post.topic} photo`}
                        fallbackLabel={post.topic}
                        className="w-full max-h-[460px] object-cover"
                      />
                    </button>
                  )}

                  {/* Eco-Reaction Bar (Tree & Water — no hearts!) + Comments toggle */}
                  <div className="px-4 py-3 bg-white border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-pressed={postStats.myTree}
                        aria-label={`Plant a tree reaction (${postStats.tree})`}
                        onClick={() => handleReact(post.id, 'tree')}
                        className={`min-h-[38px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                          postStats.myTree
                            ? 'bg-[#D8F3DC] text-[#1B4332] border border-[#1B4332]/25'
                            : 'bg-slate-50 hover:bg-[#ECFDF3] text-slate-600 hover:text-[#1B4332] border border-slate-200/80'
                        }`}
                      >
                        <Trees
                          className={`w-4 h-4 ${
                            postStats.myTree ? 'text-[#1B4332]' : 'text-[#1B4332]/70'
                          }`}
                          strokeWidth={postStats.myTree ? 2.4 : 1.9}
                        />
                        <span>Grow</span>
                        <span className="tabular-nums">{postStats.tree}</span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={postStats.myWater}
                        aria-label={`Water drop reaction (${postStats.water})`}
                        onClick={() => handleReact(post.id, 'water')}
                        className={`min-h-[38px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                          postStats.myWater
                            ? 'bg-[#CCFBF1] text-[#0F766E] border border-[#0F766E]/30'
                            : 'bg-slate-50 hover:bg-[#F0FDFA] text-slate-600 hover:text-[#0F766E] border border-slate-200/80'
                        }`}
                      >
                        <Droplets
                          className={`w-4 h-4 ${
                            postStats.myWater ? 'text-[#0F766E] fill-[#0F766E]/25' : 'text-[#0F766E]/75'
                          }`}
                          strokeWidth={postStats.myWater ? 2.4 : 1.9}
                        />
                        <span>Water</span>
                        <span className="tabular-nums">{postStats.water}</span>
                      </button>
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
                      <span>{postComments.length === 1 ? '1 Comment' : `${postComments.length} Comments`}</span>
                    </button>
                  </div>

                  {/* Comments Drawer */}
                  {isCommentsOpen && (
                    <div className="px-5 py-4 bg-white border-t border-slate-100 space-y-3.5">
                      {postComments.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          No comments yet. Leave a note of encouragement or share a tip.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {postComments.map((comment) => {
                            const canDeleteComment =
                              Boolean(currentUser) &&
                              (currentUser!.role === 'admin' || comment.authorId === currentUser!.id);
                            return (
                              <div key={comment.id} className="flex items-start gap-2.5">
                                {comment.authorAvatarUrl ? (
                                  <img
                                    src={comment.authorAvatarUrl}
                                    alt={comment.authorName}
                                    className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0 mt-0.5"
                                  />
                                ) : (
                                  <span className="w-8 h-8 rounded-lg bg-[#D8F3DC] text-[#1B4332] text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                                    {(comment.authorName || 'V').slice(0, 1).toUpperCase()}
                                  </span>
                                )}
                                <div className="flex-1 min-w-0 rounded-xl bg-[#F8FAFC] border border-slate-200/70 px-3.5 py-2.5">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <span className="text-xs font-semibold text-[#1B4332]">
                                        {comment.authorName}
                                      </span>
                                      {comment.authorRole === 'admin' && (
                                        <span className="ml-1.5 text-[10px] font-semibold text-[#0F766E]">
                                          Admin
                                        </span>
                                      )}
                                      <span className="ml-1.5 text-[10px] text-slate-400">
                                        {formatRelativeTime(comment.createdAt)}
                                      </span>
                                    </div>
                                    {canDeleteComment && (
                                      <button
                                        type="button"
                                        aria-label="Delete comment"
                                        onClick={async () => {
                                          const ok = await onDeleteComment(comment.id);
                                          if (!ok) onNotify('Could not delete comment.');
                                        }}
                                        className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                  <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                                    {comment.body}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {currentUser ? (
                        <form
                          onSubmit={(e) => handleSubmitComment(e, post.id)}
                          className="flex items-center gap-2 pt-1"
                        >
                          <input
                            type="text"
                            maxLength={800}
                            value={commentDrafts[post.id] || ''}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                            placeholder="Write a comment..."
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
                            <span className="hidden sm:inline">Send</span>
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={onPromptSignIn}
                          className="text-xs font-semibold text-[#0F766E] hover:text-[#1B4332] cursor-pointer"
                        >
                          Sign in with Google to leave a comment &rarr;
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })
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
          className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            aria-label="Close photo preview"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage.src}
            alt={lightboxImage.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </section>
  );
}
