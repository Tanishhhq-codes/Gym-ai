'use client';

import { useEffect, useState } from 'react';
import { getWorkoutSessions, getProfile, computeStats, type DashboardStats } from '@/lib/supabase/db';

export default function ProgressPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [profile, sessions] = await Promise.all([
          getProfile(),
          getWorkoutSessions(200),
        ]);
        const computed = await computeStats(sessions, profile?.days_per_week || 4);
        setStats(computed);
      } catch (e) {
        console.error('Progress load error:', e);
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
        Loading your progress…
      </div>
    );
  }

  if (!stats || stats.total_sessions_completed === 0) {
    return (
      <div className="bg-bg2 border border-border-strong rounded-xl p-8 text-center text-text-secondary">
        Complete some workout sessions to see your progress here.
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Key stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-bg2 border border-border-strong rounded-xl p-4 sm:p-5">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2">Total Sessions</div>
          <div className="font-heading text-3xl font-extrabold text-gym-green">
            {stats.total_sessions_completed}
          </div>
        </div>
        
        <div className="bg-bg2 border border-border-strong rounded-xl p-4 sm:p-5">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2">Strength Gain</div>
          <div className="font-heading text-3xl font-extrabold text-gym-amber">
            {stats.strength_change_pct >= 0 ? '+' : ''}{stats.strength_change_pct}%
          </div>
        </div>

        <div className="bg-bg2 border border-border-strong rounded-xl p-4 sm:p-5">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2">Consistency</div>
          <div className="font-heading text-3xl font-extrabold text-gym-blue">
            {stats.consistency_pct}%
          </div>
        </div>

        <div className="bg-bg2 border border-border-strong rounded-xl p-4 sm:p-5">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2">Current Streak</div>
          <div className="font-heading text-3xl font-extrabold text-text-main">
            {stats.current_streak}
          </div>
          <div className="text-xs mt-1.5 text-text-muted">sessions</div>
        </div>
      </div>

      {/* AI insights */}
      <div className="bg-bg2 border border-border-strong rounded-xl p-5">
        <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-3.5">
          Alex&apos;s Insights
        </div>
        {stats.insights.length ? (
          <div className="space-y-2">
            {stats.insights.map((i, idx) => (
              <div key={idx} className="flex items-start gap-3 bg-bg3 border border-border-subtle rounded-lg p-3">
                <div className="text-xl shrink-0">{i.icon}</div>
                <div className="text-[13px] leading-relaxed text-text-main">{i.text}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-[13px] text-text-muted py-2">
            Complete more sessions to generate personalised insights.
          </div>
        )}
      </div>

      {/* Strength trend table */}
      {stats.strength_data.length > 0 && (
        <div className="bg-bg2 border border-border-strong rounded-xl p-5">
          <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-3.5">
            Strength Trend
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr>
                  <th className="text-left py-2 px-2 text-[11px] text-text-muted uppercase font-semibold border-b border-border-subtle">Week</th>
                  <th className="text-right py-2 px-2 text-[11px] text-text-muted uppercase font-semibold border-b border-border-subtle">Volume Index</th>
                </tr>
              </thead>
              <tbody>
                {stats.strength_data.map((r, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-2 border-b border-border-subtle text-text-secondary last:border-0">{r.week}</td>
                    <td className="py-2.5 px-2 border-b border-border-subtle text-right font-heading font-bold text-gym-green last:border-0">{r.index.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
