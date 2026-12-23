'use client';

import { useMemo, useState } from 'react';
import { X, Search, UserPlus, UserCheck } from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';

export function FollowListModal({
  mode,
  onClose,
}: {
  mode: 'followers' | 'following' | 'search' | null;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const currentUserId = useAppStore((s) => s.currentUserId);
  const profiles = useAppStore((s) => s.profiles);
  const follows = useAppStore((s) => s.follows);
  const toggleFollow = useAppStore((s) => s.toggleFollow);
  const openPublicProfile = useAppStore((s) => s.openPublicProfile);

  const myFollowing = useMemo(() => follows[currentUserId] ?? [], [follows, currentUserId]);
  const myFollowers = useMemo(
    () =>
      Object.entries(follows)
        .filter(([, list]) => list.includes(currentUserId))
        .map(([id]) => id),
    [follows, currentUserId]
  );

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    let base = profiles;
    if (mode === 'followers') {
      base = profiles.filter((p) => myFollowers.includes(p.id));
    } else if (mode === 'following') {
      base = profiles.filter((p) => myFollowing.includes(p.id));
    } else {
      base = profiles.filter((p) => p.id !== currentUserId);
    }

    if (!q) return base;
    return base.filter(
      (p) =>
        p.display_name.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        p.primary_focus.toLowerCase().includes(q)
    );
  }, [profiles, mode, myFollowers, myFollowing, currentUserId, query]);

  if (!mode) return null;

  const title =
    mode === 'followers'
      ? `Followers (${myFollowers.length})`
      : mode === 'following'
      ? `Following (${myFollowing.length})`
      : 'Find Athletes';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-line bg-surface shadow-2xl flex flex-col max-h-[80vh]">
        <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
          <h3 className="text-sm font-extrabold text-ink">{title}</h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-elevated"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3 border-b border-line">
          <div className="relative">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, @handle, or focus..."
              className="w-full h-9 rounded-xl border border-line bg-canvas pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-line">
          {list.length === 0 ? (
            <p className="p-8 text-center text-xs text-ink-muted">
              No athletes found.
            </p>
          ) : (
            list.map((athlete) => {
              const isFollowing = myFollowing.includes(athlete.id);
              const isSelf = athlete.id === currentUserId;
              return (
                <div
                  key={athlete.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() => openPublicProfile(athlete.id)}
                    className="flex items-center gap-3 min-w-0 text-left hover:opacity-85 transition-opacity"
                  >
                    <Avatar name={athlete.display_name} src={athlete.avatar_url} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">
                        {athlete.display_name}
                      </p>
                      <p className="text-xs text-ink-muted truncate">
                        @{athlete.username} · {athlete.primary_focus}
                      </p>
                    </div>
                  </button>
                  {!isSelf && (
                    <Button
                      variant={isFollowing ? 'secondary' : 'primary'}
                      size="sm"
                      onClick={() => toggleFollow(athlete.id)}
                    >
                      {isFollowing ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          Following
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" />
                          Follow
                        </>
                      )}
                    </Button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
