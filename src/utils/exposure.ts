import {
  APERTURE_VALUES,
  ISO_VALUES,
  SHUTTER_VALUES,
} from '../data/curriculum';
import { CapturedPhoto, MicroScenePlan, StudentProgress } from '../types';

/**
 * Computes Camera EV100 (standardized to ISO 100).
 * EV100 = log2(N^2 / t) - log2(ISO / 100)
 */
export function computeCameraEV100(
  iso: number,
  aperture: number,
  shutterDenom: number
): number {
  const t = 1 / shutterDenom;
  const evApertureShutter = Math.log2((aperture * aperture) / t);
  const isoStops = Math.log2(iso / 100);
  return evApertureShutter - isoStops;
}

/**
 * Positive EV delta = brighter (overexposed).
 * Negative EV delta = darker (underexposed).
 */
export function computeExposureDelta(
  sceneTargetEV: number,
  iso: number,
  aperture: number,
  shutterDenom: number,
  flashAssist = false
): number {
  const effectiveSceneEV = flashAssist ? sceneTargetEV + 1.4 : sceneTargetEV;
  const camEV = computeCameraEV100(iso, aperture, shutterDenom);
  return effectiveSceneEV - camEV;
}

export function getExposureLabel(evDelta: number): {
  status: 'Óptima' | 'Subexpuesta' | 'Sobreexpuesta';
  shortText: string;
  advice: string;
} {
  if (evDelta < -0.65) {
    return {
      status: 'Subexpuesta',
      shortText: 'Subexpuesta',
      advice: 'Falta luz: sube el ISO, abre el diafragma (f/ menor) o baja la velocidad.',
    };
  }
  if (evDelta > 0.65) {
    return {
      status: 'Sobreexpuesta',
      shortText: 'Sobreexpuesta',
      advice: 'Exceso de luz: baja el ISO, cierra el diafragma (f/ mayor) o sube la velocidad.',
    };
  }
  return {
    status: 'Óptima',
    shortText: 'Exposición óptima',
    advice: 'Balance lumínico equilibrado dentro del rango óptimo (±0.6 EV).',
  };
}

/**
 * Finds balanced Auto Exposure indices for a given scene EV.
 */
export function solveAutoExposure(sceneTargetEV: number): {
  isoIndex: number;
  apertureIndex: number;
  shutterIndex: number;
} {
  // Prefer low ISO, natural aperture, and handheld-safe shutter speed
  let best = { isoIndex: 0, apertureIndex: 2, shutterIndex: 3, score: Infinity };

  ISO_VALUES.forEach((iso, isoIndex) => {
    APERTURE_VALUES.forEach((aperture, apertureIndex) => {
      SHUTTER_VALUES.forEach((shutter, shutterIndex) => {
        const delta = Math.abs(
          computeExposureDelta(sceneTargetEV, iso, aperture, shutter.denom, false)
        );
        // Penalize high ISO noise, overly slow shutter (<1/60), or extreme diffraction (f/22)
        const isoPenalty = isoIndex * 0.22;
        const slowShutterPenalty = shutter.denom < 60 ? 1.8 : 0;
        const extremeAperturePenalty = aperture > 11 ? 0.6 : 0;
        const score = delta * 3.5 + isoPenalty + slowShutterPenalty + extremeAperturePenalty;

        if (score < best.score) {
          best = { isoIndex, apertureIndex, shutterIndex, score };
        }
      });
    });
  });

  return {
    isoIndex: best.isoIndex,
    apertureIndex: best.apertureIndex,
    shutterIndex: best.shutterIndex,
  };
}

/**
 * Synthesizes a subtle, authentic mechanical camera shutter sound via Web Audio API.
 */
export function playShutterSound(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Short filtered noise burst for mechanical curtain click
    const bufferSize = Math.floor(ctx.sampleRate * 0.045);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.exp(-i / (bufferSize * 0.25));
      data[i] = (Math.random() * 2 - 1) * env * 0.4;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 150);
  } catch {
    // Audio playback ignored when blocked by browser autoplay policy
  }
}

export function calculateOverallProgress(progress: StudentProgress): {
  percent: number;
  levelLabel: string;
} {
  // 4 lessons (32%), 4 missions (32%), 4 visual IDs (20%), quiz (16%)
  const lessonPts = Math.min(progress.completedLessons.length, 4) * 8;
  const missionPts = Math.min(progress.completedMissions.length, 4) * 8;
  const visualPts = Math.min(progress.completedVisualIds.length, 4) * 5;
  const quizPts =
    progress.quizScore !== null
      ? Math.round((progress.quizScore / Math.max(progress.quizTotal, 1)) * 16)
      : 0;

  const percent = Math.min(100, Math.max(12, lessonPts + missionPts + visualPts + quizPts));

  let levelLabel = 'Principiante';
  if (percent >= 80) levelLabel = 'Director de Fotografía';
  else if (percent >= 50) levelLabel = 'Operador de Cámara';
  else if (percent >= 25) levelLabel = 'Asistente de Rodaje';

  return { percent, levelLabel };
}

/**
 * Generates a clean, printable standalone HTML portfolio evidence report for academic submission.
 */
export function downloadPortfolioHtml(
  progress: StudentProgress,
  captures: CapturedPhoto[],
  microScenes: MicroScenePlan[]
): void {
  const { percent, levelLabel } = calculateOverallProgress(progress);
  const rowsHtml = captures
    .map(
      (c) => `
      <tr>
        <td>${c.sceneName}</td>
        <td>${c.lightingCondition}</td>
        <td>ISO ${c.iso}</td>
        <td>f/${c.aperture}</td>
        <td>${c.shutterLabel} s</td>
        <td>${c.evDelta >= 0 ? '+' : ''}${c.evDelta.toFixed(1)} EV (${c.exposureStatus})</td>
      </tr>`
    )
    .join('');

  const scenesHtml = microScenes
    .map(
      (s) => `
      <div class="card">
        <h3>${s.title}</h3>
        <p><strong>Encuadre:</strong> ${s.shotType} · <strong>Ángulo:</strong> ${s.angle} · <strong>Movimiento:</strong> ${s.movement}</p>
        <p><strong>Iluminación:</strong> ${s.lighting} · <strong>Exposición:</strong> ISO ${s.iso}, ${s.aperture}, ${s.shutter}</p>
        <p>${s.narrativeGoal}</p>
      </div>`
    )
    .join('');

  const galleryHtml = captures
    .slice(0, 6)
    .map(
      (c) => `
      <figure class="shot">
        <img src="${c.dataUrl}" alt="${c.sceneName}" />
        <figcaption>${c.sceneName} — ISO ${c.iso} · f/${c.aperture} · ${c.shutterLabel}s (${c.exposureStatus})</figcaption>
      </figure>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Portafolio Digital CinePocket — Evidencia de Aprendizaje</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #0f1218; color: #f4f5f7; margin: 0; padding: 32px; line-height: 1.5; }
    .wrap { max-width: 900px; margin: 0 auto; }
    h1 { color: #f59e0b; margin-bottom: 4px; }
    h2 { margin-top: 28px; border-bottom: 1px solid #262c3a; padding-bottom: 8px; }
    .meta { color: #94a3b8; font-size: 14px; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th, td { border: 1px solid #262c3a; padding: 8px 10px; text-align: left; }
    th { background: #181c24; color: #fbbf24; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 14px; margin-top: 14px; }
    .shot { margin: 0; background: #181c24; border: 1px solid #262c3a; border-radius: 10px; overflow: hidden; }
    .shot img { width: 100%; display: block; aspect-ratio: 16/10; object-fit: cover; }
    .shot figcaption { padding: 8px 10px; font-size: 12px; color: #cbd5e1; }
    .card { background: #181c24; border: 1px solid #262c3a; border-radius: 10px; padding: 14px; margin-top: 12px; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>Portafolio Digital — CinePocket</h1>
    <div class="meta">Simulador Interactivo de Lenguaje Audiovisual y Exposición Fotográfica · Avance: ${percent}% (${levelLabel}) · Generado: ${new Date().toLocaleString('es-CO')}</div>
    <h2>1. Resumen de Desempeño Formativo</h2>
    <p>Lecciones completadas: <strong>${progress.completedLessons.length}/4</strong> · Misiones de cámara: <strong>${progress.completedMissions.length}/4</strong> · Identificación visual: <strong>${progress.completedVisualIds.length}/4</strong> · Cuestionario: <strong>${progress.quizScore !== null ? `${progress.quizScore}/${progress.quizTotal}` : 'Pendiente'}</strong></p>
    <h2>2. Tabla de Balance de Exposición</h2>
    ${
      captures.length > 0
        ? `<table><thead><tr><th>Escena</th><th>Iluminación</th><th>ISO</th><th>Apertura</th><th>Obturación</th><th>Balance EV</th></tr></thead><tbody>${rowsHtml}</tbody></table>`
        : '<p>Aún no se registran capturas en el simulador de cámara.</p>'
    }
    <h2>3. Registro Visual de Capturas</h2>
    <div class="grid">${galleryHtml || '<p>Sin capturas registradas.</p>'}</div>
    <h2>4. Planos Técnicos de Micro-Escenas</h2>
    ${scenesHtml || '<p>No se han registrado planos técnicos todavía.</p>'}
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `CinePocket_Portafolio_${new Date().toISOString().slice(0, 10)}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
