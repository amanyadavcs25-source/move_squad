'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  AppNotification,
  BodyMetricEntry,
  CardioSplit,
  Challenge,
  ChallengeLeaderboardEntry,
  Club,
  Comment,
  EquipmentType,
  Exercise,
  GpsTrackPoint,
  LocalEvent,
  MuscleGroup,
  PersonalRecord,
  PreviousSetPerformance,
  Profile,
  ProgressPhotoEntry,
  Routine,
  SetType,
  UnitSystem,
  Workout,
  WorkoutExercise,
  WorkoutSet,
  WorkoutType,
  WorkoutVisibility,
} from '@/types/database';
import {
  CURRENT_USER_ID,
  SEED_BODY_METRICS,
  SEED_CHALLENGES,
  SEED_CLUBS,
  SEED_CLUB_MEMBERS,
  SEED_COMMENTS,
  SEED_EVENTS,
  SEED_EXERCISES,
  SEED_FOLLOWS,
  SEED_KUDOS_USER_LIKED,
  SEED_LEADERBOARD,
  SEED_NOTIFICATIONS,
  SEED_PERSONAL_RECORDS,
  SEED_PROFILES,
  SEED_ROUTINES,
  SEED_WORKOUTS,
} from '@/lib/data/seedData';
import {
  calculateEpley1RM,
  calculateSetVolume,
  detectSetPR,
  generateId,
  summarizeWorkoutTotals,
} from '@/lib/utils/fitness';
import { deleteWorkoutRemote, syncWorkoutToSupabase } from '@/lib/services/workoutService';
import { postCommentRemote, toggleKudosRemote } from '@/lib/services/feedService';
import { toggleFollowRemote, updateProfileRemote } from '@/lib/services/socialService';
import { createCustomExerciseRemote } from '@/lib/services/exerciseService';
import { createChallengeRemote, createClubRemote } from '@/lib/services/communityService';

export interface ActiveWorkoutDraft {
  id: string;
  client_id: string;
  routine_id: string | null;
  title: string;
  started_at: string;
  visibility: WorkoutVisibility;
  exercises: WorkoutExercise[];
}

export interface RestTimerState {
  isRunning: boolean;
  totalSeconds: number;
  remainingSeconds: number;
  endTimeMs: number | null;
}

interface AppState {
  // Preferences & UI
  theme: 'dark' | 'light';
  isOnline: boolean;
  demoMode: boolean;
  weeklyGoal: number;
  hasCompletedOnboarding: boolean;

  // Auth & profiles
  authChecked: boolean;
  demoPreviewAllowed: boolean;
  authUser: {
    id: string;
    email: string | null;
    display_name: string;
    avatar_url: string | null;
  } | null;
  currentUserId: string;
  profiles: Profile[];
  follows: Record<string, string[]>;

  // Domain data
  exercises: Exercise[];
  routines: Routine[];
  workouts: Workout[];
  likedWorkoutIds: string[];
  comments: Comment[];
  personalRecords: PersonalRecord[];
  clubs: Club[];
  clubMembers: Record<string, string[]>;
  events: LocalEvent[];
  challenges: Challenge[];
  leaderboard: ChallengeLeaderboardEntry[];
  notifications: AppNotification[];
  bodyMetrics: BodyMetricEntry[];
  progressPhotos: ProgressPhotoEntry[];

  // Offline-first active workout + queue
  activeWorkout: ActiveWorkoutDraft | null;
  pendingSyncIds: string[];
  restTimer: RestTimerState;
  selectedAthleteId: string | null;
  toastMessage: string | null;

  // Actions — UI & Auth Sync
  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;
  setOnline: (online: boolean) => void;
  setAuthenticatedUser: (user: {
    id: string;
    email: string | null;
    display_name: string;
    username?: string;
    avatar_url: string | null;
    bio?: string;
    location?: string | null;
    primary_focus?: string;
    preferred_unit?: UnitSystem;
    default_visibility?: WorkoutVisibility;
    default_rest_seconds?: number;
    gps_privacy_enabled?: boolean;
    gps_privacy_radius_m?: number;
  }) => void;
  clearAuthenticatedUser: () => void;
  setAuthChecked: (checked: boolean) => void;
  setDemoPreviewAllowed: (allowed: boolean) => void;
  setWeeklyGoal: (goal: number) => void;
  completeOnboarding: () => void;
  mergeRemoteProfiles: (remoteProfiles: Profile[]) => void;
  mergeRemoteWorkouts: (remoteWorkouts: Workout[]) => void;
  setUserFollows: (userId: string, followingIds: string[]) => void;
  openPublicProfile: (userId: string) => void;
  closePublicProfile: () => void;
  showToast: (message: string) => void;
  clearToast: () => void;
  updateProfile: (patch: Partial<Pick<Profile, 'display_name' | 'bio' | 'location' | 'primary_focus' | 'preferred_unit' | 'default_visibility' | 'default_rest_seconds' | 'gps_privacy_enabled' | 'gps_privacy_radius_m'>>) => void;
  toggleUnitSystem: () => void;

  // Actions — Social Graph
  toggleFollow: (targetUserId: string) => void;
  toggleKudos: (workoutId: string) => void;
  addComment: (workoutId: string, body: string, parentCommentId?: string | null) => void;
  deleteWorkout: (workoutId: string) => void;

  // Actions — Clubs, Challenges & Notifications
  toggleJoinClub: (clubId: string) => void;
  toggleJoinChallenge: (challengeId: string) => void;
  createClub: (input: {
    name: string;
    description: string;
    primary_sport: WorkoutType;
    location: string;
    is_private?: boolean;
  }) => Club;
  createChallenge: (input: {
    title: string;
    description: string;
    metric: Challenge['metric'];
    target_value: number;
    badge_color?: string;
    ends_at: string;
  }) => Challenge;
  markNotificationsRead: () => void;
  toggleRsvpEvent: (eventId: string) => void;
  createEvent: (input: {
    title: string;
    sport: WorkoutType;
    description: string;
    venue: string;
    city: string;
    starts_at: string;
    max_spots: number;
    lat?: number;
    lng?: number;
    club_id?: string | null;
  }) => LocalEvent;
  resetDemoData: () => void;

  // Actions — Exercises & Routines
  addCustomExercise: (input: {
    name: string;
    primary_muscle: MuscleGroup;
    secondary_muscles: MuscleGroup[];
    equipment: EquipmentType;
    instructions?: string;
    is_compound: boolean;
  }) => Exercise;
  saveRoutine: (routine: Omit<Routine, 'id' | 'user_id' | 'created_at' | 'times_performed'>) => Routine;
  deleteRoutine: (routineId: string) => void;

  // Actions — Body Metrics & Progress Photos (Strictly Private)
  addBodyMetric: (bodyWeightKg: number, bodyFatPct: number | null, notes?: string) => void;
  addProgressPhoto: (input: { pose_label: string; preview_url: string; body_weight_kg: number | null; notes?: string }) => void;
  deleteProgressPhoto: (id: string) => void;

  // Actions — Active Workout Logger (Offline-first)
  startEmptyWorkout: (title?: string) => void;
  startWorkoutFromRoutine: (routineId: string) => void;
  discardActiveWorkout: () => void;
  updateActiveWorkoutMeta: (patch: Partial<Pick<ActiveWorkoutDraft, 'title' | 'visibility'>>) => void;
  addExerciseToActiveWorkout: (exerciseId: string) => void;
  removeExerciseFromActiveWorkout: (workoutExerciseId: string) => void;
  addSetToActiveExercise: (workoutExerciseId: string) => void;
  removeSetFromActiveExercise: (workoutExerciseId: string, setId: string) => void;
  updateActiveSet: (
    workoutExerciseId: string,
    setId: string,
    patch: Partial<Pick<WorkoutSet, 'weight_kg' | 'reps' | 'rpe' | 'rir' | 'set_type' | 'is_completed'>>
  ) => { triggeredPR: boolean };
  finishActiveWorkout: (caption: string, titleOverride?: string, visibilityOverride?: WorkoutVisibility) => Workout | null;

  // Actions — Cardio & GPS Workout Saving (Phase 2)
  saveCardioWorkout: (input: {
    sport: Extract<WorkoutType, 'run' | 'cycle' | 'walk'>;
    title: string;
    caption: string;
    visibility: WorkoutVisibility;
    startedAt: string;
    durationSeconds: number;
    distanceMeters: number;
    elevationGainM: number;
    avgPaceSecPerKm: number | null;
    trackPoints: GpsTrackPoint[];
    splits: CardioSplit[];
    polylineEncoded: string;
    privacyApplied: boolean;
  }) => Workout;

  // Actions — Rest Timer
  startRestTimer: (seconds?: number) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  stopRestTimer: () => void;
  tickRestTimer: () => void;

  // Actions — Sync queue
  flushPendingSyncQueue: () => Promise<void>;

  // Helpers
  getCurrentProfile: () => Profile;
  getPreviousPerformance: (exerciseId: string, setIndex: number) => PreviousSetPerformance | null;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      isOnline: true,
      demoMode: true,
      weeklyGoal: 4,
      hasCompletedOnboarding: false,

      authChecked: false,
      demoPreviewAllowed: false,
      authUser: null,
      currentUserId: CURRENT_USER_ID,
      profiles: SEED_PROFILES,
      follows: SEED_FOLLOWS,

      exercises: SEED_EXERCISES,
      routines: SEED_ROUTINES,
      workouts: SEED_WORKOUTS,
      likedWorkoutIds: SEED_KUDOS_USER_LIKED,
      comments: SEED_COMMENTS,
      personalRecords: SEED_PERSONAL_RECORDS,
      clubs: SEED_CLUBS,
      clubMembers: SEED_CLUB_MEMBERS,
      events: SEED_EVENTS,
      challenges: SEED_CHALLENGES,
      leaderboard: SEED_LEADERBOARD,
      notifications: SEED_NOTIFICATIONS,
      bodyMetrics: SEED_BODY_METRICS,
      progressPhotos: [],

      activeWorkout: null,
      pendingSyncIds: [],
      selectedAthleteId: null,
      toastMessage: null,
      restTimer: {
        isRunning: false,
        totalSeconds: 120,
        remainingSeconds: 120,
        endTimeMs: null,
      },

      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setOnline: (online) => set({ isOnline: online }),

      setAuthenticatedUser: (user) =>
        set((s) => {
          const fallbackUsername = (
            user.username ||
            user.email?.split('@')[0] ||
            'athlete'
          )
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '_')
            .slice(0, 24);
          const existing = s.profiles.find((p) => p.id === user.id);
          const nextProfile: Profile = existing
            ? {
                ...existing,
                display_name: user.display_name || existing.display_name,
                avatar_url: user.avatar_url ?? existing.avatar_url,
                bio: user.bio ?? existing.bio,
                location: user.location !== undefined ? user.location : existing.location,
                primary_focus: user.primary_focus ?? existing.primary_focus,
                preferred_unit: user.preferred_unit ?? existing.preferred_unit,
                default_visibility: user.default_visibility ?? existing.default_visibility,
                default_rest_seconds: user.default_rest_seconds ?? existing.default_rest_seconds,
                gps_privacy_enabled: user.gps_privacy_enabled ?? existing.gps_privacy_enabled,
                gps_privacy_radius_m: user.gps_privacy_radius_m ?? existing.gps_privacy_radius_m,
              }
            : {
                id: user.id,
                username: fallbackUsername.length >= 3 ? fallbackUsername : `${fallbackUsername}_ms`,
                display_name: user.display_name || 'VYRO Athlete',
                avatar_url: user.avatar_url,
                bio: user.bio ?? '',
                location: user.location ?? null,
                primary_focus: user.primary_focus ?? 'Strength',
                preferred_unit: user.preferred_unit ?? 'metric',
                default_visibility: user.default_visibility ?? 'public',
                default_rest_seconds: user.default_rest_seconds ?? 120,
                gps_privacy_enabled: user.gps_privacy_enabled ?? true,
                gps_privacy_radius_m: user.gps_privacy_radius_m ?? 250,
                total_workouts: 0,
                total_volume_kg: 0,
                total_distance_m: 0,
                current_weekly_streak: 0,
                longest_weekly_streak: 0,
                created_at: new Date().toISOString(),
              };

          return {
            demoMode: false,
            authChecked: true,
            demoPreviewAllowed: false,
            authUser: {
              id: user.id,
              email: user.email,
              display_name: nextProfile.display_name,
              avatar_url: nextProfile.avatar_url,
            },
            currentUserId: user.id,
            profiles: existing
              ? s.profiles.map((p) => (p.id === user.id ? nextProfile : p))
              : [nextProfile, ...s.profiles],
            follows: s.follows[user.id]
              ? s.follows
              : { ...s.follows, [user.id]: [] },
          };
        }),

      clearAuthenticatedUser: () =>
        set({
          demoMode: true,
          authUser: null,
          currentUserId: CURRENT_USER_ID,
          authChecked: true,
        }),

      setAuthChecked: (checked) => set({ authChecked: checked }),
      setDemoPreviewAllowed: (allowed) => set({ demoPreviewAllowed: allowed }),
      setWeeklyGoal: (goal) => set({ weeklyGoal: Math.min(7, Math.max(1, goal)) }),
      completeOnboarding: () => set({ hasCompletedOnboarding: true }),
      mergeRemoteProfiles: (remoteProfiles) =>
        set((s) => {
          if (remoteProfiles.length === 0) return s;
          const byId = new Map<string, Profile>();
          for (const p of s.profiles) byId.set(p.id, p);
          for (const rp of remoteProfiles) byId.set(rp.id, rp);
          return { profiles: Array.from(byId.values()) };
        }),
      mergeRemoteWorkouts: (remoteWorkouts) =>
        set((s) => {
          if (remoteWorkouts.length === 0) return s;
          const byClient = new Map<string, Workout>();
          for (const w of s.workouts) byClient.set(w.client_id, w);
          for (const rw of remoteWorkouts) byClient.set(rw.client_id, rw);
          const merged = Array.from(byClient.values()).sort(
            (a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
          );
          return { workouts: merged };
        }),
      setUserFollows: (userId, followingIds) =>
        set((s) => {
          const existing = s.follows[userId] ?? [];
          const merged = Array.from(new Set([...existing, ...followingIds]));
          return { follows: { ...s.follows, [userId]: merged } };
        }),
      openPublicProfile: (userId) => set({ selectedAthleteId: userId }),
      closePublicProfile: () => set({ selectedAthleteId: null }),
      showToast: (message) => set({ toastMessage: message }),
      clearToast: () => set({ toastMessage: null }),

      updateProfile: (patch) => {
        const { authUser, currentUserId } = get();
        set((s) => ({
          profiles: s.profiles.map((p) =>
            p.id === s.currentUserId ? { ...p, ...patch } : p
          ),
        }));
        if (authUser && authUser.id === currentUserId) {
          void updateProfileRemote(authUser.id, patch);
        }
      },

      toggleUnitSystem: () => {
        const current = get().getCurrentProfile();
        const next: UnitSystem = current.preferred_unit === 'metric' ? 'imperial' : 'metric';
        get().updateProfile({ preferred_unit: next });
      },

      toggleFollow: (targetUserId) => {
        const { currentUserId, follows } = get();
        if (targetUserId === currentUserId) return;

        const currentList = follows[currentUserId] ?? [];
        const isCurrentlyFollowing = currentList.includes(targetUserId);
        const nextList = isCurrentlyFollowing
          ? currentList.filter((id) => id !== targetUserId)
          : [...currentList, targetUserId];

        // Optimistic update
        const targetProfile = get().profiles.find((p) => p.id === targetUserId);
        set({
          follows: {
            ...follows,
            [currentUserId]: nextList,
          },
          toastMessage: isCurrentlyFollowing
            ? `Unfollowed ${targetProfile?.display_name.split(' ')[0] ?? 'athlete'}`
            : `Following ${targetProfile?.display_name.split(' ')[0] ?? 'athlete'}`,
        });

        // Fire remote sync (rollback on failure when Supabase configured)
        void toggleFollowRemote(currentUserId, targetUserId, !isCurrentlyFollowing).then((res) => {
          if (!res.ok) {
            set({
              follows: {
                ...get().follows,
                [currentUserId]: currentList,
              },
            });
          }
        });
      },

      toggleKudos: (workoutId) => {
        const { currentUserId, likedWorkoutIds, workouts } = get();
        const wasLiked = likedWorkoutIds.includes(workoutId);
        const nextLiked = wasLiked
          ? likedWorkoutIds.filter((id) => id !== workoutId)
          : [...likedWorkoutIds, workoutId];

        // Optimistic UI update (<16ms)
        set({
          likedWorkoutIds: nextLiked,
          workouts: workouts.map((w) =>
            w.id === workoutId
              ? { ...w, kudos_count: Math.max(0, w.kudos_count + (wasLiked ? -1 : 1)) }
              : w
          ),
        });

        void toggleKudosRemote(workoutId, currentUserId, !wasLiked).then((res) => {
          if (!res.ok) {
            set({
              likedWorkoutIds,
              workouts: get().workouts.map((w) =>
                w.id === workoutId
                  ? { ...w, kudos_count: Math.max(0, w.kudos_count + (wasLiked ? 1 : -1)) }
                  : w
              ),
            });
          }
        });
      },

      addComment: (workoutId, body, parentCommentId = null) => {
        const trimmed = body.trim();
        if (!trimmed) return;
        const { currentUserId, comments, workouts } = get();

        const newComment: Comment = {
          id: generateId('cm'),
          workout_id: workoutId,
          user_id: currentUserId,
          parent_comment_id: parentCommentId,
          body: trimmed,
          created_at: new Date().toISOString(),
        };

        set({
          comments: [...comments, newComment],
          workouts: workouts.map((w) =>
            w.id === workoutId ? { ...w, comments_count: w.comments_count + 1 } : w
          ),
        });

        void postCommentRemote({
          id: newComment.id,
          workout_id: newComment.workout_id,
          user_id: newComment.user_id,
          parent_comment_id: newComment.parent_comment_id,
          body: newComment.body,
        });
      },

      deleteWorkout: (workoutId) => {
        const { workouts, currentUserId, authUser } = get();
        const target = workouts.find((w) => w.id === workoutId && w.user_id === currentUserId);
        if (!target) return;

        set((s) => ({
          workouts: s.workouts.filter((w) => w.id !== workoutId),
          comments: s.comments.filter((c) => c.workout_id !== workoutId),
          likedWorkoutIds: s.likedWorkoutIds.filter((id) => id !== workoutId),
          pendingSyncIds: s.pendingSyncIds.filter((id) => id !== workoutId),
          profiles: s.profiles.map((p) =>
            p.id === currentUserId
              ? {
                  ...p,
                  total_workouts: Math.max(0, p.total_workouts - 1),
                  total_volume_kg: Math.max(0, p.total_volume_kg - target.total_volume_kg),
                  total_distance_m: Math.max(0, p.total_distance_m - target.distance_meters),
                }
              : p
          ),
        }));

        if (authUser && authUser.id === currentUserId) {
          void deleteWorkoutRemote(target.client_id);
        }
      },

      toggleJoinClub: (clubId) =>
        set((s) => {
          const members = s.clubMembers[clubId] ?? [];
          const isMember = s.clubs.find((c) => c.id === clubId)?.is_joined ?? false;
          const nextMembers = isMember
            ? members.filter((id) => id !== s.currentUserId)
            : members.includes(s.currentUserId)
            ? members
            : [...members, s.currentUserId];
          return {
            clubs: s.clubs.map((c) =>
              c.id === clubId
                ? {
                    ...c,
                    is_joined: !c.is_joined,
                    member_count: Math.max(0, c.member_count + (c.is_joined ? -1 : 1)),
                  }
                : c
            ),
            clubMembers: {
              ...s.clubMembers,
              [clubId]: nextMembers,
            },
          };
        }),

      toggleJoinChallenge: (challengeId) =>
        set((s) => ({
          challenges: s.challenges.map((c) =>
            c.id === challengeId
              ? {
                  ...c,
                  is_joined: !c.is_joined,
                  participants_count: Math.max(
                    0,
                    c.participants_count + (c.is_joined ? -1 : 1)
                  ),
                }
              : c
          ),
        })),

      createClub: (input) => {
        const slug = input.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        const newClub: Club = {
          id: generateId('clb'),
          name: input.name.trim(),
          slug: `${slug || 'club'}-${Date.now().toString(36).slice(-4)}`,
          description: input.description.trim(),
          primary_sport: input.primary_sport,
          location: input.location.trim() || 'Global',
          is_private: input.is_private ?? false,
          member_count: 1,
          is_joined: true,
        };
        set((s) => ({
          clubs: [newClub, ...s.clubs],
          clubMembers: { ...s.clubMembers, [newClub.id]: [s.currentUserId] },
        }));
        void createClubRemote(newClub, get().currentUserId);
        return newClub;
      },

      createChallenge: (input) => {
        const newCh: Challenge = {
          id: generateId('ch'),
          title: input.title.trim(),
          description: input.description.trim(),
          badge_color: input.badge_color ?? '#B9F36B',
          metric: input.metric,
          target_value: input.target_value,
          current_value: 0,
          ends_at: input.ends_at,
          participants_count: 1,
          is_joined: true,
          completed_at: null,
        };
        const entry: ChallengeLeaderboardEntry = {
          challenge_id: newCh.id,
          user_id: get().currentUserId,
          value: 0,
          completed_at: null,
        };
        set((s) => ({
          challenges: [newCh, ...s.challenges],
          leaderboard: [...s.leaderboard, entry],
        }));
        void createChallengeRemote(newCh, get().currentUserId);
        return newCh;
      },

      markNotificationsRead: () =>
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, is_read: true })),
        })),

      toggleRsvpEvent: (eventId) =>
        set((s) => ({
          events: s.events.map((ev) => {
            if (ev.id !== eventId) return ev;
            const going = !ev.is_rsvped;
            const attendees = going
              ? ev.attendee_ids.includes(s.currentUserId)
                ? ev.attendee_ids
                : [...ev.attendee_ids, s.currentUserId]
              : ev.attendee_ids.filter((id) => id !== s.currentUserId);
            return { ...ev, is_rsvped: going, attendee_ids: attendees };
          }),
        })),

      createEvent: (input) => {
        const newEvent: LocalEvent = {
          id: generateId('evt'),
          title: input.title.trim(),
          sport: input.sport,
          description: input.description.trim(),
          venue: input.venue.trim(),
          city: input.city.trim(),
          starts_at: input.starts_at,
          lat: input.lat ?? 30.2672,
          lng: input.lng ?? -97.7431,
          host_user_id: get().currentUserId,
          club_id: input.club_id ?? null,
          max_spots: Math.max(2, input.max_spots || 20),
          attendee_ids: [get().currentUserId],
          is_rsvped: true,
        };
        set((s) => ({ events: [newEvent, ...s.events] }));
        return newEvent;
      },

      resetDemoData: () =>
        set((s) => ({
          profiles: s.authUser ? s.profiles : SEED_PROFILES,
          follows: SEED_FOLLOWS,
          exercises: SEED_EXERCISES,
          routines: SEED_ROUTINES,
          workouts: SEED_WORKOUTS,
          likedWorkoutIds: SEED_KUDOS_USER_LIKED,
          comments: SEED_COMMENTS,
          personalRecords: SEED_PERSONAL_RECORDS,
          clubs: SEED_CLUBS,
          clubMembers: SEED_CLUB_MEMBERS,
          events: SEED_EVENTS,
          challenges: SEED_CHALLENGES,
          leaderboard: SEED_LEADERBOARD,
          notifications: SEED_NOTIFICATIONS,
          bodyMetrics: SEED_BODY_METRICS,
          progressPhotos: [],
          activeWorkout: null,
          pendingSyncIds: [],
        })),

      addCustomExercise: (input) => {
        const newExercise: Exercise = {
          id: generateId('ex_custom'),
          slug: null,
          name: input.name.trim(),
          primary_muscle: input.primary_muscle,
          secondary_muscles: input.secondary_muscles,
          equipment: input.equipment,
          movement_pattern: input.is_compound ? 'compound' : 'isolation',
          instructions: input.instructions?.trim() || null,
          is_compound: input.is_compound,
          is_custom: true,
          created_by: get().currentUserId,
        };

        set((s) => ({ exercises: [newExercise, ...s.exercises] }));
        void createCustomExerciseRemote(newExercise);
        return newExercise;
      },

      saveRoutine: (input) => {
        const newRoutine: Routine = {
          ...input,
          id: generateId('rt'),
          user_id: get().currentUserId,
          times_performed: 0,
          created_at: new Date().toISOString(),
        };
        set((s) => ({ routines: [newRoutine, ...s.routines] }));
        return newRoutine;
      },

      deleteRoutine: (routineId) =>
        set((s) => ({ routines: s.routines.filter((r) => r.id !== routineId) })),

      addBodyMetric: (bodyWeightKg, bodyFatPct, notes) =>
        set((s) => ({
          bodyMetrics: [
            ...s.bodyMetrics,
            {
              id: generateId('bm'),
              recorded_at: new Date().toISOString(),
              body_weight_kg: bodyWeightKg,
              body_fat_pct: bodyFatPct,
              notes: notes?.trim() || undefined,
            },
          ],
        })),

      addProgressPhoto: (input) =>
        set((s) => ({
          progressPhotos: [
            {
              id: generateId('pp'),
              taken_at: new Date().toISOString(),
              pose_label: input.pose_label,
              preview_url: input.preview_url,
              body_weight_kg: input.body_weight_kg,
              notes: input.notes?.trim() || undefined,
            },
            ...s.progressPhotos,
          ],
        })),

      deleteProgressPhoto: (id) =>
        set((s) => ({
          progressPhotos: s.progressPhotos.filter((p) => p.id !== id),
        })),

      startEmptyWorkout: (title = 'Afternoon Strength Session') => {
        const profile = get().getCurrentProfile();
        set({
          activeWorkout: {
            id: generateId('wk'),
            client_id: generateId('cl'),
            routine_id: null,
            title,
            started_at: new Date().toISOString(),
            visibility: profile.default_visibility,
            exercises: [],
          },
        });
      },

      startWorkoutFromRoutine: (routineId) => {
        const routine = get().routines.find((r) => r.id === routineId);
        if (!routine) {
          get().startEmptyWorkout();
          return;
        }
        const profile = get().getCurrentProfile();

        const exercises: WorkoutExercise[] = routine.exercises.map((re, idx) => {
          const weId = generateId('we');
          const sets: WorkoutSet[] = Array.from({ length: re.target_sets }).map((_, setIdx) => {
            const prev = get().getPreviousPerformance(re.exercise_id, setIdx);
            const weight = prev?.weight_kg ?? 0;
            const reps = prev?.reps ?? re.target_reps_min;
            return {
              id: generateId('set'),
              workout_exercise_id: weId,
              exercise_id: re.exercise_id,
              set_number: setIdx + 1,
              set_type: 'working' as SetType,
              weight_kg: weight,
              reps,
              rpe: re.target_rpe ?? 8,
              rir: re.target_rpe ? Math.max(0, Math.round(10 - re.target_rpe)) : 2,
              is_completed: false,
              is_pr_weight: false,
              is_pr_1rm: false,
              is_pr_volume: false,
              estimated_1rm_kg: calculateEpley1RM(weight, reps),
              set_volume_kg: calculateSetVolume(weight, reps),
              completed_at: null,
            };
          });

          return {
            id: weId,
            exercise_id: re.exercise_id,
            order_index: idx,
            notes: re.notes,
            sets,
          };
        });

        set({
          activeWorkout: {
            id: generateId('wk'),
            client_id: generateId('cl'),
            routine_id: routine.id,
            title: routine.name,
            started_at: new Date().toISOString(),
            visibility: profile.default_visibility,
            exercises,
          },
        });
      },

      discardActiveWorkout: () => {
        get().stopRestTimer();
        set({ activeWorkout: null });
      },

      updateActiveWorkoutMeta: (patch) =>
        set((s) =>
          s.activeWorkout ? { activeWorkout: { ...s.activeWorkout, ...patch } } : s
        ),

      addExerciseToActiveWorkout: (exerciseId) =>
        set((s) => {
          if (!s.activeWorkout) return s;
          const weId = generateId('we');
          const prev = get().getPreviousPerformance(exerciseId, 0);
          const defaultWeight = prev?.weight_kg ?? 60;
          const defaultReps = prev?.reps ?? 8;

          const newEx: WorkoutExercise = {
            id: weId,
            exercise_id: exerciseId,
            order_index: s.activeWorkout.exercises.length,
            sets: [
              {
                id: generateId('set'),
                workout_exercise_id: weId,
                exercise_id: exerciseId,
                set_number: 1,
                set_type: 'working',
                weight_kg: defaultWeight,
                reps: defaultReps,
                rpe: 8,
                rir: 2,
                is_completed: false,
                is_pr_weight: false,
                is_pr_1rm: false,
                is_pr_volume: false,
                estimated_1rm_kg: calculateEpley1RM(defaultWeight, defaultReps),
                set_volume_kg: calculateSetVolume(defaultWeight, defaultReps),
                completed_at: null,
              },
            ],
          };

          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: [...s.activeWorkout.exercises, newEx],
            },
          };
        }),

      removeExerciseFromActiveWorkout: (workoutExerciseId) =>
        set((s) =>
          s.activeWorkout
            ? {
                activeWorkout: {
                  ...s.activeWorkout,
                  exercises: s.activeWorkout.exercises
                    .filter((ex) => ex.id !== workoutExerciseId)
                    .map((ex, idx) => ({ ...ex, order_index: idx })),
                },
              }
            : s
        ),

      addSetToActiveExercise: (workoutExerciseId) =>
        set((s) => {
          if (!s.activeWorkout) return s;
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.map((ex) => {
                if (ex.id !== workoutExerciseId) return ex;
                const last = ex.sets[ex.sets.length - 1];
                const nextNum = ex.sets.length + 1;
                const prev = get().getPreviousPerformance(ex.exercise_id, nextNum - 1);
                const weight = last?.weight_kg ?? prev?.weight_kg ?? 60;
                const reps = last?.reps ?? prev?.reps ?? 8;

                return {
                  ...ex,
                  sets: [
                    ...ex.sets,
                    {
                      id: generateId('set'),
                      workout_exercise_id: ex.id,
                      exercise_id: ex.exercise_id,
                      set_number: nextNum,
                      set_type: 'working',
                      weight_kg: weight,
                      reps,
                      rpe: last?.rpe ?? 8,
                      rir: last?.rir ?? 2,
                      is_completed: false,
                      is_pr_weight: false,
                      is_pr_1rm: false,
                      is_pr_volume: false,
                      estimated_1rm_kg: calculateEpley1RM(weight, reps),
                      set_volume_kg: calculateSetVolume(weight, reps),
                      completed_at: null,
                    },
                  ],
                };
              }),
            },
          };
        }),

      removeSetFromActiveExercise: (workoutExerciseId, setId) =>
        set((s) => {
          if (!s.activeWorkout) return s;
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.map((ex) => {
                if (ex.id !== workoutExerciseId) return ex;
                const remaining = ex.sets
                  .filter((st) => st.id !== setId)
                  .map((st, idx) => ({ ...st, set_number: idx + 1 }));
                return { ...ex, sets: remaining };
              }),
            },
          };
        }),

      updateActiveSet: (workoutExerciseId, setId, patch) => {
        let triggeredPR = false;
        const { personalRecords, currentUserId } = get();

        set((s) => {
          if (!s.activeWorkout) return s;

          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.map((ex) => {
                if (ex.id !== workoutExerciseId) return ex;
                const existingPR = personalRecords.find(
                  (pr) => pr.user_id === currentUserId && pr.exercise_id === ex.exercise_id
                );

                return {
                  ...ex,
                  sets: ex.sets.map((st) => {
                    if (st.id !== setId) return st;
                    const merged = { ...st, ...patch };
                    const e1rm = calculateEpley1RM(merged.weight_kg, merged.reps);
                    const vol = calculateSetVolume(merged.weight_kg, merged.reps);

                    let prFlags = {
                      is_pr_weight: false,
                      is_pr_1rm: false,
                      is_pr_volume: false,
                      hasAnyPR: false,
                    };

                    if (merged.is_completed) {
                      prFlags = detectSetPR(
                        merged.weight_kg,
                        merged.reps,
                        merged.set_type,
                        existingPR
                      );
                      if (!st.is_completed && prFlags.hasAnyPR) {
                        triggeredPR = true;
                      }
                    }

                    return {
                      ...merged,
                      rir:
                        merged.rpe !== null && patch.rpe !== undefined
                          ? Math.max(0, Math.round(10 - merged.rpe))
                          : merged.rir,
                      estimated_1rm_kg: e1rm,
                      set_volume_kg: vol,
                      is_pr_weight: prFlags.is_pr_weight,
                      is_pr_1rm: prFlags.is_pr_1rm,
                      is_pr_volume: prFlags.is_pr_volume,
                      completed_at: merged.is_completed
                        ? st.completed_at ?? new Date().toISOString()
                        : null,
                    };
                  }),
                };
              }),
            },
          };
        });

        // Auto-start configurable rest timer when marking a set completed
        if (patch.is_completed === true) {
          const defaultRest = get().getCurrentProfile().default_rest_seconds;
          get().startRestTimer(defaultRest);
        }

        return { triggeredPR };
      },

      finishActiveWorkout: (caption, titleOverride, visibilityOverride) => {
        const {
          activeWorkout,
          currentUserId,
          personalRecords,
          workouts,
          profiles,
          routines,
          challenges,
          isOnline,
        } = get();
        if (!activeWorkout) return null;

        const nowIso = new Date().toISOString();
        const durationSeconds = Math.max(
          60,
          Math.floor((Date.now() - new Date(activeWorkout.started_at).getTime()) / 1000)
        );

        // Keep only completed sets (or drop empty exercises)
        const cleanedExercises: WorkoutExercise[] = activeWorkout.exercises
          .map((ex) => ({
            ...ex,
            sets: ex.sets
              .filter((st) => st.is_completed)
              .map((st, idx) => ({ ...st, set_number: idx + 1 })),
          }))
          .filter((ex) => ex.sets.length > 0);

        const allSets = cleanedExercises.flatMap((ex) => ex.sets);
        const totals = summarizeWorkoutTotals(allSets);

        const finishedWorkout: Workout = {
          id: activeWorkout.id,
          client_id: activeWorkout.client_id,
          user_id: currentUserId,
          routine_id: activeWorkout.routine_id,
          workout_type: 'strength',
          title: titleOverride?.trim() || activeWorkout.title || 'Strength Session',
          caption: caption.trim(),
          visibility: visibilityOverride ?? activeWorkout.visibility,
          started_at: activeWorkout.started_at,
          ended_at: nowIso,
          duration_seconds: durationSeconds,
          total_volume_kg: totals.total_volume_kg,
          total_sets: totals.total_sets,
          total_reps: totals.total_reps,
          pr_count: totals.pr_count,
          distance_meters: 0,
          elevation_gain_m: 0,
          avg_pace_sec_per_km: null,
          photo_urls: [],
          kudos_count: 0,
          comments_count: 0,
          exercises: cleanedExercises,
          sync_status: isOnline ? 'synced' : 'pending',
        };

        // Update materialized PR showcase
        const nextPRs = [...personalRecords];
        for (const s of allSets) {
          if (s.set_type === 'warmup' || s.weight_kg <= 0 || s.reps <= 0) continue;
          const idx = nextPRs.findIndex(
            (pr) => pr.user_id === currentUserId && pr.exercise_id === s.exercise_id
          );
          if (idx === -1) {
            nextPRs.push({
              user_id: currentUserId,
              exercise_id: s.exercise_id,
              best_weight_kg: s.weight_kg,
              best_weight_reps: s.reps,
              best_e1rm_kg: s.estimated_1rm_kg,
              best_set_volume_kg: s.set_volume_kg,
              achieved_at: nowIso,
              source_workout_id: finishedWorkout.id,
            });
          } else {
            const cur = { ...nextPRs[idx] };
            let updated = false;
            if (s.weight_kg > cur.best_weight_kg) {
              cur.best_weight_kg = s.weight_kg;
              cur.best_weight_reps = s.reps;
              updated = true;
            }
            if (s.estimated_1rm_kg > cur.best_e1rm_kg) {
              cur.best_e1rm_kg = s.estimated_1rm_kg;
              updated = true;
            }
            if (s.set_volume_kg > cur.best_set_volume_kg) {
              cur.best_set_volume_kg = s.set_volume_kg;
              updated = true;
            }
            if (updated) {
              cur.achieved_at = nowIso;
              cur.source_workout_id = finishedWorkout.id;
              nextPRs[idx] = cur;
            }
          }
        }

        // Update profile summary counters
        const nextProfiles = profiles.map((p) =>
          p.id === currentUserId
            ? {
                ...p,
                total_workouts: p.total_workouts + 1,
                total_volume_kg: Math.round(p.total_volume_kg + totals.total_volume_kg),
              }
            : p
        );

        // Update routine performed counter
        const nextRoutines = activeWorkout.routine_id
          ? routines.map((r) =>
              r.id === activeWorkout.routine_id
                ? { ...r, times_performed: r.times_performed + 1 }
                : r
            )
          : routines;

        // Update joined challenge progress immediately
        const nextChallenges = challenges.map((ch) => {
          if (!ch.is_joined) return ch;
          let delta = 0;
          if (ch.metric === 'total_volume_kg') delta = totals.total_volume_kg;
          if (ch.metric === 'workout_count') delta = 1;
          if (ch.metric === 'total_sets') delta = totals.total_sets;
          const nextValue = Math.round((ch.current_value + delta) * 10) / 10;
          return {
            ...ch,
            current_value: nextValue,
            completed_at:
              ch.completed_at ?? (nextValue >= ch.target_value ? nowIso : null),
          };
        });

        get().stopRestTimer();

        set((s) => ({
          activeWorkout: null,
          workouts: [finishedWorkout, ...workouts],
          personalRecords: nextPRs,
          profiles: nextProfiles,
          routines: nextRoutines,
          challenges: nextChallenges,
          pendingSyncIds: isOnline
            ? s.pendingSyncIds
            : [...s.pendingSyncIds, finishedWorkout.id],
        }));

        if (isOnline) {
          void syncWorkoutToSupabase(finishedWorkout);
        }

        return finishedWorkout;
      },

      saveCardioWorkout: (input) => {
        const { currentUserId, workouts, profiles, challenges, isOnline } = get();
        const nowIso = new Date().toISOString();
        const cardioWorkout: Workout = {
          id: generateId('wk_gps'),
          client_id: generateId('cl_gps'),
          user_id: currentUserId,
          routine_id: null,
          workout_type: input.sport,
          title: input.title.trim() || `${input.sport[0].toUpperCase()}${input.sport.slice(1)} Session`,
          caption: input.caption.trim(),
          visibility: input.visibility,
          started_at: input.startedAt,
          ended_at: nowIso,
          duration_seconds: Math.max(1, input.durationSeconds),
          total_volume_kg: 0,
          total_sets: 0,
          total_reps: 0,
          pr_count: 0,
          distance_meters: input.distanceMeters,
          elevation_gain_m: input.elevationGainM,
          avg_pace_sec_per_km: input.avgPaceSecPerKm,
          route_polyline_encoded: input.polylineEncoded,
          gps_privacy_applied: input.privacyApplied,
          gps_track_points: input.trackPoints,
          splits: input.splits,
          photo_urls: [],
          kudos_count: 0,
          comments_count: 0,
          exercises: [],
          sync_status: isOnline ? 'synced' : 'pending',
        };

        const distanceKm = input.distanceMeters / 1000;

        const nextProfiles = profiles.map((p) =>
          p.id === currentUserId
            ? {
                ...p,
                total_workouts: p.total_workouts + 1,
                total_distance_m: Math.round(p.total_distance_m + input.distanceMeters),
              }
            : p
        );

        const nextChallenges = challenges.map((ch) => {
          if (!ch.is_joined) return ch;
          let delta = 0;
          if (ch.metric === 'distance_km') delta = distanceKm;
          if (ch.metric === 'workout_count') delta = 1;
          if (delta === 0) return ch;
          const nextValue = Math.round((ch.current_value + delta) * 100) / 100;
          return {
            ...ch,
            current_value: nextValue,
            completed_at:
              ch.completed_at ?? (nextValue >= ch.target_value ? nowIso : null),
          };
        });

        set((s) => ({
          workouts: [cardioWorkout, ...workouts],
          profiles: nextProfiles,
          challenges: nextChallenges,
          pendingSyncIds: isOnline
            ? s.pendingSyncIds
            : [...s.pendingSyncIds, cardioWorkout.id],
        }));

        if (isOnline) {
          void syncWorkoutToSupabase(cardioWorkout);
        }

        return cardioWorkout;
      },

      startRestTimer: (seconds) => {
        const dur = Math.max(15, seconds ?? get().getCurrentProfile().default_rest_seconds);
        set({
          restTimer: {
            isRunning: true,
            totalSeconds: dur,
            remainingSeconds: dur,
            endTimeMs: Date.now() + dur * 1000,
          },
        });
      },

      adjustRestTimer: (deltaSeconds) =>
        set((s) => {
          const nextRemaining = Math.max(0, s.restTimer.remainingSeconds + deltaSeconds);
          const nextTotal = Math.max(nextRemaining, s.restTimer.totalSeconds + (deltaSeconds > 0 ? deltaSeconds : 0));
          return {
            restTimer: {
              ...s.restTimer,
              totalSeconds: nextTotal,
              remainingSeconds: nextRemaining,
              isRunning: nextRemaining > 0,
              endTimeMs: nextRemaining > 0 ? Date.now() + nextRemaining * 1000 : null,
            },
          };
        }),

      stopRestTimer: () =>
        set((s) => ({
          restTimer: {
            ...s.restTimer,
            isRunning: false,
            remainingSeconds: 0,
            endTimeMs: null,
          },
        })),

      tickRestTimer: () => {
        const { restTimer } = get();
        if (!restTimer.isRunning || !restTimer.endTimeMs) return;
        const remaining = Math.max(0, Math.ceil((restTimer.endTimeMs - Date.now()) / 1000));
        if (remaining === 0) {
          set({
            restTimer: {
              ...restTimer,
              isRunning: false,
              remainingSeconds: 0,
              endTimeMs: null,
            },
          });
        } else if (remaining !== restTimer.remainingSeconds) {
          set({
            restTimer: {
              ...restTimer,
              remainingSeconds: remaining,
            },
          });
        }
      },

      flushPendingSyncQueue: async () => {
        const { pendingSyncIds, workouts } = get();
        if (pendingSyncIds.length === 0) return;

        const remaining: string[] = [];
        const syncedIds: string[] = [];

        for (const wId of pendingSyncIds) {
          const wk = workouts.find((w) => w.id === wId);
          if (!wk) continue;
          const res = await syncWorkoutToSupabase(wk);
          if (res.ok || res.error === 'demo_mode') {
            syncedIds.push(wId);
          } else {
            remaining.push(wId);
          }
        }

        set((s) => ({
          pendingSyncIds: remaining,
          workouts: s.workouts.map((w) =>
            syncedIds.includes(w.id) ? { ...w, sync_status: 'synced' } : w
          ),
        }));
      },

      getCurrentProfile: () => {
        const { profiles, currentUserId } = get();
        return profiles.find((p) => p.id === currentUserId) ?? profiles[0];
      },

      getPreviousPerformance: (exerciseId, setIndex) => {
        const { workouts, currentUserId } = get();
        for (const w of workouts) {
          if (w.user_id !== currentUserId) continue;
          const we = w.exercises.find((e) => e.exercise_id === exerciseId);
          if (!we) continue;
          const workingSets = we.sets.filter((s) => s.set_type !== 'warmup' && s.is_completed);
          const match = workingSets[setIndex] ?? workingSets[workingSets.length - 1];
          if (match) {
            return {
              weight_kg: match.weight_kg,
              reps: match.reps,
              rpe: match.rpe,
              date: w.started_at,
            };
          }
        }
        return null;
      },
    }),
    {
      name: 'vyro-storage-v5',
      storage: createJSONStorage(() =>
        typeof window !== 'undefined'
          ? window.localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            }
      ),
      partialize: (state) => ({
        theme: state.theme,
        weeklyGoal: state.weeklyGoal,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        profiles: state.profiles,
        follows: state.follows,
        exercises: state.exercises,
        routines: state.routines,
        workouts: state.workouts,
        likedWorkoutIds: state.likedWorkoutIds,
        comments: state.comments,
        personalRecords: state.personalRecords,
        clubs: state.clubs,
        clubMembers: state.clubMembers,
        events: state.events,
        challenges: state.challenges,
        leaderboard: state.leaderboard,
        notifications: state.notifications,
        bodyMetrics: state.bodyMetrics,
        progressPhotos: state.progressPhotos,
        activeWorkout: state.activeWorkout,
        pendingSyncIds: state.pendingSyncIds,
      }),
    }
  )
);
