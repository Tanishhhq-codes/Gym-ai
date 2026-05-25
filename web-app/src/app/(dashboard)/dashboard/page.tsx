'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, Activity, Zap, BarChart2, Calendar } from 'lucide-react';
import { getSplitLabel, getSplitCls } from '@/lib/helpers';
import { getProfile, getWorkoutSessions, computeStats, type DashboardStats, type WorkoutSession } from '@/lib/supabase/db';
import { motion, type Variants } from 'framer-motion';
import gsap from 'gsap';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [lastSession, setLastSession] = useState<WorkoutSession | null>(null);
  const [loading, setLoading] = useState(true);

  const bannerRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);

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

  // GSAP animations for title & banner when loading completes
  useEffect(() => {
    if (!loading) {
      if (titleRef.current) {
        gsap.fromTo(titleRef.current.children,
          { opacity: 0, y: 15, rotateX: -10 },
          { opacity: 1, y: 0, rotateX: 0, duration: 0.6, stagger: 0.1, ease: 'power3.out' }
        );
      }
      if (bannerRef.current) {
        gsap.fromTo(bannerRef.current,
          { opacity: 0, y: -20, filter: 'blur(8px)' },
          { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.8, ease: 'power4.out', delay: 0.15 }
        );
      }
    }
  }, [loading]);

  const strengthIndex = stats?.strength_data?.length
    ? stats.strength_data[stats.strength_data.length - 1].index
    : '—';
  
  const strengthPct = stats?.strength_change_pct ?? 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-text-secondary text-sm">
        <div className="animate-spin-slow w-5 h-5 border-2 border-border-strong border-t-primary rounded-full" />
        Loading dashboard…
      </div>
    );
  }

  // Framer Motion variants
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
      }
    }
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    show: { 
      opacity: 1, 
      y: 0, 
      transition: { 
        type: 'spring', 
        stiffness: 100, 
        damping: 15 
      } 
    }
  };

  const bottomGridVariants: Variants = {
    hidden: { opacity: 0, y: 30 },
    show: { 
      opacity: 1, 
      y: 0, 
      transition: { 
        type: 'spring', 
        stiffness: 80, 
        damping: 14, 
        delay: 0.25 
      } 
    }
  };

  return (
    <motion.div 
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Motivation Banner */}
      <div 
        ref={bannerRef}
        className="bg-white/[0.01] dark:bg-white/[0.01] border border-border-strong rounded-xl p-4 sm:p-5 flex items-start gap-4 shadow-sm"
      >
        <div className="w-11 h-11 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xl shrink-0 dark:bg-white/5 dark:border-white/10 text-text-main">
          💪
        </div>
        <div>
          <div className="font-heading text-[13px] font-bold text-text-main mb-1 uppercase tracking-wider">Alex — Your AI Trainer</div>
          <div className="text-sm text-text-secondary leading-relaxed font-sans">
            {stats?.total_sessions_completed === 0
              ? "Welcome! Complete your first workout to start tracking your progress."
              : stats?.current_streak && stats.current_streak >= 3
                ? `🔥 ${stats.current_streak}-session streak! You're on fire — keep it up!`
                : "Every rep is an investment in a stronger you. Let's get after it today!"}
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <motion.div 
        variants={containerVariants}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -4, transition: { duration: 0.15 } }}
          className="bg-white/[0.01] border border-border-strong rounded-xl p-5 hover:border-text-muted transition-colors relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-10 transition-opacity">
            <Zap className="w-12 h-12 text-text-main" />
          </div>
          <div className="text-[11px] tracking-[1px] uppercase font-bold text-text-muted mb-2 font-heading">Streak</div>
          <div className="font-heading text-3.5xl font-black text-text-main">
            {stats?.current_streak ?? 0}
          </div>
          <div className="text-xs mt-1.5 text-text-secondary font-medium">sessions</div>
        </motion.div>
        
        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -4, transition: { duration: 0.15 } }}
          className="bg-white/[0.01] border border-border-strong rounded-xl p-5 hover:border-text-muted transition-colors relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-10 transition-opacity">
            <Calendar className="w-12 h-12 text-text-main" />
          </div>
          <div className="text-[11px] tracking-[1px] uppercase font-bold text-text-muted mb-2 font-heading">Consistency</div>
          <div className="font-heading text-3.5xl font-black text-text-main">
            {stats?.consistency_pct ?? 0}%
          </div>
          <div className="text-xs mt-1.5 text-text-secondary font-medium">8-week avg</div>
        </motion.div>

        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -4, transition: { duration: 0.15 } }}
          className="bg-white/[0.01] border border-border-strong rounded-xl p-5 hover:border-text-muted transition-colors relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-10 transition-opacity">
            <BarChart2 className="w-12 h-12 text-text-main" />
          </div>
          <div className="text-[11px] tracking-[1px] uppercase font-bold text-text-muted mb-2 font-heading">Strength Index</div>
          <div className="font-heading text-3.5xl font-black text-text-main">
            {strengthIndex}
          </div>
          {stats?.strength_data?.length ? (
            <div className={`text-xs mt-1.5 font-bold ${strengthPct >= 0 ? 'text-gym-green' : 'text-gym-red'}`}>
              {strengthPct >= 0 ? '▲ +' : '▼ '} {strengthPct}% since start
            </div>
          ) : (
            <div className="text-xs mt-1.5 text-text-secondary font-medium">—</div>
          )}
        </motion.div>

        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -4, transition: { duration: 0.15 } }}
          className="bg-white/[0.01] border border-border-strong rounded-xl p-5 hover:border-text-muted transition-colors relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-10 transition-opacity">
            <Activity className="w-12 h-12 text-text-main" />
          </div>
          <div className="text-[11px] tracking-[1px] uppercase font-bold text-text-muted mb-2 font-heading">Sessions Done</div>
          <div className="font-heading text-3.5xl font-black text-text-main">
            {stats?.total_sessions_completed ?? 0}
          </div>
          <div className="text-xs mt-1.5 text-text-secondary font-medium">total</div>
        </motion.div>
      </motion.div>

      {/* Two Column Grid */}
      <motion.div 
        variants={bottomGridVariants}
        className="grid grid-cols-1 lg:grid-cols-2 gap-5"
      >
        {/* Last Session */}
        <div className="bg-white/[0.01] border border-border-strong rounded-xl p-5 flex flex-col shadow-sm">
          <div className="font-heading text-[11px] font-bold uppercase tracking-[1px] text-text-muted mb-4">
            Last Session
          </div>
          
          <div className="flex-1">
            {!lastSession ? (
              <div className="text-sm text-text-secondary py-4 font-medium">No sessions logged yet. Complete a workout to see it here.</div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="font-heading text-base font-bold text-text-main">
                    {getSplitLabel(lastSession.split || '')}
                  </div>
                  <span className={`font-heading text-[10px] font-black tracking-[1px] uppercase px-2.5 py-1 rounded-full border ${getSplitCls(lastSession.split || '')}`}>
                    {(lastSession.split || '').toUpperCase()}
                  </span>
                </div>
                <div className="space-y-0">
                  {(lastSession.exercises || []).slice(0, 3).map((ex: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-2.5 border-b border-white/5 text-[13px] last:border-0 font-medium">
                      <span className="text-text-main">{ex.name}</span>
                      <span className="text-text-secondary">{ex.sets?.length || 0} sets</span>
                    </div>
                  ))}
                  {(lastSession.exercises?.length || 0) > 3 && (
                    <div className="text-xs text-text-muted mt-2 font-medium">
                      +{(lastSession.exercises?.length || 0) - 3} more exercises
                    </div>
                  )}
                </div>
                <div className="text-xs text-text-muted mt-3 font-medium">
                  {new Date(lastSession.completed_at).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                </div>
              </div>
            )}
          </div>

          <Link href="/workout" className="mt-5 w-full flex items-center justify-center gap-2 border border-border-strong rounded-lg py-2.5 font-heading text-[13px] text-text-secondary hover:text-text-main hover:border-text-main transition-colors font-bold uppercase tracking-wider">
            Open Full Workout <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* AI Insights */}
        <div className="bg-white/[0.01] border border-border-strong rounded-xl p-5 shadow-sm">
          <div className="font-heading text-[11px] font-bold uppercase tracking-[1px] text-text-muted mb-4">
            Alex&apos;s Insights
          </div>
          <div>
            {stats?.insights?.length ? (
              <div className="space-y-2.5">
                {stats.insights.map((i, idx) => (
                  <motion.div 
                    key={idx} 
                    whileHover={{ x: 2 }}
                    className="flex items-start gap-3 bg-white/[0.01] border border-white/5 rounded-lg p-3.5 transition-colors hover:border-border-strong"
                  >
                    <div className="text-xl shrink-0">{i.icon}</div>
                    <div className="text-[13px] leading-relaxed text-text-secondary font-sans font-medium">{i.text}</div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-[13px] text-text-secondary py-4 font-medium">
                Complete some sessions to see insights here.
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
