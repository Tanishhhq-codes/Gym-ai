'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getSplitLabel, getSplitCls } from '@/lib/helpers';
import { getProfile, getWorkoutSessions, computeStats, type DashboardStats, type WorkoutSession } from '@/lib/supabase/db';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [lastSession, setLastSession] = useState<WorkoutSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [profile, sessions] = await Promise.all([
          getProfile(),
          getWorkoutSessions(100),
        ]);

        const daysPerWeek = profile?.days_per_week || 4;
        const computed = await computeStats(sessions, daysPerWeek);
        setStats(computed);
        if (sessions.length > 0) setLastSession(sessions[0]);
      } catch (e) {
        console.error('Dashboard load error:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const strengthIndex = stats?.strength_data?.length
    ? stats.strength_data[stats.strength_data.length - 1].index
    : '—';
  
  const strengthPct = stats?.strength_change_pct ?? 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-text-secondary text-sm">
        <div className="animate-spin-slow w-5 h-5 border-2 border-border-strong border-t-gym-green rounded-full" />
        Loading dashboard…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Motivation Banner */}
      <div className="bg-gradient-to-br from-gym-green/10 to-gym-blue/10 border border-gym-green/20 rounded-xl p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-gym-green to-[#00c853] flex items-center justify-center text-xl shrink-0">
          💪
        </div>
        <div>
          <div className="font-heading text-[13px] font-bold text-gym-green mb-1">Alex — Your AI Trainer</div>
          <div className="text-sm text-text-main leading-relaxed">
            {stats?.total_sessions_completed === 0
              ? "Welcome! Complete your first workout to start tracking your progress."
              : stats?.current_streak && stats.current_streak >= 3
                ? `🔥 ${stats.current_streak}-session streak! You're on fire — keep it up!`
                : "Every rep is an investment in a stronger you. Let's get after it today!"}
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-bg2 border border-border-strong rounded-xl p-4 sm:p-5">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2">Streak</div>
          <div className="font-heading text-3xl font-extrabold text-gym-green">
            {stats?.current_streak ?? 0}
          </div>
          <div className="text-xs mt-1.5 text-text-muted">sessions</div>
        </div>
        
        <div className="bg-bg2 border border-border-strong rounded-xl p-4 sm:p-5">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2">Consistency</div>
          <div className="font-heading text-3xl font-extrabold text-gym-amber">
            {stats?.consistency_pct ?? 0}%
          </div>
          <div className="text-xs mt-1.5 text-text-muted">8-week avg</div>
        </div>

        <div className="bg-bg2 border border-border-strong rounded-xl p-4 sm:p-5">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2">Strength Index</div>
          <div className="font-heading text-3xl font-extrabold text-gym-blue">
            {strengthIndex}
          </div>
          {stats?.strength_data?.length ? (
            <div className={`text-xs mt-1.5 ${strengthPct >= 0 ? 'text-gym-green' : 'text-gym-red'}`}>
              {strengthPct >= 0 ? '▲ +' : '▼ '} {strengthPct}% since start
            </div>
          ) : (
            <div className="text-xs mt-1.5 text-text-muted">—</div>
          )}
        </div>

        <div className="bg-bg2 border border-border-strong rounded-xl p-4 sm:p-5">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2">Sessions Done</div>
          <div className="font-heading text-3xl font-extrabold text-text-main">
            {stats?.total_sessions_completed ?? 0}
          </div>
          <div className="text-xs mt-1.5 text-text-muted">total</div>
        </div>
      </div>

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Last Session */}
        <div className="bg-bg2 border border-border-strong rounded-xl p-5 flex flex-col">
          <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-3.5">
            Last Session
          </div>
          
          <div className="flex-1">
            {!lastSession ? (
              <div className="text-sm text-text-secondary py-4">No sessions logged yet. Complete a workout to see it here.</div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="font-heading text-base font-bold text-text-main">
                    {getSplitLabel(lastSession.split || '')}
                  </div>
                  <span className={`font-heading text-[10px] font-bold tracking-[1px] uppercase px-2.5 py-1 rounded-full border ${getSplitCls(lastSession.split || '')}`}>
                    {(lastSession.split || '').toUpperCase()}
                  </span>
                </div>
                <div className="space-y-0">
                  {(lastSession.exercises || []).slice(0, 3).map((ex: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-2 border-b border-border-subtle text-[13px] last:border-0">
                      <span className="text-text-main">{ex.name}</span>
                      <span className="text-gym-amber">{ex.sets?.length || 0} sets</span>
                    </div>
                  ))}
                  {(lastSession.exercises?.length || 0) > 3 && (
                    <div className="text-xs text-text-muted mt-2">
                      +{(lastSession.exercises?.length || 0) - 3} more exercises
                    </div>
                  )}
                </div>
                <div className="text-xs text-text-muted mt-2">
                  {new Date(lastSession.completed_at).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                </div>
              </div>
            )}
          </div>

          <Link href="/workout" className="mt-4 w-full flex items-center justify-center gap-2 border border-border-strong rounded-lg py-2.5 font-heading text-[13px] text-text-secondary hover:text-gym-green hover:border-gym-green transition-colors">
            Open Full Workout <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* AI Insights */}
        <div className="bg-bg2 border border-border-strong rounded-xl p-5">
          <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-3.5">
            Alex&apos;s Insights
          </div>
          <div>
            {stats?.insights?.length ? (
              <div className="space-y-2">
                {stats.insights.map((i, idx) => (
                  <div key={idx} className="flex items-start gap-3 bg-bg3 border border-border-subtle rounded-lg p-3">
                    <div className="text-xl shrink-0">{i.icon}</div>
                    <div className="text-[13px] leading-relaxed text-text-main">{i.text}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[13px] text-text-muted py-4">
                Complete some sessions to see insights here.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
