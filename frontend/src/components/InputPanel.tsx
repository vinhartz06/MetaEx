import { Info } from 'lucide-react';
import { useState } from 'react';
import type {
  MetaExModels,
  PassInput,
  ShotInput,
  SimulationMode,
} from '../types/metaex';

interface InputPanelProps {
  mode: SimulationMode;
  models: MetaExModels;
  shotInput: ShotInput;
  passInput: PassInput;
  onShotChange: (next: ShotInput) => void;
  onPassChange: (next: PassInput) => void;
}

const SHOT_PRESETS: Array<{ label: string; values: Partial<ShotInput> }> = [
  {
    label: 'Penalty Spot',
    values: { x: 108, y: 40, body_part: 'Right Foot', technique: 'Normal', play_pattern: 'Penalty', under_pressure: false },
  },
  {
    label: '6-Yd Tap-In',
    values: { x: 116, y: 40, body_part: 'Right Foot', technique: 'Normal', play_pattern: 'Regular Play', under_pressure: false },
  },
  {
    label: 'Edge of Box',
    values: { x: 102, y: 40, body_part: 'Right Foot', technique: 'Normal', play_pattern: 'Regular Play', under_pressure: true },
  },
  {
    label: 'Tight Angle',
    values: { x: 114, y: 24, body_part: 'Right Foot', technique: 'Volley', play_pattern: 'Regular Play', under_pressure: true },
  },
];

const PASS_PRESETS: Array<{ label: string; values: Partial<PassInput> }> = [
  {
    label: 'Through Ball',
    values: { start_x: 70, start_y: 40, end_x: 105, end_y: 40, pass_height: 'Ground Pass', is_cross: false, under_pressure: false },
  },
  {
    label: 'Flank Cross',
    values: { start_x: 95, start_y: 72, end_x: 112, end_y: 40, pass_height: 'High Pass', is_cross: true, under_pressure: false },
  },
  {
    label: 'Backpass',
    values: { start_x: 65, start_y: 40, end_x: 35, end_y: 40, pass_height: 'Ground Pass', is_cross: false, under_pressure: false },
  },
  {
    label: 'Switch Play',
    values: { start_x: 55, start_y: 15, end_x: 60, end_y: 65, pass_height: 'High Pass', is_cross: false, under_pressure: false },
  },
];

export function InputPanel({
  mode,
  models,
  shotInput,
  passInput,
  onShotChange,
  onPassChange,
}: InputPanelProps) {
  const [isCrossPinned, setIsCrossPinned] = useState(false);
  const [isCrossHovered, setIsCrossHovered] = useState(false);
  const showCrossInfo = isCrossPinned || isCrossHovered;

  const clamp = (val: number, max: number) =>
    Math.min(Math.max(Number.isFinite(val) ? val : 0, 0), max);
  const isPenalty = shotInput.play_pattern === 'Penalty';

  return (
    <aside className="rounded-lg border border-slate-200 bg-white p-3.5">
      <div className="mb-2.5 flex items-center justify-between border-b border-slate-200 pb-2">
        <h2 className="text-sm font-bold tracking-tight text-slate-900">
          {mode === 'shot' ? 'Shot Parameters' : 'Pass Parameters'}
        </h2>
        <span className="text-xs font-medium text-slate-400">120 × 80 yd</span>
      </div>

      {/* Quick Presets */}
      <div className="mb-3 rounded-md border border-green-700/20 bg-green-50/60 p-2">
        <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-green-800">
          Presets
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {mode === 'shot'
            ? SHOT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onShotChange({ ...shotInput, ...preset.values })}
                  className="min-h-[30px] rounded border border-green-700/25 bg-white px-2 py-1 text-left text-xs font-semibold text-green-900 transition-colors hover:border-green-700/50 hover:bg-green-100/70"
                >
                  {preset.label}
                </button>
              ))
            : PASS_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onPassChange({ ...passInput, ...preset.values })}
                  className="min-h-[30px] rounded border border-green-700/25 bg-white px-2 py-1 text-left text-xs font-semibold text-green-900 transition-colors hover:border-green-700/50 hover:bg-green-100/70"
                >
                  {preset.label}
                </button>
              ))}
        </div>
      </div>

      {mode === 'shot' ? (
        <div className="space-y-3">
          {/* Coordinates */}
          <div className="grid grid-cols-2 gap-2">
            <label className="block min-w-0">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Origin X (0–120)
              </span>
              <input
                type="number"
                min={0}
                max={120}
                step={0.5}
                disabled={isPenalty}
                value={Number(shotInput.x.toFixed(1))}
                onChange={(e) =>
                  onShotChange({ ...shotInput, x: clamp(parseFloat(e.target.value), 120) })
                }
                className={`min-h-[40px] w-full rounded-md border px-2.5 text-sm font-medium tabular-nums focus:outline-none ${
                  isPenalty
                    ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500'
                    : 'border-slate-200 bg-white text-slate-900 focus:border-slate-900'
                }`}
              />
            </label>
            <label className="block min-w-0">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Origin Y (0–80)
              </span>
              <input
                type="number"
                min={0}
                max={80}
                step={0.5}
                disabled={isPenalty}
                value={Number(shotInput.y.toFixed(1))}
                onChange={(e) =>
                  onShotChange({ ...shotInput, y: clamp(parseFloat(e.target.value), 80) })
                }
                className={`min-h-[40px] w-full rounded-md border px-2.5 text-sm font-medium tabular-nums focus:outline-none ${
                  isPenalty
                    ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500'
                    : 'border-slate-200 bg-white text-slate-900 focus:border-slate-900'
                }`}
              />
            </label>
          </div>

          {/* Body Part & Technique */}
          <div className="grid grid-cols-2 gap-2">
            <label className="block min-w-0">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Body Part
              </span>
              <select
                value={shotInput.body_part}
                onChange={(e) =>
                  onShotChange({ ...shotInput, body_part: e.target.value })
                }
                className="min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {(isPenalty
                  ? models.xg.labels.body_part.filter(
                      (opt) => opt === 'Right Foot' || opt === 'Left Foot'
                    )
                  : models.xg.labels.body_part
                ).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block min-w-0">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Technique
              </span>
              <select
                disabled={isPenalty}
                value={isPenalty ? 'Normal' : shotInput.technique}
                onChange={(e) =>
                  onShotChange({ ...shotInput, technique: e.target.value })
                }
                className={`min-h-[40px] w-full rounded-md border px-2 text-sm focus:outline-none ${
                  isPenalty
                    ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500'
                    : 'border-slate-200 bg-white text-slate-900 focus:border-slate-900'
                }`}
              >
                {(isPenalty ? ['Normal'] : models.xg.labels.technique).map(
                  (opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  )
                )}
              </select>
            </label>
          </div>

          {/* Play Pattern */}
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">
              Play Pattern
            </span>
            <select
              value={shotInput.play_pattern}
              onChange={(e) => {
                const nextPattern = e.target.value;
                if (nextPattern === 'Penalty') {
                  const nextBodyPart =
                    shotInput.body_part === 'Right Foot' ||
                    shotInput.body_part === 'Left Foot'
                      ? shotInput.body_part
                      : 'Right Foot';
                  onShotChange({
                    ...shotInput,
                    play_pattern: nextPattern,
                    x: 108,
                    y: 40,
                    body_part: nextBodyPart,
                    technique: 'Normal',
                    under_pressure: false,
                  });
                } else {
                  onShotChange({ ...shotInput, play_pattern: nextPattern });
                }
              }}
              className="min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {models.xg.labels.play_pattern.map((opt) => {
                const label = opt === 'Other' ? 'Penalty' : opt;
                return (
                  <option key={label} value={label}>
                    {label}
                  </option>
                );
              })}
            </select>
          </label>

          {/* Under Pressure */}
          <div
            className={`flex min-h-[44px] items-center justify-between rounded-md border border-sky-200 bg-sky-50/70 px-3 py-2 transition-colors ${
              isPenalty ? 'opacity-60' : ''
            }`}
          >
            <span className="text-xs font-semibold text-sky-950">
              Under Defender Pressure
            </span>
            <input
              type="checkbox"
              aria-label="Under Defender Pressure"
              disabled={isPenalty}
              checked={isPenalty ? false : shotInput.under_pressure}
              onChange={(e) =>
                onShotChange({ ...shotInput, under_pressure: e.target.checked })
              }
              className={`h-4 w-4 accent-sky-600 ${
                isPenalty ? 'cursor-not-allowed' : 'cursor-pointer'
              }`}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          {/* Start Coordinates */}
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-0.5 block text-xs font-medium text-slate-600">
                Start X
              </span>
              <input
                type="number"
                min={0}
                max={120}
                step={0.5}
                value={Number(passInput.start_x.toFixed(1))}
                onChange={(e) =>
                  onPassChange({ ...passInput, start_x: clamp(parseFloat(e.target.value), 120) })
                }
                className="min-h-[34px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm font-medium tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-0.5 block text-xs font-medium text-slate-600">
                Start Y
              </span>
              <input
                type="number"
                min={0}
                max={80}
                step={0.5}
                value={Number(passInput.start_y.toFixed(1))}
                onChange={(e) =>
                  onPassChange({ ...passInput, start_y: clamp(parseFloat(e.target.value), 80) })
                }
                className="min-h-[34px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm font-medium tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </label>
          </div>

          {/* End Coordinates */}
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-0.5 block text-xs font-medium text-slate-600">
                End X
              </span>
              <input
                type="number"
                min={0}
                max={120}
                step={0.5}
                value={Number(passInput.end_x.toFixed(1))}
                onChange={(e) =>
                  onPassChange({ ...passInput, end_x: clamp(parseFloat(e.target.value), 120) })
                }
                className="min-h-[34px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm font-medium tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-0.5 block text-xs font-medium text-slate-600">
                End Y
              </span>
              <input
                type="number"
                min={0}
                max={80}
                step={0.5}
                value={Number(passInput.end_y.toFixed(1))}
                onChange={(e) =>
                  onPassChange({ ...passInput, end_y: clamp(parseFloat(e.target.value), 80) })
                }
                className="min-h-[34px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm font-medium tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </label>
          </div>

          {/* Pass Height */}
          <label className="block">
            <span className="mb-0.5 block text-xs font-medium text-slate-600">
              Pass Height
            </span>
            <select
              value={passInput.pass_height}
              onChange={(e) =>
                onPassChange({ ...passInput, pass_height: e.target.value })
              }
              className="min-h-[34px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {models.pass.labels.pass_height.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          {/* Toggles */}
          <div className="relative">
            <div className="flex min-h-[34px] items-center justify-between rounded-md border border-sky-200 bg-sky-50/70 px-3 py-1.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-sky-950">
                <span>Cross Into Box</span>
                <button
                  type="button"
                  aria-label="What is Cross Into Box?"
                  aria-expanded={showCrossInfo}
                  onClick={() => setIsCrossPinned((prev) => !prev)}
                  onBlur={() => setIsCrossPinned(false)}
                  onMouseEnter={() => setIsCrossHovered(true)}
                  onMouseLeave={() => setIsCrossHovered(false)}
                  className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-sky-700 transition-colors hover:bg-sky-200/70 hover:text-sky-950 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </span>
              <input
                type="checkbox"
                aria-label="Cross Into Box"
                checked={passInput.is_cross}
                onChange={(e) =>
                  onPassChange({ ...passInput, is_cross: e.target.checked })
                }
                className="h-4 w-4 cursor-pointer accent-sky-600"
              />
            </div>

            {showCrossInfo && (
              <div
                role="tooltip"
                className="absolute bottom-full left-0 z-20 mb-1.5 w-full rounded-md border border-slate-200 bg-white p-2.5 text-[11px] leading-relaxed text-slate-600 shadow-md"
              >
                <span className="font-semibold text-slate-900">Cross Into Box (is_cross):</span>{' '}
                Marks a wide or aerial delivery into the penalty area. Crosses enter contested traffic, sharply lowering predicted completion probability.
              </div>
            )}
          </div>

          <div className="flex min-h-[34px] items-center justify-between rounded-md border border-sky-200 bg-sky-50/70 px-3 py-1.5">
            <span className="text-xs font-semibold text-sky-950">
              Under Defender Pressure
            </span>
            <input
              type="checkbox"
              aria-label="Under Defender Pressure"
              checked={passInput.under_pressure}
              onChange={(e) =>
                onPassChange({ ...passInput, under_pressure: e.target.checked })
              }
              className="h-4 w-4 cursor-pointer accent-sky-600"
            />
          </div>
        </div>
      )}
    </aside>
  );
}
