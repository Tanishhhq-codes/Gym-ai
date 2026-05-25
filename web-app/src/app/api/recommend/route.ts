import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { exercise, totalReps, finalScore, topIssues = [], suggestions = [] } = body;

    if (!exercise) {
      return NextResponse.json({ error: "Missing exercise name" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      // Return a friendly warning response that contains a beautiful local mock analysis
      const fallbackReport = getFallbackRecommendation(exercise, topIssues, finalScore);
      return NextResponse.json({
        reply: fallbackReport,
        warning: "Developer Mode: Add GEMINI_API_KEY to your web-app/.env.local file to activate live Gemini AI generation."
      });
    }

    // Prepare a highly clinical kinesiologist prompt
    const prompt = `You are a world-class biomechanics specialist, clinical kinesiologist, and elite athletic performance coach.
    
Analyze the following real-time motion capture data collected via MediaPipe body tracking:

=====================================
EXERCISE TYPE: ${exercise.replace(/_/g, " ").toUpperCase()}
TOTAL COMPLETED REPS: ${totalReps}
OVERALL FORM SCORE: ${finalScore}/100
DETECTED FORM FAULTS (JOINT KINEMATICS):
${topIssues.map((issue: any) => `- Fault Code: ${issue.code} | Description: "${issue.message}" | Duration: Detected in ${issue.count} frames of motion`).join("\n") || "- No significant biomechanical faults detected. Movement is highly stable."}

SUGGESTIONS FROM TRACKING SYSTEM:
${suggestions.map((s: string) => `- "${s}"`).join("\n")}
=====================================

Deliver a comprehensive, professional, and detailed biomechanical feedback report. Your language should be highly clinical yet encouraging, using terms like "kinematic chain", "dorsiflexion", "moment arms", "force distribution", and "joint alignment".

Structure the report using these exact Markdown sections:

### 1. CLINICAL BIOMECHANICAL ANALYSIS
Explain *why* the detected joint faults occurred. Provide a deep anatomical analysis. Detail the specific muscle tight spots (e.g., gastrocnemius stiffness limiting ankle mobility) or muscle weaknesses (e.g., gluteus medius underactivity causing knee valgus) responsible for these errors. Be thorough and educational, explaining the muscular imbalances.

### 2. JOINT STRESS & INJURY RISK ASSESSMENT
Describe the physiological impact of these mistakes on the joints, ligaments, and tendons. For example, explain how excessive lumbar flexion under load increases shear stress on the L4-S1 vertebrae, or how knee valgus alters patellofemoral tracking. Detail the long-term wear and tear consequences.

### 3. TARGETED CORRECTIVE REHAB & ROUTINE
Provide a custom, step-by-step correction protocol. Suggest 2-3 highly specific mobility drills, stretches, or accessory exercises.
For each corrective exercise, specify:
- Exercise Name
- Biomechanical Target (what it fixes)
- Precise Loading Protocol (Sets, Reps, Hold Time)
- Coaching Cues (how to perform it with perfect form)

Avoid any greeting, introduction, or sign-off. Begin directly with the first section title. Make sure the response is comprehensive and detailed.`;

    // Fetch Google Gemini API (gemini-flash-latest)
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
          temperature: 0.6,
          maxOutputTokens: 8192,
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("Gemini API error:", errorData);
      // Fallback to local report if external API fails
      const fallbackReport = getFallbackRecommendation(exercise, topIssues, finalScore);
      return NextResponse.json({
        reply: fallbackReport,
        warning: `Gemini API failed (${response.status}). Displaying local expert advice instead.`
      });
    }

    const data = await response.json();
    const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

    if (!replyText) {
      throw new Error("Empty response from Gemini API");
    }

    return NextResponse.json({ reply: replyText });
  } catch (error: any) {
    console.error("API route error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}

function getFallbackRecommendation(exercise: string, topIssues: any[], score: number): string {
  let markdown = `### 1. CLINICAL BIOMECHANICAL ANALYSIS\n\n`;
  const exName = exercise.replace(/_/g, " ").toLowerCase();
  
  if (topIssues.length === 0) {
    markdown += `An analysis of the user's kinematic chain during the execution of the **${exName}** demonstrates optimal biomechanical alignment. Joint angles indicate appropriate load distribution, with symmetrical hip/knee tracking, straight-line spinal neutrality, and excellent scapular/elbow stability. There are no signs of neuromuscular compensations or mobility limitations.\n\n`;
  } else {
    markdown += `Biomechanical evaluation of your **${exName}** reveals several neuromuscular compensations along the kinetic chain. Joint angle discrepancies indicate specific movement restrictions:\n\n`;
    
    for (const issue of topIssues) {
      const code = issue.code;
      if (code === "DEPTH_INSUFFICIENT" || code === "DEPTH_SHALLOW") {
        markdown += `- **Ankle Dorsiflexion Limitation (Shallow Depth):** Stopping short of parallel indicates restriction in the talocrural joint (ankle), frequently caused by gastrocnemius/soleus stiffness, or underactive gluteal fibers failing to pull the pelvis deep into the squat pocket.\n`;
      } else if (code === "EXCESSIVE_FORWARD_LEAN" || code === "SLIGHT_FORWARD_LEAN") {
        markdown += `- **Lumbar Compensation (Torso Pitch):** Pitching the chest forward increases the moment arm at the hip joint. This is typically a compensation for poor ankle mobility, weak core stabilization (specifically transverus abdominis), or tight hip flexors that pull the pelvis into an anterior tilt.\n`;
      } else if (code === "INCOMPLETE_EXTENSION") {
        markdown += `- **Tricep Dominance (Incomplete Extension):** Stopping short of full elbow extension at the bottom limits the eccentric stretch of the biceps long head, reducing the motor unit recruitment and shifting the load away from target fibers.\n`;
      } else if (code === "INCOMPLETE_CURL") {
        markdown += `- **Limited Concentric Pull (Incomplete Curl):** Failing to contract the biceps fully at the peak limits tension in the short head. This indicates either excessive loading (ego lifting) or early fatigue of the brachioradialis.\n`;
      } else if (code === "BODY_SWING") {
        markdown += `- **Momentum Reliance (Shoulder Sway):** Hyperextending the spine to swing the weight indicates a failure of local stabilizer engagement. The body relies on torso leverage because the target biceps cannot overcome the weight's inertia.\n`;
      } else if (code === "SHALLOW_PUSHUP") {
        markdown += `- **Scapular Instability (Shallow Push-up):** Stopping elbow flexion before 90 degrees indicates underactive serratus anterior and chest stabilizers, or posterior shoulder capsule tightness restricting scapular retraction.\n`;
      } else if (code === "SAGGING_HIPS") {
        markdown += `- **Core Bracing Failure (Sagging Hips):** Hips dropping below the shoulder-heel line indicates an inability to create intra-abdominal pressure. The rectus abdominis and gluteus maximus are failing to hold the pelvis in a neutral posterior tilt.\n`;
      } else if (code === "PIKED_HIPS") {
        markdown += `- **Anterior Load Shift (Piked Hips):** Elevating the pelvis too high is a compensation mechanism to shift the body's center of mass onto the hamstrings and lower back, bypassing weak abdominal and pectoral stabilizers.\n`;
      } else if (code === "INCOMPLETE_LOCKOUT") {
        markdown += `- **Active Range Limitation (Incomplete Lockout):** Failing to fully straighten joints at the peak prevents complete muscle contraction and reduces structural joint stability under load.\n`;
      } else if (code === "ASYMMETRIC_PRESS") {
        markdown += `- **Bilateral Muscle Asymmetry:** Slower movement on one side suggests a strength discrepancy or rotator cuff mobility imbalance in the shoulder joint complex.\n`;
      } else if (code === "EXCESSIVE_ARCH") {
        markdown += `- **Spinal Hyperextension (Rib Flare):** Arching the back to press overhead indicates stiff latissimus dorsi or restricted glenohumeral mobility. The body arches to change the pressing angle, mimicking an incline chest press.\n`;
      } else if (code === "EXCESSIVE_SWING") {
        markdown += `- **Torso Lever Compensation (Cable Row):** Swinging the back to pull the row handle replaces active shoulder retraction and elbow flexion with lower-back leverage.\n`;
      } else if (code === "ROUNDED_BACK") {
        markdown += `- **Posterior Chain Collapse (Rounded Back):** Pulling with a curved lumbar or thoracic spine indicates tight hamstrings restricting the hip hinge, combined with underactive latissimus dorsi and erector spinae.\n`;
      } else if (code === "HYPEREXTENSION") {
        markdown += `- **Spinal Compression (Hyperextension):** Leaning backward at the top lockout of a deadlift shifts the weight's load off the hip extensors and directly onto the lumbar facet joints.\n`;
      }
    }
    markdown += `\n`;
  }

  markdown += `### 2. JOINT STRESS & INJURY RISK ASSESSMENT\n\n`;
  if (topIssues.length === 0) {
    markdown += `Maintaining proper biomechanical alignment significantly minimizes shear stress on articular surfaces, preserves ligamentous integrity, and prevents tendon wear. Proper kinetic chain alignment protects you from long-term injuries.\n\n`;
  } else {
    markdown += `Continuing to train with these kinematic errors poses significant injury risks:\n\n`;
    
    let risks = [];
    for (const issue of topIssues) {
      const code = issue.code;
      if (code === "DEPTH_INSUFFICIENT" || code === "DEPTH_SHALLOW") {
        risks.push("- **Patellofemoral Shear Stress:** Shallow squats concentrate joint forces at the knee cap, leading to patellar tendinitis or chondromalacia patellae.");
      } else if (code === "EXCESSIVE_FORWARD_LEAN" || code === "SLIGHT_FORWARD_LEAN" || code === "ROUNDED_BACK" || code === "EXCESSIVE_SWING" || code === "HYPEREXTENSION") {
        risks.push("- **Lumbar Shear Loading:** Flexing or hyperextending the spine under load places massive compressive pressure on the L4-S1 intervertebral discs, risking disc bulges, herniations, or muscular spasms.");
      } else if (code === "BODY_SWING" || code === "EXCESSIVE_ARCH" || code === "ASYMMETRIC_PRESS") {
        risks.push("- **Rotator Cuff Impingement:** Arching or twisting during upper-body movements reduces subacromial space, risking rotator cuff wear and bicipital tendinitis.");
      } else if (code === "SAGGING_HIPS") {
        risks.push("- **Facet Joint Compression:** Sagging during planks/push-ups shifts spinal load to the posterior facet joints, leading to lower-back hyperextension discomfort.");
      }
    }
    
    risks = Array.from(new Set(risks));
    if (risks.length === 0) {
      risks.push("- **Compromised Kinetic Chain:** Repetitive movement with poor joint angles causes muscle imbalances and micro-trauma inside connective tissues.");
    }
    markdown += risks.join("\n") + `\n\n`;
  }

  markdown += `### 3. TARGETED CORRECTIVE REHAB & ROUTINE\n\n`;
  markdown += `To reprogram your movement patterns and build functional range-of-motion, perform this corrective routine:\n\n`;
  
  if (exName.includes("squat") || exName.includes("deadlift")) {
    markdown += `1. **Heels-Elevated Goblet Squat**\n   - *Target:* Ankle Dorsiflexion Compensation & Core Alignment\n   - *Protocol:* 3 Sets x 12 Reps (Slow 3s descent)\n   - *Cue:* Stand with heels on a 1-inch plate. Squeeze a dumbbell to your chest. Sit straight down like a plumb line, keeping your chest tall.\n\n`;
    markdown += `2. **Wall Hip Flexor Stretch**\n   - *Target:* Psoas & Rectus Femoris Release\n   - *Protocol:* 3 Sets x 30 Seconds per leg\n   - *Cue:* Place your back knee against a wall, step the opposite foot forward. Tuck your tailbone to feel a deep stretch in the hip flexor.\n\n`;
    markdown += `3. **Deadbugs with Ribs Down**\n   - *Target:* Deep Intra-Abdominal Bracing\n   - *Protocol:* 3 Sets x 12 Reps (6 per leg, alternating)\n   - *Cue:* Lie on your back. Press your lower back completely flat against the floor. Extend opposite arm and leg while breathing out.\n`;
  } else if (exName.includes("curl") || exName.includes("row")) {
    markdown += `1. **Incline Bench Dumbbell Curls**\n   - *Target:* Elbow Flexor Isolation (Bicep Long Head)\n   - *Protocol:* 3 Sets x 12 Reps\n   - *Cue:* Set bench to 45 degrees. Let arms hang vertically. Curl the weight up while keeping elbows pinned to prevent shoulder assistance.\n\n`;
    markdown += `2. **Chest-Supported Dumbbell Rows**\n   - *Target:* Scapular Retractor Re-education\n   - *Protocol:* 3 Sets x 10 Reps (1s peak squeeze)\n   - *Cue:* Lie chest-down on an incline bench. Pull elbows wide and squeeze your shoulder blades together without moving your torso.\n\n`;
    markdown += `3. **Active Passive Dead Hangs**\n   - *Target:* Shoulder Joint Decompression\n   - *Protocol:* 3 Sets x 30 Second hold\n   - *Cue:* Hang from a bar. Alternately let your shoulders relax to ears (passive) and pull shoulder blades down away from ears (active).\n`;
  } else if (exName.includes("pushup") || exName.includes("plank")) {
    markdown += `1. **Hands-Elevated Bench Push-ups**\n   - *Target:* Scaled Range-of-Motion & Core Stability\n   - *Protocol:* 3 Sets x 10 Reps\n   - *Cue:* Place hands on a bench. Keep your body rigid like a steel rod. Lower your chest until it touches the bench, then push away.\n\n`;
    markdown += `2. **RKC Plank**\n   - *Target:* Deep Core & Pelvic Posterior Tilt Bracing\n   - *Protocol:* 3 Sets x 15 Seconds (Max Effort)\n   - *Cue:* Get into elbow plank. Squeeze glutes, pull elbows toward toes, and contract abs as hard as possible for total-body tension.\n\n`;
    markdown += `3. **Scapular Push-ups**\n   - *Target:* Serratus Anterior Strengthening\n   - *Protocol:* 3 Sets x 15 Reps\n   - *Cue:* In high plank, push the floor away to round your upper back, then lower your shoulder blades together. Keep arms straight.\n`;
  } else if (exName.includes("press")) {
    markdown += `1. **Half-Kneeling Overhead Dumbbell Press**\n   - *Target:* Lumbar Shear Mitigation & Spinal Verticality\n   - *Protocol:* 3 Sets x 8 Reps per arm\n   - *Cue:* Kneel on one knee. Press dumbbell overhead. Squeeze the glute of the kneeling leg to prevent arching your lower back.\n\n`;
    markdown += `2. **Chest-to-Wall Handstand Holds / Overhead Band Walks**\n   - *Target:* Rotator Cuff & Lower Trap Activation\n   - *Protocol:* 3 Sets x 30 Seconds\n   - *Cue:* Face the wall in a handstand or stretch a band overhead. Focus on shrugging shoulders up to ears to lock joint.\n\n`;
    markdown += `3. **Prone Y-T-W Exercises**\n   - *Target:* Mid-Thoracic Erector & Lower Trap Strengthening\n   - *Protocol:* 3 Sets x 12 Reps per shape\n   - *Cue:* Lie face down. Form Y, T, and W shapes with your arms, lifting hands off the floor by squeezing your shoulder blades together.\n`;
  } else {
    markdown += `1. **RKC Plank Core Bracing**\n   - *Target:* Pelvic Alignment & Core Tension\n   - *Protocol:* 3 Sets x 20 Seconds\n   - *Cue:* Maintain flat alignment while squeezing glutes and pulling elbows down.\n\n`;
    markdown += `2. **Wall Scapular Slides**\n   - *Target:* Scapulohumeral Rhythm Correction\n   - *Protocol:* 3 Sets x 12 Reps\n   - *Cue:* Lean back against a wall. Slide elbows and back of hands up and down the wall without letting joints pop off.\n`;
  }

  return markdown;
}
