import { useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { InputPanel } from './components/InputPanel';
import { TacticalPitch } from './components/TacticalPitch';
import { TelemetryPanel } from './components/TelemetryPanel';
import { predictPassAnalytics, predictShotXG } from './lib/inference';
import type {
  MetaExModels,
  PassInput,
  ShotInput,
  SimulationMode,
} from './types/metaex';

const DEFAULT_SHOT: ShotInput = {
  x: 108,
  y: 40,
  body_part: 'Right Foot',
  technique: 'Normal',
  play_pattern: 'Regular Play',
  under_pressure: false,
};

const DEFAULT_PASS: PassInput = {
  start_x: 70,
  start_y: 40,
  end_x: 105,
  end_y: 40,
  pass_height: 'Ground Pass',
  under_pressure: false,
  is_cross: false,
};

export function App() {
  const [models, setModels] = useState<MetaExModels | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<SimulationMode>('shot');
  const [showXtHeatmap, setShowXtHeatmap] = useState<boolean>(true);
  const [shotInput, setShotInput] = useState<ShotInput>(DEFAULT_SHOT);
  const [passInput, setPassInput] = useState<PassInput>(DEFAULT_PASS);

  useEffect(() => {
    fetch('/models/metaex_models.json')
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load model weights (${res.status})`);
        return res.json() as Promise<MetaExModels>;
      })
      .then((data) => setModels(data))
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Unable to load models');
      });
  }, []);

  const shotResult = useMemo(() => {
    if (!models) return null;
    return predictShotXG(shotInput, models);
  }, [models, shotInput]);

  const passResult = useMemo(() => {
    if (!models) return null;
    return predictPassAnalytics(passInput, models);
  }, [models, passInput]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md rounded-lg border border-red-200 bg-white p-5 text-sm text-red-700">
          <p className="font-semibold">Model Initialization Error</p>
          <p className="mt-1">{error}</p>
        </div>
      </div>
    );
  }

  if (!models || !shotResult || !passResult) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading MetaEx model weights...
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900 lg:h-dvh lg:overflow-hidden">
      <Header
        mode={mode}
        onModeChange={setMode}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 min-h-0 items-start p-3 sm:p-4 lg:px-5 lg:py-3">
        <div className="grid w-full grid-cols-1 items-start gap-4 lg:grid-cols-[280px_1fr_280px] xl:grid-cols-[300px_1fr_300px]">
          {/* Top-Left HUD (Desktop col 1, Mobile order 3) */}
          <div className="order-3 lg:order-1">
            <InputPanel
              mode={mode}
              models={models}
              shotInput={shotInput}
              passInput={passInput}
              onShotChange={setShotInput}
              onPassChange={setPassInput}
            />
          </div>

          {/* Center 2D Pitch (Desktop col 2, Mobile order 1) */}
          <div className="order-1 lg:order-2">
            <TacticalPitch
              mode={mode}
              models={models}
              shotInput={shotInput}
              passInput={passInput}
              showXtHeatmap={showXtHeatmap}
              onShotChange={setShotInput}
              onPassChange={setPassInput}
            />
          </div>

          {/* Top-Right HUD (Desktop col 3, Mobile order 2) */}
          <div className="order-2 lg:order-3">
            <TelemetryPanel
              mode={mode}
              shotResult={shotResult}
              passResult={passResult}
              showXtHeatmap={showXtHeatmap}
              onToggleXtHeatmap={() => setShowXtHeatmap((prev) => !prev)}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
