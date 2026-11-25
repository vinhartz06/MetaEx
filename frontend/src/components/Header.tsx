import { Activity, Grid3X3, Target, ArrowUpRight } from 'lucide-react';
import type { SimulationMode } from '../types/metaex';

interface HeaderProps {
  mode: SimulationMode;
  onModeChange: (mode: SimulationMode) => void;
  showXtHeatmap: boolean;
  onToggleXtHeatmap: () => void;
}

export function Header({
  mode,
  onModeChange,
  showXtHeatmap,
  onToggleXtHeatmap,
}: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-900">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-slate-900">
              MetaEx
            </h1>
            <p className="text-xs text-slate-500">
              Client-Side xG, Pass Completion, xT &amp; xA Simulator
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Simulation Mode"
            className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'shot'}
              onClick={() => onModeChange('shot')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === 'shot'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Target className="h-3.5 w-3.5" />
              <span>Shot (xG)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'pass'}
              onClick={() => onModeChange('pass')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === 'pass'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>Pass (Completion · xT · xA)</span>
            </button>
          </div>

          {mode === 'pass' && (
            <button
              type="button"
              onClick={onToggleXtHeatmap}
              aria-pressed={showXtHeatmap}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                showXtHeatmap
                  ? 'border-green-700 bg-green-50 text-green-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              <span>16×12 xT Grid</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
