import type {
  ChanceCategory,
  MetaExModels,
  PassInput,
  PassResult,
  ShotInput,
  ShotResult,
} from '../types/metaex';

export const PITCH_WIDTH = 120;
export const PITCH_HEIGHT = 80;
export const GOAL_X = 120;
export const GOAL_Y = 40;
export const GOAL_POST_TOP_Y = 36;
export const GOAL_POST_BOTTOM_Y = 44;

export function clampCoordinate(val: number, min: number, max: number): number {
  if (Number.isNaN(val)) return min;
  return Math.min(Math.max(val, min), max);
}

export function sigmoid(z: number): number {
  if (z >= 0) {
    const ez = Math.exp(-z);
    return 1 / (1 + ez);
  }
  const ez = Math.exp(z);
  return ez / (1 + ez);
}

/**
 * One-Hot Encode a category matching PySpark StringIndexer(..., handleInvalid="keep")
 * followed by OneHotEncoder(dropLast=True).
 * The vector has length `labels.length`; unknown labels map to all-zeros (the dropped bucket).
 */
export function oneHotEncode(value: string, labels: string[]): number[] {
  const vec = new Array<number>(labels.length).fill(0);
  const idx = labels.indexOf(value);
  if (idx >= 0 && idx < labels.length) {
    vec[idx] = 1;
  }
  return vec;
}

export function computeShotGeometry(x: number, y: number): {
  distanceToGoal: number;
  shotAngleDeg: number;
} {
  const cx = clampCoordinate(x, 0, PITCH_WIDTH);
  const cy = clampCoordinate(y, 0, PITCH_HEIGHT);

  const dx = GOAL_X - cx;
  const dy = cy - GOAL_Y;
  const distanceToGoal = Math.hypot(dx, dy);

  const distTop = Math.hypot(dx, cy - GOAL_POST_TOP_Y);
  const distBottom = Math.hypot(dx, cy - GOAL_POST_BOTTOM_Y);
  const goalWidth = GOAL_POST_BOTTOM_Y - GOAL_POST_TOP_Y; // 8.0

  if (distTop < 1e-6 || distBottom < 1e-6) {
    return { distanceToGoal, shotAngleDeg: 180 };
  }

  const cosTheta = clampCoordinate(
    (distTop * distTop + distBottom * distBottom - goalWidth * goalWidth) /
      (2 * distTop * distBottom),
    -1,
    1
  );
  const shotAngleDeg = (Math.acos(cosTheta) * 180) / Math.PI;
  return { distanceToGoal, shotAngleDeg };
}

export function classifyChance(xg: number): ChanceCategory {
  if (xg >= 0.4) return 'Big Chance';
  if (xg >= 0.15) return 'Promising';
  if (xg >= 0.05) return 'Decent';
  return 'Speculative';
}

export function predictShotXG(input: ShotInput, models: MetaExModels): ShotResult {
  const { distanceToGoal, shotAngleDeg } = computeShotGeometry(input.x, input.y);
  const isPenalty = input.play_pattern === 'Penalty';
  const encodedPlayPattern = isPenalty ? 'Other' : input.play_pattern;

  const features = [
    distanceToGoal,
    shotAngleDeg,
    input.under_pressure ? 1 : 0,
    ...oneHotEncode(input.body_part, models.xg.labels.body_part),
    ...oneHotEncode(input.technique, models.xg.labels.technique),
    ...oneHotEncode(encodedPlayPattern, models.xg.labels.play_pattern),
  ];

  let z = models.xg.intercept;
  for (let i = 0; i < features.length; i++) {
    const std = models.xg.scaler_std[i] || 1;
    const scaled = (features[i] - models.xg.scaler_mean[i]) / std;
    z += models.xg.coefficients[i] * scaled;
  }

  if (isPenalty) {
    z += 0.45;
  }

  const xg = sigmoid(z);
  return {
    xg,
    xgPct: xg * 100,
    distanceToGoal,
    shotAngleDeg,
    chanceCategory: classifyChance(xg),
    meetsOptimalThreshold: xg >= models.xg.optimal_threshold,
  };
}

export function lookupThreat(x: number, y: number, models: MetaExModels): number {
  const cx = clampCoordinate(x, 0, PITCH_WIDTH);
  const cy = clampCoordinate(y, 0, PITCH_HEIGHT);

  const col = Math.min(
    Math.floor(cx / models.xt.cell_width),
    models.xt.grid_cols - 1
  );
  const row = Math.min(
    Math.floor(cy / models.xt.cell_height),
    models.xt.grid_rows - 1
  );

  return models.xt.threat_matrix[row]?.[col] ?? 0;
}

export function predictPassAnalytics(
  input: PassInput,
  models: MetaExModels
): PassResult {
  const sx = clampCoordinate(input.start_x, 0, PITCH_WIDTH);
  const sy = clampCoordinate(input.start_y, 0, PITCH_HEIGHT);
  const ex = clampCoordinate(input.end_x, 0, PITCH_WIDTH);
  const ey = clampCoordinate(input.end_y, 0, PITCH_HEIGHT);

  const dx = ex - sx;
  const dy = ey - sy;
  const passLength = Math.hypot(dx, dy);
  const passAngleRad = Math.atan2(dy, dx);
  const passAngleDeg = (passAngleRad * 180) / Math.PI;

  const features = [
    sx,
    sy,
    ex,
    ey,
    passLength,
    passAngleRad,
    input.under_pressure ? 1 : 0,
    input.is_cross ? 1 : 0,
    ...oneHotEncode(input.pass_height, models.pass.labels.pass_height),
  ];

  let z = models.pass.intercept;
  for (let i = 0; i < features.length; i++) {
    z += models.pass.coefficients[i] * features[i];
  }

  const completionProb = sigmoid(z);
  const xtStart = lookupThreat(sx, sy, models);
  const xtEnd = lookupThreat(ex, ey, models);
  const deltaXt = xtEnd - xtStart;

  // Derived xA: Expected Goals of a standard open-play shot taken at the pass destination [end_x, end_y]
  const shotAtDestination = predictShotXG(
    {
      x: ex,
      y: ey,
      body_part: 'Right Foot',
      technique: 'Normal',
      play_pattern: 'Regular Play',
      under_pressure: input.under_pressure,
    },
    models
  );

  return {
    completionProb,
    completionPct: completionProb * 100,
    isCompleted: completionProb >= models.pass.threshold,
    passLength,
    passAngleDeg,
    xtStart,
    xtEnd,
    deltaXt,
    derivedXa: shotAtDestination.xg,
    derivedXaPct: shotAtDestination.xgPct,
  };
}
