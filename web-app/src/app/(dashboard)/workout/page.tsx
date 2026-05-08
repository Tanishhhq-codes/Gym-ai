'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { getSplitLabel, getSplitCls, formatDate } from '@/lib/helpers';
import { logWorkoutSession } from '@/lib/supabase/db';

// Static workout templates based on split
const WORKOUT_TEMPLATES: Record<string, { split: string; exercises: any[]; motivation: string; warm_up: any; cool_down: any; estimated_duration_minutes: number }> = {
  push: {
    split: 'push',
    motivation: "Chest, shoulders, triceps — let's build that pressing power!",
    estimated_duration_minutes: 55,
    warm_up: { type: 'Treadmill Walk', duration_minutes: 5, notes: 'Keep a comfortable pace to raise your heart rate.' },
    cool_down: { type: 'Stretching', duration_minutes: 5, notes: 'Focus on chest and shoulder stretches.' },
    exercises: [
      { name: 'Flat Bench Press', muscle_group: 'Chest', sets: 4, reps_target: 8, weight_kg: 60, rpe_target: 8, form_cue: 'Retract scapula, arch slightly' },
      { name: 'Incline Dumbbell Press', muscle_group: 'Upper Chest', sets: 3, reps_target: 10, weight_kg: 22, rpe_target: 7, form_cue: '30° incline' },
      { name: 'Overhead Press', muscle_group: 'Shoulders', sets: 4, reps_target: 8, weight_kg: 40, rpe_target: 8, form_cue: 'Brace core, no leg drive' },
      { name: 'Cable Lateral Raise', muscle_group: 'Side Delts', sets: 3, reps_target: 15, weight_kg: 7, rpe_target: 7 },
      { name: 'Tricep Pushdowns', muscle_group: 'Triceps', sets: 3, reps_target: 12, weight_kg: 25, rpe_target: 7 },
      { name: 'Overhead Tricep Extension', muscle_group: 'Triceps', sets: 3, reps_target: 12, weight_kg: 15, rpe_target: 7 },
    ],
  },
  pull: {
    split: 'pull',
    motivation: "Back and biceps day — build that V-taper!",
    estimated_duration_minutes: 55,
    warm_up: { type: 'Rowing Machine', duration_minutes: 5, notes: 'Light rowing to warm up the back.' },
    cool_down: { type: 'Stretching', duration_minutes: 5, notes: 'Focus on lats and biceps.' },
    exercises: [
      { name: 'Barbell Row', muscle_group: 'Back', sets: 4, reps_target: 8, weight_kg: 60, rpe_target: 8, form_cue: 'Hinge at hips, pull to navel' },
      { name: 'Lat Pulldown', muscle_group: 'Lats', sets: 3, reps_target: 10, weight_kg: 50, rpe_target: 7, form_cue: 'Lean back slightly' },
      { name: 'Seated Cable Row', muscle_group: 'Mid Back', sets: 3, reps_target: 10, weight_kg: 45, rpe_target: 7 },
      { name: 'Face Pulls', muscle_group: 'Rear Delts', sets: 3, reps_target: 15, weight_kg: 15, rpe_target: 7 },
      { name: 'Barbell Curl', muscle_group: 'Biceps', sets: 3, reps_target: 10, weight_kg: 25, rpe_target: 7 },
      { name: 'Hammer Curl', muscle_group: 'Biceps', sets: 3, reps_target: 12, weight_kg: 12, rpe_target: 7 },
    ],
  },
  legs: {
    split: 'legs',
    motivation: "Leg day builds the foundation. No shortcuts here!",
    estimated_duration_minutes: 60,
    warm_up: { type: 'Treadmill Walk', duration_minutes: 5, notes: 'Incline walk to activate glutes.' },
    cool_down: { type: 'Stretching', duration_minutes: 5, notes: 'Focus on quads and hamstrings.' },
    exercises: [
      { name: 'Barbell Squat', muscle_group: 'Quads', sets: 4, reps_target: 8, weight_kg: 80, rpe_target: 8, form_cue: 'Below parallel, knees tracking toes' },
      { name: 'Romanian Deadlift', muscle_group: 'Hamstrings', sets: 3, reps_target: 10, weight_kg: 60, rpe_target: 7, form_cue: 'Hinge at hips, soft knees' },
      { name: 'Leg Press', muscle_group: 'Quads', sets: 3, reps_target: 12, weight_kg: 120, rpe_target: 7 },
      { name: 'Leg Curl', muscle_group: 'Hamstrings', sets: 3, reps_target: 12, weight_kg: 35, rpe_target: 7 },
      { name: 'Calf Raise', muscle_group: 'Calves', sets: 4, reps_target: 15, weight_kg: 40, rpe_target: 7 },
      { name: 'Walking Lunges', muscle_group: 'Quads/Glutes', sets: 3, reps_target: 12, weight_kg: 16, rpe_target: 7 },
    ],
  },
};

function getTodaysSplit(): string {
  const day = new Date().getDay(); // 0=Sun
  const schedule = ['rest', 'push', 'pull', 'legs', 'push', 'pull', 'legs'];
  return schedule[day];
}

export default function WorkoutPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const todaySplit = getTodaysSplit();
  const isRest = todaySplit === 'rest';
  const workout = isRest ? null : WORKOUT_TEMPLATES[todaySplit];

  const handleMarkComplete = async () => {
    if (!workout) return;
    setIsSubmitting(true);

    try {
      await logWorkoutSession({
        split: workout.split,
        exercises: workout.exercises.map((ex) => ({
          name: ex.name,
          sets: Array.from({ length: ex.sets }, () => ({
            reps_target: ex.reps_target,
            reps_completed: ex.reps_target,
            weight_kg: ex.weight_kg,
            rpe: ex.rpe_target || 7,
          })),
        })),
        notes: '',
      });

      toast.success('Session logged! Great work today.');
      router.push('/progress');
    } catch (e: any) {
      toast.error('Failed to log session: ' + e.message);
      setIsSubmitting(false);
    }
  };

  if (isRest) {
    return (
      <div className="space-y-6">
        <div className="mb-7">
          <h1 className="text-2xl font-extrabold tracking-tight font-heading text-text-main">Rest Day</h1>
          <p className="text-[13px] text-text-muted mt-1">Recovery &amp; Growth</p>
        </div>
        
        <div className="bg-gradient-to-br from-gym-green/10 to-gym-blue/10 border border-gym-green/20 rounded-xl p-4 sm:p-5 flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-gym-green to-[#00c853] flex items-center justify-center text-xl shrink-0">🛌</div>
          <div>
            <div className="font-heading text-[13px] font-bold text-gym-green mb-1">Alex says</div>
            <div className="text-sm text-text-main leading-relaxed">
              Rest is where the gains are made. Hydrate, sleep, and let your muscles rebuild.
            </div>
          </div>
        </div>

        <div className="bg-bg2 border border-border-strong rounded-xl p-5">
          <div className="text-sm text-text-secondary">
            Your next training day is tomorrow. Use today to stretch, walk, and recover.
          </div>
        </div>
      </div>
    );
  }

  if (!workout) return null;

  const split = workout.split;

  return (
    <div className="space-y-7">
      <div className="mb-7">
        <h1 className="text-2xl font-extrabold tracking-tight font-heading text-text-main">
          {getSplitLabel(split)}
        </h1>
        <p className="text-[13px] text-text-muted mt-1">{formatDate()}</p>
      </div>

      <div className="bg-gradient-to-br from-gym-green/10 to-gym-blue/10 border border-gym-green/20 rounded-xl p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-gym-green to-[#00c853] flex items-center justify-center text-xl shrink-0">🎯</div>
        <div>
          <div className="font-heading text-[13px] font-bold text-gym-green mb-1">Alex says</div>
          <div className="text-sm text-text-main leading-relaxed">{workout.motivation}</div>
        </div>
      </div>

      {/* Warm-up */}
      <div className="bg-bg2 border border-border-strong rounded-xl p-5">
        <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-3.5">Warm-up</div>
        <div className="flex items-center gap-3 bg-gym-blue-bg border border-gym-blue/15 rounded-lg p-3 sm:p-4">
          <span className="text-xl">🚶</span>
          <div className="text-[13px] text-text-main">
            <strong>{workout.warm_up.type}</strong> — {workout.warm_up.duration_minutes} minutes. {workout.warm_up.notes}
          </div>
        </div>
      </div>

      {/* Exercises */}
      <div className="bg-bg2 border border-border-strong rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="font-heading text-xl font-extrabold text-text-main">{getSplitLabel(split)}</div>
            <div className="text-xs text-text-muted mt-0.5">~{workout.estimated_duration_minutes} min · {workout.exercises.length} exercises</div>
          </div>
          <span className={`font-heading text-[10px] font-bold tracking-[1px] uppercase px-2.5 py-1 rounded-full border ${getSplitCls(split)}`}>
            {split.toUpperCase()}
          </span>
        </div>

        <div className="space-y-2.5">
          {workout.exercises.map((ex, idx) => (
            <div key={idx} className="bg-bg3 border border-border-strong rounded-lg p-3.5 sm:p-4">
              <div className="font-medium text-sm text-text-main">{ex.name}</div>
              <div className="text-xs text-text-muted mt-1">{ex.muscle_group} · target RPE {ex.rpe_target || 7}</div>
              <div className="flex gap-1.5 flex-wrap mt-2">
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-bg4 border border-border-strong text-text-secondary">{ex.sets} sets</span>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-bg4 border border-border-strong text-text-secondary">{ex.reps_target} reps</span>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-gym-amber-bg border border-gym-amber/25 text-gym-amber">{ex.weight_kg}kg</span>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-gym-green-bg border border-gym-green/25 text-gym-green">RPE {ex.rpe_target || 7}</span>
              </div>
              {ex.form_cue && (
                <div className="text-[11px] text-text-muted mt-2 italic border-t border-border-subtle pt-1.5">
                  {ex.form_cue}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Cool-down */}
      <div className="bg-bg2 border border-border-strong rounded-xl p-5">
        <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-3.5">Cool-down</div>
        <div className="flex items-center gap-3 bg-gym-green-bg border border-gym-green/15 rounded-lg p-3 sm:p-4">
          <span className="text-xl">🧘</span>
          <div className="text-[13px] text-text-main">
            <strong>{workout.cool_down.type}</strong> — {workout.cool_down.duration_minutes} minutes. {workout.cool_down.notes}
          </div>
        </div>
      </div>

      <div className="pt-2">
        <button
          onClick={handleMarkComplete}
          disabled={isSubmitting}
          className="w-full sm:w-auto bg-gym-green hover:bg-[#2dd469] disabled:opacity-50 text-black font-heading font-bold text-[15px] py-3.5 px-8 rounded-xl transition-all"
        >
          {isSubmitting ? 'Logging Session...' : '✓ Mark Session Complete'}
        </button>
      </div>
    </div>
  );
}
