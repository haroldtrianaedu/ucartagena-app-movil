import { useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  CircleAlert,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  CAMERA_ANGLES,
  LESSONS,
  QUIZ_QUESTIONS,
  SHOT_TYPES,
  VISUAL_ID_CHALLENGES,
} from '../data/curriculum';
import {
  CameraAngleId,
  ShotTypeId,
  StudentProgress,
  TheorySubTab,
} from '../types';
import {
  FramingStageCanvas,
  LightingStageCanvas,
  VisualIdClipCanvas,
} from './LessonStageCanvas';

interface TheoryViewProps {
  activeLessonId: string;
  onSelectLesson: (id: string) => void;
  subTab: TheorySubTab;
  onChangeSubTab: (tab: TheorySubTab) => void;
  progress: StudentProgress;
  onCompleteLesson: (lessonId: string) => void;
  onCompleteVisualId: (challengeId: string) => void;
  onFinishQuiz: (score: number, total: number) => void;
  onGoToSimulator: () => void;
}

export function TheoryView({
  activeLessonId,
  onSelectLesson,
  subTab,
  onChangeSubTab,
  progress,
  onCompleteLesson,
  onCompleteVisualId,
  onFinishQuiz,
  onGoToSimulator,
}: TheoryViewProps) {
  const currentLessonIndex = Math.max(
    0,
    LESSONS.findIndex((l) => l.id === activeLessonId)
  );
  const lesson = LESSONS[currentLessonIndex] ?? LESSONS[0];

  // Interactive states for Lesson 1 (Framing & Angles)
  const [shotType, setShotType] = useState<ShotTypeId>('pm');
  const [angle, setAngle] = useState<CameraAngleId>('nivel');
  const [isPlaying, setIsPlaying] = useState(true);

  // Interactive states for Lesson 2 (Exposure Triangle Mini-Lab)
  const [miniAperture, setMiniAperture] = useState(2.8);
  const [miniShutter, setMiniShutter] = useState(125);
  const [miniIso, setMiniIso] = useState(400);

  // Interactive states for Lesson 3 (3-Point Lighting)
  const [keyLight, setKeyLight] = useState(true);
  const [fillLight, setFillLight] = useState(true);
  const [backLight, setBackLight] = useState(true);
  const [kelvin, setKelvin] = useState(3600);

  // Interactive states for Lesson 4 (Audio & Post)
  const [cutType, setCutType] = useState<'hard' | 'jcut' | 'lcut'>('jcut');
  const [micType, setMicType] = useState<'boom' | 'lavalier'>('boom');

  // Interactive states for Visual Identification (Drag & Drop + Tap-to-Place)
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [selectedShot, setSelectedShot] = useState<string | null>(null);
  const [selectedAngle, setSelectedAngle] = useState<string | null>(null);
  const [selectedMovement, setSelectedMovement] = useState<string | null>(null);
  const [vidEvaluated, setVidEvaluated] = useState(false);

  // Quiz states
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const challenge = VISUAL_ID_CHALLENGES[challengeIdx] ?? VISUAL_ID_CHALLENGES[0];

  const handleNextLesson = () => {
    onCompleteLesson(lesson.id);
    const nextIdx = (currentLessonIndex + 1) % LESSONS.length;
    onSelectLesson(LESSONS[nextIdx].id);
  };

  const resetVisualIdSlot = (nextIdx: number) => {
    setChallengeIdx(nextIdx);
    setSelectedShot(null);
    setSelectedAngle(null);
    setSelectedMovement(null);
    setVidEvaluated(false);
  };

  const handleVerifyVisualId = () => {
    setVidEvaluated(true);
    const allCorrect =
      selectedShot === challenge.correctShot &&
      selectedAngle === challenge.correctAngle &&
      selectedMovement === challenge.correctMovement;
    if (allCorrect) {
      onCompleteVisualId(challenge.id);
    }
  };

  const handleDropSlot = (
    e: React.DragEvent,
    slot: 'shot' | 'angle' | 'movement'
  ) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('text/plain');
    if (!raw) return;
    const [kind, value] = raw.split('::');
    if (kind !== slot) return;
    setVidEvaluated(false);
    if (slot === 'shot') setSelectedShot(value);
    if (slot === 'angle') setSelectedAngle(value);
    if (slot === 'movement') setSelectedMovement(value);
  };

  const handleQuizAnswer = (optIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optIdx);
    if (optIdx === QUIZ_QUESTIONS[quizIdx].correctIndex) {
      setQuizCorrectCount((c) => c + 1);
    }
  };

  const handleNextQuestion = () => {
    const isLast = quizIdx === QUIZ_QUESTIONS.length - 1;
    if (isLast) {
      setQuizFinished(true);
      onFinishQuiz(quizCorrectCount, QUIZ_QUESTIONS.length);
    } else {
      setQuizIdx((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const restartQuiz = () => {
    setQuizIdx(0);
    setSelectedOption(null);
    setQuizCorrectCount(0);
    setQuizFinished(false);
  };

  const irisRadius = Math.max(8, Math.min(34, 40 / Math.sqrt(miniAperture)));

  return (
    <div className="px-4 pt-3 pb-6 space-y-4">
      {/* Sub-navigation Segmented Control */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#151922] border border-white/[0.08]">
        {(
          [
            { id: 'lessons', label: 'Lecciones' },
            { id: 'explore', label: 'Identificación' },
            { id: 'quiz', label: 'Test' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeSubTab(item.id)}
            className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === item.id
                ? 'bg-amber-500 text-[#0b0d11] font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: LECCIONES (Wireframe 03) ==================== */}
      {subTab === 'lessons' && (
        <div className="space-y-4">
          {/* Module quick switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto mobile-scroll">
            {LESSONS.map((l, idx) => {
              const active = l.id === lesson.id;
              const done = progress.completedLessons.includes(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => onSelectLesson(l.id)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 border transition-colors ${
                    active
                      ? 'bg-white/12 border-amber-500/45 text-white'
                      : 'bg-[#151922] border-white/[0.07] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>M{idx + 1}</span>
                  <span>
                    {l.interactiveType === 'framing-angles'
                      ? 'Encuadre'
                      : l.interactiveType === 'exposure-triangle'
                      ? 'Exposición'
                      : l.interactiveType === 'lighting-3pt'
                      ? 'Iluminación'
                      : 'Audio'}
                  </span>
                  {done && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                </button>
              );
            })}
          </div>

          {/* Lesson Header */}
          <div>
            <p className="text-[11px] font-medium text-amber-400">
              {lesson.moduleTitle} · {lesson.duration}
            </p>
            <h2 className="font-display text-lg font-semibold text-white mt-0.5 leading-snug">
              {lesson.title}
            </h2>
          </div>

          {/* Interactive Stage per Module */}
          {lesson.interactiveType === 'framing-angles' && (
            <div className="space-y-3.5">
              {/* Simulated Video Lesson Player */}
              <div className="rounded-2xl overflow-hidden border border-white/10 bg-black relative">
                <FramingStageCanvas
                  shotType={shotType}
                  angle={angle}
                  isPlaying={isPlaying}
                />
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'Pausar demostración' : 'Reproducir demostración'}
                  className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 border border-white/15 text-white flex items-center justify-center backdrop-blur-sm"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>
              </div>

              {/* Camera Angles Selector (matching Wireframe 03 icons!) */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-200 block">
                  Ángulos de cámara
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['picado', 'nivel', 'contrapicado'] as CameraAngleId[]).map(
                    (aId) => {
                      const active = angle === aId;
                      return (
                        <button
                          key={aId}
                          type="button"
                          onClick={() => setAngle(aId)}
                          className={`rounded-xl p-2.5 border text-center transition-colors flex flex-col items-center gap-1.5 ${
                            active
                              ? 'bg-amber-500/15 border-amber-500/60 text-white'
                              : 'bg-[#151922] border-white/[0.08] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <svg viewBox="0 0 44 28" className="w-10 h-6" aria-hidden="true">
                            {aId === 'picado' && (
                              <>
                                <rect x="4" y="3" width="11" height="7" rx="1.5" fill="currentColor" transform="rotate(24 9 6)" />
                                <line x1="15" y1="9" x2="31" y2="21" stroke="#f59e0b" strokeDasharray="2 2" strokeWidth="1.3" />
                                <circle cx="34" cy="21" r="3.5" fill="currentColor" />
                              </>
                            )}
                            {aId === 'nivel' && (
                              <>
                                <rect x="4" y="10" width="11" height="8" rx="1.5" fill="currentColor" />
                                <line x1="16" y1="14" x2="30" y2="14" stroke="#f59e0b" strokeDasharray="2 2" strokeWidth="1.3" />
                                <circle cx="34" cy="14" r="4" fill="currentColor" />
                              </>
                            )}
                            {aId === 'contrapicado' && (
                              <>
                                <rect x="4" y="18" width="11" height="7" rx="1.5" fill="currentColor" transform="rotate(-24 9 21)" />
                                <line x1="15" y1="19" x2="31" y2="7" stroke="#f59e0b" strokeDasharray="2 2" strokeWidth="1.3" />
                                <circle cx="34" cy="7" r="3.5" fill="currentColor" />
                              </>
                            )}
                          </svg>
                          <span className="text-[11px] font-medium leading-tight">
                            {CAMERA_ANGLES[aId].shortName}
                          </span>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Shot Types Selector (matching Wireframe 03: PG, PM, PP + GPG) */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-200 block">
                  Tipos de encuadre y planos
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['gpg', 'pg', 'pm', 'pp'] as ShotTypeId[]).map((sId) => {
                    const active = shotType === sId;
                    return (
                      <button
                        key={sId}
                        type="button"
                        onClick={() => setShotType(sId)}
                        className={`min-h-[44px] px-1.5 py-2 rounded-xl border text-center transition-colors ${
                          active
                            ? 'bg-amber-500 text-[#0b0d11] border-amber-400 font-semibold'
                            : 'bg-[#151922] border-white/[0.08] text-slate-300 hover:border-white/20'
                        }`}
                      >
                        <span className="text-xs font-mono block">{SHOT_TYPES[sId].code}</span>
                        <span className="text-[10px] opacity-85 block truncate">
                          {SHOT_TYPES[sId].shortName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Contextual Narrative Value Card */}
              <div className="rounded-xl bg-[#151922] border border-white/[0.08] p-3.5 space-y-2">
                <p className="text-xs font-semibold text-amber-300">
                  {SHOT_TYPES[shotType].name} · {CAMERA_ANGLES[angle].name}
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {SHOT_TYPES[shotType].narrativeValue}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {CAMERA_ANGLES[angle].psychologicalEffect}
                </p>
              </div>
            </div>
          )}

          {lesson.interactiveType === 'exposure-triangle' && (
            <div className="space-y-3.5">
              {/* Animated Aperture Iris & Exposure Balance Visualizer */}
              <div className="rounded-2xl bg-[#151922] border border-white/[0.08] p-4 flex items-center gap-4">
                <svg viewBox="0 0 100 100" className="w-24 h-24 shrink-0" aria-label="Diagrama de diafragma">
                  <circle cx="50" cy="50" r="44" fill="#0b0d11" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
                  <circle cx="50" cy="50" r="38" fill="#181c24" stroke="#f59e0b" strokeOpacity="0.35" strokeWidth="1.5" />
                  <circle
                    cx="50"
                    cy="50"
                    r={irisRadius}
                    fill="#07090d"
                    stroke="#f59e0b"
                    strokeWidth="2.5"
                    className="transition-all duration-200"
                  />
                  <text
                    x="50"
                    y="54"
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="11"
                    fontFamily="IBM Plex Mono"
                  >
                    f/{miniAperture}
                  </text>
                </svg>

                <div className="space-y-2 flex-1 min-w-0">
                  <p className="text-xs font-semibold text-white">
                    Relación de causa y efecto
                  </p>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Apertura <span className="font-mono text-amber-400">f/{miniAperture}</span>:{' '}
                    {miniAperture <= 2.8
                      ? 'Mucha luz y fondo muy desenfocado.'
                      : miniAperture <= 8
                      ? 'Equilibrio clásico para cine y documental.'
                      : 'Poca luz, todo enfocado de cerca a lejos.'}
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Obturación <span className="font-mono text-amber-400">1/{miniShutter}s</span> · ISO{' '}
                    <span className="font-mono text-amber-400">{miniIso}</span>
                  </p>
                </div>
              </div>

              {/* Quick Interactive Sliders */}
              <div className="rounded-xl bg-[#151922] border border-white/[0.08] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Apertura</span>
                  <div className="flex gap-1">
                    {[1.4, 2.8, 5.6, 11, 16].map((ap) => (
                      <button
                        key={ap}
                        type="button"
                        onClick={() => setMiniAperture(ap)}
                        className={`px-2 py-1 rounded text-[11px] font-mono ${
                          miniAperture === ap
                            ? 'bg-amber-500 text-[#0b0d11] font-semibold'
                            : 'bg-white/[0.05] text-slate-300'
                        }`}
                      >
                        f/{ap}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Obturación</span>
                  <div className="flex gap-1">
                    {[30, 125, 500, 1000].map((sh) => (
                      <button
                        key={sh}
                        type="button"
                        onClick={() => setMiniShutter(sh)}
                        className={`px-2 py-1 rounded text-[11px] font-mono ${
                          miniShutter === sh
                            ? 'bg-amber-500 text-[#0b0d11] font-semibold'
                            : 'bg-white/[0.05] text-slate-300'
                        }`}
                      >
                        1/{sh}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">ISO</span>
                  <div className="flex gap-1">
                    {[100, 400, 1600, 6400].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setMiniIso(val)}
                        className={`px-2 py-1 rounded text-[11px] font-mono ${
                          miniIso === val
                            ? 'bg-amber-500 text-[#0b0d11] font-semibold'
                            : 'bg-white/[0.05] text-slate-300'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onGoToSimulator}
                className="w-full min-h-[44px] rounded-xl bg-white/[0.07] hover:bg-white/[0.11] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
              >
                <Camera className="w-4 h-4 text-amber-400" />
                Probar en el Simulador de Cámara Pro
              </button>
            </div>
          )}

          {lesson.interactiveType === 'lighting-3pt' && (
            <div className="space-y-3.5">
              <div className="rounded-2xl overflow-hidden border border-white/10">
                <LightingStageCanvas
                  keyLight={keyLight}
                  fillLight={fillLight}
                  backLight={backLight}
                  kelvin={kelvin}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { label: 'Key Light', state: keyLight, toggle: () => setKeyLight((v) => !v) },
                    { label: 'Fill Light', state: fillLight, toggle: () => setFillLight((v) => !v) },
                    { label: 'Contraluz', state: backLight, toggle: () => setBackLight((v) => !v) },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.toggle}
                    className={`min-h-[44px] rounded-xl border text-xs font-medium transition-colors ${
                      item.state
                        ? 'bg-amber-500/18 border-amber-500/60 text-amber-200'
                        : 'bg-[#151922] border-white/[0.08] text-slate-400'
                    }`}
                  >
                    {item.label}
                    <span className="block text-[10px] opacity-75">
                      {item.state ? 'Activa' : 'Apagada'}
                    </span>
                  </button>
                ))}
              </div>

              <div className="rounded-xl bg-[#151922] border border-white/[0.08] p-3.5">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-300">Temperatura de color</span>
                  <span className="font-mono tabular-nums text-amber-400">
                    {kelvin}K · {kelvin < 4000 ? 'Tungsteno cálido' : kelvin < 5300 ? 'Neutro' : 'Luz día fría'}
                  </span>
                </div>
                <input
                  type="range"
                  min={3200}
                  max={6500}
                  step={100}
                  value={kelvin}
                  onChange={(e) => setKelvin(Number(e.target.value))}
                  style={
                    {
                      '--slider-progress': `${((kelvin - 3200) / (6500 - 3200)) * 100}%`,
                    } as React.CSSProperties
                  }
                  className="cinema-slider"
                />
              </div>
            </div>
          )}

          {lesson.interactiveType === 'audio-post' && (
            <div className="space-y-3.5">
              {/* Interactive Editing Timeline Visualizer */}
              <div className="rounded-2xl bg-[#151922] border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    Línea de tiempo de montaje
                  </span>
                  <div className="flex gap-1">
                    {(
                      [
                        { id: 'hard', label: 'Corte seco' },
                        { id: 'jcut', label: 'J-Cut' },
                        { id: 'lcut', label: 'L-Cut' },
                      ] as const
                    ).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCutType(c.id)}
                        className={`px-2 py-1 rounded text-[11px] font-medium ${
                          cutType === c.id
                            ? 'bg-amber-500 text-[#0b0d11] font-semibold'
                            : 'bg-white/[0.06] text-slate-300'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Video Track */}
                <div className="space-y-1.5 font-mono text-[10px]">
                  <div className="flex items-center gap-2">
                    <span className="w-7 text-slate-500">V1</span>
                    <div className="flex-1 h-7 rounded bg-black/40 flex overflow-hidden border border-white/10">
                      <div className="w-1/2 bg-sky-500/30 border-r border-white/40 flex items-center justify-center text-sky-200">
                        Plano A
                      </div>
                      <div className="w-1/2 bg-indigo-500/30 flex items-center justify-center text-indigo-200">
                        Plano B
                      </div>
                    </div>
                  </div>
                  {/* Audio Track */}
                  <div className="flex items-center gap-2">
                    <span className="w-7 text-slate-500">A1</span>
                    <div className="flex-1 h-7 rounded bg-black/40 flex overflow-hidden border border-white/10">
                      <div
                        className={`bg-amber-500/30 border-r border-amber-300 flex items-center justify-center text-amber-200 transition-all duration-200 ${
                          cutType === 'jcut'
                            ? 'w-[34%]'
                            : cutType === 'lcut'
                            ? 'w-[66%]'
                            : 'w-1/2'
                        }`}
                      >
                        Audio A
                      </div>
                      <div className="flex-1 bg-emerald-500/25 flex items-center justify-center text-emerald-200">
                        Audio B
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {cutType === 'jcut'
                    ? 'J-Cut: el audio del Plano B anticipa la imagen, preparando emocionalmente al espectador antes del corte.'
                    : cutType === 'lcut'
                    ? 'L-Cut: el diálogo del Plano A continúa sobre la imagen del Plano B para mostrar reacciones sin romper el flujo.'
                    : 'Corte seco: imagen y audio cambian exactamente en el mismo fotograma; útil para ritmo ágil o impacto.'}
                </p>
              </div>

              {/* Microphone comparison */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMicType('boom')}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    micType === 'boom'
                      ? 'bg-amber-500/15 border-amber-500/50 text-white'
                      : 'bg-[#151922] border-white/[0.08] text-slate-400'
                  }`}
                >
                  <p className="text-xs font-semibold">Shotgun (Boom)</p>
                  <p className="text-[11px] opacity-80 mt-0.5">
                    Direccional · voz natural en set
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setMicType('lavalier')}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    micType === 'lavalier'
                      ? 'bg-amber-500/15 border-amber-500/50 text-white'
                      : 'bg-[#151922] border-white/[0.08] text-slate-400'
                  }`}
                >
                  <p className="text-xs font-semibold">Solapa (Lavalier)</p>
                  <p className="text-[11px] opacity-80 mt-0.5">
                    Omnidireccional · ideal entrevistas
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Descriptive Concept Block */}
          <div className="rounded-xl bg-[#151922] border border-white/[0.08] p-3.5 space-y-2">
            <p className="text-xs text-slate-300 leading-relaxed">{lesson.summary}</p>
            <ul className="space-y-1.5 pt-1">
              {lesson.keyTakeaways.map((tip) => (
                <li key={tip} className="text-xs text-slate-400 flex items-start gap-2">
                  <span className="text-amber-400 mt-0.5">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Lesson Footer Controls (matching PDF page 6 dark mockup!) */}
          <div className="pt-1 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
              <span>
                Lección {lesson.number} de {lesson.totalInCourse}
              </span>
              <span>
                {progress.completedLessons.includes(lesson.id)
                  ? 'Completada'
                  : 'En progreso'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleNextLesson}
                className="min-h-[44px] px-3 rounded-xl bg-[#1a1f2b] hover:bg-[#232938] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Siguiente Lección</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onCompleteLesson(lesson.id);
                  onChangeSubTab('quiz');
                }}
                className="min-h-[44px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-xs font-semibold transition-colors"
              >
                Realizar Test
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: IDENTIFICACIÓN VISUAL (DRAG & DROP) ==================== */}
      {subTab === 'explore' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] text-amber-400 font-medium">
                Exploración · Clip {challengeIdx + 1} de {VISUAL_ID_CHALLENGES.length}
              </p>
              <h2 className="font-display text-base font-semibold text-white">
                {challenge.clipTitle}
              </h2>
            </div>
            <div className="flex gap-1">
              {VISUAL_ID_CHALLENGES.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => resetVisualIdSlot(idx)}
                  aria-label={`Ir al clip ${idx + 1}`}
                  className={`w-7 h-7 rounded-lg text-xs font-mono ${
                    idx === challengeIdx
                      ? 'bg-amber-500 text-[#0b0d11] font-semibold'
                      : progress.completedVisualIds.includes(c.id)
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                      : 'bg-[#151922] text-slate-400 border border-white/10'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <VisualIdClipCanvas preset={challenge.visualPreset} />

          <p className="text-xs text-slate-300 leading-relaxed">{challenge.context}</p>
          <p className="text-[11px] text-slate-400">
            Arrastra cada etiqueta a su casilla o tócala para clasificar la escena:
          </p>

          {/* 3 Drop Zones + Option Chips (supports HTML5 drag-and-drop AND 1-tap mobile UX) */}
          <div className="space-y-3">
            {(
              [
                {
                  key: 'shot' as const,
                  label: 'Tipo de Plano',
                  value: selectedShot,
                  correct: challenge.correctShot,
                  options: challenge.shotOptions,
                  setVal: setSelectedShot,
                },
                {
                  key: 'angle' as const,
                  label: 'Ángulo de Cámara',
                  value: selectedAngle,
                  correct: challenge.correctAngle,
                  options: challenge.angleOptions,
                  setVal: setSelectedAngle,
                },
                {
                  key: 'movement' as const,
                  label: 'Movimiento',
                  value: selectedMovement,
                  correct: challenge.correctMovement,
                  options: challenge.movementOptions,
                  setVal: setSelectedMovement,
                },
              ] as const
            ).map((group) => {
              const isRight = vidEvaluated && group.value === group.correct;
              const isWrong = vidEvaluated && group.value !== group.correct;
              return (
                <div
                  key={group.key}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDropSlot(e, group.key)}
                  className={`rounded-xl p-3 border transition-colors ${
                    isRight
                      ? 'bg-emerald-500/10 border-emerald-500/45'
                      : isWrong
                      ? 'bg-red-500/10 border-red-500/45'
                      : 'bg-[#151922] border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-200">
                      {group.label}
                    </span>
                    <span className="text-[11px] font-mono text-amber-300">
                      {group.value ? group.value : 'Suelta o elige aquí'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {group.options.map((opt) => {
                      const active = group.value === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          draggable
                          onDragStart={(e) =>
                            e.dataTransfer.setData('text/plain', `${group.key}::${opt}`)
                          }
                          onClick={() => {
                            setVidEvaluated(false);
                            group.setVal(opt);
                          }}
                          className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs transition-colors cursor-grab active:cursor-grabbing ${
                            active
                              ? 'bg-amber-500 text-[#0b0d11] font-semibold'
                              : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.11]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {vidEvaluated && (
            <div
              className={`rounded-xl p-3 border text-xs leading-relaxed flex items-start gap-2.5 ${
                selectedShot === challenge.correctShot &&
                selectedAngle === challenge.correctAngle &&
                selectedMovement === challenge.correctMovement
                  ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-100'
                  : 'bg-amber-500/12 border-amber-500/40 text-amber-100'
              }`}
            >
              {selectedShot === challenge.correctShot &&
              selectedAngle === challenge.correctAngle &&
              selectedMovement === challenge.correctMovement ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <CircleAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              )}
              <span>
                {selectedShot === challenge.correctShot &&
                selectedAngle === challenge.correctAngle &&
                selectedMovement === challenge.correctMovement
                  ? challenge.feedback
                  : `Revisa las casillas marcadas en rojo. Observa el encuadre, la altura del horizonte y si el fondo se desplaza.`}
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleVerifyVisualId}
              disabled={!selectedShot || !selectedAngle || !selectedMovement}
              className="min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-[#0b0d11] text-xs font-semibold transition-colors"
            >
              Verificar Escena
            </button>
            <button
              type="button"
              onClick={() =>
                resetVisualIdSlot((challengeIdx + 1) % VISUAL_ID_CHALLENGES.length)
              }
              className="min-h-[44px] rounded-xl bg-[#1a1f2b] hover:bg-[#232938] border border-white/10 text-xs font-semibold text-white transition-colors"
            >
              Siguiente Clip
            </button>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: TEST DE VALIDACIÓN ==================== */}
      {subTab === 'quiz' && (
        <div className="space-y-4">
          {!quizFinished ? (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="text-amber-400 font-medium">
                  {QUIZ_QUESTIONS[quizIdx].topic}
                </span>
                <span className="font-mono tabular-nums text-slate-400">
                  Pregunta {quizIdx + 1} / {QUIZ_QUESTIONS.length}
                </span>
              </div>

              <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-all duration-200"
                  style={{
                    width: `${((quizIdx + 1) / QUIZ_QUESTIONS.length) * 100}%`,
                  }}
                />
              </div>

              <h2 className="font-display text-base font-semibold text-white leading-snug">
                {QUIZ_QUESTIONS[quizIdx].question}
              </h2>

              <div className="space-y-2">
                {QUIZ_QUESTIONS[quizIdx].options.map((opt, idx) => {
                  const answered = selectedOption !== null;
                  const isCorrect = idx === QUIZ_QUESTIONS[quizIdx].correctIndex;
                  const isChosen = selectedOption === idx;

                  let style =
                    'bg-[#151922] border-white/[0.08] text-slate-200 hover:border-amber-500/40';
                  if (answered) {
                    if (isCorrect) {
                      style = 'bg-emerald-500/15 border-emerald-500/60 text-emerald-100';
                    } else if (isChosen && !isCorrect) {
                      style = 'bg-red-500/15 border-red-500/60 text-red-100';
                    } else {
                      style = 'bg-[#12151c] border-white/[0.05] text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() => handleQuizAnswer(idx)}
                      className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left text-xs leading-snug transition-colors flex items-center justify-between gap-2 ${style}`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrect && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="rounded-xl bg-[#151922] border border-white/10 p-3.5 space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    <span className="font-semibold text-amber-300">
                      Retroalimentación:{' '}
                    </span>
                    {QUIZ_QUESTIONS[quizIdx].explanation}
                  </p>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-xs font-semibold transition-colors"
                  >
                    {quizIdx === QUIZ_QUESTIONS.length - 1
                      ? 'Ver resultado final'
                      : 'Siguiente pregunta'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl bg-[#151922] border border-white/10 p-5 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-400 mx-auto flex items-center justify-center font-mono text-xl font-bold tabular-nums">
                {quizCorrectCount}/{QUIZ_QUESTIONS.length}
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  {quizCorrectCount >= 5
                    ? 'Dominio sobresaliente'
                    : quizCorrectCount >= 3
                    ? 'Buen avance formativo'
                    : 'Sigue practicando en el simulador'}
                </h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Tu calificación ya quedó registrada en la Rúbrica Formativa del
                  Portafolio Digital.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={restartQuiz}
                  className="min-h-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reintentar
                </button>
                <button
                  type="button"
                  onClick={onGoToSimulator}
                  className="min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-xs font-semibold"
                >
                  Ir a Cámara
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
