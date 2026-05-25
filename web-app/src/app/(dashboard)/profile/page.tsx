'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Edit3, Save, X, User, ShieldAlert, Award, Calendar, Activity, ChevronRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getProfile, updateProfile, type Profile } from '@/lib/supabase/db';
import { capitalize } from '@/lib/helpers';

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit Mode State
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [goal, setGoal] = useState('muscle_gain');
  const [experienceLevel, setExperienceLevel] = useState('beginner');
  const [daysPerWeek, setDaysPerWeek] = useState(4);
  const [isVegetarian, setIsVegetarian] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        setEmail(user?.email || '');

        const p = await getProfile();
        setProfile(p);
        
        if (p) {
          populateFields(p);
        }
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const populateFields = (p: Profile) => {
    setFullName(p.full_name || '');
    setAge(p.age?.toString() || '');
    setWeight(p.weight_kg?.toString() || '');
    setHeight(p.height_cm?.toString() || '');
    setGoal(p.goal || 'muscle_gain');
    setExperienceLevel(p.experience_level || 'beginner');
    setDaysPerWeek(p.days_per_week || 4);
    setIsVegetarian(p.is_vegetarian || false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const updates = {
        full_name: fullName.trim(),
        age: age ? parseInt(age) : null,
        weight_kg: weight ? parseFloat(weight) : null,
        height_cm: height ? parseFloat(height) : null,
        goal,
        experience_level: experienceLevel,
        days_per_week: daysPerWeek,
        is_vegetarian: isVegetarian,
      };

      const updated = await updateProfile(updates);
      if (updated) {
        setProfile(updated);
        setIsEditing(false);
        toast.success('Profile updated successfully!');
      }
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to update profile: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (profile) {
      populateFields(profile);
    }
    setIsEditing(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-text-secondary text-sm">
        <div className="animate-spin w-5 h-5 border-2 border-border-strong border-t-gym-green rounded-full" />
        Loading profile…
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-lg mx-auto bg-bg2 border border-border-strong rounded-2xl p-6 text-center text-gym-red flex flex-col items-center gap-3">
        <ShieldAlert className="w-10 h-10 text-gym-red" />
        <span className="font-semibold text-sm">{error || 'Failed to load athlete profile.'}</span>
      </div>
    );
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
    beginner: `${firstName} is in the adaptation phase — the most exciting time to train. Focus on form, consistency, and building the habit. Progress will come rapidly in the first 3 months.`,
    intermediate: `${firstName} has a solid foundation. Now it's about progressive overload, smarter volume management, and dialling in nutrition to match training intensity.`,
    advanced: `${firstName} is operating at a high level. Periodization, strategic deloads, and precision nutrition are the primary levers now.`,
  };
  
  const assessment = assessments[profile.experience_level || ''] || `${firstName}'s profile is ready — complete workouts to get personalised insights.`;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight font-heading text-text-main">Athlete Profile</h1>
          <p className="text-[13px] text-text-muted mt-1">Manage your physiological measurements and workout frequency</p>
        </div>
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center justify-center gap-1.5 px-4 py-2 bg-bg2 border border-border-strong rounded-xl text-xs text-text-secondary hover:text-text-main hover:bg-bg3 transition-all cursor-pointer font-bold"
          >
            <Edit3 className="w-4 h-4" /> Edit Profile
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="bg-bg2 border border-border-strong rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl animate-fade-up">
          <div className="flex items-center justify-between pb-3 border-b border-border-strong">
            <h3 className="font-heading text-base font-bold text-text-main">Edit Athlete Parameters</h3>
            <button 
              type="button" 
              onClick={handleCancel} 
              className="text-text-muted hover:text-text-main cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            <div>
              <label className="text-xs text-text-secondary font-medium mb-1.5 block">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3.5 focus:outline-none focus:border-gym-green"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary font-medium mb-1.5 block">Age (years)</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                min="10"
                max="100"
                className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3.5 focus:outline-none focus:border-gym-green"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary font-medium mb-1.5 block">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                min="30"
                max="250"
                className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3.5 focus:outline-none focus:border-gym-green"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary font-medium mb-1.5 block">Height (cm)</label>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                min="100"
                max="250"
                className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3.5 focus:outline-none focus:border-gym-green"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary font-medium mb-1.5 block">Training Goal</label>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3.5 focus:outline-none focus:border-gym-green cursor-pointer"
              >
                <option value="muscle_gain">Muscle Gain</option>
                <option value="fat_loss">Fat Loss</option>
                <option value="strength">Strength</option>
                <option value="maintain">Maintain</option>
                <option value="tone">Toning</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-text-secondary font-medium mb-1.5 block">Experience Level</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3.5 focus:outline-none focus:border-gym-green cursor-pointer"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-text-secondary font-medium mb-1.5 block">Training Frequency (days/week)</label>
              <select
                value={daysPerWeek}
                onChange={(e) => setDaysPerWeek(parseInt(e.target.value))}
                className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3.5 focus:outline-none focus:border-gym-green cursor-pointer"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                  <option key={num} value={num}>{num} days / week</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 md:col-span-1 flex flex-col justify-end pb-1.5">
              <label className="text-xs text-text-secondary font-medium mb-2.5 block">Dietary Choice</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsVegetarian(true)}
                  className={`flex-1 h-11 rounded-lg border text-xs font-semibold flex items-center justify-center transition-all ${
                    isVegetarian
                      ? 'border-gym-green bg-gym-green-bg text-gym-green font-bold'
                      : 'border-border-strong bg-bg3 text-text-secondary'
                  }`}
                >
                  Vegetarian 🥦
                </button>
                <button
                  type="button"
                  onClick={() => setIsVegetarian(false)}
                  className={`flex-1 h-11 rounded-lg border text-xs font-semibold flex items-center justify-center transition-all ${
                    !isVegetarian
                      ? 'border-gym-blue bg-gym-blue-bg text-gym-blue font-bold'
                      : 'border-border-strong bg-bg3 text-text-secondary'
                  }`}
                >
                  Non-Veg 🍗
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border-strong">
            <button
              type="button"
              onClick={handleCancel}
              className="px-6 py-2.5 border border-border-strong rounded-xl text-xs text-text-secondary hover:text-text-main hover:bg-bg3 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-8 py-2.5 bg-gym-green text-black font-heading font-bold text-xs rounded-xl hover:bg-gym-green/90 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> {isSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start animate-fade-up">
          {/* Avatar card */}
          <div className="bg-bg2 border border-border-strong rounded-2xl p-6 flex flex-col items-center text-center shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-gym-green to-gym-blue" />
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gym-green to-gym-blue flex items-center justify-center font-heading text-3xl font-extrabold text-black mb-4 shadow-md">
              {initials}
            </div>
            <div className="font-heading text-xl font-extrabold text-text-main">{profile.full_name}</div>
            <div className="text-[13px] text-text-muted mt-1.5 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-text-muted" /> {email}
            </div>
            
            <div className="mt-4 text-[11px] px-3.5 py-1.5 rounded-full bg-gym-green-bg border border-gym-green/20 text-gym-green font-bold shadow-sm">
              {goalLabel}
            </div>

            {/* Mini stats row */}
            <div className="grid grid-cols-2 gap-2 mt-6 w-full">
              <div className="bg-bg3 border border-border-strong rounded-xl p-3 text-center">
                <div className="font-heading text-lg font-bold text-text-main">{profile.age || '—'}</div>
                <div className="text-[9px] text-text-muted uppercase tracking-[0.5px] font-bold">Age</div>
              </div>
              <div className="bg-bg3 border border-border-strong rounded-xl p-3 text-center">
                <div className="font-heading text-lg font-bold text-text-main">{profile.weight_kg || '—'}kg</div>
                <div className="text-[9px] text-text-muted uppercase tracking-[0.5px] font-bold">Weight</div>
              </div>
              <div className="bg-bg3 border border-border-strong rounded-xl p-3 text-center">
                <div className="font-heading text-lg font-bold text-text-main">{profile.height_cm || '—'}cm</div>
                <div className="text-[9px] text-text-muted uppercase tracking-[0.5px] font-bold">Height</div>
              </div>
              <div className="bg-bg3 border border-border-strong rounded-xl p-3 text-center">
                <div className="font-heading text-lg font-bold text-text-main">{profile.days_per_week}/wk</div>
                <div className="text-[9px] text-text-muted uppercase tracking-[0.5px] font-bold">Training</div>
              </div>
            </div>
          </div>

          {/* Details + assessment */}
          <div className="space-y-6">
            <div className="bg-bg2 border border-border-strong rounded-2xl p-6 shadow-sm space-y-4">
              <div className="font-heading text-xs font-bold uppercase tracking-[1px] text-text-muted pb-2 border-b border-border-subtle flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-gym-green" /> Athlete Details
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-2 py-1.5 px-3 bg-bg3 border border-border-strong rounded-xl">
                  <Award className="w-4 h-4 text-gym-amber shrink-0" />
                  <div>
                    <span className="text-text-muted text-xs block">Experience</span>
                    <span className="capitalize font-bold text-text-main">{profile.experience_level || '—'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 py-1.5 px-3 bg-bg3 border border-border-strong rounded-xl">
                  <ChevronRight className="w-4 h-4 text-gym-green shrink-0" />
                  <div>
                    <span className="text-text-muted text-xs block">Goal Target</span>
                    <span className="font-bold text-text-main">{goalLabel}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 py-1.5 px-3 bg-bg3 border border-border-strong rounded-xl">
                  <ChevronRight className="w-4 h-4 text-gym-blue shrink-0" />
                  <div>
                    <span className="text-text-muted text-xs block">Nutrition Preference</span>
                    <span className="font-bold text-text-main">{profile.is_vegetarian ? 'Vegetarian 🥦' : 'Non-Vegetarian 🍗'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 py-1.5 px-3 bg-bg3 border border-border-strong rounded-xl">
                  <Calendar className="w-4 h-4 text-text-muted shrink-0" />
                  <div>
                    <span className="text-text-muted text-xs block">Frequency</span>
                    <span className="font-bold text-text-main">{profile.days_per_week} workouts / week</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-bg2 border border-border-strong rounded-2xl p-6 shadow-sm">
              <div className="font-heading text-xs font-bold uppercase tracking-[1px] text-text-muted mb-3 flex items-center gap-1.5">
                <span>💪</span> Alex&apos;s Assessment
              </div>
              <div className="text-sm text-text-secondary leading-relaxed font-sans">
                {assessment}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
