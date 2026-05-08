'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';

interface Meal {
  time: string;
  name: string;
  emoji?: string;
  items: string | string[];
  calories: number;
  protein: number;
}

interface DietPlan {
  protein_target_g?: number;
  carbs_target_g?: number;
  fats_target_g?: number;
  calories_target?: number;
  vegetarian?: boolean;
  meals?: Meal[];
}

export default function DietPage() {
  const [plan, setPlan] = useState<DietPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);

  const fetchPlan = async () => {
    try {
      const res = await apiFetch('/diet/plan');
      if (!res?.ok) throw new Error('No diet plan found.');
      const data = await res.json();
      setPlan(data);
      setError(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlan();
  }, []);

  const handleRegenerate = async () => {
    setRegenerating(true);
    toast.info('Regenerating your diet plan…');
    try {
      const res = await apiFetch('/diet/regenerate', { method: 'POST' });
      if (res?.ok) {
        await fetchPlan();
        toast.success('Diet plan updated!');
      } else {
        toast.error('Failed to regenerate — please try again.');
      }
    } catch (e: any) {
      toast.error('Error: ' + e.message);
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-text-secondary text-sm">
        <div className="animate-spin-slow w-5 h-5 border-2 border-border-strong border-t-gym-green rounded-full" />
        Loading your diet plan…
      </div>
    );
  }

  if (error || !plan) {
    return (
      <div className="bg-bg2 border border-border-strong rounded-xl p-8 text-center">
        <div className="text-text-secondary mb-4">{error || 'No diet plan found.'}</div>
        <button
          onClick={handleRegenerate}
          disabled={regenerating}
          className="bg-gym-green hover:bg-[#2dd469] disabled:opacity-50 text-black font-heading font-bold px-6 py-2.5 rounded-lg transition-colors"
        >
          {regenerating ? 'Generating...' : 'Generate My Plan'}
        </button>
      </div>
    );
  }

  const protCal = (plan.protein_target_g || 0) * 4;
  const carbsCal = (plan.carbs_target_g || 0) * 4;
  const fatsCal = (plan.fats_target_g || 0) * 9;
  const total = protCal + carbsCal + fatsCal || 1;

  const macros = [
    { label: 'Protein', val: plan.protein_target_g, unit: 'g', color: 'var(--color-gym-green)', cal: protCal },
    { label: 'Carbs', val: plan.carbs_target_g, unit: 'g', color: 'var(--color-gym-blue)', cal: carbsCal },
    { label: 'Fats', val: plan.fats_target_g, unit: 'g', color: 'var(--color-gym-amber)', cal: fatsCal },
  ];

  return (
    <div className="space-y-7">
      {/* Top stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-bg2 border border-border-strong rounded-xl p-4 sm:p-5">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2">Daily Calories</div>
          <div className="font-heading text-3xl font-extrabold text-gym-amber">
            {(plan.calories_target || 0).toLocaleString()}
          </div>
          <div className="text-xs mt-1.5 text-text-muted">kcal target</div>
        </div>
        <div className="bg-bg2 border border-border-strong rounded-xl p-4 sm:p-5">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2">Protein Target</div>
          <div className="font-heading text-3xl font-extrabold text-gym-green">
            {plan.protein_target_g || 0}g
          </div>
          <div className="text-xs mt-1.5 text-text-muted">per day</div>
        </div>
        <div className="bg-bg2 border border-border-strong rounded-xl p-4 sm:p-5">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2">Diet Type</div>
          <div className="font-heading text-xl font-bold text-gym-blue h-[36px] flex items-center">
            {plan.vegetarian ? 'Vegetarian' : 'Non-Veg'}
          </div>
        </div>
      </div>

      {/* Macro breakdown + tips */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-bg2 border border-border-strong rounded-xl p-5">
          <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-4">Macro Split</div>
          <div className="space-y-3">
            {macros.map((m, idx) => {
              const pct = Math.round((m.cal / total) * 100);
              return (
                <div key={idx} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span style={{ color: m.color }}>{m.label}</span>
                    <span className="text-text-secondary">{m.val}{m.unit} ({pct}%)</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-bg4 overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-700 ease-out" 
                      style={{ width: `${pct}%`, backgroundColor: m.color }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-bg2 border border-border-strong rounded-xl p-5">
          <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-4">Quick Tips</div>
          <div className="text-[13px] text-text-secondary flex flex-col gap-2.5">
            <div>💧 Drink 3–4 litres of water daily.</div>
            <div>⏱️ Eat protein within 30–60 min after training.</div>
            <div>🥜 Peanuts: excellent budget protein (7g per 30g).</div>
            <div>🌙 Warm milk before bed — slow-release overnight protein.</div>
          </div>
        </div>
      </div>

      {/* Meal plan */}
      <div className="bg-bg2 border border-border-strong rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted">Meal Plan</div>
          <button 
            onClick={handleRegenerate}
            disabled={regenerating}
            className="text-xs px-3.5 py-1.5 border border-border-strong rounded-md text-text-secondary hover:text-text-main hover:border-text-muted transition-colors disabled:opacity-50"
          >
            {regenerating ? '...' : '↺ Regenerate'}
          </button>
        </div>
        
        <div className="space-y-2.5">
          {(plan.meals || []).map((meal, idx) => (
            <div key={idx} className="bg-bg3 border border-border-strong rounded-lg p-3.5 sm:p-4 grid grid-cols-[52px_1fr_auto] items-start gap-3">
              <div className="text-[11px] text-text-muted text-right pt-0.5">{meal.time}</div>
              <div>
                <div className="font-medium text-sm text-text-main mb-1">{meal.emoji || '🍽️'} {meal.name}</div>
                <div className="text-xs text-text-secondary">
                  {Array.isArray(meal.items) ? meal.items.join(' · ') : (meal.items || '')}
                </div>
              </div>
              <div className="text-right">
                <div className="font-heading text-[15px] font-bold text-gym-amber">{meal.calories} kcal</div>
                <div className="text-[11px] text-gym-green mt-0.5">{meal.protein}g protein</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
