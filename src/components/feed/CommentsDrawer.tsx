'use client';

import { useState } from 'react';
import { X, Send, CornerDownRight } from 'lucide-react';
import type { Workout } from '@/types/database';
import { useAppStore } from '@/lib/store/useAppStore';
import { Avatar } from '@/components/ui/Avatar';
import { formatRelativeTime } from '@/lib/utils/format';

export function CommentsDrawer({
  workout,
  onClose,
}: {
  workout: Workout | null;
  onClose: () => void;
}) {
  const [body, setBody] = useState('');
  const [replyToId, setReplyToId] = useState<string | null>(null);

  const comments = useAppStore((s) => s.comments);
  const profiles = useAppStore((s) => s.profiles);
  const addComment = useAppStore((s) => s.addComment);

  if (!workout) return null;

  const workoutComments = comments.filter((c) => c.workout_id === workout.id);
  const rootComments = workoutComments.filter((c) => !c.parent_comment_id);
  const getReplies = (parentId: string) =>
    workoutComments.filter((c) => c.parent_comment_id === parentId);
  const getProfile = (userId: string) =>
    profiles.find((p) => p.id === userId) ?? {
      display_name: 'Athlete',
      username: 'athlete',
      avatar_url: null,
    };

  const replyTarget = replyToId
    ? workoutComments.find((c) => c.id === replyToId)
    : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    addComment(workout.id, body, replyToId);
    setBody('');
    setReplyToId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl border border-line bg-surface shadow-2xl flex flex-col max-h-[82vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-ink truncate">
              Comments ({workoutComments.length})
            </h3>
            <p className="text-xs text-ink-muted truncate">{workout.title}</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-elevated hover:text-ink"
            aria-label="Close comments"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Thread List */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {rootComments.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-muted">
              No comments yet. Drop the first prop!
            </p>
          ) : (
            rootComments.map((comment) => {
              const author = getProfile(comment.user_id);
              const replies = getReplies(comment.id);
              return (
                <div key={comment.id} className="space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <Avatar name={author.display_name} src={author.avatar_url} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="rounded-xl bg-surface-elevated/80 border border-line px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-ink">
                            {author.display_name}
                          </span>
                          <span className="text-[10px] text-ink-muted">
                            {formatRelativeTime(comment.created_at)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                          {comment.body}
                        </p>
                      </div>
                      <button
                        onClick={() => setReplyToId(comment.id)}
                        className="mt-1 ml-1 text-[11px] font-semibold text-ink-muted hover:text-accent transition-colors"
                      >
                        Reply
                      </button>
                    </div>
                  </div>

                  {/* Nested Threaded Replies */}
                  {replies.length > 0 && (
                    <div className="ml-8 space-y-2 border-l border-line pl-3">
                      {replies.map((reply) => {
                        const rAuthor = getProfile(reply.user_id);
                        return (
                          <div key={reply.id} className="flex items-start gap-2">
                            <Avatar
                              name={rAuthor.display_name}
                              src={rAuthor.avatar_url}
                              size="sm"
                            />
                            <div className="flex-1 rounded-xl bg-canvas border border-line px-3 py-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-ink">
                                  {rAuthor.display_name}
                                </span>
                                <span className="text-[10px] text-ink-muted">
                                  {formatRelativeTime(reply.created_at)}
                                </span>
                              </div>
                              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                                {reply.body}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Composer */}
        <form onSubmit={handleSubmit} className="border-t border-line p-3 space-y-2">
          {replyTarget && (
            <div className="flex items-center justify-between rounded-lg bg-accent-soft px-2.5 py-1 text-[11px] text-accent">
              <span className="inline-flex items-center gap-1 truncate">
                <CornerDownRight className="h-3 w-3" />
                Replying to {getProfile(replyTarget.user_id).display_name}
              </span>
              <button
                type="button"
                onClick={() => setReplyToId(null)}
                className="font-bold hover:underline"
              >
                Cancel
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={
                replyTarget ? 'Write a reply...' : 'Drop kudos or feedback...'
              }
              className="flex-1 h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
            <button
              type="submit"
              disabled={!body.trim()}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground disabled:opacity-40 hover:bg-accent-hover transition-colors"
              aria-label="Send comment"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
