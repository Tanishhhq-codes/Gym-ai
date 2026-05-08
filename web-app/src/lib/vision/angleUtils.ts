export type Point = { x: number; y: number; z?: number; visibility?: number };

export function calculateAngle(a: Point, b: Point, c: Point): number {
  const ba = { x: a.x - b.x, y: a.y - b.y };
  const bc = { x: c.x - b.x, y: c.y - b.y };

  const dotProduct = ba.x * bc.x + ba.y * bc.y;
  const magBa = Math.sqrt(ba.x * ba.x + ba.y * ba.y);
  const magBc = Math.sqrt(bc.x * bc.x + bc.y * bc.y);

  let cosAngle = dotProduct / (magBa * magBc + 1e-8);
  cosAngle = Math.max(-1.0, Math.min(1.0, cosAngle)); // clip
  const angleRad = Math.acos(cosAngle);
  return (angleRad * 180) / Math.PI;
}

export function kneeAngle(hip: Point, knee: Point, ankle: Point): number {
  return calculateAngle(hip, knee, ankle);
}

export function hipAngle(shoulder: Point, hip: Point, knee: Point): number {
  return calculateAngle(shoulder, hip, knee);
}

export function backLeanAngle(shoulder: Point, hip: Point): number {
  const torsoVec = { x: shoulder.x - hip.x, y: shoulder.y - hip.y };
  const vertical = { x: 0.0, y: -1.0 }; // pointing straight up

  const dotProduct = torsoVec.x * vertical.x + torsoVec.y * vertical.y;
  const magTorso = Math.sqrt(torsoVec.x * torsoVec.x + torsoVec.y * torsoVec.y);
  const magVert = 1.0;

  let cosA = dotProduct / (magTorso * magVert + 1e-8);
  cosA = Math.max(-1.0, Math.min(1.0, cosA));
  return (Math.acos(cosA) * 180) / Math.PI;
}

export function elbowAngle(shoulder: Point, elbow: Point, wrist: Point): number {
  return calculateAngle(shoulder, elbow, wrist);
}

export function shoulderAngle(elbow: Point, shoulder: Point, hip: Point): number {
  return calculateAngle(elbow, shoulder, hip);
}

export function midpoint(p1: Point, p2: Point): Point {
  return { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
}

export function horizontalDistance(p1: Point, p2: Point): number {
  return Math.abs(p1.x - p2.x);
}

// MediaPipe landmarks usually come as an array of 33 objects.
// Let's create an anglesSummary that takes an object mapping name -> Point
export function anglesSummary(landmarks: Record<string, Point | undefined>) {
  const result: Record<string, number> = {};

  const sides = ["left", "right"];

  sides.forEach((side) => {
    const hip = landmarks[`${side}_hip`];
    const knee = landmarks[`${side}_knee`];
    const ankle = landmarks[`${side}_ankle`];
    if (hip && knee && ankle) {
      result[`${side}_knee_angle`] = kneeAngle(hip, knee, ankle);
    }

    const shoulder = landmarks[`${side}_shoulder`];
    if (shoulder && hip && knee) {
      result[`${side}_hip_angle`] = hipAngle(shoulder, hip, knee);
    }

    const elbow = landmarks[`${side}_elbow`];
    const wrist = landmarks[`${side}_wrist`];
    if (shoulder && elbow && wrist) {
      result[`${side}_elbow_angle`] = elbowAngle(shoulder, elbow, wrist);
    }
  });

  const ls = landmarks["left_shoulder"];
  const rs = landmarks["right_shoulder"];
  const lh = landmarks["left_hip"];
  const rh = landmarks["right_hip"];

  if (ls && rs && lh && rh) {
    const avgShoulder = midpoint(ls, rs);
    const avgHip = midpoint(lh, rh);
    result["back_lean_deg"] = backLeanAngle(avgShoulder, avgHip);
  }

  return result;
}
