import type {
  PassResult,
  ShotResult,
  SimulationMode,
} from '../types/metaex';

interface TelemetryPanelProps {
  mode: SimulationMode;
  shotResult: ShotResult;
  passResult: PassResult;
  showXtHeatmap: boolean;
  onToggleXtHeatmap: () => void;
}

export function TelemetryPanel({
  mode,
  shotResult,
  passResult,
  showXtHeatmap,
  onToggleXtHeatmap,
}: TelemetryPanelProps) {
  const getCategoryBadgeStyle = (category: ShotResult['chanceCategory']) => {
    switch (category) {
      case 'Big Chance':
        return 'border-green-700/30 bg-green-50 text-green-800';
      case 'Promising':
        return 'border-amber-700/30 bg-amber-50 text-amber-800';
      case 'Decent':
        return 'border-slate-300 bg-slate-100 text-slate-700';
      case 'Speculative':
        return 'border-slate-200 bg-slate-50 text-slate-600';
    }
  };

  return (
    <aside className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <h2 className="text-sm font-bold tracking-tight text-slate-900">
          {mode === 'shot' ? 'xG Prediction' : 'Pass Telemetry'}
        </h2>
        {mode === 'pass' && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600">
              16×12 xT Grid
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={showXtHeatmap}
              aria-label="Toggle 16x12 xT Grid"
              onClick={onToggleXtHeatmap}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                showXtHeatmap
                  ? 'border-green-700 bg-green-700'
                  : 'border-slate-300 bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  showXtHeatmap ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        )}
      </div>

      {mode === 'shot' ? (
        <div className="space-y-4">
          {/* Primary xG Readout */}
          <div>
            <p className="text-xs font-medium text-slate-500">
              Expected Goals (xG)
            </p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="text-3xl font-bold tracking-tight tabular-nums text-slate-900">
                {shotResult.xgPct.toFixed(1)}%
              </span>
              <span className="text-sm font-medium tabular-nums text-slate-500">
                ({shotResult.xg.toFixed(3)})
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex rounded border px-2 py-0.5 text-xs font-semibold ${getCategoryBadgeStyle(
                  shotResult.chanceCategory
                )}`}
              >
                {shotResult.chanceCategory}
              </span>
            </div>
          </div>

          {/* Spatial Geometry */}
          <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
              <span className="block text-[11px] font-medium text-slate-500">
                Distance to Goal
              </span>
              <span className="mt-0.5 block text-base font-semibold tabular-nums text-slate-900">
                {shotResult.distanceToGoal.toFixed(1)} yd
              </span>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
              <span className="block text-[11px] font-medium text-slate-500">
                Visible Angle
              </span>
              <span className="mt-0.5 block text-base font-semibold tabular-nums text-slate-900">
                {shotResult.shotAngleDeg.toFixed(1)}°
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          {/* Pass Completion */}
          <div>
            <p className="text-xs font-medium text-slate-500">
              Pass Completion Probability
            </p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="text-3xl font-bold tracking-tight tabular-nums text-slate-900">
                {passResult.completionPct.toFixed(1)}%
              </span>
              <span
                className={`inline-flex rounded border px-2.5 py-1 text-xs font-semibold ${
                  passResult.isCompleted
                    ? 'border-green-700/30 bg-green-50 text-green-800'
                    : 'border-red-600/30 bg-red-50 text-red-700'
                }`}
              >
                {passResult.isCompleted ? 'Completed' : 'Incomplete'}
              </span>
            </div>
          </div>

          {/* Expected Threat (xT) */}
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">
                Expected Threat (ΔxT)
              </span>
              <span
                className={`text-sm font-bold tabular-nums ${
                  passResult.deltaXt >= 0 ? 'text-green-700' : 'text-red-600'
                }`}
              >
                {passResult.deltaXt >= 0 ? '+' : ''}
                {passResult.deltaXt.toFixed(4)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] tabular-nums text-slate-500">
              <span>Start xT: {passResult.xtStart.toFixed(4)}</span>
              <span>End xT: {passResult.xtEnd.toFixed(4)}</span>
            </div>
          </div>

          {/* Derived xA */}
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-xs font-medium text-slate-600">
                Expected Assists (xA)
              </span>
              <span className="text-sm font-bold tabular-nums text-slate-900">
                {passResult.derivedXaPct.toFixed(1)}% (
                {passResult.derivedXa.toFixed(3)})
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Relational xA = xG of an immediate shot from pass destination.
            </p>
          </div>

          {/* Pass Geometry */}
          <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
              <span className="block text-[11px] font-medium text-slate-500">
                Pass Length
              </span>
              <span className="mt-0.5 block text-sm font-semibold tabular-nums text-slate-900">
                {passResult.passLength.toFixed(1)} yd
              </span>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
              <span className="block text-[11px] font-medium text-slate-500">
                Pass Angle
              </span>
              <span className="mt-0.5 block text-sm font-semibold tabular-nums text-slate-900">
                {passResult.passAngleDeg.toFixed(1)}°
              </span>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
