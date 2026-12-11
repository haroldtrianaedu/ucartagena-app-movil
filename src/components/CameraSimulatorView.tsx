import { useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Grid3X3,
  Target,
  Zap,
} from 'lucide-react';
import {
  APERTURE_VALUES,
  CAMERA_MISSIONS,
  CAMERA_SCENES,
  ISO_VALUES,
  SHUTTER_VALUES,
} from '../data/curriculum';
import {
  CameraSettings,
  CapturedPhoto,
  GridOverlay,
  SceneId,
} from '../types';
import {
  computeExposureDelta,
  getExposureLabel,
  playShutterSound,
  solveAutoExposure,
} from '../utils/exposure';
import { CameraCanvas, CameraCanvasHandle } from './CameraCanvas';

interface CameraSimulatorViewProps {
  settings: CameraSettings;
  onChangeSettings: (next: CameraSettings) => void;
  sceneId: SceneId;
  onChangeScene: (sceneId: SceneId) => void;
  activeMissionId: string | null;
  onChangeMission: (missionId: string | null) => void;
  completedMissions: string[];
  lastCapture: CapturedPhoto | null;
  onCapturePhoto: (photo: CapturedPhoto, passedMissionId?: string) => void;
  onOpenPortfolio: () => void;
}

const GRID_CYCLE: GridOverlay[] = ['thirds', 'golden', 'crosshair', 'none'];
const GRID_LABELS: Record<GridOverlay, string> = {
  thirds: 'Tercios',
  golden: 'Áurea',
  crosshair: 'Centro',
  none: 'Sin guía',
};

export function CameraSimulatorView({
  settings,
  onChangeSettings,
  sceneId,
  onChangeScene,
  activeMissionId,
  onChangeMission,
  completedMissions,
  lastCapture,
  onCapturePhoto,
  onOpenPortfolio,
}: CameraSimulatorViewProps) {
  const canvasHandleRef = useRef<CameraCanvasHandle | null>(null);
  const [shutterFlashing, setShutterFlashing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showMissionPicker, setShowMissionPicker] = useState(false);

  const currentScene =
    CAMERA_SCENES.find((s) => s.id === sceneId) ?? CAMERA_SCENES[0];
  const activeMission = activeMissionId
    ? CAMERA_MISSIONS.find((m) => m.id === activeMissionId) ?? null
    : null;

  const iso = ISO_VALUES[settings.isoIndex];
  const aperture = APERTURE_VALUES[settings.apertureIndex];
  const shutterObj = SHUTTER_VALUES[settings.shutterIndex];

  const evDelta = computeExposureDelta(
    currentScene.targetEV,
    iso,
    aperture,
    shutterObj.denom,
    settings.flashAssist
  );
  const exposureInfo = getExposureLabel(evDelta);

  const missionEval = activeMission
    ? activeMission.check({
        iso,
        aperture,
        shutterDenom: shutterObj.denom,
        evDelta,
      })
    : null;

  const handleModeSwitch = (mode: 'auto' | 'manual') => {
    if (mode === 'auto') {
      const solved = solveAutoExposure(currentScene.targetEV);
      onChangeSettings({
        ...settings,
        ...solved,
        mode: 'auto',
      });
    } else {
      onChangeSettings({ ...settings, mode: 'manual' });
    }
  };

  const handleSelectScene = (nextSceneId: SceneId) => {
    onChangeScene(nextSceneId);
    onChangeMission(null);
    if (settings.mode === 'auto') {
      const sc = CAMERA_SCENES.find((s) => s.id === nextSceneId) ?? CAMERA_SCENES[0];
      const solved = solveAutoExposure(sc.targetEV);
      onChangeSettings({ ...settings, ...solved });
    }
  };

  const handleSelectMission = (missionId: string | null) => {
    onChangeMission(missionId);
    setShowMissionPicker(false);
    if (missionId) {
      const m = CAMERA_MISSIONS.find((item) => item.id === missionId);
      if (m) {
        onChangeScene(m.sceneId);
        // Put camera into Manual mode with slightly challenging initial settings so the student solves it!
        onChangeSettings({
          ...settings,
          mode: 'manual',
          isoIndex: 2, // ISO 400
          apertureIndex: 4, // f/5.6
          shutterIndex: 3, // 1/125
        });
      }
    }
  };

  const handleCapture = () => {
    playShutterSound();
    setShutterFlashing(true);
    setTimeout(() => setShutterFlashing(false), 230);

    const dataUrl = canvasHandleRef.current?.captureFrame() ?? '';
    const photo: CapturedPhoto = {
      id: `shot-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      sceneId: currentScene.id,
      sceneName: currentScene.shortName,
      lightingCondition: currentScene.lightingCondition,
      iso,
      aperture,
      shutterLabel: shutterObj.label,
      evDelta,
      exposureStatus: exposureInfo.status,
      missionId: activeMission?.id,
      missionPassed: missionEval?.passed,
      dataUrl,
    };

    const passedId = activeMission && missionEval?.passed ? activeMission.id : undefined;
    onCapturePhoto(photo, passedId);

    if (activeMission) {
      setToastMsg(
        missionEval?.passed
          ? `Misión superada: “${activeMission.title}”. Guardada en Portafolio.`
          : `Captura guardada. Ajusta los parámetros pendientes para completar la misión.`
      );
    } else {
      setToastMsg(`Captura guardada en Portafolio (${exposureInfo.shortText}).`);
    }
    setTimeout(() => setToastMsg(null), 3200);
  };

  // Exposure meter needle position (-3..+3 mapped to 0%..100%)
  const meterPercent = Math.max(2, Math.min(98, ((evDelta + 3) / 6) * 100));

  const isoProgress = (settings.isoIndex / (ISO_VALUES.length - 1)) * 100;
  const apProgress = (settings.apertureIndex / (APERTURE_VALUES.length - 1)) * 100;
  const shProgress = (settings.shutterIndex / (SHUTTER_VALUES.length - 1)) * 100;

  return (
    <div className="flex flex-col pb-4">
      {/* Top Camera Toolbar (matches Wireframe 02) */}
      <div className="px-3.5 py-2 flex items-center justify-between gap-2 bg-[#0b0d11] border-b border-white/[0.06]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              onChangeSettings({ ...settings, flashAssist: !settings.flashAssist })
            }
            aria-label="Alternar luz de relleno flash"
            className={`min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center transition-colors ${
              settings.flashAssist
                ? 'bg-amber-500/20 text-amber-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              const nextIdx = (GRID_CYCLE.indexOf(settings.grid) + 1) % GRID_CYCLE.length;
              onChangeSettings({ ...settings, grid: GRID_CYCLE[nextIdx] });
            }}
            aria-label="Cambiar retícula de composición"
            className="min-h-[40px] px-2 rounded-lg flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:bg-white/[0.06] transition-colors whitespace-nowrap"
          >
            <Grid3X3 className="w-3.5 h-3.5 text-amber-400" />
            <span>{GRID_LABELS[settings.grid]}</span>
          </button>
        </div>

        {/* Mission Selector Trigger */}
        <button
          type="button"
          onClick={() => setShowMissionPicker((v) => !v)}
          className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            activeMission
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
              : 'bg-white/[0.05] border-white/10 text-slate-200 hover:bg-white/[0.09]'
          }`}
        >
          <Target className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate max-w-[115px]">
            {activeMission ? activeMission.title : 'Misiones'}
          </span>
          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() =>
            onChangeSettings({ ...settings, showHistogram: !settings.showHistogram })
          }
          aria-label="Mostrar u ocultar histograma"
          className={`min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center transition-colors ${
            settings.showHistogram
              ? 'bg-amber-500/20 text-amber-400'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
        </button>
      </div>

      {/* Collapsible Mission Picker Drawer */}
      {showMissionPicker && (
        <div className="px-3.5 py-2.5 bg-[#121620] border-b border-white/10 space-y-1.5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-white">Misiones de rodaje guiadas</span>
            <button
              type="button"
              onClick={() => handleSelectMission(null)}
              className="text-[11px] text-amber-400 hover:underline"
            >
              Modo libre
            </button>
          </div>
          {CAMERA_MISSIONS.map((m) => {
            const done = completedMissions.includes(m.id);
            const selected = activeMissionId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectMission(m.id)}
                className={`w-full text-left px-3 py-2 rounded-xl border text-xs transition-colors flex items-center justify-between gap-2 ${
                  selected
                    ? 'bg-amber-500/15 border-amber-500/50 text-white'
                    : 'bg-white/[0.03] border-white/[0.07] text-slate-300 hover:bg-white/[0.06]'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-semibold truncate">{m.title}</p>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{m.objective}</p>
                </div>
                {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      {/* Scene Switcher Bar */}
      <div className="px-3.5 py-2 flex items-center gap-1.5 overflow-x-auto mobile-scroll bg-[#0d1017]">
        {CAMERA_SCENES.map((sc) => {
          const active = sc.id === sceneId;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => handleSelectScene(sc.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-white/14 text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
              }`}
            >
              {sc.shortName}
            </button>
          );
        })}
      </div>

      {/* Live Optical Viewfinder */}
      <div className="relative bg-black border-y border-white/10">
        <CameraCanvas
          ref={canvasHandleRef}
          sceneId={sceneId}
          iso={iso}
          aperture={aperture}
          shutterDenom={shutterObj.denom}
          evDelta={evDelta}
          grid={settings.grid}
          showHistogram={settings.showHistogram}
          flashAssist={settings.flashAssist}
        />

        {shutterFlashing && (
          <div className="pointer-events-none absolute inset-0 bg-white animate-shutter" />
        )}

        {toastMsg && (
          <div className="absolute top-2.5 left-3 right-3 px-3 py-2 rounded-xl bg-[#0b0d11]/92 border border-amber-500/45 text-xs text-amber-100 shadow-lg backdrop-blur-md">
            {toastMsg}
          </div>
        )}
      </div>

      {/* Active Mission Live Checklist Feedback */}
      {activeMission && missionEval && (
        <div className="mx-3.5 mt-2.5 rounded-xl bg-[#151922] border border-amber-500/25 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-300 truncate">
              Misión: {activeMission.title}
            </span>
            <span
              className={`text-[11px] font-medium whitespace-nowrap ${
                missionEval.passed ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              {missionEval.passed ? 'Lista para capturar' : 'Ajustando'}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {missionEval.checks.map((c) => (
              <div key={c.label} className="flex items-center gap-1 text-[11px]">
                {c.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <CircleAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                )}
                <span className={c.ok ? 'text-slate-200' : 'text-slate-400'}>
                  {c.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Exposure Meter Scale (-3 .. 0 .. +3) matching dark mockup */}
      <div className="px-4 pt-3 pb-1.5">
        <div className="flex items-center justify-between text-[11px] mb-1">
          <span className="text-slate-400">Exposímetro</span>
          <span
            className={`font-medium ${
              exposureInfo.status === 'Óptima'
                ? 'text-emerald-400'
                : exposureInfo.status === 'Sobreexpuesta'
                ? 'text-amber-400'
                : 'text-sky-400'
            }`}
          >
            {exposureInfo.shortText} ({evDelta >= 0 ? '+' : ''}
            {evDelta.toFixed(1)} EV)
          </span>
        </div>

        <div className="relative h-6 flex items-center">
          {/* Scale tick marks */}
          <div className="w-full flex items-center justify-between px-1">
            {[-3, -2, -1, 0, 1, 2, 3].map((stop) => (
              <div key={stop} className="flex flex-col items-center gap-0.5">
                <span
                  className={`w-[1.5px] ${
                    stop === 0 ? 'h-3 bg-emerald-400' : 'h-2 bg-white/30'
                  }`}
                />
                <span className="text-[9px] font-mono tabular-nums text-slate-500">
                  {stop > 0 ? `+${stop}` : stop}
                </span>
              </div>
            ))}
          </div>

          {/* Moving indicator needle */}
          <div
            className="absolute top-0.5 -translate-x-1/2 transition-all duration-100 pointer-events-none"
            style={{ left: `${meterPercent}%` }}
          >
            <div className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.85)] border border-[#0b0d11]" />
          </div>
        </div>
      </div>

      {/* Exposure Triangle Manual Controls (ISO / APERTURA / VELOCIDAD) */}
      <div className="px-4 pt-1 space-y-3.5">
        {/* ISO Control */}
        <div>
          <div className="flex items-baseline justify-between mb-0.5">
            <label htmlFor="iso-slider" className="text-[11px] font-semibold tracking-wide text-slate-300">
              ISO
            </label>
            <span className="text-[11px] font-mono tabular-nums text-amber-400">
              {iso}{' '}
              <span className="text-slate-500 font-sans">
                · {iso <= 400 ? 'Sin ruido' : iso <= 1600 ? 'Grano moderado' : 'Ruido alto'}
              </span>
            </span>
          </div>
          <input
            id="iso-slider"
            type="range"
            min={0}
            max={ISO_VALUES.length - 1}
            step={1}
            value={settings.isoIndex}
            disabled={settings.mode === 'auto'}
            onChange={(e) =>
              onChangeSettings({
                ...settings,
                mode: 'manual',
                isoIndex: Number(e.target.value),
              })
            }
            style={{ '--slider-progress': `${isoProgress}%` } as React.CSSProperties}
            className="cinema-slider disabled:opacity-45"
          />
          <div className="flex items-center justify-between -mt-1">
            {ISO_VALUES.map((val, idx) => (
              <button
                key={val}
                type="button"
                onClick={() =>
                  onChangeSettings({ ...settings, mode: 'manual', isoIndex: idx })
                }
                className={`text-[10px] font-mono tabular-nums px-1 py-0.5 rounded transition-colors ${
                  settings.isoIndex === idx
                    ? 'text-amber-400 font-semibold'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        {/* APERTURA Control */}
        <div>
          <div className="flex items-baseline justify-between mb-0.5">
            <label htmlFor="aperture-slider" className="text-[11px] font-semibold tracking-wide text-slate-300">
              Apertura (f-stop)
            </label>
            <span className="text-[11px] font-mono tabular-nums text-amber-400">
              f/{aperture}{' '}
              <span className="text-slate-500 font-sans">
                · {aperture <= 2.8 ? 'Fondo desenfocado' : aperture <= 8 ? 'Enfoque medio' : 'Todo nítido'}
              </span>
            </span>
          </div>
          <input
            id="aperture-slider"
            type="range"
            min={0}
            max={APERTURE_VALUES.length - 1}
            step={1}
            value={settings.apertureIndex}
            disabled={settings.mode === 'auto'}
            onChange={(e) =>
              onChangeSettings({
                ...settings,
                mode: 'manual',
                apertureIndex: Number(e.target.value),
              })
            }
            style={{ '--slider-progress': `${apProgress}%` } as React.CSSProperties}
            className="cinema-slider disabled:opacity-45"
          />
          <div className="flex items-center justify-between -mt-1">
            {APERTURE_VALUES.map((val, idx) => (
              <button
                key={val}
                type="button"
                onClick={() =>
                  onChangeSettings({ ...settings, mode: 'manual', apertureIndex: idx })
                }
                className={`text-[10px] font-mono tabular-nums px-0.5 py-0.5 rounded transition-colors ${
                  settings.apertureIndex === idx
                    ? 'text-amber-400 font-semibold'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        {/* VELOCIDAD DE OBTURACIÓN Control */}
        <div>
          <div className="flex items-baseline justify-between mb-0.5">
            <label htmlFor="shutter-slider" className="text-[11px] font-semibold tracking-wide text-slate-300">
              Velocidad de obturación
            </label>
            <span className="text-[11px] font-mono tabular-nums text-amber-400">
              {shutterObj.label} s{' '}
              <span className="text-slate-500 font-sans">
                · {shutterObj.denom <= 30 ? 'Estela / barrido' : shutterObj.denom >= 500 ? 'Acción congelada' : 'Natural'}
              </span>
            </span>
          </div>
          <input
            id="shutter-slider"
            type="range"
            min={0}
            max={SHUTTER_VALUES.length - 1}
            step={1}
            value={settings.shutterIndex}
            disabled={settings.mode === 'auto'}
            onChange={(e) =>
              onChangeSettings({
                ...settings,
                mode: 'manual',
                shutterIndex: Number(e.target.value),
              })
            }
            style={{ '--slider-progress': `${shProgress}%` } as React.CSSProperties}
            className="cinema-slider disabled:opacity-45"
          />
          <div className="flex items-center justify-between -mt-1">
            {SHUTTER_VALUES.map((item, idx) => (
              <button
                key={item.denom}
                type="button"
                onClick={() =>
                  onChangeSettings({ ...settings, mode: 'manual', shutterIndex: idx })
                }
                className={`text-[9.5px] font-mono tabular-nums px-0.5 py-0.5 rounded transition-colors ${
                  settings.shutterIndex === idx
                    ? 'text-amber-400 font-semibold'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Shutter Capture Footer Bar (matches PDF page 6 dark mockup!) */}
      <div className="px-5 pt-4 pb-1 flex items-center justify-between gap-4">
        {/* Last Capture Thumbnail -> Opens Portfolio */}
        <button
          type="button"
          onClick={onOpenPortfolio}
          aria-label="Abrir galería de capturas en Portafolio"
          className="w-12 h-12 rounded-xl overflow-hidden bg-[#181c24] border border-white/15 hover:border-amber-400/60 flex items-center justify-center shrink-0 transition-colors"
        >
          {lastCapture?.dataUrl ? (
            <img
              src={lastCapture.dataUrl}
              alt={`Última captura: ${lastCapture.sceneName}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[10px] font-mono text-slate-500">0</span>
          )}
        </button>

        {/* Central Cinema Shutter Button */}
        <button
          type="button"
          onClick={handleCapture}
          aria-label="Capturar fotografía"
          className="w-16 h-16 rounded-full border-[3px] border-white/90 p-1 flex items-center justify-center active:scale-92 transition-transform shadow-lg shadow-black/60 focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <span className="w-full h-full rounded-full bg-gradient-to-b from-red-500 to-red-600 block" />
        </button>

        {/* Auto / Manual Segmented Toggle */}
        <div className="flex items-center p-0.5 rounded-lg bg-[#181c24] border border-white/10">
          <button
            type="button"
            onClick={() => handleModeSwitch('auto')}
            className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
              settings.mode === 'auto'
                ? 'bg-amber-500 text-[#0b0d11] font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Auto
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('manual')}
            className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
              settings.mode === 'manual'
                ? 'bg-white text-[#0b0d11] font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Manual
          </button>
        </div>
      </div>
    </div>
  );
}
