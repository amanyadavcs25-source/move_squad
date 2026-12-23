-- =============================================================================
-- MOVE SQUAD — Seed Data (Global Strength Exercise Catalog & Sample Challenges)
-- =============================================================================

INSERT INTO public.exercises (slug, name, primary_muscle, secondary_muscles, equipment, movement_pattern, is_compound, instructions)
VALUES
  -- Chest
  ('barbell-bench-press', 'Barbell Bench Press', 'chest', ARRAY['triceps','shoulders']::public.muscle_group[], 'barbell', 'push', true, 'Retract scapulae, maintain arch, lower controlled to mid-chest, drive up and slightly back.'),
  ('incline-dumbbell-press', 'Incline Dumbbell Press', 'chest', ARRAY['shoulders','triceps']::public.muscle_group[], 'dumbbell', 'push', true, 'Set bench to 30°. Lower dumbbells to upper chest with slight elbow tuck.'),
  ('weighted-dip', 'Weighted Dip', 'chest', ARRAY['triceps','shoulders']::public.muscle_group[], 'bodyweight', 'push', true, 'Lean torso forward slightly to emphasize lower chest. Descend to 90° elbow bend.'),
  ('cable-chest-fly', 'Cable Chest Fly', 'chest', ARRAY['shoulders']::public.muscle_group[], 'cable', 'isolation', false, 'Keep slight elbow bend, sweep arms together in an arc with peak squeeze.'),
  ('machine-chest-press', 'Converging Machine Chest Press', 'chest', ARRAY['triceps','shoulders']::public.muscle_group[], 'machine', 'push', true, 'Press smoothly until near lockout while keeping upper back glued to pad.'),

  -- Back
  ('conventional-deadlift', 'Conventional Deadlift', 'back', ARRAY['hamstrings','glutes','forearms']::public.muscle_group[], 'barbell', 'hinge', true, 'Wedge hips, pull slack out of the bar, brace hard, push the floor away.'),
  ('barbell-bent-over-row', 'Barbell Bent-Over Row', 'back', ARRAY['biceps','forearms','hamstrings']::public.muscle_group[], 'barbell', 'pull', true, 'Hinge to ~45°, keep spine neutral, pull bar toward lower ribs/navel.'),
  ('weighted-pull-up', 'Weighted Pull-Up', 'back', ARRAY['biceps','forearms']::public.muscle_group[], 'bodyweight', 'pull', true, 'Start from dead hang, depress scapulae, drive elbows down until chin clears bar.'),
  ('lat-pulldown', 'Lat Pulldown', 'back', ARRAY['biceps']::public.muscle_group[], 'cable', 'pull', true, 'Lean back ~15°, pull bar to upper chest leading with elbows.'),
  ('seated-cable-row', 'Seated Cable Row', 'back', ARRAY['biceps','forearms']::public.muscle_group[], 'cable', 'pull', true, 'Drive elbows back past torso, pause at contraction, control eccentric stretch.'),
  ('single-arm-db-row', 'Single-Arm Dumbbell Row', 'back', ARRAY['biceps','forearms']::public.muscle_group[], 'dumbbell', 'pull', true, 'Brace free hand on bench, pull dumbbell toward hip in a sweeping arc.'),

  -- Shoulders
  ('overhead-press', 'Standing Overhead Press', 'shoulders', ARRAY['triceps','core']::public.muscle_group[], 'barbell', 'push', true, 'Brace glutes and abs, press bar vertically overhead, tuck head through at lockout.'),
  ('seated-db-shoulder-press', 'Seated Dumbbell Shoulder Press', 'shoulders', ARRAY['triceps']::public.muscle_group[], 'dumbbell', 'push', true, 'Press dumbbells overhead without clanking, lower to ear level.'),
  ('lateral-raise', 'Dumbbell Lateral Raise', 'shoulders', ARRAY[]::public.muscle_group[], 'dumbbell', 'isolation', false, 'Lead with elbows slightly forward in the scapular plane, stop at shoulder height.'),
  ('cable-face-pull', 'Cable Face Pull', 'shoulders', ARRAY['back']::public.muscle_group[], 'cable', 'pull', false, 'Pull rope toward forehead while externally rotating shoulders at finish.'),
  ('rear-delt-pec-deck', 'Reverse Pec Deck', 'shoulders', ARRAY['back']::public.muscle_group[], 'machine', 'isolation', false, 'Sweep arms wide with soft elbows focusing purely on rear delts.'),

  -- Legs: Quads, Hamstrings, Glutes, Calves
  ('barbell-back-squat', 'Barbell Back Squat', 'quads', ARRAY['glutes','hamstrings','core']::public.muscle_group[], 'barbell', 'squat', true, 'Big breath into belt, sit between hips below parallel, drive knees out on ascent.'),
  ('front-squat', 'Barbell Front Squat', 'quads', ARRAY['glutes','core']::public.muscle_group[], 'barbell', 'squat', true, 'Elbows high, stay upright throughout descent and drive straight up.'),
  ('leg-press', '45° Leg Press', 'quads', ARRAY['glutes','hamstrings']::public.muscle_group[], 'machine', 'squat', true, 'Control descent until hips just start to tuck, press through mid-foot.'),
  ('bulgarian-split-squat', 'Bulgarian Split Squat', 'quads', ARRAY['glutes','hamstrings']::public.muscle_group[], 'dumbbell', 'squat', true, 'Slight torso lean, lower back knee toward floor, drive through front heel.'),
  ('leg-extension', 'Leg Extension', 'quads', ARRAY[]::public.muscle_group[], 'machine', 'isolation', false, 'Pause 1 second at full knee extension with controlled 2–3s eccentric.'),
  ('romanian-deadlift', 'Romanian Deadlift (RDL)', 'hamstrings', ARRAY['glutes','back','forearms']::public.muscle_group[], 'barbell', 'hinge', true, 'Soft knees, push hips straight back keeping bar tight to thighs until deep stretch.'),
  ('lying-leg-curl', 'Lying Leg Curl', 'hamstrings', ARRAY[]::public.muscle_group[], 'machine', 'isolation', false, 'Keep hips pinned to pad, curl fully and control the lowering phase.'),
  ('barbell-hip-thrust', 'Barbell Hip Thrust', 'glutes', ARRAY['hamstrings']::public.muscle_group[], 'barbell', 'hinge', true, 'Chin tucked, ribs down, drive hips to full extension with posterior pelvic tilt.'),
  ('standing-calf-raise', 'Standing Calf Raise', 'calves', ARRAY[]::public.muscle_group[], 'machine', 'isolation', false, 'Pause 2s in full stretch at bottom, press hard through big toe to peak.'),

  -- Arms
  ('ez-bar-curl', 'EZ-Bar Curl', 'biceps', ARRAY['forearms']::public.muscle_group[], 'ez_bar', 'isolation', false, 'Keep elbows pinned at sides, curl smoothly without hip sway.'),
  ('incline-db-curl', 'Incline Dumbbell Curl', 'biceps', ARRAY[]::public.muscle_group[], 'dumbbell', 'isolation', false, 'Bench at 45° for long-head stretch. Supinate through full range.'),
  ('hammer-curl', 'Dumbbell Hammer Curl', 'biceps', ARRAY['forearms']::public.muscle_group[], 'dumbbell', 'isolation', false, 'Neutral grip targeting brachialis and brachioradialis.'),
  ('tricep-rope-pushdown', 'Tricep Rope Pushdown', 'triceps', ARRAY[]::public.muscle_group[], 'cable', 'isolation', false, 'Spread rope apart at bottom lockout while keeping upper arms fixed.'),
  ('overhead-cable-extension', 'Overhead Cable Tricep Extension', 'triceps', ARRAY[]::public.muscle_group[], 'cable', 'isolation', false, 'Deep long-head stretch behind head before extending arms fully.'),
  ('skull-crusher', 'EZ-Bar Skull Crusher', 'triceps', ARRAY[]::public.muscle_group[], 'ez_bar', 'isolation', false, 'Lower bar slightly behind forehead for continuous tension on triceps.'),

  -- Core & Conditioning
  ('cable-crunch', 'Kneeling Cable Crunch', 'core', ARRAY[]::public.muscle_group[], 'cable', 'isolation', false, 'Keep hips locked, flex spine downward bringing ribs toward pelvis.'),
  ('hanging-leg-raise', 'Hanging Leg Raise', 'core', ARRAY['forearms']::public.muscle_group[], 'bodyweight', 'isolation', false, 'Control swing, curl pelvis upward rather than just swinging legs.'),
  ('farmer-carry', 'Heavy Farmer''s Carry', 'forearms', ARRAY['core','shoulders','back']::public.muscle_group[], 'dumbbell', 'carry', true, 'Tall posture, tight grip, brisk short steps for time or distance.'),
  ('incline-treadmill-walk', 'Incline Treadmill Walk', 'cardio', ARRAY['calves','glutes']::public.muscle_group[], 'cardio_machine', 'cardio', true, 'Steady Zone 2 conditioning at 8–12% incline.')
ON CONFLICT (slug) DO NOTHING;

-- Sample Monthly Challenges (public, non-user-owned)
INSERT INTO public.challenges (title, description, badge_icon, badge_color, metric, target_value, starts_at, ends_at)
VALUES
  (
    '50-Ton December Iron',
    'Move 50,000 kg of cumulative working volume before the month wraps.',
    'flame',
    '#FF5C1A',
    'total_volume_kg',
    50000,
    date_trunc('month', NOW()),
    date_trunc('month', NOW()) + INTERVAL '1 month' - INTERVAL '1 second'
  ),
  (
    '20 Sessions Consistency Club',
    'Log 20 completed gym or conditioning sessions this month.',
    'trophy',
    '#F5B942',
    'workout_count',
    20,
    date_trunc('month', NOW()),
    date_trunc('month', NOW()) + INTERVAL '1 month' - INTERVAL '1 second'
  ),
  (
    '250 Working Sets Grind',
    'Complete 250 non-warmup sets across any strength split.',
    'award',
    '#38BDF8',
    'total_sets',
    250,
    date_trunc('month', NOW()),
    date_trunc('month', NOW()) + INTERVAL '1 month' - INTERVAL '1 second'
  );
