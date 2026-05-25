import { createClient } from '@/lib/supabase/client';

// ── Profile ─────────────────────────────────────────────────────
export interface Profile {
  id: string;
  full_name: string | null;
  age: number | null;
  weight_kg: number | null;
  height_cm: number | null;
  goal: string | null;
  experience_level: string | null;
  days_per_week: number | null;
  is_vegetarian: boolean;
  created_at: string;
}

export async function getProfile(): Promise<Profile | null> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    console.error('getProfile error:', error);
  }

  if (!data) {
    // Auto-create profile if it doesn't exist (e.g. signed up before DB trigger was active)
    const newProfile: Partial<Profile> & { id: string } = {
      id: user.id,
      full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Athlete',
      age: 26,
      weight_kg: 75,
      height_cm: 178,
      goal: 'muscle_gain',
      experience_level: 'beginner',
      days_per_week: 4,
      is_vegetarian: false,
    };

    const { data: inserted, error: insError } = await supabase
      .from('profiles')
      .insert(newProfile)
      .select()
      .single();

    if (insError) {
      console.error('Failed to auto-create profile:', insError.message, insError.details, insError.hint);
      return null;
    }
    return inserted;
  }

  return data;
}

export async function updateProfile(updates: Partial<Omit<Profile, 'id' | 'created_at'>>) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', user.id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function upsertProfile(profile: Partial<Profile> & { id: string }) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('profiles')
    .upsert(profile, { onConflict: 'id' })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ── Workout Sessions ────────────────────────────────────────────
export interface WorkoutSession {
  id: string;
  user_id: string;
  split: string;
  exercises: any[];
  notes: string;
  completed_at: string;
}

export async function getWorkoutSessions(limit = 50): Promise<WorkoutSession[]> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from('workout_sessions')
    .select('*')
    .eq('user_id', user.id)
    .order('completed_at', { ascending: false })
    .limit(limit);

  return data || [];
}

export async function logWorkoutSession(session: {
  split: string;
  exercises: any[];
  notes?: string;
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('workout_sessions')
    .insert({
      user_id: user.id,
      split: session.split,
      exercises: session.exercises,
      notes: session.notes || '',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ── Stats (computed from workout_sessions) ──────────────────────
export interface DashboardStats {
  total_sessions_completed: number;
  current_streak: number;
  consistency_pct: number;
  strength_change_pct: number;
  strength_data: { week: string; index: number }[];
  insights: { icon: string; text: string }[];
}

export async function computeStats(sessions: WorkoutSession[], daysPerWeek: number): Promise<DashboardStats> {
  const total = sessions.length;

  // Streak: count consecutive days with sessions (working backwards)
  let streak = 0;
  if (total > 0) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const sorted = [...sessions].sort((a, b) => 
      new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
    );
    
    let checkDate = new Date(today);
    for (const s of sorted) {
      const sessionDate = new Date(s.completed_at);
      sessionDate.setHours(0, 0, 0, 0);
      const diff = Math.floor((checkDate.getTime() - sessionDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diff <= 1) {
        streak++;
        checkDate = sessionDate;
      } else {
        break;
      }
    }
  }

  // Consistency: sessions in last 8 weeks vs expected
  const eightWeeksAgo = new Date();
  eightWeeksAgo.setDate(eightWeeksAgo.getDate() - 56);
  const recentSessions = sessions.filter(s => new Date(s.completed_at) >= eightWeeksAgo);
  const expectedSessions = daysPerWeek * 8;
  const consistency = expectedSessions > 0 
    ? Math.min(100, Math.round((recentSessions.length / expectedSessions) * 100))
    : 0;

  // Strength: average total volume per session over time
  const strengthData: { week: string; index: number }[] = [];
  if (sessions.length >= 2) {
    const weekMap = new Map<string, number[]>();
    for (const s of sessions) {
      const d = new Date(s.completed_at);
      const weekStart = new Date(d);
      weekStart.setDate(d.getDate() - d.getDay());
      const key = weekStart.toISOString().split('T')[0];
      
      let volume = 0;
      for (const ex of (s.exercises || [])) {
        for (const set of (ex.sets || [])) {
          volume += (set.weight_kg || 0) * (set.reps_completed || set.reps_target || 0);
        }
      }
      if (!weekMap.has(key)) weekMap.set(key, []);
      weekMap.get(key)!.push(volume);
    }

    const sortedWeeks = [...weekMap.entries()].sort(([a], [b]) => a.localeCompare(b));
    for (const [week, volumes] of sortedWeeks) {
      const avg = Math.round(volumes.reduce((a, b) => a + b, 0) / volumes.length);
      strengthData.push({ week, index: avg });
    }
  }

  const strengthPct = strengthData.length >= 2
    ? Math.round(((strengthData[strengthData.length - 1].index - strengthData[0].index) / (strengthData[0].index || 1)) * 100)
    : 0;

  // Insights
  const insights: { icon: string; text: string }[] = [];
  if (total === 0) {
    insights.push({ icon: '🎯', text: 'Complete your first workout to start tracking progress!' });
  } else {
    if (streak >= 3) insights.push({ icon: '🔥', text: `${streak}-session streak! Keep the momentum going.` });
    if (consistency >= 80) insights.push({ icon: '⭐', text: `${consistency}% consistency — you're crushing it!` });
    else if (consistency < 50 && total > 3) insights.push({ icon: '📅', text: `Consistency is at ${consistency}%. Try to hit your ${daysPerWeek} days/week target.` });
    if (strengthPct > 0) insights.push({ icon: '💪', text: `Strength up ${strengthPct}% since you started. Progressive overload is working.` });
    if (total >= 10) insights.push({ icon: '🏆', text: `${total} sessions completed! That's serious dedication.` });
  }

  return {
    total_sessions_completed: total,
    current_streak: streak,
    consistency_pct: consistency,
    strength_change_pct: strengthPct,
    strength_data: strengthData,
    insights,
  };
}

// ── Diet Plans ──────────────────────────────────────────────────
export interface DietPlan {
  id: string;
  user_id: string;
  calories_target: number;
  protein_target_g: number;
  carbs_target_g: number;
  fats_target_g: number;
  meals: any[];
  is_vegetarian: boolean;
  created_at: string;
}

export async function getDietPlan(): Promise<DietPlan | null> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('diet_plans')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error && error.code !== 'PGRST116') {
    console.error('getDietPlan error:', error);
  }
  return data;
}

export async function saveDietPlan(plan: Omit<DietPlan, 'id' | 'user_id' | 'created_at'>) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('diet_plans')
    .insert({ ...plan, user_id: user.id })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ── Gym Equipment ───────────────────────────────────────────────
export interface GymEquipment {
  id: string;
  user_id: string;
  machine: string;
  exercises: string[];
}

export async function getGymEquipment(): Promise<GymEquipment[]> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from('gym_equipment')
    .select('*')
    .eq('user_id', user.id)
    .order('machine');

  return data || [];
}

export async function addGymEquipment(machine: string, exercises: string[]) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('gym_equipment')
    .insert({
      user_id: user.id,
      machine,
      exercises,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateGymEquipment(id: string, machine: string, exercises: string[]) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('gym_equipment')
    .update({ machine, exercises })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteGymEquipment(id: string) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('gym_equipment')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) throw error;
  return true;
}
