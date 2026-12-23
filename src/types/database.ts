export type UnitSystem = 'metric' | 'imperial';
export type WorkoutVisibility = 'public' | 'followers' | 'private';
export type WorkoutType = 'strength' | 'run' | 'cycle' | 'walk' | 'hybrid';
export type SetType = 'warmup' | 'working' | 'drop' | 'failure';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'core'
  | 'full_body'
  | 'cardio';

export type EquipmentType =
  | 'barbell'
  | 'dumbbell'
  | 'machine'
  | 'cable'
  | 'bodyweight'
  | 'kettlebell'
  | 'ez_bar'
  | 'smith_machine'
  | 'band'
  | 'cardio_machine'
  | 'other';

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string;
  location: string | null;
  primary_focus: string;
  preferred_unit: UnitSystem;
  default_visibility: WorkoutVisibility;
  default_rest_seconds: number;
  gps_privacy_enabled: boolean;
  gps_privacy_radius_m: number;
  total_workouts: number;
  total_volume_kg: number;
  total_distance_m: number;
  current_weekly_streak: number;
  longest_weekly_streak: number;
  created_at: string;
}

export interface Exercise {
  id: string;
  slug: string | null;
  name: string;
  primary_muscle: MuscleGroup;
  secondary_muscles: MuscleGroup[];
  equipment: EquipmentType;
  movement_pattern: string | null;
  instructions: string | null;
  is_compound: boolean;
  is_custom: boolean;
  created_by: string | null;
}

export interface RoutineExercise {
  id: string;
  exercise_id: string;
  order_index: number;
  target_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  target_rpe: number | null;
  rest_seconds: number;
  notes?: string;
}

export interface Routine {
  id: string;
  user_id: string;
  name: string;
  description: string;
  split_label: string;
  estimated_minutes: number;
  visibility: WorkoutVisibility;
  times_performed: number;
  exercises: RoutineExercise[];
  created_at: string;
}

export interface WorkoutSet {
  id: string;
  workout_exercise_id: string;
  exercise_id: string;
  set_number: number;
  set_type: SetType;
  weight_kg: number;
  reps: number;
  rpe: number | null;
  rir: number | null;
  is_completed: boolean;
  is_pr_weight: boolean;
  is_pr_1rm: boolean;
  is_pr_volume: boolean;
  estimated_1rm_kg: number;
  set_volume_kg: number;
  completed_at: string | null;
}

export interface WorkoutExercise {
  id: string;
  exercise_id: string;
  order_index: number;
  notes?: string;
  sets: WorkoutSet[];
}

export interface GpsTrackPoint {
  seq: number;
  recorded_at: string;
  lat: number;
  lng: number;
  altitude_m: number | null;
  speed_mps: number | null;
  heart_rate_bpm?: number | null;
  is_privacy_masked: boolean;
}

export interface CardioSplit {
  split_number: number;
  distance_m: number;
  duration_seconds: number;
  pace_sec_per_km: number;
  elevation_delta_m: number;
}

export interface Workout {
  id: string;
  client_id: string;
  user_id: string;
  routine_id: string | null;
  club_id?: string | null;
  workout_type: WorkoutType;
  title: string;
  caption: string;
  visibility: WorkoutVisibility;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number;
  total_volume_kg: number;
  total_sets: number;
  total_reps: number;
  pr_count: number;
  distance_meters: number;
  elevation_gain_m: number;
  avg_pace_sec_per_km: number | null;
  route_polyline_encoded?: string | null;
  gps_privacy_applied?: boolean;
  gps_track_points?: GpsTrackPoint[];
  splits?: CardioSplit[];
  photo_urls: string[];
  kudos_count: number;
  comments_count: number;
  exercises: WorkoutExercise[];
  sync_status?: 'synced' | 'pending' | 'local';
}

export interface PersonalRecord {
  user_id: string;
  exercise_id: string;
  best_weight_kg: number;
  best_weight_reps: number;
  best_e1rm_kg: number;
  best_set_volume_kg: number;
  achieved_at: string;
  source_workout_id: string | null;
}

export interface Comment {
  id: string;
  workout_id: string;
  user_id: string;
  parent_comment_id: string | null;
  body: string;
  created_at: string;
}

export interface Club {
  id: string;
  name: string;
  slug: string;
  description: string;
  primary_sport: WorkoutType;
  location: string;
  is_private?: boolean;
  member_count: number;
  is_joined: boolean;
}

export interface Challenge {
  id: string;
  club_id?: string | null;
  title: string;
  description: string;
  badge_color: string;
  metric: 'total_volume_kg' | 'workout_count' | 'distance_km' | 'total_sets';
  target_value: number;
  current_value: number;
  ends_at: string;
  participants_count: number;
  is_joined: boolean;
  completed_at: string | null;
}

export interface ChallengeLeaderboardEntry {
  challenge_id: string;
  user_id: string;
  value: number;
  completed_at: string | null;
}

export interface AppNotification {
  id: string;
  type: 'kudos' | 'comment' | 'reply' | 'follow' | 'trophy' | 'club_invite';
  title: string;
  body: string;
  target_url: string;
  is_read: boolean;
  created_at: string;
}

export interface PreviousSetPerformance {
  weight_kg: number;
  reps: number;
  rpe: number | null;
  date: string;
}

export interface BodyMetricEntry {
  id: string;
  recorded_at: string;
  body_weight_kg: number;
  body_fat_pct: number | null;
  notes?: string;
}

export interface ProgressPhotoEntry {
  id: string;
  taken_at: string;
  pose_label: string;
  preview_url: string;
  body_weight_kg: number | null;
  notes?: string;
}

export interface LocalEvent {
  id: string;
  title: string;
  sport: WorkoutType;
  description: string;
  venue: string;
  city: string;
  starts_at: string;
  lat: number;
  lng: number;
  host_user_id: string;
  club_id?: string | null;
  max_spots: number;
  attendee_ids: string[];
  is_rsvped: boolean;
}
