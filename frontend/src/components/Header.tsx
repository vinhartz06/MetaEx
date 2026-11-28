import { ArrowUpRight, Target } from 'lucide-react';
import type { SimulationMode } from '../types/metaex';

interface HeaderProps {
  mode: SimulationMode;
  onModeChange: (mode: SimulationMode) => void;
}

export function Header({ mode, onModeChange }: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3 md:grid md:grid-cols-[1fr_auto_1fr] md:items-center lg:px-6">
        <div className="flex items-center gap-2.5">
          {/* Animated Gliding Soccer Ball Logo */}
          <div className="flex h-9 w-11 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-green-50/70 px-1">
            <svg
              viewBox="0 0 40 28"
              className="h-6 w-9"
              aria-hidden="true"
            >
              {/* Trailing Wind Streaks */}
              <g stroke="#15803d" strokeWidth="1.6" strokeLinecap="round">
                <line x1="2" y1="9" x2="11" y2="9" className="animate-wind-1" />
                <line x1="0.5" y1="14" x2="12" y2="14" className="animate-wind-2" />
                <line x1="3" y1="19" x2="10" y2="19" className="animate-wind-3" />
              </g>
              {/* Gliding & Spinning Soccer Ball */}
              <g className="animate-ball-glide">
                <g className="animate-ball-spin">
                  <circle
                    cx="25"
                    cy="14"
                    r="8.5"
                    fill="#ffffff"
                    stroke="#0f172a"
                    strokeWidth="1.6"
                  />
                  <polygon
                    points="25,9.5 28.6,12.1 27.2,16.4 22.8,16.4 21.4,12.1"
                    fill="#0f172a"
                  />
                  <line x1="25" y1="9.5" x2="25" y2="5.6" stroke="#0f172a" strokeWidth="1.2" />
                  <line x1="28.6" y1="12.1" x2="33.1" y2="11.2" stroke="#0f172a" strokeWidth="1.2" />
                  <line x1="27.2" y1="16.4" x2="30.2" y2="20.9" stroke="#0f172a" strokeWidth="1.2" />
                  <line x1="22.8" y1="16.4" x2="19.8" y2="20.9" stroke="#0f172a" strokeWidth="1.2" />
                  <line x1="21.4" y1="12.1" x2="16.9" y2="11.2" stroke="#0f172a" strokeWidth="1.2" />
                </g>
              </g>
            </svg>
          </div>

          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900">
              MetaEx
            </h1>
            <p className="text-xs text-slate-500">
              xG, Pass Completion, xT &amp; xA Simulator
            </p>
          </div>
        </div>

        <p className="order-3 w-full text-center text-xs font-medium text-slate-500 md:order-2 md:w-auto">
          Made with <span className="text-red-500" aria-label="love">❤</span> by{' '}
          <a
            href="https://jonathan-vincent.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-slate-800 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-slate-950 hover:decoration-slate-900"
          >
            Vincent
          </a>
        </p>

        <div className="order-2 flex w-full items-center justify-end gap-2 sm:w-auto md:order-3">
          <div
            role="tablist"
            aria-label="Simulation Mode"
            className="grid w-full grid-cols-2 rounded-md border border-slate-200 bg-slate-50 p-0.5 sm:inline-flex sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'shot'}
              onClick={() => onModeChange('shot')}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors sm:min-h-[36px] sm:px-3 ${
                mode === 'shot'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Target className="h-3.5 w-3.5 shrink-0" />
              <span>Shot (xG)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'pass'}
              onClick={() => onModeChange('pass')}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors sm:min-h-[36px] sm:px-3 ${
                mode === 'pass'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Pass (Completion · xT · xA)</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
