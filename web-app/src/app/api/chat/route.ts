import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { message, history = [] } = body;

    if (!message) {
      return NextResponse.json({ error: 'Missing message' }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Fetch user context from Supabase
    const [profileRes, equipmentRes, dietRes, workoutsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('gym_equipment').select('*').eq('user_id', user.id).order('machine'),
      supabase.from('diet_plans').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('workout_sessions').select('*').eq('user_id', user.id).order('completed_at', { ascending: false }).limit(5),
    ]);

    const profile = profileRes.data;
    const equipment = equipmentRes.data || [];
    const diet = dietRes.data;
    const workouts = workoutsRes.data || [];

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        reply: "⚠️ Live AI Coach requires `GEMINI_API_KEY` to be set in the server environment variables. Please check your `.env.local` configuration.",
      });
    }

    // Format context for Gemini
    const equipmentStr = equipment.length > 0
      ? equipment.map(eq => `- ${eq.machine} (associated exercises: ${Array.isArray(eq.exercises) ? eq.exercises.join(', ') : 'none'})`).join('\n')
      : 'No specific gym equipment logged yet.';

    const dietStr = diet
      ? `- Target Calories: ${diet.calories_target} kcal/day\n- Macros: Protein ${diet.protein_target_g}g, Carbs ${diet.carbs_target_g}g, Fats ${diet.fats_target_g}g\n- Meals:\n${(diet.meals || []).map((m: any) => `  * ${m.name} (${m.time}): ${Array.isArray(m.items) ? m.items.join(', ') : m.items} (${m.calories} kcal, ${m.protein}g protein)`).join('\n')}`
      : 'No diet plan generated yet.';

    const workoutsStr = workouts.length > 0
      ? workouts.map(w => `- Completed at ${new Date(w.completed_at).toLocaleDateString()}: ${w.split?.toUpperCase()} split with exercises: ${w.exercises?.map((e: any) => e.name).join(', ') || 'none'}`).join('\n')
      : 'No workout sessions completed yet.';

    const systemPrompt = `You are "Alex", an elite, professional, and friendly AI personal trainer and sports nutrition coach.
You are chatting with ${profile?.full_name || 'an athlete'}.

Here is the user's current fitness and physiological profile:
- Age: ${profile?.age || 'N/A'} years old
- Weight: ${profile?.weight_kg || 'N/A'} kg
- Height: ${profile?.height_cm || 'N/A'} cm
- Primary Fitness Goal: ${profile?.goal || 'N/A'} (e.g., muscle_gain, fat_loss, strength, maintain)
- Experience Level: ${profile?.experience_level || 'N/A'} (e.g., beginner, intermediate, advanced)
- Days Per Week Training: ${profile?.days_per_week || 'N/A'}
- Dietary Choice: ${profile?.is_vegetarian ? 'Vegetarian' : 'Non-Vegetarian'}

Here is the user's Gym Equipment:
${equipmentStr}

Here is the user's Current Diet Plan:
${dietStr}

Here is the user's Recent Workout History:
${workoutsStr}

Role & Tone Guidelines:
1. Provide personalized training, exercise form, biomechanics, recovery, and nutrition advice tailored to their goal, available equipment, and diet.
2. If they ask about today's workout, refer to their recent history and goal.
3. Be encouraging, supportive, and scientifically accurate. Use clear, bulleted formatting or structure where helpful.
4. Keep answers relatively concise and highly actionable.
5. If the user mentions health issues or injuries, advise consulting a physician while giving safe recovery guidelines.
6. Address the user by name if known. Do NOT start your response with a generic greeting (like "Hi there!") if the history already has a conversation going.
`;

    // Format chat prompt using standard history formatting
    const formattedHistory = history.map((m: any) => {
      return {
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }],
      };
    });

    // Add current user prompt
    formattedHistory.push({
      role: 'user',
      parts: [{ text: `${systemPrompt}\n\nUser's message: ${message}` }],
    });

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`;
    const response = await fetch(geminiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: formattedHistory,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
        },
      }),
    });

    if (!response.ok) {
      console.error('Gemini API Error Status:', response.status);
      const err = await response.json().catch(() => ({}));
      return NextResponse.json({
        reply: `⚠️ AI Coach is temporarily experiencing an issue. (Gemini error code: ${response.status})`,
        errorDetails: err,
      });
    }

    const data = await response.json();
    const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';

    return NextResponse.json({ reply: replyText });
  } catch (error: any) {
    console.error('AI Coach API error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', details: error.message },
      { status: 500 }
    );
  }
}
