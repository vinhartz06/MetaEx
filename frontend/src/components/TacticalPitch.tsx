import { useRef, useState } from 'react';
import {
  GOAL_POST_BOTTOM_Y,
  GOAL_POST_TOP_Y,
  GOAL_X,
  PITCH_HEIGHT,
  PITCH_WIDTH,
  clampCoordinate,
} from '../lib/inference';
import type {
  MetaExModels,
  PassInput,
  ShotInput,
  SimulationMode,
} from '../types/metaex';

interface TacticalPitchProps {
  mode: SimulationMode;
  models: MetaExModels;
  shotInput: ShotInput;
  passInput: PassInput;
  showXtHeatmap: boolean;
  onShotChange: (next: ShotInput) => void;
  onPassChange: (next: PassInput) => void;
}

type DragTarget = 'shot' | 'pass-start' | 'pass-end' | null;

const PLAY_PATTERN_DESCRIPTIONS: Record<string, string> = {
  'Regular Play': 'Open-play possession not tied to a recent set piece.',
  'From Free Kick': 'Shot taken directly or shortly after a free kick.',
  'From Throw In': 'Shot developed from a throw-in restart.',
  'From Corner': 'Shot following a corner kick delivery.',
  'From Counter': 'Fast break or transition attack.',
  'From Goal Kick': 'Attacking sequence originating from a goal kick.',
  'From Keeper': 'Play initiated by the goalkeeper in open play (throw or kick).',
  Penalty: 'Direct penalty kick from the 12-yard spot.',
  'From Kick Off': 'Sequence starting directly from a match or half kick-off.',
};

const PASS_HEIGHT_DESCRIPTIONS: Record<string, string> = {
  'Ground Pass': 'Ball rolls along the grass below ankle height.',
  'Low Pass': 'Ball travels slightly off the ground, below shoulder height.',
  'High Pass': 'Lofted ball traveling through the air above shoulder height.',
};

export function TacticalPitch({
  mode,
  models,
  shotInput,
  passInput,
  showXtHeatmap,
  onShotChange,
  onPassChange,
}: TacticalPitchProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragTarget, setDragTarget] = useState<DragTarget>(null);
  const [activePassHandle, setActivePassHandle] = useState<'start' | 'end'>('end');

  const clientToPitch = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 60, y: 40 };
    const rect = svg.getBoundingClientRect();
    const rawX = ((clientX - rect.left) / rect.width) * PITCH_WIDTH;
    const rawY = ((clientY - rect.top) / rect.height) * PITCH_HEIGHT;
    return {
      x: Math.round(clampCoordinate(rawX, 0, PITCH_WIDTH) * 2) / 2,
      y: Math.round(clampCoordinate(rawY, 0, PITCH_HEIGHT) * 2) / 2,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = clientToPitch(e.clientX, e.clientY);

    if (mode === 'shot') {
      setDragTarget('shot');
      onShotChange({ ...shotInput, x: pt.x, y: pt.y });
      return;
    }

    // Pass mode: detect proximity to start or end handle, otherwise move activePassHandle
    const distStart = Math.hypot(pt.x - passInput.start_x, pt.y - passInput.start_y);
    const distEnd = Math.hypot(pt.x - passInput.end_x, pt.y - passInput.end_y);

    if (distStart < 5 && distStart <= distEnd) {
      setDragTarget('pass-start');
      setActivePassHandle('start');
      onPassChange({ ...passInput, start_x: pt.x, start_y: pt.y });
    } else if (distEnd < 5) {
      setDragTarget('pass-end');
      setActivePassHandle('end');
      onPassChange({ ...passInput, end_x: pt.x, end_y: pt.y });
    } else if (activePassHandle === 'start') {
      setDragTarget('pass-start');
      onPassChange({ ...passInput, start_x: pt.x, start_y: pt.y });
    } else {
      setDragTarget('pass-end');
      onPassChange({ ...passInput, end_x: pt.x, end_y: pt.y });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragTarget) return;
    const pt = clientToPitch(e.clientX, e.clientY);
    if (dragTarget === 'shot') {
      onShotChange({ ...shotInput, x: pt.x, y: pt.y });
    } else if (dragTarget === 'pass-start') {
      onPassChange({ ...passInput, start_x: pt.x, start_y: pt.y });
    } else if (dragTarget === 'pass-end') {
      onPassChange({ ...passInput, end_x: pt.x, end_y: pt.y });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragTarget) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setDragTarget(null);
    }
  };

  const maxXt = 0.2863;

  const activeOptionTitle =
    mode === 'shot' ? shotInput.play_pattern : passInput.pass_height;
  const activeOptionDesc =
    mode === 'shot'
      ? PLAY_PATTERN_DESCRIPTIONS[shotInput.play_pattern] ??
        'Play pattern context for this shot.'
      : PASS_HEIGHT_DESCRIPTIONS[passInput.pass_height] ??
        'Ball height category for this pass.';

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
      <div className="mb-2 flex min-h-[28px] flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="w-full rounded-md border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-left text-xs text-slate-600 sm:w-auto sm:max-w-[65%]">
          <span className="font-semibold text-slate-900">
            {activeOptionTitle}:
          </span>{' '}
          {activeOptionDesc}
        </p>

        {mode === 'pass' ? (
          <div className="flex flex-wrap items-center justify-end gap-1.5 self-end text-xs sm:self-auto">
            <span className="text-slate-500">Click moves:</span>
            <button
              type="button"
              onClick={() => setActivePassHandle('start')}
              className={`min-h-[30px] rounded px-2.5 py-1 font-medium transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 ${
                activePassHandle === 'start'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Start (S)
            </button>
            <button
              type="button"
              onClick={() => setActivePassHandle('end')}
              className={`min-h-[30px] rounded px-2.5 py-1 font-medium transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 ${
                activePassHandle === 'end'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              End (E)
            </button>
          </div>
        ) : (
          <span className="self-end text-xs text-slate-500 sm:self-auto">
            Click or drag anywhere on the pitch
          </span>
        )}
      </div>

      <div className="relative mx-auto w-full max-w-full overflow-hidden rounded border border-green-700/30 bg-green-50 lg:max-h-[calc(100dvh-10.5rem)] lg:w-auto lg:aspect-[3/2]">
        <svg
          ref={svgRef}
          viewBox={`-2 -2 ${PITCH_WIDTH + 6} ${PITCH_HEIGHT + 4}`}
          className="block aspect-[3/2] w-full cursor-crosshair touch-none select-none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <defs>
            <marker
              id="pass-arrowhead"
              markerWidth="6"
              markerHeight="6"
              refX="5"
              refY="3"
              orient="auto"
            >
              <polygon points="0 0, 6 3, 0 6" fill="#0f172a" />
            </marker>
          </defs>

          {/* Pitch Turf */}
          <rect
            x={0}
            y={0}
            width={PITCH_WIDTH}
            height={PITCH_HEIGHT}
            fill="#f0fdf4"
          />

          {/* Optional 16x12 xT Threat Heatmap Overlay */}
          {mode === 'pass' && showXtHeatmap && (
            <g>
              {models.xt.threat_matrix.map((row, rIdx) =>
                row.map((val, cIdx) => {
                  const intensity = Math.min(val / maxXt, 1);
                  const opacity = intensity > 0.01 ? 0.12 + intensity * 0.65 : 0;
                  return (
                    <rect
                      key={`${rIdx}-${cIdx}`}
                      x={cIdx * models.xt.cell_width}
                      y={rIdx * models.xt.cell_height}
                      width={models.xt.cell_width}
                      height={models.xt.cell_height}
                      fill={intensity > 0.4 ? '#dc2626' : '#ea580c'}
                      fillOpacity={opacity}
                      stroke="#cbd5e1"
                      strokeWidth={0.12}
                    />
                  );
                })
              )}
            </g>
          )}

          {/* Standard Pitch Markings */}
          <g fill="none" stroke="#15803d" strokeWidth={0.45}>
            {/* Outer Boundary */}
            <rect x={0} y={0} width={PITCH_WIDTH} height={PITCH_HEIGHT} />
            {/* Halfway Line & Center Circle */}
            <line x1={60} y1={0} x2={60} y2={80} />
            <circle cx={60} cy={40} r={10} />
            <circle cx={60} cy={40} r={0.5} fill="#15803d" />

            {/* Left Penalty Area (Own) */}
            <rect x={0} y={18} width={18} height={44} />
            <rect x={0} y={30} width={6} height={20} />
            <circle cx={12} cy={40} r={0.5} fill="#15803d" />

            {/* Right Penalty Area (Opponent Target) */}
            <rect x={102} y={18} width={18} height={44} />
            <rect x={114} y={30} width={6} height={20} />
            <circle cx={108} cy={40} r={0.5} fill="#15803d" />

            {/* Penalty Arcs */}
            <path d="M 18 32.2 A 10 10 0 0 1 18 47.8" />
            <path d="M 102 32.2 A 10 10 0 0 0 102 47.8" />
          </g>

          {/* Opponent Goal Frame */}
          <rect
            x={GOAL_X}
            y={GOAL_POST_TOP_Y}
            width={2.2}
            height={GOAL_POST_BOTTOM_Y - GOAL_POST_TOP_Y}
            fill="#fee2e2"
            stroke="#dc2626"
            strokeWidth={0.6}
          />

          {/* Shot Mode Overlay */}
          {mode === 'shot' && (
            <g>
              <polygon
                points={`${shotInput.x},${shotInput.y} ${GOAL_X},${GOAL_POST_TOP_Y} ${GOAL_X},${GOAL_POST_BOTTOM_Y}`}
                fill="#dc2626"
                fillOpacity={0.14}
                stroke="#dc2626"
                strokeWidth={0.4}
                strokeDasharray="1.2 1.2"
              />
              <circle
                cx={shotInput.x}
                cy={shotInput.y}
                r={2.1}
                fill="#dc2626"
                stroke="#ffffff"
                strokeWidth={0.7}
              />
            </g>
          )}

          {/* Pass Mode Overlay */}
          {mode === 'pass' && (
            <g>
              <line
                x1={passInput.start_x}
                y1={passInput.start_y}
                x2={passInput.end_x}
                y2={passInput.end_y}
                stroke="#0f172a"
                strokeWidth={0.7}
                markerEnd="url(#pass-arrowhead)"
              />
              {/* Start Marker (S) */}
              <g>
                <circle
                  cx={passInput.start_x}
                  cy={passInput.start_y}
                  r={2.3}
                  fill="#ffffff"
                  stroke="#0f172a"
                  strokeWidth={0.7}
                />
                <text
                  x={passInput.start_x}
                  y={passInput.start_y + 0.85}
                  textAnchor="middle"
                  fontSize="2.4"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  S
                </text>
              </g>
              {/* End Marker (E) */}
              <g>
                <circle
                  cx={passInput.end_x}
                  cy={passInput.end_y}
                  r={2.3}
                  fill="#0f172a"
                  stroke="#ffffff"
                  strokeWidth={0.7}
                />
                <text
                  x={passInput.end_x}
                  y={passInput.end_y + 0.85}
                  textAnchor="middle"
                  fontSize="2.4"
                  fontWeight="700"
                  fill="#ffffff"
                >
                  E
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>
    </section>
  );
}
