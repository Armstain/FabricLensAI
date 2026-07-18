import { colors } from "./theme";

const SQM_TO_SQYD = 1.19599;

// The model only returns pixel bounding boxes (no camera calibration to real-world
// units), so severity is approximated from how much of the frame a defect covers.
// This is a stand-in for the real 4-point system's length-based scoring until the
// camera is calibrated against a known distance/roll width.
export function severityPointsForDetection(detection, imageWidth, imageHeight) {
  const frameArea = imageWidth * imageHeight;
  if (!frameArea) return 1;

  const { x1, y1, x2, y2 } = detection.bbox;
  const boxArea = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const fraction = boxArea / frameArea;

  if (fraction < 0.005) return 1;
  if (fraction < 0.02) return 2;
  if (fraction < 0.05) return 3;
  return 4;
}

export function severityLabel(points) {
  return points >= 3 ? "MAJOR" : "MINOR";
}

export function positionLabel(detection) {
  if (!detection.frameWidth) return "";
  const centerX = (detection.bbox.x1 + detection.bbox.x2) / 2;
  const fraction = centerX / detection.frameWidth;
  if (fraction < 0.33) return "left edge";
  if (fraction > 0.66) return "right edge";
  return "center";
}

export function gradeFromPoints(pointsPer100Yd2) {
  if (pointsPer100Yd2 <= 14) {
    return { letter: "A", verdict: "PASS", color: colors.success };
  }
  if (pointsPer100Yd2 <= 28) {
    return { letter: "B", verdict: "CONDITIONAL PASS", color: colors.accent };
  }
  if (pointsPer100Yd2 <= 40) {
    return { letter: "C", verdict: "CONDITIONAL PASS", color: colors.warning };
  }
  return { letter: "D", verdict: "FAIL", color: colors.danger };
}

// session.detections: [{ class, confidence, bbox, points }]
// session.roll: { lengthM, widthM }
export function summarizeSession(session) {
  const detections = session.detections || [];
  const totalPoints = detections.reduce((sum, d) => sum + d.points, 0);
  const areaYd2 = (session.roll.lengthM || 0) * (session.roll.widthM || 0) * SQM_TO_SQYD;
  const pointsPer100Yd2 = areaYd2 > 0 ? (totalPoints / areaYd2) * 100 : 0;
  const grade = gradeFromPoints(pointsPer100Yd2);

  const majorCount = detections.filter((d) => severityLabel(d.points) === "MAJOR").length;
  const minorCount = detections.length - majorCount;

  const byClass = {};
  for (const d of detections) {
    byClass[d.class] = (byClass[d.class] || 0) + 1;
  }

  return {
    totalPoints,
    pointsPer100Yd2: Math.round(pointsPer100Yd2 * 10) / 10,
    grade,
    defectCount: detections.length,
    majorCount,
    minorCount,
    byClass,
  };
}
