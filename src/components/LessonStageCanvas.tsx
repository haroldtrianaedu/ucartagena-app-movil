import { useEffect, useRef } from 'react';
import { CameraAngleId, ShotTypeId, VisualIdChallenge } from '../types';

interface FramingStageProps {
  shotType: ShotTypeId;
  angle: CameraAngleId;
  isPlaying: boolean;
}

/**
 * Interactive playable cinema viewport demonstrating Shot Sizes (GPG, PG, PM, PP)
 * and Camera Angles (Picado, Nivel de ojos, Contrapicado) in real time.
 */
export function FramingStageCanvas({ shotType, angle, isPlaying }: FramingStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    let t = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (isPlaying) t += dt;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = 560;
      const H = 315;
      ctx.clearRect(0, 0, W, H);

      // Zoom and vertical target offsets by Shot Type
      const shotConfig: Record<ShotTypeId, { scale: number; focusY: number; label: string }> = {
        gpg: { scale: 0.72, focusY: 185, label: 'Gran Plano General (GPG)' },
        pg: { scale: 1.0, focusY: 175, label: 'Plano General (PG)' },
        pm: { scale: 1.65, focusY: 138, label: 'Plano Medio (PM)' },
        pp: { scale: 2.55, focusY: 112, label: 'Primer Plano (PP)' },
      };

      // Horizon & perspective shift by Camera Angle
      const angleConfig: Record<
        CameraAngleId,
        { horizonY: number; tiltY: number; headScaleY: number; label: string }
      > = {
        picado: { horizonY: 95, tiltY: 32, headScaleY: 0.92, label: 'Ángulo Picado' },
        nivel: { horizonY: 172, tiltY: 0, headScaleY: 1.0, label: 'A Nivel de Ojos' },
        contrapicado: { horizonY: 238, tiltY: -28, headScaleY: 1.08, label: 'Ángulo Contrapicado' },
      };

      const sc = shotConfig[shotType];
      const ac = angleConfig[angle];

      ctx.save();
      // Subtle breathing handheld motion when playing
      const driftX = isPlaying ? Math.sin(t * 0.9) * 3 : 0;
      const driftY = isPlaying ? Math.cos(t * 0.7) * 2 : 0;

      ctx.translate(W / 2 + driftX, H / 2 + driftY);
      ctx.scale(sc.scale, sc.scale);
      ctx.translate(-W / 2, -sc.focusY);

      // Cinematic backdrop (dark film studio / rooftop twilight)
      const sky = ctx.createLinearGradient(0, -120, 0, ac.horizonY + 80);
      sky.addColorStop(0, '#0d1322');
      sky.addColorStop(0.65, '#1d273b');
      sky.addColorStop(1, '#3d2c24');
      ctx.fillStyle = sky;
      ctx.fillRect(-200, -200, W + 400, H + 500);

      // Perspective ground plane
      const ground = ctx.createLinearGradient(0, ac.horizonY, 0, H + 260);
      ground.addColorStop(0, '#201c1a');
      ground.addColorStop(1, '#0b0c10');
      ctx.fillStyle = ground;
      ctx.fillRect(-200, ac.horizonY, W + 400, 420);

      // Horizon perspective lines
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.16)';
      ctx.lineWidth = 1;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(W / 2, ac.horizonY);
        ctx.lineTo(W / 2 + i * 165, H + 180);
        ctx.stroke();
      }

      // Warm city/set pillars in background
      const pillars = [95, 165, 415, 482];
      pillars.forEach((px, idx) => {
        const ph = 110 + (idx % 2) * 35;
        ctx.fillStyle = '#121622';
        ctx.fillRect(px, ac.horizonY - ph + 15, 34, ph);
        // Warm practical backlight
        const glow = ctx.createRadialGradient(px + 17, ac.horizonY - ph + 38, 2, px + 17, ac.horizonY - ph + 38, 28);
        glow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
        glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px + 17, ac.horizonY - ph + 38, 28, 0, Math.PI * 2);
        ctx.fill();
      });

      // Protagonist figure (scales & shifts cleanly with angle)
      const cx = W / 2;
      const baseY = 230 + ac.tiltY * 0.5;
      const breathe = Math.sin(t * 2.1) * 1.6;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 18, 34, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.fillStyle = '#161b26';
      ctx.fillRect(cx - 16, baseY - 46, 12, 62);
      ctx.fillRect(cx + 4, baseY - 46, 12, 62);

      // Torso jacket with tungsten key light
      const torsoGrad = ctx.createLinearGradient(cx - 28, baseY - 108, cx + 28, baseY - 42);
      torsoGrad.addColorStop(0, '#c87d38');
      torsoGrad.addColorStop(0.32, '#2d3548');
      torsoGrad.addColorStop(0.85, '#151a24');
      torsoGrad.addColorStop(1, '#e8a24a');
      ctx.fillStyle = torsoGrad;
      ctx.beginPath();
      ctx.roundRect(cx - 26, baseY - 108 + breathe, 52, 68, [16, 16, 6, 6]);
      ctx.fill();

      // Head
      const headY = baseY - 130 + breathe;
      ctx.fillStyle = '#b07b58';
      ctx.fillRect(cx - 6, headY + 12, 12, 14);

      const headGrad = ctx.createRadialGradient(cx - 8, headY - 4, 2, cx, headY, 22);
      headGrad.addColorStop(0, '#f0be96');
      headGrad.addColorStop(0.55, '#9d6644');
      headGrad.addColorStop(1, '#311f16');
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.ellipse(cx, headY, 16, 20 * ac.headScaleY, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eyes & gaze line (shifts slightly up/down based on camera angle)
      const eyeOffset = angle === 'picado' ? 3 : angle === 'contrapicado' ? -3 : 0;
      ctx.fillStyle = '#1a110e';
      ctx.beginPath();
      ctx.arc(cx - 6, headY - 1 + eyeOffset, 1.8, 0, Math.PI * 2);
      ctx.arc(cx + 6, headY - 1 + eyeOffset, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Cinema aspect letterbox & subtle rule-of-thirds overlay
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(W / 3, 0);
      ctx.lineTo(W / 3, H);
      ctx.moveTo((W * 2) / 3, 0);
      ctx.lineTo((W * 2) / 3, H);
      ctx.moveTo(0, H / 3);
      ctx.lineTo(W, H / 3);
      ctx.moveTo(0, (H * 2) / 3);
      ctx.lineTo(W, (H * 2) / 3);
      ctx.stroke();

      // Clean scrim label in corner
      const scrim = ctx.createLinearGradient(0, H - 56, 0, H);
      scrim.addColorStop(0, 'rgba(0,0,0,0)');
      scrim.addColorStop(1, 'rgba(0,0,0,0.82)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, H - 56, W, 56);

      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(`${sc.label} · ${ac.label}`, 16, H - 16);

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [shotType, angle, isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      width={560}
      height={315}
      className="w-full aspect-video block bg-[#090c12]"
    />
  );
}

interface LightingStageProps {
  keyLight: boolean;
  fillLight: boolean;
  backLight: boolean;
  kelvin: number; // 3200..6500
}

/**
 * Interactive 3-Point Lighting studio visualizer showing real-time light modeling
 * and color temperature shifts on a portrait subject.
 */
export function LightingStageCanvas({
  keyLight,
  fillLight,
  backLight,
  kelvin,
}: LightingStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 560;
    const H = 280;
    ctx.clearRect(0, 0, W, H);

    // Kelvin tint interpolation (3200K warm amber -> 5000K neutral -> 6500K cool daylight)
    const normK = (kelvin - 3200) / (6500 - 3200);
    const r = Math.round(255 - normK * 45);
    const g = Math.round(196 + normK * 32);
    const b = Math.round(125 + normK * 130);
    const lightRGB = `${r}, ${g}, ${b}`;

    // Dark studio backdrop
    ctx.fillStyle = '#0c0e13';
    ctx.fillRect(0, 0, W, H);

    // Subtle rim/backlight glow behind subject
    if (backLight) {
      const back = ctx.createRadialGradient(W * 0.5, H * 0.45, 22, W * 0.5, H * 0.45, 165);
      back.addColorStop(0, `rgba(${lightRGB}, 0.58)`);
      back.addColorStop(0.55, `rgba(${lightRGB}, 0.16)`);
      back.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = back;
      ctx.fillRect(0, 0, W, H);
    }

    // Key light directional beam from upper left
    if (keyLight) {
      const keyBeam = ctx.createRadialGradient(110, 48, 8, 235, 130, 260);
      keyBeam.addColorStop(0, `rgba(${lightRGB}, 0.44)`);
      keyBeam.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = keyBeam;
      ctx.fillRect(0, 0, W, H);
    }

    // Fill light soft lift from right
    if (fillLight) {
      const fillBeam = ctx.createRadialGradient(450, 96, 10, 325, 145, 220);
      fillBeam.addColorStop(0, `rgba(${lightRGB}, 0.24)`);
      fillBeam.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fillBeam;
      ctx.fillRect(0, 0, W, H);
    }

    // Subject silhouette & modeled face
    const cx = W * 0.5;
    const cy = H * 0.54;

    // Shoulders
    const shoulderGrad = ctx.createLinearGradient(cx - 75, cy + 30, cx + 75, cy + 120);
    shoulderGrad.addColorStop(0, keyLight ? `rgba(${lightRGB}, 0.55)` : '#171a22');
    shoulderGrad.addColorStop(0.5, '#191d26');
    shoulderGrad.addColorStop(1, fillLight ? `rgba(${lightRGB}, 0.3)` : '#0e1015');
    ctx.fillStyle = shoulderGrad;
    ctx.beginPath();
    ctx.roundRect(cx - 74, cy + 28, 148, 115, [48, 48, 0, 0]);
    ctx.fill();

    // Head shading driven directly by the 3 active lights
    const headGrad = ctx.createLinearGradient(cx - 46, cy - 35, cx + 46, cy - 15);
    const leftColor = keyLight ? `rgb(${Math.min(255, r)}, ${Math.min(240, g - 15)}, ${Math.min(235, b - 25)})` : '#252120';
    const midColor = keyLight || fillLight ? '#7e5842' : '#181617';
    const rightColor = fillLight ? `rgba(${r - 30}, ${g - 45}, ${b - 45}, 0.85)` : '#141213';
    headGrad.addColorStop(0, leftColor);
    headGrad.addColorStop(0.54, midColor);
    headGrad.addColorStop(1, rightColor);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 26, 40, 50, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rim stroke from Backlight
    if (backLight) {
      ctx.strokeStyle = `rgba(${lightRGB}, 0.92)`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy - 26, 41, -Math.PI * 0.85, -Math.PI * 0.12);
      ctx.stroke();
    }

    // Light source markers on stage
    const drawNode = (x: number, y: number, label: string, active: boolean) => {
      ctx.fillStyle = active ? `rgb(${lightRGB})` : '#272c38';
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = active ? '#f8fafc' : '#64748b';
      ctx.fillText(label, x - 18, y + 20);
    };

    drawNode(78, 52, 'KEY', keyLight);
    drawNode(482, 92, 'FILL', fillLight);
    drawNode(280, 28, 'BACK', backLight);

    // Kelvin indicator
    ctx.font = '500 12px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`${kelvin}K`, 16, H - 14);
  }, [keyLight, fillLight, backLight, kelvin]);

  return (
    <canvas
      ref={canvasRef}
      width={560}
      height={280}
      className="w-full aspect-[2/1] block bg-[#0c0e13]"
    />
  );
}

interface VisualIdClipCanvasProps {
  preset: VisualIdChallenge['visualPreset'];
}

/**
 * Animated short-film clip simulator for the Gamified Visual Identification (Drag & Drop) module.
 */
export function VisualIdClipCanvas({ preset }: VisualIdClipCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = 520;
      const H = 260;
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, W, H);

      // Background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0f1626');
      bg.addColorStop(1, '#1d1917');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      if (preset === 'dolly-hero') {
        // Dolly In + Contrapicado + Plano Medio
        const zoom = 1.05 + ((t * 0.14) % 0.42);
        ctx.translate(W / 2, H * 0.56);
        ctx.scale(zoom, zoom);
        ctx.translate(-W / 2, -H * 0.56);

        // Low horizon skyline
        ctx.fillStyle = '#151b2b';
        ctx.fillRect(0, 200, W, 60);
        // Dramatic warm sunset rim behind hero
        const rim = ctx.createRadialGradient(W / 2, 160, 12, W / 2, 160, 150);
        rim.addColorStop(0, 'rgba(245, 158, 11, 0.45)');
        rim.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = rim;
        ctx.fillRect(0, 0, W, H);

        // Hero torso (Plano Medio from low angle)
        ctx.fillStyle = '#1e2433';
        ctx.beginPath();
        ctx.roundRect(W / 2 - 42, 130, 84, 130, [26, 26, 0, 0]);
        ctx.fill();
        ctx.fillStyle = '#c9936d';
        ctx.beginPath();
        ctx.ellipse(W / 2, 102, 22, 28, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (preset === 'high-solitude') {
        // Picado + Gran Plano General + Cámara Fija
        ctx.fillStyle = '#181e2b';
        ctx.fillRect(0, 38, W, H - 38);
        // Platform perspective grid looking downward
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 9; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 65, 38);
          ctx.lineTo(W / 2 + (i - 4) * 120, H);
          ctx.stroke();
        }
        // Small isolated character far below
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.beginPath();
        ctx.ellipse(W * 0.52, 178, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(W * 0.52 - 5, 148, 10, 26);
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(W * 0.52, 142, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (preset === 'closeup-tension') {
        // Primer Plano + Nivel de ojos + Cámara Fija
        const glow = ctx.createRadialGradient(W * 0.38, H * 0.46, 12, W * 0.5, H * 0.5, 180);
        glow.addColorStop(0, 'rgba(245, 175, 110, 0.25)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);

        // Large close-up face & shoulders
        ctx.fillStyle = '#181d27';
        ctx.beginPath();
        ctx.roundRect(W / 2 - 115, 204, 230, 80, [64, 64, 0, 0]);
        ctx.fill();

        const faceGrad = ctx.createLinearGradient(W / 2 - 64, 70, W / 2 + 64, 150);
        faceGrad.addColorStop(0, '#eab991');
        faceGrad.addColorStop(0.55, '#9d6746');
        faceGrad.addColorStop(1, '#3b2419');
        ctx.fillStyle = faceGrad;
        ctx.beginPath();
        ctx.ellipse(W / 2, 124, 58, 74, 0, 0, Math.PI * 2);
        ctx.fill();

        // Subtle blink
        const blink = Math.sin(t * 1.4) > 0.96 ? 1 : 5;
        ctx.fillStyle = '#18110e';
        ctx.beginPath();
        ctx.ellipse(W / 2 - 22, 116, 8, blink, 0, 0, Math.PI * 2);
        ctx.ellipse(W / 2 + 22, 116, 8, blink, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // pan-chase: Plano General + Nivel de ojos + Paneo Lateral
        const panOffset = (t * 90) % 120;
        // Moving background streetlights indicating horizontal pan
        ctx.fillStyle = '#141925';
        ctx.fillRect(0, 175, W, 85);
        for (let i = -1; i < 6; i++) {
          const lx = i * 120 - panOffset;
          ctx.fillStyle = '#293245';
          ctx.fillRect(lx + 40, 56, 4, 125);
          const orb = ctx.createRadialGradient(lx + 42, 58, 2, lx + 42, 58, 22);
          orb.addColorStop(0, 'rgba(251, 191, 36, 0.78)');
          orb.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = orb;
          ctx.beginPath();
          ctx.arc(lx + 42, 58, 22, 0, Math.PI * 2);
          ctx.fill();
        }
        // Full-body cyclist tracked smoothly in center-frame
        const cx = W * 0.5;
        const cy = 196;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx - 22, cy, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 22, cy, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy);
        ctx.lineTo(cx, cy - 22);
        ctx.lineTo(cx + 22, cy);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - 10, cy - 50, 20, 30);
        ctx.fillStyle = '#d9a480';
        ctx.beginPath();
        ctx.arc(cx + 3, cy - 58, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Letterbox cinematic framing bars
      ctx.fillStyle = '#050608';
      ctx.fillRect(0, 0, W, 16);
      ctx.fillRect(0, H - 16, W, 16);

      // Subtle motion arrow cue for pan/dolly
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.fillText('CLIP EN REPRODUCCIÓN · 24 FPS', 14, 34);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [preset]);

  return (
    <canvas
      ref={canvasRef}
      width={520}
      height={260}
      className="w-full aspect-[2/1] block bg-black rounded-xl border border-white/10"
    />
  );
}
