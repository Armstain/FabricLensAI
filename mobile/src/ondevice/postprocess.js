// Parses raw YOLO11 TFLite output into usable detections.
//
// The exported model (imgsz=320) outputs shape [1, 7, 2100]:
//   rows 0-3 = cx, cy, w, h (normalized 0..1), rows 4-6 = per-class scores.
// Layout is channel-major: value(row, i) = data[row * numAnchors + i].
//
// All functions carry the 'worklet' directive so they can run inside a
// vision-camera frame processor on the camera thread.

export const CLASS_NAMES = ["Hole", "Missing Yarn", "Spot"];

// The model's input tensor is [1, 3, 320, 320] — NCHW, channel-planar (PyTorch's
// native layout) — but vision-camera-resize-plugin outputs HWC (interleaved RGB
// per pixel), which is the normal layout for image data. Repack before inference
// or the model reads channel-scrambled garbage.
export function hwcToChw(hwc, width, height) {
  "worklet";
  const plane = width * height;
  const chw = new Float32Array(plane * 3);
  for (let i = 0; i < plane; i++) {
    const base = i * 3;
    chw[i] = hwc[base];
    chw[plane + i] = hwc[base + 1];
    chw[2 * plane + i] = hwc[base + 2];
  }
  return chw;
}

export function iou(a, b) {
  "worklet";
  const x1 = Math.max(a.x1, b.x1);
  const y1 = Math.max(a.y1, b.y1);
  const x2 = Math.min(a.x2, b.x2);
  const y2 = Math.min(a.y2, b.y2);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const areaA = (a.x2 - a.x1) * (a.y2 - a.y1);
  const areaB = (b.x2 - b.x1) * (b.y2 - b.y1);
  const union = areaA + areaB - inter;
  return union > 0 ? inter / union : 0;
}

export function parseYoloOutput(data, numClasses, confThreshold, iouThreshold, maxDetections) {
  "worklet";
  const numAnchors = data.length / (4 + numClasses);
  const candidates = [];

  for (let i = 0; i < numAnchors; i++) {
    let bestScore = 0;
    let bestClass = -1;
    for (let c = 0; c < numClasses; c++) {
      const score = data[(4 + c) * numAnchors + i];
      if (score > bestScore) {
        bestScore = score;
        bestClass = c;
      }
    }
    if (bestScore < confThreshold) continue;

    const cx = data[0 * numAnchors + i];
    const cy = data[1 * numAnchors + i];
    const w = data[2 * numAnchors + i];
    const h = data[3 * numAnchors + i];

    candidates.push({
      classIndex: bestClass,
      confidence: bestScore,
      x1: cx - w / 2,
      y1: cy - h / 2,
      x2: cx + w / 2,
      y2: cy + h / 2,
    });
  }

  candidates.sort((a, b) => b.confidence - a.confidence);

  const kept = [];
  for (let i = 0; i < candidates.length && kept.length < maxDetections; i++) {
    let suppressed = false;
    for (let k = 0; k < kept.length; k++) {
      if (iou(candidates[i], kept[k]) > iouThreshold) {
        suppressed = true;
        break;
      }
    }
    if (!suppressed) kept.push(candidates[i]);
  }

  return kept;
}
