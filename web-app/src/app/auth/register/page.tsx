'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    age: '',
    weight_kg: '',
    height_cm: '',
    days_per_week: '4',
    goal: 'muscle_gain',
    experience: 'beginner',
    vegetarian: false,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const { name, email, password, age, weight_kg, height_cm, days_per_week, goal, experience, vegetarian } = formData;

    if (!name || !email || !password || !age || !weight_kg || !height_cm) {
      setError('Please fill in all required fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { data: signUpData, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: name.trim(),
        },
      },
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    // Upsert profile with form details
    if (signUpData.user) {
      await supabase.from('profiles').upsert({
        id: signUpData.user.id,
        full_name: name.trim(),
        age: parseInt(age),
        weight_kg: parseFloat(weight_kg),
        height_cm: parseFloat(height_cm),
        days_per_week: parseInt(days_per_week) || 4,
        goal,
        experience_level: experience,
        is_vegetarian: vegetarian,
      }, { onConflict: 'id' });
    }

    router.push('/dashboard');
    router.refresh();
  };

  const handleGoogleSignUp = async () => {
    setGoogleLoading(true);
    setError('');

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (authError) {
      setError(authError.message);
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-transparent py-12">
      <div className="bg-bg2 border border-border-strong rounded-2xl p-10 w-full max-w-[440px]">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-gym-green to-[#00c853] flex items-center justify-center text-[22px]">
            🏋️
          </div>
          <div>
            <div className="font-heading text-xl font-extrabold text-text-main">SPOTR</div>
            <div className="text-[11px] text-text-muted uppercase tracking-[0.8px] mt-0.5">ur new gym buddy</div>
          </div>
        </div>

        <h1 className="text-[26px] font-extrabold font-heading text-text-main mb-1.5">Create your account</h1>
        <p className="text-sm text-text-secondary mb-7">Set up your profile to get a personalised plan</p>

        {error && (
          <div className="bg-gym-red-bg border border-gym-red/25 rounded-lg py-2.5 px-3.5 text-[13px] text-gym-red mb-4">
            {error}
          </div>
        )}

        {/* Google Sign Up */}
        <button
          onClick={handleGoogleSignUp}
          disabled={googleLoading || loading}
          className="w-full flex items-center justify-center gap-3 bg-bg3 hover:bg-bg4 border border-border-strong rounded-lg py-[12px] text-sm text-text-main font-medium transition-colors disabled:opacity-50 mb-5"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
          {googleLoading ? 'Redirecting…' : 'Continue with Google'}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-5">
          <div className="flex-1 h-px bg-border-strong" />
          <span className="text-[11px] text-text-muted uppercase tracking-wider">or</span>
          <div className="flex-1 h-px bg-border-strong" />
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-[12px] uppercase tracking-[0.7px] text-text-muted font-medium mb-1.5">Full Name</label>
            <input
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              placeholder="Alex Johnson"
              autoComplete="name"
              className="w-full bg-bg3 border border-border-strong rounded-lg px-3.5 py-[11px] text-text-main text-sm focus:outline-none focus:border-gym-green transition-colors placeholder:text-text-muted"
            />
          </div>

          <div>
            <label className="block text-[12px] uppercase tracking-[0.7px] text-text-muted font-medium mb-1.5">Email</label>
            <input
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full bg-bg3 border border-border-strong rounded-lg px-3.5 py-[11px] text-text-main text-sm focus:outline-none focus:border-gym-green transition-colors placeholder:text-text-muted"
            />
          </div>

          <div>
            <label className="block text-[12px] uppercase tracking-[0.7px] text-text-muted font-medium mb-1.5">Password</label>
            <input
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Min 6 characters"
              autoComplete="new-password"
              className="w-full bg-bg3 border border-border-strong rounded-lg px-3.5 py-[11px] text-text-main text-sm focus:outline-none focus:border-gym-green transition-colors placeholder:text-text-muted"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] uppercase tracking-[0.7px] text-text-muted font-medium mb-1.5">Age</label>
              <input
                name="age"
                type="number"
                value={formData.age}
                onChange={handleChange}
                placeholder="25"
                min="16" max="99"
                className="w-full bg-bg3 border border-border-strong rounded-lg px-3.5 py-[11px] text-text-main text-sm focus:outline-none focus:border-gym-green transition-colors placeholder:text-text-muted"
              />
            </div>
            <div>
              <label className="block text-[12px] uppercase tracking-[0.7px] text-text-muted font-medium mb-1.5">Weight (kg)</label>
              <input
                name="weight_kg"
                type="number"
                value={formData.weight_kg}
                onChange={handleChange}
                placeholder="75"
                step="0.5"
                className="w-full bg-bg3 border border-border-strong rounded-lg px-3.5 py-[11px] text-text-main text-sm focus:outline-none focus:border-gym-green transition-colors placeholder:text-text-muted"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] uppercase tracking-[0.7px] text-text-muted font-medium mb-1.5">Height (cm)</label>
              <input
                name="height_cm"
                type="number"
                value={formData.height_cm}
                onChange={handleChange}
                placeholder="175"
                className="w-full bg-bg3 border border-border-strong rounded-lg px-3.5 py-[11px] text-text-main text-sm focus:outline-none focus:border-gym-green transition-colors placeholder:text-text-muted"
              />
            </div>
            <div>
              <label className="block text-[12px] uppercase tracking-[0.7px] text-text-muted font-medium mb-1.5">Days / week</label>
              <input
                name="days_per_week"
                type="number"
                value={formData.days_per_week}
                onChange={handleChange}
                placeholder="4"
                min="2" max="7"
                className="w-full bg-bg3 border border-border-strong rounded-lg px-3.5 py-[11px] text-text-main text-sm focus:outline-none focus:border-gym-green transition-colors placeholder:text-text-muted"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] uppercase tracking-[0.7px] text-text-muted font-medium mb-1.5">Goal</label>
            <select
              name="goal"
              value={formData.goal}
              onChange={handleChange}
              className="w-full bg-bg3 border border-border-strong rounded-lg px-3.5 py-[11px] text-text-main text-sm focus:outline-none focus:border-gym-green transition-colors appearance-none"
              style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%235a6070' fill='none' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center' }}
            >
              <option value="muscle_gain">Muscle Gain</option>
              <option value="fat_loss">Fat Loss</option>
              <option value="strength">Strength</option>
              <option value="maintain">Maintain</option>
            </select>
          </div>

          <div>
            <label className="block text-[12px] uppercase tracking-[0.7px] text-text-muted font-medium mb-1.5">Experience Level</label>
            <select
              name="experience"
              value={formData.experience}
              onChange={handleChange}
              className="w-full bg-bg3 border border-border-strong rounded-lg px-3.5 py-[11px] text-text-main text-sm focus:outline-none focus:border-gym-green transition-colors appearance-none"
              style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%235a6070' fill='none' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center' }}
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div className="flex items-center gap-2 mt-1 py-1">
            <input
              name="vegetarian"
              type="checkbox"
              id="reg-veg"
              checked={formData.vegetarian}
              onChange={handleChange}
              className="w-4 h-4 accent-gym-green cursor-pointer"
            />
            <label htmlFor="reg-veg" className="text-[13px] text-text-secondary cursor-pointer">Vegetarian diet</label>
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full bg-gym-green hover:bg-[#2dd469] disabled:opacity-50 text-black font-heading font-bold text-[15px] py-[13px] rounded-lg transition-all mt-4"
          >
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <div className="text-center mt-5 text-[13px] text-text-secondary">
          Already have an account?{' '}
          <Link href="/auth/login" className="text-gym-green hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
