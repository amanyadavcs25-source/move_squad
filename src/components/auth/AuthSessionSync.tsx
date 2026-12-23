'use client';

import { useEffect } from 'react';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { useAppStore } from '@/lib/store/useAppStore';
import {
  fetchPublicProfilesRemote,
  fetchRecentWorkoutsRemote,
  fetchUserFollowsRemote,
} from '@/lib/services/hydrateService';

export function AuthSessionSync() {
  const setAuthenticatedUser = useAppStore((s) => s.setAuthenticatedUser);
  const clearAuthenticatedUser = useAppStore((s) => s.clearAuthenticatedUser);
  const setAuthChecked = useAppStore((s) => s.setAuthChecked);
  const mergeRemoteProfiles = useAppStore((s) => s.mergeRemoteProfiles);
  const mergeRemoteWorkouts = useAppStore((s) => s.mergeRemoteWorkouts);
  const setUserFollows = useAppStore((s) => s.setUserFollows);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setAuthChecked(true);
      return;
    }

    let cancelled = false;

    const syncUser = async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (cancelled) return;

      if (!user) {
        clearAuthenticatedUser();
        return;
      }

      const { data: profileRow } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (cancelled) return;

      const meta = user.user_metadata ?? {};
      const displayName =
        profileRow?.display_name ||
        meta.full_name ||
        meta.name ||
        user.email?.split('@')[0] ||
        'VYRO Athlete';

      setAuthenticatedUser({
        id: user.id,
        email: user.email ?? null,
        display_name: displayName,
        username: profileRow?.username,
        avatar_url: profileRow?.avatar_url ?? meta.avatar_url ?? meta.picture ?? null,
        bio: profileRow?.bio,
        location: profileRow?.location,
        primary_focus: profileRow?.primary_focus,
        preferred_unit: profileRow?.preferred_unit,
        default_visibility: profileRow?.default_visibility,
        default_rest_seconds: profileRow?.default_rest_seconds,
        gps_privacy_enabled: profileRow?.gps_privacy_enabled,
        gps_privacy_radius_m: profileRow?.gps_privacy_radius_m,
      });

      const [remoteProfiles, remoteFollows, remoteWorkouts] = await Promise.all([
        fetchPublicProfilesRemote(),
        fetchUserFollowsRemote(user.id),
        fetchRecentWorkoutsRemote(),
      ]);
      if (!cancelled && remoteProfiles.length > 0) {
        mergeRemoteProfiles(remoteProfiles);
      }
      if (!cancelled && remoteFollows.length > 0) {
        setUserFollows(user.id, remoteFollows);
      }
      if (!cancelled && remoteWorkouts.length > 0) {
        mergeRemoteWorkouts(remoteWorkouts);
      }
    };

    void syncUser();

    const { data: sub } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, session: Session | null) => {
        if (!session?.user) {
          clearAuthenticatedUser();
          return;
        }
        void syncUser();
      }
    );

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [setAuthenticatedUser, clearAuthenticatedUser, setAuthChecked, mergeRemoteProfiles, mergeRemoteWorkouts, setUserFollows]);

  return null;
}
