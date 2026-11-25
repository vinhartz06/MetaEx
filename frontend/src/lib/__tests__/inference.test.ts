import { describe, expect, it } from 'vitest';
import modelsJson from '../../../public/models/metaex_models.json';
import type { MetaExModels } from '../../types/metaex';
import { predictPassAnalytics, predictShotXG } from '../inference';

const models = modelsJson as MetaExModels;

describe('MetaEx Client-Side Inference Engine', () => {
  it('evaluates Penalty Spot [108, 40] with Penalty play pattern in [0.76, 0.79]', () => {
    const res = predictShotXG(
      {
        x: 108,
        y: 40,
        body_part: 'Right Foot',
        technique: 'Normal',
        play_pattern: 'Penalty',
        under_pressure: false,
      },
      models
    );
    expect(res.distanceToGoal).toBeCloseTo(12, 2);
    expect(res.xg).toBeGreaterThanOrEqual(0.76);
    expect(res.xg).toBeLessThanOrEqual(0.79);
  });

  it('penalizes headers compared to foot tap-ins at [116, 40]', () => {
    const foot = predictShotXG(
      {
        x: 116,
        y: 40,
        body_part: 'Right Foot',
        technique: 'Normal',
        play_pattern: 'Regular Play',
        under_pressure: false,
      },
      models
    );
    const header = predictShotXG(
      {
        x: 116,
        y: 40,
        body_part: 'Head',
        technique: 'Normal',
        play_pattern: 'Regular Play',
        under_pressure: false,
      },
      models
    );
    expect(foot.xg).toBeGreaterThan(header.xg);
  });

  it('assigns very low xG to long-range [80, 40] and zero-angle [120, 15] shots', () => {
    const longRange = predictShotXG(
      {
        x: 80,
        y: 40,
        body_part: 'Right Foot',
        technique: 'Normal',
        play_pattern: 'Regular Play',
        under_pressure: false,
      },
      models
    );
    const zeroAngle = predictShotXG(
      {
        x: 120,
        y: 15,
        body_part: 'Right Foot',
        technique: 'Normal',
        play_pattern: 'Regular Play',
        under_pressure: false,
      },
      models
    );
    expect(longRange.xg).toBeLessThan(0.05);
    expect(zeroAngle.xg).toBeLessThan(0.05);
  });

  it('computes Through Ball delta xT (~ +0.2099) and Backpass delta xT (~ -0.0007)', () => {
    const throughBall = predictPassAnalytics(
      {
        start_x: 70,
        start_y: 40,
        end_x: 105,
        end_y: 40,
        pass_height: 'Ground Pass',
        under_pressure: false,
        is_cross: false,
      },
      models
    );
    const backpass = predictPassAnalytics(
      {
        start_x: 65,
        start_y: 40,
        end_x: 35,
        end_y: 40,
        pass_height: 'Ground Pass',
        under_pressure: false,
        is_cross: false,
      },
      models
    );

    expect(throughBall.deltaXt).toBeCloseTo(0.2099, 3);
    expect(backpass.deltaXt).toBeCloseTo(-0.0007, 3);
    expect(throughBall.derivedXa).toBeGreaterThan(0.15);
    expect(backpass.completionProb).toBeGreaterThan(throughBall.completionProb);
  });
});
