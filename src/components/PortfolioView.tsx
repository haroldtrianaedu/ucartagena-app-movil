import { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  APERTURE_VALUES,
  BASELINE_EXPOSURE_TABLE,
  ISO_VALUES,
  SHUTTER_VALUES,
} from '../data/curriculum';
import { MicroScenePlan, StudentProgress } from '../types';
import {
  calculateOverallProgress,
  downloadPortfolioHtml,
} from '../utils/exposure';

interface PortfolioViewProps {
  progress: StudentProgress;
  onDeleteCapture: (id: string) => void;
  onAddMicroScene: (plan: MicroScenePlan) => void;
  onDeleteMicroScene: (id: string) => void;
  onOpenCamera: () => void;
}

export function PortfolioView({
  progress,
  onDeleteCapture,
  onAddMicroScene,
  onDeleteMicroScene,
  onOpenCamera,
}: PortfolioViewProps) {
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [title, setTitle] = useState('');
  const [shotType, setShotType] = useState('Plano Medio (PM)');
  const [angle, setAngle] = useState('A nivel de ojos');
  const [movement, setMovement] = useState('Dolly In (Travelling)');
  const [lighting, setLighting] = useState('Interior tungsteno (3200K)');
  const [iso, setIso] = useState<number>(400);
  const [aperture, setAperture] = useState('f/2.8');
  const [shutter, setShutter] = useState('1/125 s');
  const [narrativeGoal, setNarrativeGoal] = useState('');

  const { percent, levelLabel } = calculateOverallProgress(progress);

  const rubricItems = [
    {
      label: 'Teoría y lenguaje audiovisual',
      score: `${progress.completedLessons.length}/4 lecciones`,
      pct: Math.round((progress.completedLessons.length / 4) * 100),
    },
    {
      label: 'Identificación visual (planos y ángulos)',
      score: `${progress.completedVisualIds.length}/4 clips`,
      pct: Math.round((progress.completedVisualIds.length / 4) * 100),
    },
    {
      label: 'Misiones en Simulador de Cámara Pro',
      score: `${progress.completedMissions.length}/4 misiones`,
      pct: Math.round((progress.completedMissions.length / 4) * 100),
    },
    {
      label: 'Cuestionario de validación conceptual',
      score:
        progress.quizScore !== null
          ? `${progress.quizScore}/${progress.quizTotal} aciertos`
          : 'Sin presentar',
      pct:
        progress.quizScore !== null
          ? Math.round((progress.quizScore / progress.quizTotal) * 100)
          : 0,
    },
  ];

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddMicroScene({
      id: `plan-${Date.now()}`,
      title: title.trim(),
      shotType,
      angle,
      movement,
      lighting,
      iso,
      aperture,
      shutter,
      narrativeGoal:
        narrativeGoal.trim() ||
        'Aplicar balance de exposición y encuadre narrativo coherente con la emoción de la escena.',
      createdAt: new Date().toLocaleDateString('es-CO'),
    });
    setTitle('');
    setNarrativeGoal('');
    setShowPlanForm(false);
  };

  return (
    <div className="px-4 pt-3 pb-6 space-y-5">
      {/* Header + Export Evidence CTA */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Portafolio Digital
          </h2>
          <p className="text-xs text-slate-400">
            Evidencia de capturas, exposición y esquemas
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadPortfolioHtml(progress, progress.captures, progress.microScenes)
          }
          className="min-h-[40px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Exportar
        </button>
      </div>

      {/* Rubric Performance Summary */}
      <section className="rounded-2xl bg-[#151922] border border-white/[0.08] p-4 space-y-3">
        <div className="flex items-baseline justify-between">
          <div>
            <h3 className="text-xs font-semibold text-white">
              Rúbrica de Evaluación Formativa
            </h3>
            <p className="text-[11px] text-amber-400 mt-0.5">{levelLabel}</p>
          </div>
          <span className="font-mono tabular-nums text-base font-semibold text-white">
            {percent}%
          </span>
        </div>

        <div className="space-y-2.5 pt-1">
          {rubricItems.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300 truncate pr-2">{item.label}</span>
                <span className="font-mono tabular-nums text-slate-400 shrink-0">
                  {item.score}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Captured Photos Gallery */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Registro visual de capturas ({progress.captures.length})
          </h3>
          <button
            type="button"
            onClick={onOpenCamera}
            className="text-xs font-medium text-amber-400 hover:text-amber-300"
          >
            Nueva toma
          </button>
        </div>

        {progress.captures.length === 0 ? (
          <div className="rounded-2xl bg-[#151922] border border-dashed border-white/12 p-5 text-center space-y-2.5">
            <Camera className="w-6 h-6 text-slate-500 mx-auto" />
            <p className="text-xs text-slate-400">
              Aún no hay capturas guardadas. Toma una fotografía en el Simulador de Cámara Pro para registrar tu práctica.
            </p>
            <button
              type="button"
              onClick={onOpenCamera}
              className="min-h-[40px] px-4 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs font-semibold text-white"
            >
              Abrir Simulador
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {progress.captures.map((shot) => (
              <div
                key={shot.id}
                className="rounded-xl bg-[#151922] border border-white/[0.08] overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-black">
                  <img
                    src={shot.dataUrl}
                    alt={`${shot.sceneName} — ISO ${shot.iso} f/${shot.aperture}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => onDeleteCapture(shot.id)}
                    aria-label="Eliminar captura"
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-black/65 hover:bg-red-500/80 text-white flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-semibold text-white truncate">
                      {shot.sceneName}
                    </p>
                    {shot.missionPassed && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-[10px] font-mono tabular-nums text-amber-300">
                    ISO {shot.iso} · f/{shot.aperture} · {shot.shutterLabel}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {shot.exposureStatus} ({shot.evDelta >= 0 ? '+' : ''}
                    {shot.evDelta.toFixed(1)} EV) · {shot.timestamp}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Exposure Balance Table (Required in Section 5 of PDF) */}
      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-white">
          Tabla de balance de exposición
        </h3>
        <div className="rounded-2xl bg-[#151922] border border-white/[0.08] overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-slate-400">
                <th className="py-2.5 px-3 font-medium">Iluminación</th>
                <th className="py-2.5 px-2 font-medium">ISO</th>
                <th className="py-2.5 px-2 font-medium">f/</th>
                <th className="py-2.5 px-2 font-medium">Vel.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono tabular-nums">
              {progress.captures.slice(0, 4).map((shot) => (
                <tr key={`row-${shot.id}`} className="bg-amber-500/[0.05]">
                  <td className="py-2 px-3 font-sans text-white">
                    {shot.sceneName}
                    <span className="block text-[10px] text-amber-400">
                      Tu captura · {shot.exposureStatus}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-slate-200">{shot.iso}</td>
                  <td className="py-2 px-2 text-slate-200">f/{shot.aperture}</td>
                  <td className="py-2 px-2 text-slate-200">{shot.shutterLabel}</td>
                </tr>
              ))}
              {BASELINE_EXPOSURE_TABLE.map((row) => (
                <tr key={row.condition}>
                  <td className="py-2 px-3 font-sans text-slate-300">
                    {row.condition}
                    <span className="block text-[10px] text-slate-500">
                      Referencia técnica
                    </span>
                  </td>
                  <td className="py-2 px-2 text-slate-400">{row.iso}</td>
                  <td className="py-2 px-2 text-slate-400">{row.aperture}</td>
                  <td className="py-2 px-2 text-slate-400">{row.shutter}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Micro-Scene Technical Shot Planner (Required in Section 6 Práctica of PDF) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Plano técnico de micro-escena
          </h3>
          <button
            type="button"
            onClick={() => setShowPlanForm((v) => !v)}
            className="min-h-[36px] px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-xs font-medium text-amber-300 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            {showPlanForm ? 'Cerrar' : 'Nuevo plano'}
          </button>
        </div>

        {showPlanForm && (
          <form
            onSubmit={handleCreatePlan}
            className="rounded-2xl bg-[#151922] border border-amber-500/30 p-3.5 space-y-2.5"
          >
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título de la escena (ej. Despedida en estación)"
              className="w-full h-10 px-3 rounded-lg bg-[#0d1017] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={shotType}
                onChange={(e) => setShotType(e.target.value)}
                aria-label="Tipo de plano"
                className="h-9 px-2 rounded-lg bg-[#0d1017] border border-white/10 text-xs text-slate-200"
              >
                <option>Gran Plano General (GPG)</option>
                <option>Plano General (PG)</option>
                <option>Plano Medio (PM)</option>
                <option>Primer Plano (PP)</option>
              </select>
              <select
                value={angle}
                onChange={(e) => setAngle(e.target.value)}
                aria-label="Ángulo de cámara"
                className="h-9 px-2 rounded-lg bg-[#0d1017] border border-white/10 text-xs text-slate-200"
              >
                <option>Ángulo picado</option>
                <option>A nivel de ojos</option>
                <option>Ángulo contrapicado</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={movement}
                onChange={(e) => setMovement(e.target.value)}
                aria-label="Movimiento de cámara"
                className="h-9 px-2 rounded-lg bg-[#0d1017] border border-white/10 text-xs text-slate-200"
              >
                <option>Cámara Fija</option>
                <option>Dolly In (Travelling)</option>
                <option>Paneo Lateral</option>
                <option>Tilt Up</option>
              </select>
              <select
                value={lighting}
                onChange={(e) => setLighting(e.target.value)}
                aria-label="Condición de iluminación"
                className="h-9 px-2 rounded-lg bg-[#0d1017] border border-white/10 text-xs text-slate-200"
              >
                <option>Interior tungsteno (3200K)</option>
                <option>Exterior atardecer (5600K)</option>
                <option>Nocturna urbana (4100K)</option>
                <option>Claroscuro Rembrandt</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={iso}
                onChange={(e) => setIso(Number(e.target.value))}
                aria-label="ISO planificado"
                className="h-9 px-2 rounded-lg bg-[#0d1017] border border-white/10 text-xs font-mono text-amber-300"
              >
                {ISO_VALUES.map((v) => (
                  <option key={v} value={v}>
                    ISO {v}
                  </option>
                ))}
              </select>
              <select
                value={aperture}
                onChange={(e) => setAperture(e.target.value)}
                aria-label="Apertura planificada"
                className="h-9 px-2 rounded-lg bg-[#0d1017] border border-white/10 text-xs font-mono text-amber-300"
              >
                {APERTURE_VALUES.map((v) => (
                  <option key={v} value={`f/${v}`}>
                    f/{v}
                  </option>
                ))}
              </select>
              <select
                value={shutter}
                onChange={(e) => setShutter(e.target.value)}
                aria-label="Velocidad planificada"
                className="h-9 px-2 rounded-lg bg-[#0d1017] border border-white/10 text-xs font-mono text-amber-300"
              >
                {SHUTTER_VALUES.map((s) => (
                  <option key={s.denom} value={`${s.label} s`}>
                    {s.label} s
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              value={narrativeGoal}
              onChange={(e) => setNarrativeGoal(e.target.value)}
              placeholder="Intención narrativa (ej. generar empatía antes de la despedida)"
              className="w-full p-2.5 rounded-lg bg-[#0d1017] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              className="w-full min-h-[42px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-xs font-semibold transition-colors"
            >
              Guardar en Portafolio
            </button>
          </form>
        )}

        {progress.microScenes.length === 0 ? (
          <div className="rounded-xl bg-[#151922] border border-white/[0.08] p-3.5 flex items-center gap-3 text-xs text-slate-400">
            <FileText className="w-4 h-4 text-slate-500 shrink-0" />
            <span>
              Diseña un plano técnico para tu micro-escena y adjúntalo a tu reporte final.
            </span>
          </div>
        ) : (
          <div className="space-y-2">
            {progress.microScenes.map((scene) => (
              <div
                key={scene.id}
                className="rounded-xl bg-[#151922] border border-white/[0.08] p-3 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-white">{scene.title}</p>
                  <button
                    type="button"
                    onClick={() => onDeleteMicroScene(scene.id)}
                    aria-label="Eliminar plano técnico"
                    className="text-slate-500 hover:text-red-400 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[11px] text-slate-300">
                  {scene.shotType} · {scene.angle} · {scene.movement}
                </p>
                <p className="text-[11px] font-mono text-amber-400">
                  ISO {scene.iso} · {scene.aperture} · {scene.shutter} · {scene.lighting}
                </p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {scene.narrativeGoal}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
