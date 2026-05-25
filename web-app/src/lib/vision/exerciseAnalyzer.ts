import { anglesSummary, Point } from './angleUtils';

export type Issue = { code: string; message: string; severity: "warning" | "error" };

export type AnalysisResult = {
  exercise: string;
  issues: Issue[];
  score: number;
  rep_count: number;
  phase: "up" | "down" | "lockout" | "unknown";
  angles: Record<string, number>;
  suggestions: string[];
};

export type AggregateSummary = {
  exercise: string;
  totalReps: number;
  finalScore: number;
  topIssues: { code: string; message: string; count: number }[];
  suggestions: string[];
};

function isSideVisible(landmarks: Record<string, Point | undefined>, side: "left" | "right", joints: string[]): boolean {
  return joints.every((joint) => {
    const pt = landmarks[`${side}_${joint}`];
    return pt !== undefined && pt.visibility !== undefined && pt.visibility >= 0.5;
  });
}

export function checkExerciseVisibility(exercise: string, landmarks: Record<string, Point | undefined>): { visible: boolean; message: string } {
  if (Object.keys(landmarks).length === 0) {
    return { visible: true, message: "" };
  }

  const ex = exercise.toLowerCase().trim();
  let joints: string[] = [];
  let name = "";

  if (ex === "squat" || ex === "deadlift") {
    joints = ["hip", "knee", "ankle"];
    name = "lower body (hips, knees, ankles)";
  } else if (ex === "bicep_curl" || ex === "overhead_press") {
    joints = ["shoulder", "elbow", "wrist"];
    name = "upper body (shoulders, elbows, wrists)";
  } else if (ex === "pushup" || ex === "plank") {
    joints = ["shoulder", "elbow", "wrist", "hip"];
    name = "torso and arms (shoulders, elbows, wrists, hips)";
  } else if (ex === "cable_row") {
    joints = ["shoulder", "elbow", "wrist", "hip"];
    name = "upper body and hips (shoulders, elbows, wrists, hips)";
  } else {
    return { visible: true, message: "" };
  }

  const leftOk = isSideVisible(landmarks, "left", joints);
  const rightOk = isSideVisible(landmarks, "right", joints);

  if (!leftOk && !rightOk) {
    return {
      visible: false,
      message: `Adjust camera. Ensure your ${name} is fully visible.`
    };
  }

  return { visible: true, message: "" };
}

class RepCounter {
  downThreshold: number;
  upThreshold: number;
  state: "up" | "down";
  count: number;
  
  // Calibration & Accuracy attributes
  isCalibrated: boolean;
  calibrationFrames: number;
  requiredCalibrationFrames: number;
  lastStateChangeTime: number;
  minRepDurationMs: number;

  constructor(downThreshold: number, upThreshold: number, minRepDurationMs: number = 600) {
    this.downThreshold = downThreshold;
    this.upThreshold = upThreshold;
    this.state = "up";
    this.count = 0;
    this.isCalibrated = false;
    this.calibrationFrames = 0;
    this.requiredCalibrationFrames = 12; // ~400ms at 30 fps
    this.lastStateChangeTime = 0;
    this.minRepDurationMs = minRepDurationMs;
  }

  reset() {
    this.count = 0;
    this.state = "up";
    this.isCalibrated = false;
    this.calibrationFrames = 0;
    this.lastStateChangeTime = 0;
  }

  update(angle: number): { count: number; phase: "up" | "down"; isCalibrated: boolean } {
    // 1. Ready Pose Calibration (Stand or position still in start phase)
    if (!this.isCalibrated) {
      const isNearStartingPose = angle >= (this.upThreshold - 15);
      if (isNearStartingPose) {
        this.calibrationFrames += 1;
        if (this.calibrationFrames >= this.requiredCalibrationFrames) {
          this.isCalibrated = true;
        }
      } else {
        this.calibrationFrames = 0;
      }
      return { count: this.count, phase: "up", isCalibrated: this.isCalibrated };
    }

    // 2. Standard rep state machine
    const now = Date.now();
    if (this.state === "up" && angle <= this.downThreshold) {
      this.state = "down";
      this.lastStateChangeTime = now;
    } else if (this.state === "down" && angle >= this.upThreshold) {
      const duration = now - this.lastStateChangeTime;
      // Filter out rapid accidental jitters (min duration 600ms, max 7000ms)
      if (duration >= this.minRepDurationMs && duration < 7000) {
        this.state = "up";
        this.count += 1;
      } else {
        // Discard rep (reset state but do not increment count)
        this.state = "up";
      }
      this.lastStateChangeTime = now;
    }
    return { count: this.count, phase: this.state, isCalibrated: true };
  }
}

// Jitter filter using simple sliding window moving average
class AngleFilter {
  private values: number[] = [];
  private windowSize: number;

  constructor(windowSize: number = 5) {
    this.windowSize = windowSize;
  }

  filter(value: number): number {
    this.values.push(value);
    if (this.values.length > this.windowSize) {
      this.values.shift();
    }
    const sum = this.values.reduce((a, b) => a + b, 0);
    return sum / this.values.length;
  }

  reset() {
    this.values = [];
  }
}

function computeScore(issues: Issue[]): number {
  let score = 100;
  for (const issue of issues) {
    if (issue.code === "CALIBRATING") continue; // Do not penalize score during calibration
    if (issue.severity === "error") score -= 15;
    else if (issue.severity === "warning") score -= 7;
  }
  return Math.max(0, Math.min(100, score));
}

function issue(code: string, message: string, severity: "warning" | "error" = "warning"): Issue {
  return { code, message, severity };
}

// Global rep counters for current session
const squatCounter = new RepCounter(100, 155);
const curlCounter = new RepCounter(60, 150);
const pushupCounter = new RepCounter(95, 150);
const pressCounter = new RepCounter(85, 150);
const rowCounter = new RepCounter(85, 145);
const deadliftCounter = new RepCounter(95, 160);

// Global Plank Hold counters (frames)
let plankFramesCount = 0;
let plankHoldSeconds = 0;

// Temporal filters for squat
const squatKneeFilter = new AngleFilter(5);
const squatHipFilter = new AngleFilter(5);
const squatLeanFilter = new AngleFilter(5);

// Temporal filters for bicep curl
const curlElbowFilter = new AngleFilter(5);
const curlLeanFilter = new AngleFilter(5);

// Temporal filters for pushups
const pushupElbowFilter = new AngleFilter(5);
const pushupHipFilter = new AngleFilter(5);

// Temporal filters for overhead press
const pressElbowLFilter = new AngleFilter(5);
const pressElbowRFilter = new AngleFilter(5);
const pressLeanFilter = new AngleFilter(5);

// Temporal filters for cable row
const rowElbowFilter = new AngleFilter(5);
const rowLeanFilter = new AngleFilter(5);

// Temporal filters for deadlift
const deadliftHipFilter = new AngleFilter(5);
const deadliftLeanFilter = new AngleFilter(5);

// Temporal filters for plank
const plankHipFilter = new AngleFilter(5);
const plankLeanFilter = new AngleFilter(5);

export function analyzeSquat(landmarks: Record<string, Point | undefined>, resetCounter: boolean = false): AnalysisResult {
  if (resetCounter) {
    squatCounter.reset();
    squatKneeFilter.reset();
    squatHipFilter.reset();
    squatLeanFilter.reset();
  }

  const issues: Issue[] = [];
  const suggestions: string[] = [];
  const th = { min_depth_angle: 120, parallel_angle: 90, back_lean_warning: 25, back_lean_error: 40 };

  const ang = anglesSummary(landmarks);
  const lKnee = ang["left_knee_angle"] || 180;
  const rKnee = ang["right_knee_angle"] || 180;
  const rawKnee = (lKnee + rKnee) / 2;
  const avgKnee = squatKneeFilter.filter(rawKnee);

  const lHip = ang["left_hip_angle"] || 180;
  const rHip = ang["right_hip_angle"] || 180;
  const rawHip = (lHip + rHip) / 2;
  const avgHip = squatHipFilter.filter(rawHip);

  const rawBackLean = ang["back_lean_deg"] || 0;
  const backLean = squatLeanFilter.filter(rawBackLean);

  const { count: repCount, phase, isCalibrated } = squatCounter.update(avgKnee);

  if (!isCalibrated) {
    issues.push(issue("CALIBRATING", "Hold starting pose (standing upright) to calibrate camera.", "warning"));
    suggestions.push("Stand tall and still for a brief moment to calibrate the tracker.");
  }

  if (avgKnee > th.min_depth_angle) {
    issues.push(issue("DEPTH_INSUFFICIENT", "Not going deep enough — aim to get your thighs parallel to the floor or below.", "error"));
    suggestions.push("Focus on sitting back and down. Aim for thigh parallel or below.");
  } else if (avgKnee > th.parallel_angle) {
    issues.push(issue("DEPTH_SHALLOW", "Good depth but try to hit parallel — hip crease level with or below the knee.", "warning"));
  }

  if (backLean > th.back_lean_error) {
    issues.push(issue("EXCESSIVE_FORWARD_LEAN", "Keep your back straight — you're leaning too far forward.", "error"));
    suggestions.push("Brace your core. Look slightly upward. Push the floor away, not forward.");
  } else if (backLean > th.back_lean_warning) {
    issues.push(issue("SLIGHT_FORWARD_LEAN", "Slight forward lean detected — keep your chest up.", "warning"));
    suggestions.push("Keep your chest tall and brace your abs throughout the movement.");
  }

  if (issues.length === 0) {
    suggestions.push("Excellent form! Maintain this technique.");
  }

  return {
    exercise: "squat",
    issues,
    score: computeScore(issues),
    rep_count: repCount,
    phase,
    angles: { avg_knee: Math.round(avgKnee), avg_hip: Math.round(avgHip), back_lean: Math.round(backLean) },
    suggestions,
  };
}

export function analyzeBicepCurl(landmarks: Record<string, Point | undefined>, resetCounter: boolean = false): AnalysisResult {
  if (resetCounter) {
    curlCounter.reset();
    curlElbowFilter.reset();
    curlLeanFilter.reset();
  }

  const issues: Issue[] = [];
  const suggestions: string[] = [];
  const th = { full_curl_angle: 40, full_extension_angle: 160, shoulder_sway_max: 20 };

  const ang = anglesSummary(landmarks);
  const lElbow = ang["left_elbow_angle"] || 160;
  const rElbow = ang["right_elbow_angle"] || 160;
  const rawElbow = (lElbow + rElbow) / 2;
  const avgElbow = curlElbowFilter.filter(rawElbow);

  const rawBackLean = ang["back_lean_deg"] || 0;
  const backLean = curlLeanFilter.filter(rawBackLean);

  const { count: repCount, phase, isCalibrated } = curlCounter.update(avgElbow);

  if (!isCalibrated) {
    issues.push(issue("CALIBRATING", "Hold starting pose (arms fully straight) to calibrate camera.", "warning"));
    suggestions.push("Stand tall and fully extend your arms downwards to calibrate the tracker.");
  }

  if (phase === "down" && avgElbow < th.full_extension_angle) {
    issues.push(issue("INCOMPLETE_EXTENSION", "Don't cut the rep short at the bottom — fully extend your arms.", "warning"));
    suggestions.push("Lower the weight all the way down to full arm extension every rep.");
  }

  if (phase === "up" && avgElbow > th.full_curl_angle) {
    issues.push(issue("INCOMPLETE_CURL", "Curl higher — bring the weight up until your forearm is vertical.", "warning"));
  }

  if (backLean > th.shoulder_sway_max) {
    issues.push(issue("BODY_SWING", "You're swinging your body to lift the weight — reduce the load and use strict form.", "error"));
    suggestions.push("Pin your elbows to your sides. If you have to swing, the weight is too heavy.");
  }

  if (issues.length === 0) {
    suggestions.push("Great curl mechanics! Keep the elbows fixed and the movement controlled.");
  }

  return {
    exercise: "bicep_curl",
    issues,
    score: computeScore(issues),
    rep_count: repCount,
    phase,
    angles: { avg_elbow: Math.round(avgElbow), back_lean: Math.round(backLean) },
    suggestions,
  };
}

export function analyzePushup(landmarks: Record<string, Point | undefined>, resetCounter: boolean = false): AnalysisResult {
  if (resetCounter) {
    pushupCounter.reset();
    pushupElbowFilter.reset();
    pushupHipFilter.reset();
  }

  const issues: Issue[] = [];
  const suggestions: string[] = [];
  const th = { min_depth_angle: 110, straight_hip_min: 155, straight_hip_max: 185 };

  const ang = anglesSummary(landmarks);
  const lElbow = ang["left_elbow_angle"] || 160;
  const rElbow = ang["right_elbow_angle"] || 160;
  const rawElbow = (lElbow + rElbow) / 2;
  const avgElbow = pushupElbowFilter.filter(rawElbow);

  const lHip = ang["left_hip_angle"] || 180;
  const rHip = ang["right_hip_angle"] || 180;
  const rawHip = (lHip + rHip) / 2;
  const avgHip = pushupHipFilter.filter(rawHip);

  const { count: repCount, phase, isCalibrated } = pushupCounter.update(avgElbow);

  if (!isCalibrated) {
    issues.push(issue("CALIBRATING", "Get into high plank position (arms straight) to calibrate camera.", "warning"));
    suggestions.push("Hold a straight, high plank starting posture to calibrate the tracker.");
  }

  if (phase === "down" && avgElbow > th.min_depth_angle) {
    issues.push(issue("SHALLOW_PUSHUP", "Lower your chest more — try to bend your elbows to 90 degrees or less.", "warning"));
    suggestions.push("Go lower. Keep your body rigid and lower your chest to about a fist's height from the floor.");
  }

  if (avgHip < th.straight_hip_min) {
    issues.push(issue("SAGGING_HIPS", "Hips are sagging — keep your core tight and maintain a straight line.", "error"));
    suggestions.push("Squeeze your glutes and brace your abs to prevent your hips from sagging.");
  } else if (avgHip > th.straight_hip_max) {
    issues.push(issue("PIKED_HIPS", "Hips are too high — flatten your body into a straight plank line.", "warning"));
    suggestions.push("Lower your hips so your body forms a straight line from head to heels.");
  }

  if (issues.length === 0) {
    suggestions.push("Excellent push-up technique! Keep your core braced and shoulders stable.");
  }

  return {
    exercise: "pushup",
    issues,
    score: computeScore(issues),
    rep_count: repCount,
    phase,
    angles: { avg_elbow: Math.round(avgElbow), avg_hip: Math.round(avgHip) },
    suggestions,
  };
}

export function analyzeOverheadPress(landmarks: Record<string, Point | undefined>, resetCounter: boolean = false): AnalysisResult {
  if (resetCounter) {
    pressCounter.reset();
    pressElbowLFilter.reset();
    pressElbowRFilter.reset();
    pressLeanFilter.reset();
  }

  const issues: Issue[] = [];
  const suggestions: string[] = [];
  const th = { lockout_angle_min: 155, asymmetry_threshold: 20 };

  const ang = anglesSummary(landmarks);
  const lElbowRaw = ang["left_elbow_angle"] || 160;
  const rElbowRaw = ang["right_elbow_angle"] || 160;
  const lElbow = pressElbowLFilter.filter(lElbowRaw);
  const rElbow = pressElbowRFilter.filter(rElbowRaw);
  const avgElbow = (lElbow + rElbow) / 2;

  const rawBackLean = ang["back_lean_deg"] || 0;
  const backLean = pressLeanFilter.filter(rawBackLean);

  const { count: repCount, phase, isCalibrated } = pressCounter.update(avgElbow);

  if (!isCalibrated) {
    issues.push(issue("CALIBRATING", "Lock arms out overhead or stand in start posture to calibrate camera.", "warning"));
    suggestions.push("Push your arms straight up or hold a solid press starting posture to calibrate.");
  }

  if (phase === "up" && avgElbow < th.lockout_angle_min) {
    issues.push(issue("INCOMPLETE_LOCKOUT", "Press fully overhead — lock out your elbows at the top.", "warning"));
    suggestions.push("Push the weight all the way up until your arms are fully straight overhead.");
  }

  const elbowDiff = Math.abs(lElbow - rElbow);
  if (elbowDiff > th.asymmetry_threshold) {
    issues.push(issue("ASYMMETRIC_PRESS", "Unbalanced press — ensure both arms are pressing evenly.", "warning"));
    suggestions.push("Focus on pressing both arms at the exact same speed and height.");
  }

  if (backLean > 25) {
    issues.push(issue("EXCESSIVE_ARCH", "Leaning back too much — keep your torso vertical to protect your spine.", "error"));
    suggestions.push("Keep your ribs down, brace your core, and squeeze your glutes to stay upright.");
  }

  if (issues.length === 0) {
    suggestions.push("Perfect overhead press! Clean lockout and solid trunk stability.");
  }

  return {
    exercise: "overhead_press",
    issues,
    score: computeScore(issues),
    rep_count: repCount,
    phase,
    angles: { left_elbow: Math.round(lElbow), right_elbow: Math.round(rElbow), back_lean: Math.round(backLean) },
    suggestions,
  };
}

export function analyzeCableRow(landmarks: Record<string, Point | undefined>, resetCounter: boolean = false): AnalysisResult {
  if (resetCounter) {
    rowCounter.reset();
    rowElbowFilter.reset();
    rowLeanFilter.reset();
  }

  const issues: Issue[] = [];
  const suggestions: string[] = [];
  const th = { min_pull_angle: 90, max_sway_angle: 25 };

  const ang = anglesSummary(landmarks);
  const lElbow = ang["left_elbow_angle"] || 160;
  const rElbow = ang["right_elbow_angle"] || 160;
  const rawElbow = (lElbow + rElbow) / 2;
  const avgElbow = rowElbowFilter.filter(rawElbow);

  const rawBackLean = ang["back_lean_deg"] || 0;
  const backLean = rowLeanFilter.filter(rawBackLean);

  const { count: repCount, phase, isCalibrated } = rowCounter.update(avgElbow);

  if (!isCalibrated) {
    issues.push(issue("CALIBRATING", "Sit tall with arms straight forward to calibrate camera.", "warning"));
    suggestions.push("Extend your arms straight forward and sit tall to calibrate the tracker.");
  }

  if (phase === "down" && avgElbow > th.min_pull_angle) {
    issues.push(issue("INCOMPLETE_ROW", "Pull the handle closer to your torso to fully engage your upper back.", "warning"));
    suggestions.push("Focus on squeezing your shoulder blades together and pulling elbows past your sides.");
  }

  if (backLean > th.max_sway_angle) {
    issues.push(issue("EXCESSIVE_SWING", "Using too much torso momentum — keep your back stable and pull with your back/arms.", "error"));
    suggestions.push("Keep your spine upright with a minimal 5-10 degree lean. Don't use body swing.");
  }

  if (issues.length === 0) {
    suggestions.push("Great rowing form! Clean pull and strong spinal stabilization.");
  }

  return {
    exercise: "cable_row",
    issues,
    score: computeScore(issues),
    rep_count: repCount,
    phase,
    angles: { avg_elbow: Math.round(avgElbow), back_lean: Math.round(backLean) },
    suggestions,
  };
}

export function analyzeDeadlift(landmarks: Record<string, Point | undefined>, resetCounter: boolean = false): AnalysisResult {
  if (resetCounter) {
    deadliftCounter.reset();
    deadliftHipFilter.reset();
    deadliftLeanFilter.reset();
  }

  const issues: Issue[] = [];
  const suggestions: string[] = [];
  const th = { lockout_hip_min: 165, back_arch_max: 20 };

  const ang = anglesSummary(landmarks);
  const lHip = ang["left_hip_angle"] || 180;
  const rHip = ang["right_hip_angle"] || 180;
  const rawHip = (lHip + rHip) / 2;
  const avgHip = deadliftHipFilter.filter(rawHip);

  const rawBackLean = ang["back_lean_deg"] || 0;
  const backLean = deadliftLeanFilter.filter(rawBackLean);

  const { count: repCount, phase, isCalibrated } = deadliftCounter.update(avgHip);

  if (!isCalibrated) {
    issues.push(issue("CALIBRATING", "Stand tall at the top to calibrate camera.", "warning"));
    suggestions.push("Stand tall and straight at the top to calibrate the tracker.");
  }

  if (phase === "up" && avgHip < th.lockout_hip_min) {
    issues.push(issue("INCOMPLETE_LOCKOUT", "Finish the lift — stand tall and push your hips forward at the top.", "warning"));
    suggestions.push("Fully extend your hips and stand straight at the top of the lift without leaning backward.");
  }

  if (phase === "up" && backLean > th.back_arch_max) {
    issues.push(issue("HYPEREXTENSION", "Hyperextension at top — don't lean back at the lockout; stand vertical.", "warning"));
    suggestions.push("Lockout by squeezing your glutes and quads. Avoid hyperextending your lower back.");
  }

  if (phase === "down" && backLean > 45) {
    issues.push(issue("ROUNDED_BACK", "Rounded back detected — keep your spine flat and chest up during the pull.", "error"));
    suggestions.push("Pull your shoulder blades down and back. Keep the bar close to your shins.");
  }

  if (issues.length === 0) {
    suggestions.push("Solid deadlift form! Keep pushing through your heels and packing your lats.");
  }

  return {
    exercise: "deadlift",
    issues,
    score: computeScore(issues),
    rep_count: repCount,
    phase,
    angles: { avg_hip: Math.round(avgHip), back_lean: Math.round(backLean) },
    suggestions,
  };
}

export function analyzePlank(landmarks: Record<string, Point | undefined>, resetCounter: boolean = false): AnalysisResult {
  if (resetCounter) {
    plankFramesCount = 0;
    plankHoldSeconds = 0;
    plankHipFilter.reset();
    plankLeanFilter.reset();
  }

  const issues: Issue[] = [];
  const suggestions: string[] = [];
  const th = { straight_hip_min: 160, straight_hip_max: 188, flat_torso_max: 20 };

  const ang = anglesSummary(landmarks);
  const lHip = ang["left_hip_angle"] || 180;
  const rHip = ang["right_hip_angle"] || 180;
  const rawHip = (lHip + rHip) / 2;
  const avgHip = plankHipFilter.filter(rawHip);

  const rawBackLean = ang["back_lean_deg"] || 0;
  const backLean = plankLeanFilter.filter(rawBackLean);

  // Check posture errors
  if (avgHip < th.straight_hip_min) {
    issues.push(issue("SAGGING_HIPS", "Hips are sagging — brace your core and lift your lower back.", "error"));
    suggestions.push("Squeeze your glutes and pull your navel to your spine to lift your hips.");
  } else if (avgHip > th.straight_hip_max) {
    issues.push(issue("PIKED_HIPS", "Hips are too high — keep your body in a flat, straight plank line.", "warning"));
    suggestions.push("Lower your hips until your body is level from shoulders to ankles.");
  }

  if (Math.abs(backLean) > th.flat_torso_max) {
    issues.push(issue("COLLAPSED_SHOULDERS", "Torso is not horizontal — keep your chest active and press up away from elbow base.", "warning"));
  }

  // Plank time calculation: increment seconds if posture has no errors
  let phase: "up" | "down" | "lockout" | "unknown" = "unknown";
  if (issues.length === 0) {
    phase = "lockout"; // lockout represents a solid plank hold
    plankFramesCount += 1;
    if (plankFramesCount >= 30) { // Assuming ~30 fps evaluation rate
      plankHoldSeconds += 1;
      plankFramesCount = 0;
    }
  } else {
    phase = "unknown";
  }

  if (issues.length === 0) {
    suggestions.push("Perfect plank hold! Maintain this solid alignment.");
  }

  return {
    exercise: "plank",
    issues,
    score: computeScore(issues),
    rep_count: plankHoldSeconds, // rep_count displays hold duration in seconds
    phase,
    angles: { avg_hip: Math.round(avgHip), back_lean: Math.round(backLean) },
    suggestions,
  };
}

const ANALYZERS: Record<string, (l: any, r: boolean) => AnalysisResult> = {
  squat: analyzeSquat,
  bicep_curl: analyzeBicepCurl,
  pushup: analyzePushup,
  overhead_press: analyzeOverheadPress,
  cable_row: analyzeCableRow,
  deadlift: analyzeDeadlift,
  plank: analyzePlank,
};

export function analyzeExercise(exerciseName: string, landmarks: Record<string, Point | undefined>, resetCounter: boolean = false): AnalysisResult {
  const key = exerciseName.toLowerCase().trim();
  const analyzer = ANALYZERS[key];
  
  if (!analyzer) {
    return {
      exercise: exerciseName,
      issues: [issue("UNKNOWN_EXERCISE", `No analyzer found for '${exerciseName}'.`, "warning")],
      score: 50,
      rep_count: 0,
      phase: "unknown",
      angles: {},
      suggestions: [`Supported exercises: squat, bicep_curl, pushup, overhead_press, cable_row, deadlift, plank`],
    };
  }
  
  if (resetCounter) {
    return analyzer(landmarks, true);
  }

  // Visibility check: If not visible, return early and do not pass to analyzer
  const visCheck = checkExerciseVisibility(key, landmarks);
  if (!visCheck.visible) {
    let currentReps = 0;
    if (key === "squat") currentReps = squatCounter.count;
    else if (key === "bicep_curl") currentReps = curlCounter.count;
    else if (key === "pushup") currentReps = pushupCounter.count;
    else if (key === "overhead_press") currentReps = pressCounter.count;
    else if (key === "cable_row") currentReps = rowCounter.count;
    else if (key === "deadlift") currentReps = deadliftCounter.count;
    else if (key === "plank") currentReps = plankHoldSeconds;

    return {
      exercise: key,
      issues: [issue("INSUFFICIENT_VISIBILITY", visCheck.message, "warning")],
      score: 0,
      rep_count: currentReps,
      phase: "unknown",
      angles: {},
      suggestions: [visCheck.message, "Position your camera so your full body is in the frame."],
    };
  }
  
  return analyzer(landmarks, false);
}

export function aggregateVideoAnalysis(frameResults: AnalysisResult[]): AggregateSummary | null {
  if (!frameResults || frameResults.length === 0) return null;

  const exercise = frameResults[frameResults.length - 1].exercise;
  const totalReps = frameResults[frameResults.length - 1].rep_count;
  const scores = frameResults.map(r => r.score);
  const finalScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

  const issueCounts: Record<string, number> = {};
  const issueMessages: Record<string, string> = {};

  for (const r of frameResults) {
    for (const iss of r.issues) {
      issueCounts[iss.code] = (issueCounts[iss.code] || 0) + 1;
      issueMessages[iss.code] = iss.message;
    }
  }

  const topIssues = Object.keys(issueCounts)
    .map(code => ({ code, count: issueCounts[code], message: issueMessages[code] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const seenSugg = new Set<string>();
  const suggestions: string[] = [];
  for (const r of frameResults) {
    for (const s of r.suggestions) {
      if (!seenSugg.has(s)) {
        seenSugg.add(s);
        suggestions.push(s);
      }
    }
  }

  return {
    exercise,
    totalReps,
    finalScore,
    topIssues,
    suggestions: suggestions.slice(0, 5),
  };
}
