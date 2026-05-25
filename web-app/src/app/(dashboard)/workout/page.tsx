'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Calendar, Clock, Flame, Info, CheckCircle2, ChevronRight } from 'lucide-react';
import { getSplitLabel, getSplitCls, formatDate } from '@/lib/helpers';
import { logWorkoutSession, getProfile, type Profile } from '@/lib/supabase/db';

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

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function getWeeklySchedule(daysPerWeek: number): string[] {
  // Map days to specific workout splits based on frequency
  switch (daysPerWeek) {
    case 3:
      return ['rest', 'push', 'rest', 'pull', 'rest', 'legs', 'rest'];
    case 4:
      return ['rest', 'push', 'pull', 'rest', 'legs', 'push', 'rest'];
    case 5:
      return ['rest', 'push', 'pull', 'legs', 'rest', 'push', 'pull'];
    case 6:
      return ['rest', 'push', 'pull', 'legs', 'push', 'pull', 'legs'];
    case 7:
      return ['legs', 'push', 'pull', 'legs', 'push', 'pull', 'legs'];
    default:
      return ['rest', 'push', 'pull', 'rest', 'legs', 'push', 'rest'];
  }
}

export default function WorkoutPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(new Date().getDay()); // Default to today
  const [isSubmitting, setIsSubmitting] = useState(false);

  const todayIndex = new Date().getDay();

  useEffect(() => {
    async function load() {
      try {
        const p = await getProfile();
        setProfile(p);
      } catch (e) {
        console.error('Failed to load profile for weekly workout schedule:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-text-secondary text-sm">
        <div className="animate-spin w-5 h-5 border-2 border-border-strong border-t-gym-green rounded-full" />
        Configuring your training week…
      </div>
    );
  }

  const daysPerWeek = profile?.days_per_week || 4;
  const weeklySchedule = getWeeklySchedule(daysPerWeek);
  
  const activeSplit = weeklySchedule[selectedDay];
  const isRest = activeSplit === 'rest';
  const workout = isRest ? null : WORKOUT_TEMPLATES[activeSplit];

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

      toast.success(`Logged your ${getSplitLabel(workout.split)} workout!`);
      router.push('/progress');
    } catch (e: any) {
      toast.error('Failed to log session: ' + e.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-7 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight font-heading text-text-main">
          Training Plan
        </h1>
        <p className="text-[13px] text-text-muted mt-1">
          {daysPerWeek}-day split configured · Today is {formatDate()}
        </p>
      </div>

      {/* 7-Day Week Selector */}
      <div className="bg-bg2 border border-border-strong rounded-2xl p-4 sm:p-5 shadow-sm">
        <h3 className="text-xs font-bold uppercase tracking-[1px] text-text-muted mb-4 flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-gym-green" /> Weekly Schedule
        </h3>

        <div className="grid grid-cols-7 gap-2">
          {DAYS_SHORT.map((dayName, idx) => {
            const split = weeklySchedule[idx];
            const isToday = idx === todayIndex;
            const isSelected = idx === selectedDay;
            
            let btnClass = 'border-border-strong bg-bg3 text-text-secondary hover:border-text-muted/40';
            if (isSelected) {
              btnClass = 'border-gym-green bg-gym-green-bg text-gym-green font-bold shadow-md';
            } else if (isToday) {
              btnClass = 'border-text-muted/30 bg-bg2 text-text-main ring-1 ring-border-strong';
            }

            return (
              <button
                key={idx}
                onClick={() => setSelectedDay(idx)}
                className={`flex flex-col items-center justify-center py-3 px-1 rounded-xl border transition-all text-center cursor-pointer select-none ${btnClass}`}
              >
                <span className="text-[10px] uppercase font-bold tracking-wider opacity-60">
                  {dayName}
                </span>
                <span className="font-heading text-xs font-extrabold mt-1 truncate max-w-full px-0.5">
                  {split === 'rest' ? 'Rest 🛌' : getSplitLabel(split).split(' ')[0]}
                </span>
                {isToday && (
                  <span className="w-1.5 h-1.5 bg-gym-green rounded-full mt-1.5 animate-pulse" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day View */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-border-strong pb-3">
          <h2 className="font-heading text-lg font-bold text-text-main flex items-center gap-2">
            {DAYS_FULL[selectedDay]} split: 
            <span className={isRest ? 'text-text-muted' : activeSplit === 'push' ? 'text-gym-blue' : activeSplit === 'pull' ? 'text-gym-green' : 'text-gym-amber'}>
              {isRest ? 'Rest Day' : getSplitLabel(activeSplit)}
            </span>
          </h2>
          {selectedDay === todayIndex && (
            <span className="text-[10px] font-bold uppercase bg-gym-green-bg border border-gym-green/20 text-gym-green px-2.5 py-1 rounded-full animate-fade-in shadow-inner">
              Today
            </span>
          )}
        </div>

        {isRest ? (
          <div className="space-y-5 animate-fade-up">
            <div className="bg-gradient-to-br from-gym-green/10 to-gym-blue/10 border border-gym-green/15 rounded-xl p-4 sm:p-5 flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-gym-green to-[#00c853] flex items-center justify-center text-xl shrink-0">🛌</div>
              <div>
                <div className="font-heading text-[13px] font-bold text-gym-green mb-1">Alex says</div>
                <div className="text-sm text-text-main leading-relaxed">
                  Rest and active recovery are vital parts of muscle growth. Make sure you get 7-8 hours of sleep, hydrate well, and take a light walk to keep blood flowing.
                </div>
              </div>
            </div>

            <div className="bg-bg2 border border-border-strong rounded-xl p-5 text-sm text-text-secondary">
              No training scheduled for today. Spend some time stretching or planning your meals for the coming days!
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-up">
            <div className="bg-gradient-to-br from-gym-green/10 to-gym-blue/10 border border-gym-green/15 rounded-xl p-4 sm:p-5 flex items-start gap-3.5 shadow-sm">
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-gym-green to-[#00c853] flex items-center justify-center text-xl shrink-0">🎯</div>
              <div>
                <div className="font-heading text-[13px] font-bold text-gym-green mb-1">Alex says</div>
                <div className="text-sm text-text-main leading-relaxed">{workout?.motivation}</div>
              </div>
            </div>

            {/* Warm-up */}
            {workout?.warm_up && (
              <div className="bg-bg2 border border-border-strong rounded-xl p-5 shadow-sm">
                <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-3.5">Warm-up Routine</div>
                <div className="flex items-center gap-3 bg-gym-blue-bg border border-gym-blue/15 rounded-lg p-3 sm:p-4">
                  <span className="text-xl">🚶</span>
                  <div className="text-[13px] text-text-main">
                    <strong>{workout.warm_up.type}</strong> — {workout.warm_up.duration_minutes} minutes. {workout.warm_up.notes}
                  </div>
                </div>
              </div>
            )}

            {/* Exercises List */}
            <div className="bg-bg2 border border-border-strong rounded-xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-heading text-base font-bold text-text-main">{getSplitLabel(activeSplit)}</h3>
                  <p className="text-xs text-text-muted mt-0.5">~{workout?.estimated_duration_minutes} min · {workout?.exercises.length} exercises</p>
                </div>
                <span className={`font-heading text-[10px] font-bold tracking-[1.5px] uppercase px-3 py-1 rounded-full border ${getSplitCls(activeSplit)}`}>
                  {activeSplit.toUpperCase()}
                </span>
              </div>

              <div className="space-y-3">
                {workout?.exercises.map((ex: any, idx: number) => (
                  <div key={idx} className="bg-bg3 border border-border-strong rounded-xl p-3.5 sm:p-4 hover:border-text-muted/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group">
                    <div>
                      <div className="font-semibold text-sm text-text-main group-hover:text-gym-green transition-colors">{ex.name}</div>
                      <div className="text-xs text-text-muted mt-0.5">{ex.muscle_group} · target RPE {ex.rpe_target || 7}</div>
                      {ex.form_cue && (
                        <div className="text-[11px] text-text-muted mt-2 italic flex items-center gap-1">
                          <Info className="w-3.5 h-3.5 text-text-muted shrink-0" /> {ex.form_cue}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-1.5 flex-wrap items-center">
                      <span className="text-[10px] px-2.5 py-1 rounded-full bg-bg4 border border-border-strong text-text-secondary font-medium">{ex.sets} sets</span>
                      <span className="text-[10px] px-2.5 py-1 rounded-full bg-bg4 border border-border-strong text-text-secondary font-medium">{ex.reps_target} reps</span>
                      <span className="text-[10px] px-2.5 py-1 rounded-full bg-gym-amber-bg border border-gym-amber/20 text-gym-amber font-medium">{ex.weight_kg}kg</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cool-down */}
            {workout?.cool_down && (
              <div className="bg-bg2 border border-border-strong rounded-xl p-5 shadow-sm">
                <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-3.5">Cool-down Routine</div>
                <div className="flex items-center gap-3 bg-gym-green-bg border border-gym-green/15 rounded-lg p-3 sm:p-4">
                  <span className="text-xl">🧘</span>
                  <div className="text-[13px] text-text-main">
                    <strong>{workout.cool_down.type}</strong> — {workout.cool_down.duration_minutes} minutes. {workout.cool_down.notes}
                  </div>
                </div>
              </div>
            )}

            {/* Log Button */}
            <div className="pt-2">
              <button
                onClick={handleMarkComplete}
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-gym-green hover:bg-[#2dd469] disabled:opacity-50 text-black font-heading font-bold text-[15px] py-3.5 px-8 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5" />
                {isSubmitting ? 'Logging Session...' : '✓ Mark Session Complete'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
