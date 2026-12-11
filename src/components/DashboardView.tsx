import { useMemo, useState } from 'react';
import {
  Camera,
  Check,
  ChevronRight,
  Clapperboard,
  Flame,
  Lightbulb,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  CAMERA_MISSIONS,
  LESSONS,
  VISUAL_ID_CHALLENGES,
} from '../data/curriculum';
import { ModuleId, NavTab, StudentProgress, TheorySubTab } from '../types';
import { calculateOverallProgress } from '../utils/exposure';

interface DashboardViewProps {
  progress: StudentProgress;
  onNavigate: (tab: NavTab) => void;
  onOpenLesson: (lessonId: string, subTab?: TheorySubTab) => void;
  onOpenMission: (missionId: string) => void;
  onToggleTodayStreak: () => void;
}

const WEEK_DAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function DashboardView({
  progress,
  onNavigate,
  onOpenLesson,
  onOpenMission,
  onToggleTodayStreak,
}: DashboardViewProps) {
  const [query, setQuery] = useState('');
  const { percent, levelLabel } = calculateOverallProgress(progress);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const results: {
      id: string;
      title: string;
      category: string;
      action: () => void;
    }[] = [];

    LESSONS.forEach((l) => {
      if (
        l.title.toLowerCase().includes(q) ||
        l.moduleTitle.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q)
      ) {
        results.push({
          id: `l-${l.id}`,
          title: l.title,
          category: 'Lección',
          action: () => onOpenLesson(l.id, 'lessons'),
        });
      }
    });

    CAMERA_MISSIONS.forEach((m) => {
      if (
        m.title.toLowerCase().includes(q) ||
        m.objective.toLowerCase().includes(q) ||
        m.hint.toLowerCase().includes(q)
      ) {
        results.push({
          id: `m-${m.id}`,
          title: m.title,
          category: 'Misión de cámara',
          action: () => onOpenMission(m.id),
        });
      }
    });

    VISUAL_ID_CHALLENGES.forEach((v) => {
      if (
        v.clipTitle.toLowerCase().includes(q) ||
        v.correctShot.toLowerCase().includes(q) ||
        v.correctAngle.toLowerCase().includes(q) ||
        v.correctMovement.toLowerCase().includes(q)
      ) {
        results.push({
          id: `v-${v.id}`,
          title: v.clipTitle,
          category: 'Identificación visual',
          action: () => onOpenLesson('lesson-framing', 'explore'),
        });
      }
    });

    return results.slice(0, 6);
  }, [query, onOpenLesson, onOpenMission]);

  const moduleCards: {
    id: ModuleId;
    title: string;
    subtitle: string;
    icon: typeof Camera;
    accentBg: string;
    onClick: () => void;
    graphic: 'lens' | 'bulb' | 'clapper' | 'wave';
  }[] = [
    {
      id: 'camera-sim',
      title: 'Simulador de Cámara',
      subtitle: 'ISO, apertura y obturación en vivo',
      icon: Camera,
      accentBg: 'from-sky-500/20 via-slate-900 to-slate-900',
      onClick: () => onNavigate('camera'),
      graphic: 'lens',
    },
    {
      id: 'lighting',
      title: 'Fundamentos de Iluminación',
      subtitle: 'Esquema de 3 puntos y Kelvin',
      icon: Lightbulb,
      accentBg: 'from-amber-500/20 via-slate-900 to-slate-900',
      onClick: () => onOpenLesson('lesson-lighting', 'lessons'),
      graphic: 'bulb',
    },
    {
      id: 'directing',
      title: 'Dirección de Cine y Guion',
      subtitle: 'Planos, ángulos y lenguaje visual',
      icon: Clapperboard,
      accentBg: 'from-orange-500/20 via-slate-900 to-slate-900',
      onClick: () => onOpenLesson('lesson-framing', 'lessons'),
      graphic: 'clapper',
    },
    {
      id: 'audio',
      title: 'Audio y Postproducción',
      subtitle: 'Microfonía y cortes J-Cut / L-Cut',
      icon: Volume2,
      accentBg: 'from-cyan-500/20 via-slate-900 to-slate-900',
      onClick: () => onOpenLesson('lesson-audio', 'lessons'),
      graphic: 'wave',
    },
  ];

  const activeStreakCount = progress.streakDays.filter(Boolean).length;

  return (
    <div className="px-4 pt-3 pb-6 space-y-5">
      {/* Compact Brand Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Clapperboard className="w-4 h-4" />
          </div>
          <span className="font-display text-lg font-semibold tracking-tight text-white">
            CinePocket
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('portfolio')}
          className="min-h-[40px] px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
        >
          Portafolio · {progress.captures.length}
        </button>
      </div>

      {/* General Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar planos, ISO, contrapicado, misiones..."
          aria-label="Buscar contenido en CinePocket"
          className="w-full h-11 pl-10 pr-9 rounded-xl bg-[#151922] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500/60 transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Limpiar búsqueda"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {query.trim().length > 0 && (
          <div className="absolute left-0 right-0 top-12 z-30 rounded-xl bg-[#161a24] border border-white/12 shadow-2xl overflow-hidden">
            {searchResults.length > 0 ? (
              <ul className="divide-y divide-white/[0.06]">
                {searchResults.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        item.action();
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-white/[0.05] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm text-slate-100 truncate">{item.title}</p>
                        <p className="text-[11px] text-slate-400">{item.category}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-4 py-3 text-xs text-slate-400">
                No se encontraron temas para “{query}”. Prueba con “ISO”, “Bokeh” o “Picado”.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Course Progress Card (matching Wireframe 01) */}
      <section className="rounded-2xl bg-[#151922] border border-white/[0.08] p-4 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">Progreso de Aprendizaje</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Nivel: <span className="text-amber-400 font-medium">{levelLabel}</span>
            </p>
          </div>
          <span className="font-mono tabular-nums text-lg font-semibold text-white">
            {percent}%
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums pt-0.5">
          <span>Lecciones {progress.completedLessons.length}/4</span>
          <span aria-hidden="true">·</span>
          <span>Misiones {progress.completedMissions.length}/4</span>
          <span aria-hidden="true">·</span>
          <span>Clips {progress.completedVisualIds.length}/4</span>
        </div>
      </section>

      {/* 2x2 Key Modules Grid (matching PDF page 6 dark mockup) */}
      <section aria-label="Módulos principales">
        <div className="grid grid-cols-2 gap-3">
          {moduleCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              className="group text-left rounded-2xl bg-[#151922] border border-white/[0.08] hover:border-amber-500/40 overflow-hidden transition-colors active:scale-[0.98] flex flex-col"
            >
              {/* Stylized domain visual thumbnail */}
              <div
                className={`relative h-24 w-full bg-gradient-to-br ${card.accentBg} flex items-center justify-center overflow-hidden border-b border-white/[0.06]`}
              >
                {card.graphic === 'lens' && (
                  <svg viewBox="0 0 120 80" className="w-24 h-16" aria-hidden="true">
                    <circle cx="60" cy="40" r="30" fill="#0d111a" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="2" />
                    <circle cx="60" cy="40" r="22" fill="#131926" stroke="#f59e0b" strokeOpacity="0.4" strokeWidth="1.5" />
                    <circle cx="60" cy="40" r="12" fill="#090c12" stroke="#7dd3fc" strokeOpacity="0.65" strokeWidth="1.5" />
                    <circle cx="55" cy="35" r="3.5" fill="#bae6fd" fillOpacity="0.65" />
                    <circle cx="67" cy="45" r="2" fill="#fbbf24" fillOpacity="0.55" />
                  </svg>
                )}
                {card.graphic === 'bulb' && (
                  <svg viewBox="0 0 120 80" className="w-24 h-16" aria-hidden="true">
                    <defs>
                      <radialGradient id="bulbGlow" cx="50%" cy="45%" r="50%">
                        <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.6" />
                        <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <circle cx="60" cy="36" r="32" fill="url(#bulbGlow)" />
                    <path d="M60 16c-10 0-17 7.5-17 17 0 6.5 3.6 11.5 8 15v7h18v-7c4.4-3.5 8-8.5 8-15 0-9.5-7-17-17-17z" fill="#1f1810" stroke="#f59e0b" strokeWidth="2" />
                    <path d="M55 34c2-4 8-4 10 0M54 61h12" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                )}
                {card.graphic === 'clapper' && (
                  <svg viewBox="0 0 120 80" className="w-24 h-16" aria-hidden="true">
                    <rect x="28" y="30" width="64" height="36" rx="4" fill="#141821" stroke="#f59e0b" strokeOpacity="0.65" strokeWidth="1.8" />
                    <g transform="rotate(-10 28 30)">
                      <rect x="28" y="18" width="64" height="11" rx="2" fill="#f8fafc" />
                      <path d="M36 18h8l-4 11h-8zM54 18h8l-4 11h-8zM72 18h8l-4 11h-8z" fill="#0f172a" />
                    </g>
                    <line x1="36" y1="43" x2="84" y2="43" stroke="#94a3b8" strokeOpacity="0.5" strokeWidth="1.5" />
                    <line x1="36" y1="53" x2="68" y2="53" stroke="#94a3b8" strokeOpacity="0.35" strokeWidth="1.5" />
                  </svg>
                )}
                {card.graphic === 'wave' && (
                  <svg viewBox="0 0 120 80" className="w-24 h-16" aria-hidden="true">
                    {[18, 28, 38, 48, 58, 68, 78, 88, 98].map((x, i) => {
                      const h = [12, 26, 40, 22, 48, 30, 38, 18, 12][i];
                      return (
                        <rect
                          key={x}
                          x={x}
                          y={40 - h / 2}
                          width="5"
                          height={h}
                          rx="2.5"
                          fill={i === 4 ? '#f59e0b' : '#38bdf8'}
                          fillOpacity={i === 4 ? 0.95 : 0.6}
                        />
                      );
                    })}
                  </svg>
                )}
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between">
                <h3 className="text-[13px] font-semibold text-white leading-snug group-hover:text-amber-300 transition-colors">
                  {card.title}
                </h3>
                <p className="text-[11px] text-slate-400 leading-relaxed mt-1">
                  {card.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Exploración: Gamified Visual Identification Launch Row */}
      <button
        type="button"
        onClick={() => onOpenLesson('lesson-framing', 'explore')}
        className="w-full text-left rounded-2xl bg-[#151922] border border-amber-500/25 hover:border-amber-500/50 p-3.5 flex items-center justify-between gap-3 transition-colors active:scale-[0.99]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              Reto: Identificación Visual
            </p>
            <p className="text-xs text-slate-400 truncate">
              Arrastra y clasifica planos, ángulos y movimientos
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-amber-400 shrink-0" />
      </button>

      {/* Daily Study Streak Block (matching Wireframe 01) */}
      <section className="rounded-2xl bg-[#151922] border border-white/[0.08] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-white">Racha diaria</h2>
          </div>
          <span className="text-xs font-mono tabular-nums text-amber-400">
            {activeStreakCount} días activos
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {WEEK_DAYS.map((day, idx) => {
            const done = progress.streakDays[idx];
            const isToday = idx === 4;
            return (
              <button
                key={day}
                type="button"
                onClick={isToday ? onToggleTodayStreak : undefined}
                disabled={!isToday}
                aria-label={`Día ${day}${done ? ' completado' : ''}`}
                className={`flex flex-col items-center gap-1.5 py-1.5 rounded-lg transition-colors ${
                  isToday ? 'hover:bg-white/[0.06] cursor-pointer' : 'cursor-default'
                }`}
              >
                <span className="text-[11px] text-slate-400 font-medium">{day}</span>
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center border text-xs transition-colors ${
                    done
                      ? 'bg-amber-500 border-amber-400 text-[#0b0d11]'
                      : isToday
                      ? 'border-amber-500/60 border-dashed text-amber-300'
                      : 'border-white/10 bg-white/[0.03] text-slate-600'
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5 stroke-[2.8]" /> : isToday ? '+' : ''}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
