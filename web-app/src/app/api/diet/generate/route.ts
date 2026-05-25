import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { weight, height, age, gender, dietType, goal, bodyType, cuisine } = body;

    // Validate inputs
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const a = parseInt(age);

    if (isNaN(w) || isNaN(h) || isNaN(a) || !gender || !dietType || !goal || !bodyType || !cuisine) {
      return NextResponse.json({ error: "Missing or invalid physiological parameters" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      // Calculate BMR and custom fallback plan mathematically
      const fallbackPlan = calculateFallbackDiet(w, h, a, gender, dietType, goal, cuisine);
      return NextResponse.json({
        ...fallbackPlan,
        warning: "Developer Mode: Add GEMINI_API_KEY to your web-app/.env.local file to activate live Gemini AI generation."
      });
    }

    // Prompt engineering for Gemini to return JSON
    const prompt = `You are a world-class certified clinical sports nutritionist and expert dietician. 
Your task is to generate a personalized diet plan in STRICT JSON format based on the following user characteristics:

- Weight: ${w} kg
- Height: ${h} cm
- Age: ${a} years
- Gender: ${gender}
- Somatotype (Body Type): ${bodyType}
- Target Goal: ${goal}
- Dietary Choice: ${dietType}
- Cuisine Style: ${cuisine}

Calculate their exact targets:
1. Daily Calorie Target (using Mifflin-St Jeor BMR formula adjusted for moderate activity (BMR * 1.5) and their specific goal: deficit of 350-500 kcal for Fat Loss, surplus of 250-400 kcal for Muscle Gain, or equal for Maintenance).
2. Macronutrient split in grams (Protein, Carbs, Fats) ensuring Protein is 1.8-2.2g per kg of bodyweight, Fat is 20-25% of total calories, and Carbs fill the remainder.

Then design 4 structured meals:
1. Breakfast
2. Lunch
3. Post-Workout Snack
4. Dinner

All meal ideas MUST be realistic, easy to cook at home, and conform to the requested Cuisine Style (${cuisine}) and Dietary Choice (${dietType}).
- If "Indian" is selected, prioritize home-cooked Indian dishes (e.g., oats upma, paneer bhurji, dal tadka, roti, basmati rice, eggs bhurji, chicken breast tikka, curd, sprouts salad).
- If "Global" is selected, prioritize dishes like oatmeal, grilled chicken breast, boiled eggs, sweet potato, brown rice, avocado, stir-fried vegetables, peanut butter, etc.
- If "Mixed" is selected, provide a combination.

You MUST respond ONLY with a single JSON object matching this schema. Do not include any introductory text, markdown code blocks, warnings, or explanations outside the JSON.

JSON Schema:
{
  "calories_target": 2450,
  "protein_target_g": 140,
  "carbs_target_g": 260,
  "fats_target_g": 78,
  "vegetarian": ${dietType.toLowerCase().includes("vegetarian") || dietType.toLowerCase().includes("vegan")},
  "tips": [
    "Tip 1 (e.g. hydration suggestions)",
    "Tip 2 (e.g. protein timing)",
    "Tip 3 (e.g. budget source)"
  ],
  "meals": [
    {
      "time": "08:30 AM",
      "name": "Breakfast",
      "emoji": "🥣",
      "items": [
        "Item 1 and quantity",
        "Item 2 and quantity"
      ],
      "calories": 500,
      "protein": 30
    }
  ]
}

Note: The "items" field in each meal MUST be a JSON array of strings, listing the individual dishes and their quantities.`;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`;
    const response = await fetch(geminiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.5,
          responseMimeType: "application/json",
          maxOutputTokens: 8192,
        },
      }),
    });

    if (!response.ok) {
      console.error("Gemini API error status:", response.status);
      const fallbackPlan = calculateFallbackDiet(w, h, a, gender, dietType, goal, cuisine);
      return NextResponse.json({
        ...fallbackPlan,
        warning: `Gemini API failed (${response.status}). Displaying computed local diet instead.`
      });
    }

    const data = await response.json();
    const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

    if (!replyText) {
      throw new Error("Empty response from Gemini API");
    }

    // Clean JSON ticks if model returned markdown
    let cleanText = replyText.trim();
    if (cleanText.startsWith("```")) {
      cleanText = cleanText.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
    }

    const parsedPlan = JSON.parse(cleanText);
    return NextResponse.json(parsedPlan);
  } catch (error: any) {
    console.error("Diet API error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}

// BMR and Macro math calculator fallback
function calculateFallbackDiet(
  w: number,
  h: number,
  a: number,
  gender: string,
  dietType: string,
  goal: string,
  cuisine: string
) {
  // Mifflin-St Jeor BMR
  let bmr = 10 * w + 6.25 * h - 5 * a;
  if (gender.toLowerCase() === "male") {
    bmr += 5;
  } else {
    bmr -= 161;
  }

  // Active TDEE (Moderately active = BMR * 1.5)
  let tdee = Math.round(bmr * 1.5);

  let calTarget = tdee;
  let pTarget = Math.round(w * 2.0); // 2g per kg default

  const goalLower = goal.toLowerCase();
  if (goalLower.includes("loss") || goalLower.includes("lose")) {
    calTarget = tdee - 450;
    pTarget = Math.round(w * 2.2); // higher protein to preserve muscle on deficit
  } else if (goalLower.includes("gain") || goalLower.includes("bulk")) {
    calTarget = tdee + 350;
    pTarget = Math.round(w * 1.8); // slight surplus, moderate protein
  }

  // Ensure minimum calories
  calTarget = Math.max(1200, calTarget);

  // 25% fats
  const fTarget = Math.round((calTarget * 0.25) / 9);

  // Remaining is carbs
  const cTarget = Math.round((calTarget - pTarget * 4 - fTarget * 9) / 4);

  const isVeg = dietType.toLowerCase().includes("vegetarian") || dietType.toLowerCase().includes("vegan");
  const isIndian = cuisine.toLowerCase().includes("indian") || cuisine.toLowerCase().includes("mix");

  // Localized Meal Templates
  let meals: any[] = [];
  if (isIndian) {
    if (isVeg) {
      meals = [
        {
          time: "08:30 AM",
          name: "Breakfast",
          emoji: "🥣",
          items: [
            "Oats Upma (50g oats cooked with onions, carrots, and peas)",
            "Paneer Bhurji (75g low-fat paneer cooked with tomatoes and spices)",
            "1 glass of double-toned milk or unsweetened almond milk"
          ],
          calories: Math.round(calTarget * 0.25),
          protein: Math.round(pTarget * 0.25)
        },
        {
          time: "01:30 PM",
          name: "Lunch",
          emoji: "🍛",
          items: [
            "2 Whole Wheat Rotis or 1.5 cups of boiled brown rice",
            "1.5 cups of Dal Tadka (Moong or Masoor)",
            "1 cup of mixed vegetable sabzi (gobhi, beans, carrots)",
            "1 cup of fresh curd (yogurt) or cucumber raita"
          ],
          calories: Math.round(calTarget * 0.35),
          protein: Math.round(pTarget * 0.30)
        },
        {
          time: "05:30 PM",
          name: "Post-Workout Snack",
          emoji: "🥜",
          items: [
            "Roasted Chana (40g) or roasted peanuts (30g)",
            "1 scoop of Whey Protein in water (or 1 cup of boiled sprouts salad)"
          ],
          calories: Math.round(calTarget * 0.15),
          protein: Math.round(pTarget * 0.25)
        },
        {
          time: "08:30 PM",
          name: "Dinner",
          emoji: "🍲",
          items: [
            "Grilled Paneer Tikka (150g low-fat paneer marinated in curd and spices)",
            "1 large bowl of mixed green salad with lemon dressing",
            "1 cup of steamed broccoli or stir-fried bell peppers"
          ],
          calories: Math.round(calTarget * 0.25),
          protein: Math.round(pTarget * 0.20)
        }
      ];
    } else {
      // Indian Non-Veg
      meals = [
        {
          time: "08:30 AM",
          name: "Breakfast",
          emoji: "🍳",
          items: [
            "Masala Egg Scramble (3 Egg Whites + 1 Whole Egg cooked with onions, green chillies)",
            "2 slices of Whole Wheat Toast (dry toasted)",
            "1 cup of hot tea or coffee with skimmed milk (no sugar)"
          ],
          calories: Math.round(calTarget * 0.25),
          protein: Math.round(pTarget * 0.25)
        },
        {
          time: "01:30 PM",
          name: "Lunch",
          emoji: "🍛",
          items: [
            "Indian-style Chicken Curry (150g skinless chicken breast cooked in tomato-onion gravy)",
            "1.5 cups of steamed Basmati rice or 2 whole wheat rotis",
            "1 bowl of green cucumber-tomato salad",
            "1 cup of light buttermilk (chaas) with roasted cumin"
          ],
          calories: Math.round(calTarget * 0.35),
          protein: Math.round(pTarget * 0.30)
        },
        {
          time: "05:30 PM",
          name: "Post-Workout Snack",
          emoji: "🥤",
          items: [
            "1 scoop of Whey Protein in water",
            "1 medium banana or 1 apple",
            "Handful of almonds (10-12 pieces)"
          ],
          calories: Math.round(calTarget * 0.15),
          protein: Math.round(pTarget * 0.25)
        },
        {
          time: "08:30 PM",
          name: "Dinner",
          emoji: "🐟",
          items: [
            "Tandoori Fish Tikka or Grilled Chicken (150g cooked in minimal oil)",
            "1 cup of sautéed spinach and mushrooms",
            "1 cup of hot lentil soup (masoor dal soup)"
          ],
          calories: Math.round(calTarget * 0.25),
          protein: Math.round(pTarget * 0.20)
        }
      ];
    }
  } else {
    // Global/Continental
    if (isVeg) {
      meals = [
        {
          time: "08:30 AM",
          name: "Breakfast",
          emoji: "🥣",
          items: [
            "Oatmeal (60g Rolled Oats cooked in double-toned milk)",
            "1 tbsp of organic Peanut Butter mixed in",
            "1 scoop of Plant Protein or Soy Protein isolate"
          ],
          calories: Math.round(calTarget * 0.25),
          protein: Math.round(pTarget * 0.25)
        },
        {
          time: "01:30 PM",
          name: "Lunch",
          emoji: "🥗",
          items: [
            "Sautéed Tofu Steak (150g firm tofu seasoned with salt, pepper, garlic)",
            "1 cup of cooked quinoa or sweet potato mash",
            "1 large bowl of mixed green salad with olive oil dressing",
            "1/2 avocado sliced"
          ],
          calories: Math.round(calTarget * 0.35),
          protein: Math.round(pTarget * 0.30)
        },
        {
          time: "05:30 PM",
          name: "Post-Workout Snack",
          emoji: "🥤",
          items: [
            "1 cup of Greek yogurt (low fat)",
            "1 cup of mixed berries (blueberries/strawberries)",
            "15g walnuts"
          ],
          calories: Math.round(calTarget * 0.15),
          protein: Math.round(pTarget * 0.25)
        },
        {
          time: "08:30 PM",
          name: "Dinner",
          emoji: "🍲",
          items: [
            "Lentil and Vegetable Stew (1.5 cups cooked Moong/Brown lentils)",
            "Steamed asparagus and baby carrots (1 cup)",
            "1 slice of sourdough toast"
          ],
          calories: Math.round(calTarget * 0.25),
          protein: Math.round(pTarget * 0.20)
        }
      ];
    } else {
      // Global Non-Veg
      meals = [
        {
          time: "08:30 AM",
          name: "Breakfast",
          emoji: "🍳",
          items: [
            "3 Boiled Egg Whites + 2 Whole Eggs scrambled",
            "1 cup of oatmeal cooked in water with cinnamon",
            "1 cup of black coffee or green tea"
          ],
          calories: Math.round(calTarget * 0.25),
          protein: Math.round(pTarget * 0.25)
        },
        {
          time: "01:30 PM",
          name: "Lunch",
          emoji: "🥗",
          items: [
            "Grilled Chicken Breast (150g seasoned with herbs)",
            "1 cup of cooked brown rice or baked sweet potato",
            "Steamed green beans and broccoli with lemon juice",
            "1 tsp olive oil"
          ],
          calories: Math.round(calTarget * 0.35),
          protein: Math.round(pTarget * 0.30)
        },
        {
          time: "05:30 PM",
          name: "Post-Workout Snack",
          emoji: "🥤",
          items: [
            "1 scoop of Whey Protein in water",
            "1 cup of sliced pineapple or banana",
            "Handful of almonds"
          ],
          calories: Math.round(calTarget * 0.15),
          protein: Math.round(pTarget * 0.25)
        },
        {
          time: "08:30 PM",
          name: "Dinner",
          emoji: "🐟",
          items: [
            "Pan-seared Salmon or Tilapia filet (150g)",
            "1 large bowl of mixed spinach, cucumber, and pepper salad",
            "1 cup of roasted asparagus"
          ],
          calories: Math.round(calTarget * 0.25),
          protein: Math.round(pTarget * 0.20)
        }
      ];
    }
  }

  return {
    calories_target: calTarget,
    protein_target_g: pTarget,
    carbs_target_g: cTarget,
    fats_target_g: fTarget,
    vegetarian: isVeg,
    tips: [
      "💧 Hydration: Drink 3-4 liters of water daily to maintain metabolic rate and muscle fullness.",
      "⏱️ Nutrient Timing: Consume your post-workout snack/shake within 45 minutes of finishing training.",
      "🍳 Quality Sourcing: Ensure meals are cooked with minimal refined oils (prefer cold-pressed mustard, olive oil, or ghee)."
    ],
    meals
  };
}
