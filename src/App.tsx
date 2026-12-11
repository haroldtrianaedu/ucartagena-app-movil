import { useEffect, useState } from 'react';
import {
  BookOpen,
  Camera,
  Clapperboard,
  Download,
  FolderKanban,
  Home,
  Maximize2,
  RotateCcw,
  Smartphone,
  Wifi,
} from 'lucide-react';
import {
  APERTURE_VALUES,
  CAMERA_MISSIONS,
  CAMERA_SCENES,
  ISO_VALUES,
  SHUTTER_VALUES,
} from './data/curriculum';
import { CameraSimulatorView } from './components/CameraSimulatorView';
import { DashboardView } from './components/DashboardView';
import { PortfolioView } from './components/PortfolioView';
import { TheoryView } from './components/TheoryView';
import {
  CameraSettings,
  CapturedPhoto,
  MicroScenePlan,
  NavTab,
  SceneId,
  StudentProgress,
  TheorySubTab,
} from './types';
import {
  calculateOverallProgress,
  computeExposureDelta,
  downloadPortfolioHtml,
  getExposureLabel,
} from './utils/exposure';

const STORAGE_KEY = 'cinepocket_progress_v1';

const DEFAULT_PROGRESS: StudentProgress = {
  completedLessons: ['lesson-exposure'],
  completedMissions: [],
  completedVisualIds: [],
  quizScore: null,
  quizTotal: 6,
  streakDays: [true, true, true, true, false, false, false],
  captures: [],
  microScenes: [
    {
      id: 'sample-plan-1',
      title: 'Llegada al estudio (Ejemplo guía)',
      shotType: 'Plano Medio (PM)',
      angle: 'A nivel de ojos',
      movement: 'Dolly In (Travelling)',
      lighting: 'Interior tungsteno (3200K)',
      iso: 400,
      aperture: 'f/2.0',
      shutter: '1/125 s',
      narrativeGoal:
        'Aislar a la protagonista con desenfoque cálido mientras descubre el set de rodaje.',
      createdAt: 'Ejemplo',
    },
  ],
};

function loadInitialProgress(): StudentProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StudentProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [theorySubTab, setTheorySubTab] = useState<TheorySubTab>('lessons');
  const [activeLessonId, setActiveLessonId] = useState<string>('lesson-framing');
  const [sceneId, setSceneId] = useState<SceneId>('studio');
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);
  const [desktopFrameMode, setDesktopFrameMode] = useState<'device' | 'expanded'>('device');

  const [cameraSettings, setCameraSettings] = useState<CameraSettings>({
    isoIndex: 2, // ISO 400
    apertureIndex: 2, // f/2.8
    shutterIndex: 3, // 1/125
    mode: 'manual',
    grid: 'thirds',
    showHistogram: true,
    flashAssist: false,
  });

  const [progress, setProgress] = useState<StudentProgress>(loadInitialProgress);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors if user captures many high-res frames
    }
  }, [progress]);

  const handleOpenLesson = (lessonId: string, subTab: TheorySubTab = 'lessons') => {
    setActiveLessonId(lessonId);
    setTheorySubTab(subTab);
    setActiveTab('theory');
  };

  const handleOpenMission = (missionId: string) => {
    const mission = CAMERA_MISSIONS.find((m) => m.id === missionId);
    if (mission) {
      setSceneId(mission.sceneId);
      setActiveMissionId(mission.id);
      setCameraSettings((prev) => ({
        ...prev,
        mode: 'manual',
        isoIndex: 2,
        apertureIndex: 4,
        shutterIndex: 3,
      }));
    }
    setActiveTab('camera');
  };

  const handleCapturePhoto = (photo: CapturedPhoto, passedMissionId?: string) => {
    setProgress((prev) => {
      const nextMissions =
        passedMissionId && !prev.completedMissions.includes(passedMissionId)
          ? [...prev.completedMissions, passedMissionId]
          : prev.completedMissions;
      const nextStreak = [...prev.streakDays];
      nextStreak[4] = true;
      return {
        ...prev,
        completedMissions: nextMissions,
        streakDays: nextStreak,
        captures: [photo, ...prev.captures].slice(0, 12),
      };
    });
  };

  const handleCompleteLesson = (lessonId: string) => {
    setProgress((prev) => {
      if (prev.completedLessons.includes(lessonId)) return prev;
      const nextStreak = [...prev.streakDays];
      nextStreak[4] = true;
      return {
        ...prev,
        streakDays: nextStreak,
        completedLessons: [...prev.completedLessons, lessonId],
      };
    });
  };

  const handleCompleteVisualId = (challengeId: string) => {
    setProgress((prev) => {
      if (prev.completedVisualIds.includes(challengeId)) return prev;
      const nextStreak = [...prev.streakDays];
      nextStreak[4] = true;
      return {
        ...prev,
        streakDays: nextStreak,
        completedVisualIds: [...prev.completedVisualIds, challengeId],
      };
    });
  };

  const handleFinishQuiz = (score: number, total: number) => {
    setProgress((prev) => {
      const nextStreak = [...prev.streakDays];
      nextStreak[4] = true;
      return {
        ...prev,
        streakDays: nextStreak,
        quizScore: prev.quizScore === null ? score : Math.max(prev.quizScore, score),
        quizTotal: total,
      };
    });
  };

  const handleToggleTodayStreak = () => {
    setProgress((prev) => {
      const next = [...prev.streakDays];
      next[4] = !next[4];
      return { ...prev, streakDays: next };
    });
  };

  const handleDeleteCapture = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      captures: prev.captures.filter((c) => c.id !== id),
    }));
  };

  const handleAddMicroScene = (plan: MicroScenePlan) => {
    setProgress((prev) => ({
      ...prev,
      microScenes: [plan, ...prev.microScenes],
    }));
  };

  const handleDeleteMicroScene = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      microScenes: prev.microScenes.filter((m) => m.id !== id),
    }));
  };

  const handleResetDemo = () => {
    setProgress(DEFAULT_PROGRESS);
    localStorage.removeItem(STORAGE_KEY);
    setActiveTab('home');
    setActiveMissionId(null);
  };

  // Live optical metrics for the desktop presentation companion panel
  const currentScene =
    CAMERA_SCENES.find((s) => s.id === sceneId) ?? CAMERA_SCENES[0];
  const liveIso = ISO_VALUES[cameraSettings.isoIndex];
  const liveAperture = APERTURE_VALUES[cameraSettings.apertureIndex];
  const liveShutter = SHUTTER_VALUES[cameraSettings.shutterIndex];
  const liveEV = computeExposureDelta(
    currentScene.targetEV,
    liveIso,
    liveAperture,
    liveShutter.denom,
    cameraSettings.flashAssist
  );
  const liveExpInfo = getExposureLabel(liveEV);
  const { percent: coursePercent, levelLabel } = calculateOverallProgress(progress);

  const navItems: { id: NavTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Inicio', icon: Home },
    { id: 'camera', label: 'Cámara', icon: Camera },
    { id: 'theory', label: 'Lecciones', icon: BookOpen },
    { id: 'portfolio', label: 'Portafolio', icon: FolderKanban },
  ];

  const mobileAppContent = (
    <div className="flex flex-col h-full bg-[#0b0d11] text-[#f4f5f7] relative overflow-hidden">
      {/* Subtle simulated mobile status bar inside desktop phone mockup only */}
      <div className="hidden md:flex items-center justify-between px-6 pt-2.5 pb-1.5 text-[11px] font-mono tabular-nums text-slate-300 bg-[#0b0d11] shrink-0 select-none">
        <span className="font-semibold">9:41</span>
        <div className="w-20 h-4 rounded-full bg-black border border-white/[0.06]" aria-hidden="true" />
        <div className="flex items-center gap-1.5 text-slate-300">
          <Wifi className="w-3 h-3" />
          <div className="w-5 h-2.5 rounded-[3px] border border-slate-400 p-[1px] flex items-center">
            <div className="w-full h-full bg-slate-200 rounded-[1px]" />
          </div>
        </div>
      </div>

      {/* Scrollable Screen Content */}
      <main className="flex-1 overflow-y-auto mobile-scroll">
        {activeTab === 'home' && (
          <DashboardView
            progress={progress}
            onNavigate={setActiveTab}
            onOpenLesson={handleOpenLesson}
            onOpenMission={handleOpenMission}
            onToggleTodayStreak={handleToggleTodayStreak}
          />
        )}

        {activeTab === 'camera' && (
          <CameraSimulatorView
            settings={cameraSettings}
            onChangeSettings={setCameraSettings}
            sceneId={sceneId}
            onChangeScene={setSceneId}
            activeMissionId={activeMissionId}
            onChangeMission={setActiveMissionId}
            completedMissions={progress.completedMissions}
            lastCapture={progress.captures[0] ?? null}
            onCapturePhoto={handleCapturePhoto}
            onOpenPortfolio={() => setActiveTab('portfolio')}
          />
        )}

        {activeTab === 'theory' && (
          <TheoryView
            activeLessonId={activeLessonId}
            onSelectLesson={setActiveLessonId}
            subTab={theorySubTab}
            onChangeSubTab={setTheorySubTab}
            progress={progress}
            onCompleteLesson={handleCompleteLesson}
            onCompleteVisualId={handleCompleteVisualId}
            onFinishQuiz={handleFinishQuiz}
            onGoToSimulator={() => setActiveTab('camera')}
          />
        )}

        {activeTab === 'portfolio' && (
          <PortfolioView
            progress={progress}
            onDeleteCapture={handleDeleteCapture}
            onAddMicroScene={handleAddMicroScene}
            onDeleteMicroScene={handleDeleteMicroScene}
            onOpenCamera={() => setActiveTab('camera')}
          />
        )}
      </main>

      {/* Fixed Bottom Mobile Tab Navigation (64px height, natural thumb reach) */}
      <nav
        aria-label="Navegación principal"
        className="shrink-0 h-16 bg-[#0f1219]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-4 items-center px-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                active
                  ? 'text-amber-400'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2.3 : 1.8} />
              <span className="text-[10px] font-medium tracking-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#07090d] text-[#f4f5f7]">
      {/* Mobile-native edge-to-edge layout (< md) */}
      <div className="md:hidden h-dvh w-full flex flex-col">
        {mobileAppContent}
      </div>

      {/* Desktop interactive presentation stage (>= md) */}
      <div className="hidden md:flex min-h-dvh w-full items-center justify-center px-8 py-8">
        <div
          className={`w-full max-w-6xl grid items-center gap-10 ${
            desktopFrameMode === 'device'
              ? 'lg:grid-cols-[410px_1fr]'
              : 'lg:grid-cols-[440px_1fr]'
          }`}
        >
          {/* Left: Interactive Mobile Web App Device Frame */}
          <div className="flex flex-col items-center">
            <div
              className={
                desktopFrameMode === 'device'
                  ? 'w-[392px] h-[820px] max-h-[90dvh] rounded-[46px] p-[11px] bg-gradient-to-b from-[#2b303c] via-[#171a22] to-[#232732] shadow-[0_32px_90px_rgba(0,0,0,0.75)] ring-1 ring-white/15'
                  : 'w-[430px] h-[860px] max-h-[92dvh] rounded-2xl overflow-hidden border border-white/12 shadow-2xl'
              }
            >
              <div
                className={`w-full h-full overflow-hidden ${
                  desktopFrameMode === 'device' ? 'rounded-[36px]' : 'rounded-2xl'
                }`}
              >
                {mobileAppContent}
              </div>
            </div>
          </div>

          {/* Right: Restrained Desktop Companion Guide & Live Synced Exposure Inspector */}
          <aside className="space-y-7 max-w-xl">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 text-amber-400">
                <Clapperboard className="w-5 h-5" />
                <span className="text-xs font-medium tracking-wide">
                  Prototipo Web App Móvil · Diseño Instruccional
                </span>
              </div>
              <h1 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-white">
                CinePocket
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Simulador interactivo de lenguaje audiovisual y exposición fotográfica. Explora el prototipo directamente en la pantalla móvil para practicar el triángulo de exposición en tiempo real, estudiar planos y ángulos, superar misiones y exportar tu portafolio de evidencias.
              </p>
            </div>

            {/* Quick Screen Switcher for Live Presentations */}
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-400">
                Acceso rápido de demostración
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('home')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    activeTab === 'home'
                      ? 'bg-amber-500 text-[#0b0d11] border-amber-400 font-semibold'
                      : 'bg-[#121620] border-white/10 text-slate-200 hover:border-white/25'
                  }`}
                >
                  01. Panel de Inicio
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('camera')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    activeTab === 'camera'
                      ? 'bg-amber-500 text-[#0b0d11] border-amber-400 font-semibold'
                      : 'bg-[#121620] border-white/10 text-slate-200 hover:border-white/25'
                  }`}
                >
                  02. Simulador de Cámara
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTheorySubTab('lessons');
                    setActiveTab('theory');
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    activeTab === 'theory' && theorySubTab === 'lessons'
                      ? 'bg-amber-500 text-[#0b0d11] border-amber-400 font-semibold'
                      : 'bg-[#121620] border-white/10 text-slate-200 hover:border-white/25'
                  }`}
                >
                  03. Teoría y Lecciones
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTheorySubTab('explore');
                    setActiveTab('theory');
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    activeTab === 'theory' && theorySubTab === 'explore'
                      ? 'bg-amber-500 text-[#0b0d11] border-amber-400 font-semibold'
                      : 'bg-[#121620] border-white/10 text-slate-200 hover:border-white/25'
                  }`}
                >
                  Identificación Visual
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('portfolio')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    activeTab === 'portfolio'
                      ? 'bg-amber-500 text-[#0b0d11] border-amber-400 font-semibold'
                      : 'bg-[#121620] border-white/10 text-slate-200 hover:border-white/25'
                  }`}
                >
                  04. Portafolio y Rúbrica
                </button>
              </div>
            </div>

            {/* Live Synced Telemetry Readout from the Mobile Simulator */}
            <div className="rounded-2xl bg-[#11151e] border border-white/[0.08] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">
                  Estado sincronizado del simulador
                </span>
                <span className="text-xs font-mono tabular-nums text-amber-400">
                  {currentScene.shortName} · {liveExpInfo.shortText}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 font-mono tabular-nums">
                <div className="rounded-xl bg-black/30 border border-white/[0.06] p-3">
                  <span className="text-[11px] font-sans text-slate-400 block">
                    ISO
                  </span>
                  <span className="text-base font-semibold text-white mt-0.5 block">
                    {liveIso}
                  </span>
                </div>
                <div className="rounded-xl bg-black/30 border border-white/[0.06] p-3">
                  <span className="text-[11px] font-sans text-slate-400 block">
                    Apertura
                  </span>
                  <span className="text-base font-semibold text-white mt-0.5 block">
                    f/{liveAperture}
                  </span>
                </div>
                <div className="rounded-xl bg-black/30 border border-white/[0.06] p-3">
                  <span className="text-[11px] font-sans text-slate-400 block">
                    Obturación
                  </span>
                  <span className="text-base font-semibold text-white mt-0.5 block">
                    {liveShutter.label} s
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                {liveExpInfo.advice}
              </p>

              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-400">
                <span>
                  Avance del estudiante: <strong className="text-white font-mono">{coursePercent}%</strong> ({levelLabel})
                </span>
                <span className="font-mono tabular-nums">
                  {progress.captures.length} capturas
                </span>
              </div>
            </div>

            {/* Presentation Utilities */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  setDesktopFrameMode((m) => (m === 'device' ? 'expanded' : 'device'))
                }
                className="min-h-[42px] px-3.5 rounded-xl bg-[#151922] hover:bg-[#1c222e] border border-white/10 text-xs font-medium text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                {desktopFrameMode === 'device' ? (
                  <>
                    <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
                    Vista sin marco
                  </>
                ) : (
                  <>
                    <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                    Marco de teléfono
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadPortfolioHtml(
                    progress,
                    progress.captures,
                    progress.microScenes
                  )
                }
                className="min-h-[42px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Descargar Portafolio HTML
              </button>

              <button
                type="button"
                onClick={handleResetDemo}
                className="min-h-[42px] px-3.5 rounded-xl bg-transparent hover:bg-white/[0.06] border border-white/10 text-xs font-medium text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
