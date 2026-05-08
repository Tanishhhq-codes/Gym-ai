'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { getProfile, type Profile } from '@/lib/supabase/db';
import { capitalize } from '@/lib/helpers';

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        setEmail(user?.email || '');

        const p = await getProfile();
        setProfile(p);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-text-secondary text-sm">
        <div className="animate-spin-slow w-5 h-5 border-2 border-border-strong border-t-gym-green rounded-full" />
        Loading profile…
      </div>
    );
  }

  if (error || !profile) {
    return <div className="p-5 text-gym-red">{error || 'Failed to load profile.'}</div>;
  }

  const initials = (profile.full_name || '?')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const GOAL_LABELS: Record<string, string> = {
    muscle_gain: 'Muscle Gain',
    fat_loss: 'Fat Loss',
    strength: 'Strength',
    maintain: 'Maintain',
    tone: 'Toning',
  };
  const goalLabel = GOAL_LABELS[profile.goal || ''] || capitalize(profile.goal || '—');

  const firstName = profile.full_name?.split(' ')[0] || 'You';
  
  const assessments: Record<string, string> = {
    beginner: `${firstName}'s in the adaptation phase — the most exciting time to train. Focus on form, consistency, and building the habit. Progress will come rapidly in the first 3 months.`,
    intermediate: `${firstName} has a solid foundation. Now it's about progressive overload, smarter volume management, and dialling in nutrition to match training intensity.`,
    advanced: `${firstName}'s operating at a high level. Periodization, strategic deloads, and precision nutrition are the levers now.`,
  };
  
  const assessment = assessments[profile.experience_level || ''] || `${firstName}'s profile is ready — complete workouts to get personalised insights.`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
      {/* Avatar card */}
      <div className="bg-bg2 border border-border-strong rounded-xl p-6 flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gym-green to-gym-blue flex items-center justify-center font-heading text-3xl font-extrabold text-black mb-4">
          {initials}
        </div>
        <div className="font-heading text-xl font-extrabold text-text-main">{profile.full_name}</div>
        <div className="text-[13px] text-text-muted mt-0.5">{email}</div>
        
        <div className="mt-3 text-[11px] px-3 py-1.5 rounded-full bg-gym-green-bg2 text-gym-green border border-gym-green/30">
          {goalLabel}
        </div>

        {/* Mini stats row */}
        <div className="grid grid-cols-2 gap-2 mt-5 w-full">
          <div className="bg-bg3 rounded-lg p-2.5 text-center">
            <div className="font-heading text-lg font-bold text-text-main">{profile.age || '—'}</div>
            <div className="text-[10px] text-text-muted uppercase tracking-[0.5px]">Age</div>
          </div>
          <div className="bg-bg3 rounded-lg p-2.5 text-center">
            <div className="font-heading text-lg font-bold text-text-main">{profile.weight_kg || '—'}kg</div>
            <div className="text-[10px] text-text-muted uppercase tracking-[0.5px]">Weight</div>
          </div>
          <div className="bg-bg3 rounded-lg p-2.5 text-center">
            <div className="font-heading text-lg font-bold text-text-main">{profile.height_cm || '—'}cm</div>
            <div className="text-[10px] text-text-muted uppercase tracking-[0.5px]">Height</div>
          </div>
          <div className="bg-bg3 rounded-lg p-2.5 text-center">
            <div className="font-heading text-lg font-bold text-text-main">{profile.days_per_week}/wk</div>
            <div className="text-[10px] text-text-muted uppercase tracking-[0.5px]">Training</div>
          </div>
        </div>
      </div>

      {/* Details + assessment */}
      <div className="space-y-6">
        <div className="bg-bg2 border border-border-strong rounded-xl p-5">
          <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-4">Athlete Details</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-text-muted">Experience:</span>
              <span className="capitalize ml-1.5 text-text-main">{profile.experience_level || '—'}</span>
            </div>
            <div>
              <span className="text-text-muted">Goal:</span>
              <span className="ml-1.5 text-text-main">{goalLabel}</span>
            </div>
            <div>
              <span className="text-text-muted">Diet:</span>
              <span className="ml-1.5 text-text-main">{profile.is_vegetarian ? 'Vegetarian' : 'Non-Vegetarian'}</span>
            </div>
            <div>
              <span className="text-text-muted">Days/week:</span>
              <span className="ml-1.5 text-text-main">{profile.days_per_week}</span>
            </div>
          </div>
        </div>

        <div className="bg-bg2 border border-border-strong rounded-xl p-5">
          <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-3">Alex&apos;s Assessment</div>
          <div className="text-sm text-text-secondary leading-relaxed">
            {assessment}
          </div>
        </div>
      </div>
    </div>
  );
}
