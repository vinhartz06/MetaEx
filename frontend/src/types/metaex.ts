export type SimulationMode = 'shot' | 'pass';

export type ChanceCategory = 'Big Chance' | 'Promising' | 'Decent' | 'Speculative';

export interface MetaExModels {
  xg: {
    intercept: number;
    coefficients: number[];
    scaler_mean: number[];
    scaler_std: number[];
    labels: {
      body_part: string[];
      technique: string[];
      play_pattern: string[];
    };
    optimal_threshold: number;
    test_brier_score: number;
    test_mae_vs_statsbomb_pct: number;
  };
  pass: {
    intercept: number;
    coefficients: number[];
    labels: {
      pass_height: string[];
    };
    threshold: number;
  };
  xt: {
    grid_rows: number;
    grid_cols: number;
    cell_width: number;
    cell_height: number;
    threat_matrix: number[][];
  };
}

export interface ShotInput {
  x: number;
  y: number;
  body_part: string;
  technique: string;
  play_pattern: string;
  under_pressure: boolean;
}

export interface ShotResult {
  xg: number;
  xgPct: number;
  distanceToGoal: number;
  shotAngleDeg: number;
  chanceCategory: ChanceCategory;
  meetsOptimalThreshold: boolean;
}

export interface PassInput {
  start_x: number;
  start_y: number;
  end_x: number;
  end_y: number;
  pass_height: string;
  under_pressure: boolean;
  is_cross: boolean;
}

export interface PassResult {
  completionProb: number;
  completionPct: number;
  isCompleted: boolean;
  passLength: number;
  passAngleDeg: number;
  xtStart: number;
  xtEnd: number;
  deltaXt: number;
  derivedXa: number;
  derivedXaPct: number;
}
