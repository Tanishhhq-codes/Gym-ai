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

class RepCounter {
  downThreshold: number;
  upThreshold: number;
  state: "up" | "down";
  count: number;

  constructor(downThreshold: number, upThreshold: number) {
    this.downThreshold = downThreshold;
    this.upThreshold = upThreshold;
    this.state = "up";
    this.count = 0;
  }

  update(angle: number): { count: number; phase: "up" | "down" } {
    if (this.state === "up" && angle <= this.downThreshold) {
      this.state = "down";
    } else if (this.state === "down" && angle >= this.upThreshold) {
      this.state = "up";
      this.count += 1;
    }
    return { count: this.count, phase: this.state };
  }
}

function computeScore(issues: Issue[]): number {
  let score = 100;
  for (const issue of issues) {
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

export function analyzeSquat(landmarks: Record<string, Point | undefined>, resetCounter: boolean = false): AnalysisResult {
  if (resetCounter) {
    squatCounter.count = 0;
    squatCounter.state = "up";
  }

  const issues: Issue[] = [];
  const suggestions: string[] = [];
  const th = { min_depth_angle: 120, parallel_angle: 90, back_lean_warning: 25, back_lean_error: 40, knee_cave_ratio: 0.75 };

  const ang = anglesSummary(landmarks);
  const lKnee = ang["left_knee_angle"] || 180;
  const rKnee = ang["right_knee_angle"] || 180;
  const avgKnee = (lKnee + rKnee) / 2;

  const lHip = ang["left_hip_angle"] || 180;
  const rHip = ang["right_hip_angle"] || 180;
  const avgHip = (lHip + rHip) / 2;

  const backLean = ang["back_lean_deg"] || 0;

  const { count: repCount, phase } = squatCounter.update(avgKnee);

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
    angles: { avg_knee: avgKnee, avg_hip: avgHip, back_lean: backLean },
    suggestions,
  };
}

export function analyzeBicepCurl(landmarks: Record<string, Point | undefined>, resetCounter: boolean = false): AnalysisResult {
  if (resetCounter) {
    curlCounter.count = 0;
    curlCounter.state = "up";
  }

  const issues: Issue[] = [];
  const suggestions: string[] = [];
  const th = { full_curl_angle: 40, full_extension_angle: 160, shoulder_sway_max: 20 };

  const ang = anglesSummary(landmarks);
  const lElbow = ang["left_elbow_angle"] || 160;
  const rElbow = ang["right_elbow_angle"] || 160;
  const avgElbow = (lElbow + rElbow) / 2;
  const backLean = ang["back_lean_deg"] || 0;

  const { count: repCount, phase } = curlCounter.update(avgElbow);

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
    angles: { avg_elbow: avgElbow, back_lean: backLean },
    suggestions,
  };
}

const ANALYZERS: Record<string, (l: any, r: boolean) => AnalysisResult> = {
  squat: analyzeSquat,
  bicep_curl: analyzeBicepCurl,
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
      suggestions: [`Supported exercises: squat, bicep_curl`],
    };
  }
  
  return analyzer(landmarks, resetCounter);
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
