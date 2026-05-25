'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Scale, Flame, Utensils, RotateCcw, Sparkles, AlertCircle, Apple, Heart, Activity } from 'lucide-react';
import { getDietPlan, saveDietPlan } from '@/lib/supabase/db';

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
  tips?: string[];
}

export default function DietPage() {
  const [plan, setPlan] = useState<DietPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  // Form State
  const [weight, setWeight] = useState('75');
  const [height, setHeight] = useState('178');
  const [age, setAge] = useState('26');
  const [gender, setGender] = useState('male');
  const [dietType, setDietType] = useState('vegetarian');
  const [goal, setGoal] = useState('muscle_gain');
  const [bodyType, setBodyType] = useState('mesomorph');
  const [cuisine, setCuisine] = useState('indian');

  useEffect(() => {
    async function load() {
      try {
        const dbPlan = await getDietPlan();
        if (dbPlan) {
          const unpackedMeals = Array.isArray(dbPlan.meals) 
            ? dbPlan.meals 
            : (dbPlan.meals as any)?.meals || [];
          const unpackedTips = Array.isArray(dbPlan.meals)
            ? []
            : (dbPlan.meals as any)?.tips || [];

          setPlan({
            calories_target: dbPlan.calories_target,
            protein_target_g: dbPlan.protein_target_g,
            carbs_target_g: dbPlan.carbs_target_g,
            fats_target_g: dbPlan.fats_target_g,
            vegetarian: dbPlan.is_vegetarian,
            meals: unpackedMeals,
            tips: unpackedTips,
          });
        } else {
          const savedPlan = localStorage.getItem('gym_diet_plan');
          if (savedPlan) {
            setPlan(JSON.parse(savedPlan));
          }
        }

        const savedInputs = localStorage.getItem('gym_diet_inputs');
        if (savedInputs) {
          const inputs = JSON.parse(savedInputs);
          setWeight(inputs.weight || '75');
          setHeight(inputs.height || '178');
          setAge(inputs.age || '26');
          setGender(inputs.gender || 'male');
          setDietType(inputs.dietType || 'vegetarian');
          setGoal(inputs.goal || 'muscle_gain');
          setBodyType(inputs.bodyType || 'mesomorph');
          setCuisine(inputs.cuisine || 'indian');
        }
      } catch (e) {
        console.error('Failed to load saved diet plan:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setWarningMsg(null);
    toast.info('AI is calculating your metabolic targets...');

    try {
      const res = await fetch('/api/diet/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weight,
          height,
          age,
          gender,
          dietType,
          goal,
          bodyType,
          cuisine,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to generate diet plan. Please check your connection.');
      }

      const data = await res.json();
      
      if (data.error) {
        throw new Error(data.error);
      }

      if (data.warning) {
        setWarningMsg(data.warning);
      }

      // Save to Supabase
      try {
        const planToSave = {
          calories_target: Number(data.calories_target),
          protein_target_g: Number(data.protein_target_g),
          carbs_target_g: Number(data.carbs_target_g),
          fats_target_g: Number(data.fats_target_g),
          is_vegetarian: Boolean(data.vegetarian),
          meals: { meals: data.meals || [], tips: data.tips || [] } as any
        };
        await saveDietPlan(planToSave);
      } catch (dbErr: any) {
        console.error('Failed to save diet plan to Supabase:', dbErr);
        toast.warning('Diet plan generated but failed to sync to cloud database.');
      }

      setPlan(data);
      localStorage.setItem('gym_diet_plan', JSON.stringify(data));
      localStorage.setItem('gym_diet_inputs', JSON.stringify({
        weight, height, age, gender, dietType, goal, bodyType, cuisine
      }));
      toast.success('Your personalized AI diet plan is ready!');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Server error. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleReset = () => {
    setPlan(null);
    setWarningMsg(null);
    localStorage.removeItem('gym_diet_plan');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-text-secondary text-sm">
        <div className="animate-spin w-5 h-5 border-2 border-border-strong border-t-gym-green rounded-full" />
        Synchronizing with AI Nutritionist...
      </div>
    );
  }

  // FORM VIEW (If no plan exists)
  if (!plan) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-up">
        <div className="text-center sm:text-left">
          <h2 className="text-3xl font-bold tracking-tight">AI Personalized Diet Planner</h2>
          <p className="text-muted-foreground text-sm mt-1">Get custom BMR calories, macros, and home-cooked meal ideas instantly.</p>
        </div>

        <form onSubmit={handleGenerate} className="bg-bg2 border border-border-strong rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl backdrop-blur-md">
          {/* Step 1: Physical Parameters */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gym-green flex items-center gap-2">
              <Scale className="w-4 h-4" /> 1. Physical Parameters
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="text-xs text-text-secondary font-medium mb-1.5 block">Weight (kg)</label>
                <input 
                  type="number" 
                  value={weight} 
                  onChange={e => setWeight(e.target.value)} 
                  required 
                  min="30" 
                  max="250"
                  className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3 focus:outline-none focus:border-gym-green transition-colors"
                />
              </div>
              <div>
                <label className="text-xs text-text-secondary font-medium mb-1.5 block">Height (cm)</label>
                <input 
                  type="number" 
                  value={height} 
                  onChange={e => setHeight(e.target.value)} 
                  required 
                  min="100" 
                  max="250"
                  className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3 focus:outline-none focus:border-gym-green transition-colors"
                />
              </div>
              <div>
                <label className="text-xs text-text-secondary font-medium mb-1.5 block">Age (years)</label>
                <input 
                  type="number" 
                  value={age} 
                  onChange={e => setAge(e.target.value)} 
                  required 
                  min="10" 
                  max="100"
                  className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3 focus:outline-none focus:border-gym-green transition-colors"
                />
              </div>
              <div>
                <label className="text-xs text-text-secondary font-medium mb-1.5 block">Gender</label>
                <select 
                  value={gender} 
                  onChange={e => setGender(e.target.value)}
                  className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3 focus:outline-none focus:border-gym-green transition-colors cursor-pointer"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
            </div>
          </div>

          {/* Step 2: Body type & Targets */}
          <div className="space-y-4 pt-4 border-t border-border-strong">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gym-blue flex items-center gap-2">
              <Activity className="w-4 h-4" /> 2. Fitness Goals & Body Type
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs text-text-secondary font-medium mb-1.5 block">Primary Goal</label>
                <select 
                  value={goal} 
                  onChange={e => setGoal(e.target.value)}
                  className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3 focus:outline-none focus:border-gym-blue transition-colors cursor-pointer"
                >
                  <option value="fat_loss">Fat Loss (Caloric Deficit)</option>
                  <option value="muscle_gain">Muscle Gain (Caloric Surplus)</option>
                  <option value="maintenance">Maintenance (Energy Balance)</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-text-secondary font-medium mb-1.5 block">Somatotype (Body Type)</label>
                <select 
                  value={bodyType} 
                  onChange={e => setBodyType(e.target.value)}
                  className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3 focus:outline-none focus:border-gym-blue transition-colors cursor-pointer"
                >
                  <option value="ectomorph">Ectomorph (Lean / Fast Metabolism)</option>
                  <option value="mesomorph">Mesomorph (Athletic / Average)</option>
                  <option value="endomorph">Endomorph (Stocky / Slow Metabolism)</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-text-secondary font-medium mb-1.5 block">Cuisine Preference</label>
                <select 
                  value={cuisine} 
                  onChange={e => setCuisine(e.target.value)}
                  className="w-full h-11 bg-bg3 border border-border-strong rounded-lg text-sm px-3 focus:outline-none focus:border-gym-blue transition-colors cursor-pointer"
                >
                  <option value="indian">Indian (Dal, Roti, Sabzi, Paneer, Spices)</option>
                  <option value="global">Global (Oats, Chicken breast, Rice, Salmon)</option>
                  <option value="mixed">Mixed Fusion (Best of both worlds)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Step 3: Diet Preference */}
          <div className="space-y-4 pt-4 border-t border-border-strong">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gym-amber flex items-center gap-2">
              <Apple className="w-4 h-4" /> 3. Dietary Preferences
            </h3>
            <div>
              <label className="text-xs text-text-secondary font-medium mb-2.5 block">What is your diet preference?</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { value: 'vegetarian', label: 'Vegetarian 🥦' },
                  { value: 'non_vegetarian', label: 'Non-Veg 🍗' },
                  { value: 'eggetarian', label: 'Eggetarian 🍳' },
                  { value: 'vegan', label: 'Vegan 🌱' },
                ].map(item => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setDietType(item.value)}
                    className={`h-12 text-xs font-semibold rounded-xl border flex items-center justify-center transition-all ${
                      dietType === item.value 
                        ? 'border-gym-amber bg-gym-amber-bg text-gym-amber font-bold' 
                        : 'border-border-strong bg-bg3 text-text-secondary hover:border-text-muted'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Button Submit */}
          <div className="pt-4 border-t border-border-strong flex justify-end">
            <button
              type="submit"
              disabled={generating}
              className="w-full sm:w-auto h-12 px-8 bg-gym-green hover:bg-gym-green/90 disabled:opacity-50 text-black font-extrabold text-sm rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {generating ? (
                <>
                  <div className="animate-spin w-4 h-4 border-2 border-black border-t-transparent rounded-full" />
                  Generating Plan...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Generate Personalized Diet Plan
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // PLAN VIEW (If plan exists)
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
    <div className="space-y-7 animate-fade-up max-w-4xl mx-auto">
      {/* Top summary header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Heart className="w-7 h-7 text-gym-red" /> Your AI Nutrition Plan
          </h2>
          <p className="text-muted-foreground text-sm mt-1">Custom calories and macronutrient ratios calculated by AI.</p>
        </div>
        <button
          onClick={handleReset}
          className="text-xs px-4 py-2 border border-border-strong rounded-xl text-text-secondary hover:text-text-main hover:bg-bg2 transition-all flex items-center gap-1.5 font-bold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Customize Details
        </button>
      </div>

      {warningMsg && (
        <div className="bg-gym-amber-bg border border-gym-amber/20 text-gym-amber p-4 rounded-xl text-xs flex items-start gap-2.5 leading-normal">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{warningMsg}</span>
        </div>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-bg2 border border-border-strong rounded-2xl p-5 shadow-sm">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-gym-amber" /> Daily Calories Target
          </div>
          <div className="font-heading text-3xl font-black text-gym-amber">
            {(plan.calories_target || 0).toLocaleString()}
          </div>
          <div className="text-xs mt-1.5 text-text-muted">kcal per day</div>
        </div>
        <div className="bg-bg2 border border-border-strong rounded-2xl p-5 shadow-sm">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2 flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-gym-green" /> Protein Target
          </div>
          <div className="font-heading text-3xl font-black text-gym-green">
            {plan.protein_target_g || 0}g
          </div>
          <div className="text-xs mt-1.5 text-text-muted">optimal muscle repair</div>
        </div>
        <div className="bg-bg2 border border-border-strong rounded-2xl p-5 shadow-sm">
          <div className="text-[11px] tracking-[0.8px] uppercase text-text-muted mb-2 flex items-center gap-1">
            <Utensils className="w-3.5 h-3.5 text-gym-blue" /> Diet Preference
          </div>
          <div className="font-heading text-xl font-extrabold text-gym-blue h-[36px] flex items-center">
            {plan.vegetarian ? 'Vegetarian 🥦' : 'Non-Veg 🍗'}
          </div>
        </div>
      </div>

      {/* Macro breakdown + tips */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-bg2 border border-border-strong rounded-2xl p-5 shadow-sm">
          <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-4">Macro Split</div>
          <div className="space-y-4">
            {macros.map((m, idx) => {
              const pct = Math.round((m.cal / total) * 100);
              return (
                <div key={idx} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span style={{ color: m.color }} className="font-semibold">{m.label}</span>
                    <span className="text-text-secondary">{m.val}{m.unit} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-bg4 overflow-hidden">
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

        <div className="bg-bg2 border border-border-strong rounded-2xl p-5 shadow-sm">
          <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-4">Nutritionist Coaching Cues</div>
          <div className="text-[13px] text-text-secondary flex flex-col gap-3">
            {(plan.tips || []).map((tip, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="shrink-0 text-gym-green">•</span>
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Meal plan */}
      <div className="bg-bg2 border border-border-strong rounded-2xl p-5 shadow-md">
        <div className="font-heading text-xs font-bold uppercase tracking-[0.8px] text-text-muted mb-4">Daily Meal Schedule</div>
        
        <div className="space-y-3.5">
          {(plan.meals || []).map((meal, idx) => (
            <div key={idx} className="bg-bg3 border border-border-strong rounded-xl p-4 sm:p-5 grid grid-cols-[60px_1fr_auto] items-start gap-4 hover:border-border-strong/80 transition-all shadow-sm">
              <div className="text-[11px] text-text-muted text-right pt-0.5 font-mono">{meal.time}</div>
              <div>
                <div className="font-bold text-sm text-text-main mb-1.5">{meal.emoji || '🍽️'} {meal.name}</div>
                <ul className="text-xs text-text-secondary space-y-1.5 list-disc pl-4">
                  {Array.isArray(meal.items) ? (
                    meal.items.map((item, i) => <li key={i}>{item}</li>)
                  ) : (
                    <li>{meal.items}</li>
                  )}
                </ul>
              </div>
              <div className="text-right shrink-0">
                <div className="font-heading text-[15px] font-extrabold text-gym-amber">{meal.calories} kcal</div>
                <div className="text-[11px] text-gym-green mt-1 font-bold">{meal.protein}g protein</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
