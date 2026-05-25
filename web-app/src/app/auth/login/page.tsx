'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const IS_DEV = process.env.NODE_ENV === 'development';

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Show error from callback if any
  const callbackError = searchParams.get('error');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    router.push('/dashboard');
    router.refresh();
  };

  const handleDevBypass = async () => {
    setLoading(true);
    setError('');
    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInAnonymously();
    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }
    router.push('/dashboard');
    router.refresh();
  };

  const handleGoogleLogin = async () => {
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
    <div className="min-h-screen flex items-center justify-center p-6 bg-transparent">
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

        <h1 className="text-[26px] font-extrabold font-heading text-text-main mb-1.5">Welcome back</h1>
        <p className="text-sm text-text-secondary mb-7">Sign in to continue your training</p>

        {/* Error messages */}
        {(error || callbackError) && (
          <div className="bg-gym-red-bg border border-gym-red/25 rounded-lg py-2.5 px-3.5 text-[13px] text-gym-red mb-4">
            {error || callbackError}
          </div>
        )}

        {/* Google login */}
        <button
          onClick={handleGoogleLogin}
          disabled={googleLoading || loading}
          className="w-full flex items-center justify-center gap-3 bg-bg3 hover:bg-bg4 border border-border-strong rounded-lg py-[12px] text-sm text-text-main font-medium transition-colors disabled:opacity-50 mb-5"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          {googleLoading ? 'Redirecting…' : 'Continue with Google'}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-5">
          <div className="flex-1 h-px bg-border-strong" />
          <span className="text-[11px] text-text-muted uppercase tracking-wider">or</span>
          <div className="flex-1 h-px bg-border-strong" />
        </div>

        {/* Email/Password form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-[12px] uppercase tracking-[0.7px] text-text-muted font-medium mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full bg-bg3 border border-border-strong rounded-lg px-3.5 py-[11px] text-text-main text-sm focus:outline-none focus:border-gym-green transition-colors placeholder:text-text-muted"
            />
          </div>

          <div>
            <label className="block text-[12px] uppercase tracking-[0.7px] text-text-muted font-medium mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              className="w-full bg-bg3 border border-border-strong rounded-lg px-3.5 py-[11px] text-text-main text-sm focus:outline-none focus:border-gym-green transition-colors placeholder:text-text-muted"
            />
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full bg-gym-green hover:bg-[#2dd469] disabled:opacity-50 text-black font-heading font-bold text-[15px] py-[13px] rounded-lg transition-all mt-2"
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div className="text-center mt-5 text-[13px] text-text-secondary">
          Don&apos;t have an account?{' '}
          <Link href="/auth/register" className="text-gym-green hover:underline">
            Create one
          </Link>
        </div>

        {/* DEV BYPASS — remove before production */}
        {IS_DEV && (
          <div className="mt-6 pt-5 border-t border-dashed border-yellow-500/40">
            <p className="text-center text-[10px] text-yellow-500/70 uppercase tracking-widest mb-3">⚠ Dev Only — Remove Before Launch</p>
            <button
              onClick={handleDevBypass}
              disabled={loading || googleLoading}
              className="w-full flex items-center justify-center gap-2 bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/40 rounded-lg py-[10px] text-sm text-yellow-400 font-medium transition-colors disabled:opacity-50"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>
                <path d="m9 12 2 2 4-4"/>
              </svg>
              {loading ? 'Bypassing...' : 'Bypass Login (Dev)'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
