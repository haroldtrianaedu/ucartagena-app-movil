import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { GridOverlay, SceneId } from '../types';

export interface CameraCanvasHandle {
  captureFrame: () => string;
}

interface CameraCanvasProps {
  sceneId: SceneId;
  iso: number;
  aperture: number;
  shutterDenom: number;
  evDelta: number;
  grid: GridOverlay;
  showHistogram: boolean;
  flashAssist: boolean;
}

const W = 640;
const H = 400;

function drawStudioBackground(ctx: CanvasRenderingContext2D, time: number, bokehBoost: number) {
  // Deep cinema studio backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#141210');
  bgGrad.addColorStop(0.55, '#251c15');
  bgGrad.addColorStop(1, '#120e0b');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Studio floor perspective
  const floorGrad = ctx.createLinearGradient(0, H * 0.68, 0, H);
  floorGrad.addColorStop(0, '#2a2018');
  floorGrad.addColorStop(1, '#130f0c');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, H * 0.68, W, H * 0.32);

  // Overhead studio rigging truss
  ctx.strokeStyle = 'rgba(255, 220, 175, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.lineTo(W, 44);
  ctx.moveTo(0, 62);
  ctx.lineTo(W, 62);
  for (let x = 20; x < W; x += 44) {
    ctx.moveTo(x, 44);
    ctx.lineTo(x + 22, 62);
    ctx.lineTo(x + 44, 44);
  }
  ctx.stroke();

  // Warm atmospheric volumetric light beams from two studio Fresnel lamps
  const drawBeam = (x: number, y: number, spreadX: number) => {
    const beam = ctx.createRadialGradient(x, y, 8, x + spreadX * 0.3, y + 180, 260);
    beam.addColorStop(0, 'rgba(255, 198, 120, 0.42)');
    beam.addColorStop(0.45, 'rgba(245, 158, 52, 0.14)');
    beam.addColorStop(1, 'rgba(245, 158, 52, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 16, y);
    ctx.lineTo(x + 16, y);
    ctx.lineTo(x + spreadX + 120, H);
    ctx.lineTo(x + spreadX - 130, H);
    ctx.closePath();
    ctx.fill();
  };

  drawBeam(132, 108, 105);
  drawBeam(505, 118, -95);

  // Studio tripods & lamps in background
  const drawLamp = (x: number, y: number) => {
    ctx.strokeStyle = '#3d332a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y + 14);
    ctx.lineTo(x, H * 0.78);
    ctx.moveTo(x, H * 0.72);
    ctx.lineTo(x - 28, H * 0.86);
    ctx.moveTo(x, H * 0.72);
    ctx.lineTo(x + 28, H * 0.86);
    ctx.stroke();

    // Lamp housing
    ctx.fillStyle = '#1e1b18';
    ctx.fillRect(x - 16, y - 14, 32, 26);
    // Warm tungsten core / bokeh disc
    const r = 13 + bokehBoost * 16;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 2.1);
    glow.addColorStop(0, '#fff7e6');
    glow.addColorStop(0.35, 'rgba(255, 185, 86, 0.85)');
    glow.addColorStop(1, 'rgba(255, 150, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
    ctx.fill();
  };

  drawLamp(132, 108);
  drawLamp(505, 118);

  // Subtle practical background bokeh bulbs
  const bulbs = [
    { x: 64, y: 185, c: 'rgba(255, 180, 90, 0.45)' },
    { x: 242, y: 152, c: 'rgba(255, 210, 140, 0.35)' },
    { x: 392, y: 146, c: 'rgba(255, 168, 72, 0.42)' },
    { x: 572, y: 194, c: 'rgba(255, 198, 120, 0.38)' },
  ];
  bulbs.forEach((b, i) => {
    const r = 6 + bokehBoost * 18 + Math.sin(time * 0.8 + i) * 1.2;
    const g = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, r);
    g.addColorStop(0, b.c);
    g.addColorStop(0.7, b.c);
    g.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawStudioSubjectAndMotion(
  ctx: CanvasRenderingContext2D,
  time: number,
  motionBlurSamples: number
) {
  // Sharp midground director / actor seated on stool
  const cx = W * 0.48;
  const cy = H * 0.56;

  // Floor shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, H * 0.83, 62, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stool
  ctx.strokeStyle = '#473c32';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 56);
  ctx.lineTo(cx - 28, H * 0.83);
  ctx.moveTo(cx + 20, cy + 56);
  ctx.lineTo(cx + 28, H * 0.83);
  ctx.stroke();

  // Shoulders & jacket with warm rim highlight
  const torsoGrad = ctx.createLinearGradient(cx - 48, cy - 10, cx + 48, cy + 60);
  torsoGrad.addColorStop(0, '#c8833e');
  torsoGrad.addColorStop(0.28, '#2d2623');
  torsoGrad.addColorStop(0.75, '#1d1a1c');
  torsoGrad.addColorStop(1, '#d8964c');
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.roundRect(cx - 44, cy - 16, 88, 92, [28, 28, 12, 12]);
  ctx.fill();

  // Neck & Head with rim light
  ctx.fillStyle = '#a37152';
  ctx.fillRect(cx - 10, cy - 32, 20, 22);

  const headGrad = ctx.createRadialGradient(cx - 12, cy - 60, 4, cx, cy - 54, 34);
  headGrad.addColorStop(0, '#e3ad86');
  headGrad.addColorStop(0.55, '#8a583b');
  headGrad.addColorStop(1, '#2f1d14');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 54, 24, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm rim highlight on head edge
  ctx.strokeStyle = 'rgba(255, 205, 130, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy - 54, 25, -Math.PI * 0.75, -Math.PI * 0.15);
  ctx.stroke();

  // Moving clapperboard being snapped by assistant (responds to shutter speed!)
  const dtStep = 0.045;
  for (let s = 0; s < motionBlurSamples; s++) {
    const sampleT = time - (s / Math.max(motionBlurSamples, 1)) * dtStep * (motionBlurSamples - 1);
    const swing = Math.sin(sampleT * 3.4);
    const boardX = cx + 96 + swing * 52;
    const boardY = cy + 6 + Math.cos(sampleT * 3.4) * 14;
    const clapAngle = -0.35 + Math.abs(Math.sin(sampleT * 6.8)) * 0.35;

    ctx.save();
    ctx.globalAlpha = 1 / motionBlurSamples;
    ctx.translate(boardX, boardY);
    ctx.rotate(swing * 0.12);

    // Slate body
    ctx.fillStyle = '#181b21';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-34, -22, 68, 48);
    ctx.strokeRect(-34, -22, 68, 48);

    // Slate lines
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(-26, -6, 52, 2);
    ctx.fillRect(-26, 6, 36, 2);
    ctx.fillRect(-26, 16, 44, 2);

    // Hinged top clapper stick
    ctx.save();
    ctx.translate(-34, -22);
    ctx.rotate(clapAngle);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, -10, 68, 10);
    ctx.fillStyle = '#0f172a';
    for (let stripe = 6; stripe < 64; stripe += 16) {
      ctx.beginPath();
      ctx.moveTo(stripe, -10);
      ctx.lineTo(stripe + 8, -10);
      ctx.lineTo(stripe + 3, 0);
      ctx.lineTo(stripe - 5, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }
}

function drawNightStreetBackground(ctx: CanvasRenderingContext2D, time: number, bokehBoost: number) {
  // Deep night urban sky
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.68);
  sky.addColorStop(0, '#070a14');
  sky.addColorStop(0.65, '#111829');
  sky.addColorStop(1, '#1c2436');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H * 0.68);

  // City building silhouettes
  const buildings = [
    { x: 0, w: 92, h: 195 },
    { x: 88, w: 78, h: 235 },
    { x: 162, w: 112, h: 170 },
    { x: 270, w: 90, h: 215 },
    { x: 356, w: 105, h: 250 },
    { x: 458, w: 96, h: 185 },
    { x: 550, w: 92, h: 225 },
  ];
  ctx.fillStyle = '#0c101b';
  buildings.forEach((b) => {
    ctx.fillRect(b.x, H * 0.68 - b.h, b.w, b.h);
    // Warm lit apartment windows
    for (let wy = H * 0.68 - b.h + 18; wy < H * 0.64; wy += 24) {
      for (let wx = b.x + 12; wx < b.x + b.w - 16; wx += 20) {
        if ((wx * 7 + wy * 3) % 5 !== 0) {
          ctx.fillStyle = (wx + wy) % 3 === 0 ? 'rgba(255, 200, 110, 0.45)' : 'rgba(120, 175, 255, 0.25)';
          ctx.fillRect(wx, wy, 9, 12);
        }
      }
    }
    ctx.fillStyle = '#0c101b';
  });

  // Wet asphalt road with glossy light reflections
  const road = ctx.createLinearGradient(0, H * 0.68, 0, H);
  road.addColorStop(0, '#131824');
  road.addColorStop(1, '#090c12');
  ctx.fillStyle = road;
  ctx.fillRect(0, H * 0.68, W, H * 0.32);

  // Street lamps & distant marquee bokeh orbs
  const orbs = [
    { x: 86, y: 140, r: 10, color: 'rgba(255, 190, 92, 0.85)' },
    { x: 212, y: 172, r: 9, color: 'rgba(244, 114, 92, 0.72)' },
    { x: 318, y: 158, r: 8, color: 'rgba(255, 210, 130, 0.75)' },
    { x: 432, y: 145, r: 11, color: 'rgba(96, 165, 250, 0.75)' },
    { x: 548, y: 164, r: 10, color: 'rgba(251, 191, 36, 0.82)' },
    { x: 148, y: 205, r: 7, color: 'rgba(248, 113, 113, 0.65)' },
    { x: 486, y: 204, r: 7, color: 'rgba(56, 189, 248, 0.6)' },
  ];

  orbs.forEach((o, i) => {
    const rad = o.r + bokehBoost * 22 + Math.sin(time + i) * 0.8;
    const grad = ctx.createRadialGradient(o.x, o.y, 1, o.x, o.y, rad);
    grad.addColorStop(0, o.color);
    grad.addColorStop(0.68, o.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(o.x, o.y, rad, 0, Math.PI * 2);
    ctx.fill();

    // Wet road reflection streak beneath each orb
    const refl = ctx.createLinearGradient(o.x, H * 0.7, o.x, H * 0.96);
    refl.addColorStop(0, o.color);
    refl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = refl;
    ctx.fillRect(o.x - rad * 0.35, H * 0.7, rad * 0.7, H * 0.26);
    ctx.globalAlpha = 1;
  });
}

function drawNightStreetSubjectAndMotion(
  ctx: CanvasRenderingContext2D,
  time: number,
  motionBlurSamples: number
) {
  // Sharp foreground pedestrian standing on curb left-of-center (rule of thirds!)
  const px = W * 0.28;
  const py = H * 0.56;

  // Coat
  const coatGrad = ctx.createLinearGradient(px - 28, py, px + 28, py + 90);
  coatGrad.addColorStop(0, '#334155');
  coatGrad.addColorStop(0.5, '#1e293b');
  coatGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.roundRect(px - 26, py, 52, 95, [18, 18, 6, 6]);
  ctx.fill();

  // Head
  ctx.fillStyle = '#c89b7b';
  ctx.beginPath();
  ctx.arc(px, py - 20, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py - 20, 18, -Math.PI * 0.3, Math.PI * 0.35);
  ctx.stroke();

  // Fast moving urban cyclist with headlight & taillight crossing street
  const span = W + 180;
  const speed = 220; // px per sec
  const dtTotal = 0.24; // exposure trail window for slow shutters

  for (let s = 0; s < motionBlurSamples; s++) {
    const frac = motionBlurSamples === 1 ? 0 : s / (motionBlurSamples - 1);
    const sampleTime = time - frac * dtTotal * Math.min(1, (motionBlurSamples - 1) / 8);
    const bx = ((sampleTime * speed) % span) - 90;
    const by = H * 0.75;

    ctx.save();
    ctx.globalAlpha = 1 / motionBlurSamples;

    // Headlight beam forward
    const beam = ctx.createLinearGradient(bx + 26, by - 28, bx + 120, by + 6);
    beam.addColorStop(0, 'rgba(255, 245, 210, 0.85)');
    beam.addColorStop(1, 'rgba(255, 245, 210, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx + 24, by - 32);
    ctx.lineTo(bx + 125, by - 4);
    ctx.lineTo(bx + 115, by + 16);
    ctx.lineTo(bx + 24, by - 22);
    ctx.closePath();
    ctx.fill();

    // Red taillight glow
    const tail = ctx.createRadialGradient(bx - 30, by - 26, 2, bx - 30, by - 26, 18);
    tail.addColorStop(0, '#ff3b30');
    tail.addColorStop(0.5, 'rgba(239, 68, 68, 0.55)');
    tail.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.arc(bx - 30, by - 26, 18, 0, Math.PI * 2);
    ctx.fill();

    // Bicycle wheels
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx - 26, by, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx + 26, by, 18, 0, Math.PI * 2);
    ctx.stroke();

    // Frame
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(bx - 26, by);
    ctx.lineTo(bx - 4, by - 24);
    ctx.lineTo(bx + 20, by - 24);
    ctx.lineTo(bx + 26, by);
    ctx.moveTo(bx - 4, by - 24);
    ctx.lineTo(bx + 2, by);
    ctx.stroke();

    // Rider silhouette
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(bx - 16, by - 58, 24, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#e2b591';
    ctx.beginPath();
    ctx.arc(bx + 4, by - 68, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawCampusBackground(ctx: CanvasRenderingContext2D, bokehBoost: number) {
  // Golden afternoon sky
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.56);
  sky.addColorStop(0, '#3b73a8');
  sky.addColorStop(0.58, '#87b2cc');
  sky.addColorStop(1, '#f3d299');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H * 0.56);

  // Warm sun glow
  const sun = ctx.createRadialGradient(520, 76, 12, 520, 76, 130 + bokehBoost * 35);
  sun.addColorStop(0, 'rgba(255, 250, 224, 0.95)');
  sun.addColorStop(0.35, 'rgba(253, 214, 136, 0.55)');
  sun.addColorStop(1, 'rgba(253, 214, 136, 0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(520, 76, 140, 0, Math.PI * 2);
  ctx.fill();

  // University brick buildings in background (like PDF page 7!)
  ctx.fillStyle = '#6c493b';
  ctx.fillRect(24, 118, 165, 115);
  ctx.fillStyle = '#5a3c31';
  ctx.beginPath();
  ctx.moveTo(16, 118);
  ctx.lineTo(106, 78);
  ctx.lineTo(196, 118);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#734f40';
  ctx.fillRect(410, 126, 195, 108);
  ctx.fillStyle = '#5a3c31';
  ctx.beginPath();
  ctx.moveTo(400, 126);
  ctx.lineTo(506, 86);
  ctx.lineTo(615, 126);
  ctx.closePath();
  ctx.fill();

  // Windows
  ctx.fillStyle = '#cbd5e1';
  for (let wx = 42; wx < 170; wx += 28) {
    ctx.fillRect(wx, 140, 14, 24);
    ctx.fillRect(wx, 178, 14, 24);
  }
  for (let wx = 432; wx < 580; wx += 30) {
    ctx.fillRect(wx, 148, 15, 24);
    ctx.fillRect(wx, 184, 15, 24);
  }

  // Campus trees
  const trees = [
    { x: 230, y: 158, r: 58 },
    { x: 292, y: 142, r: 64 },
    { x: 358, y: 162, r: 52 },
  ];
  trees.forEach((t) => {
    ctx.fillStyle = '#2f4d28';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(134, 190, 92, 0.35)';
    ctx.beginPath();
    ctx.arc(t.x + 14, t.y - 12, t.r * 0.65, 0, Math.PI * 2);
    ctx.fill();
  });

  // Campus green lawn
  const lawn = ctx.createLinearGradient(0, H * 0.56, 0, H);
  lawn.addColorStop(0, '#4f7a32');
  lawn.addColorStop(0.5, '#3b6124');
  lawn.addColorStop(1, '#274217');
  ctx.fillStyle = lawn;
  ctx.fillRect(0, H * 0.56, W, H * 0.44);
}

function drawCampusSubjectAndMotion(
  ctx: CanvasRenderingContext2D,
  time: number,
  motionBlurSamples: number
) {
  // Campus bench & sitting student (sharp reference subject)
  ctx.fillStyle = '#5c4028';
  ctx.fillRect(102, 266, 98, 12);
  ctx.fillRect(112, 278, 8, 28);
  ctx.fillRect(182, 278, 8, 28);

  // Moving athlete & basketball arcing across the frame
  const dtTotal = 0.22;
  for (let s = 0; s < motionBlurSamples; s++) {
    const frac = motionBlurSamples === 1 ? 0 : s / (motionBlurSamples - 1);
    const t = time - frac * dtTotal * Math.min(1, (motionBlurSamples - 1) / 8);

    // Runner jogging left-to-right loop
    const cycle = (t * 0.52) % 1;
    const rx = 180 + cycle * 350;
    const stride = Math.sin(t * 11);
    const ry = 258 - Math.abs(stride) * 14;

    ctx.save();
    ctx.globalAlpha = 1 / motionBlurSamples;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(rx, 314, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rx, ry + 18);
    ctx.lineTo(rx + stride * 20, ry + 50);
    ctx.moveTo(rx, ry + 18);
    ctx.lineTo(rx - stride * 20, ry + 48);
    ctx.stroke();

    // Athletic jersey
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.roundRect(rx - 14, ry - 20, 28, 42, 10);
    ctx.fill();

    // Head
    ctx.fillStyle = '#d6a481';
    ctx.beginPath();
    ctx.arc(rx + 2, ry - 32, 12, 0, Math.PI * 2);
    ctx.fill();

    // Fast bouncing basketball in foreground arc
    const ballT = (t * 0.95) % 1;
    const ballX = 110 + ballT * 430;
    const ballY = 250 - Math.sin(ballT * Math.PI) * 145;
    const ballGrad = ctx.createRadialGradient(ballX - 5, ballY - 5, 2, ballX, ballY, 17);
    ballGrad.addColorStop(0, '#fb923c');
    ballGrad.addColorStop(0.75, '#c2410c');
    ballGrad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(ballX, ballY, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,15,5,0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ballX - 15, ballY);
    ctx.lineTo(ballX + 15, ballY);
    ctx.moveTo(ballX, ballY - 15);
    ctx.lineTo(ballX, ballY + 15);
    ctx.stroke();

    ctx.restore();
  }
}

function drawChiaroscuroBackground(ctx: CanvasRenderingContext2D, bokehBoost: number) {
  const bg = ctx.createRadialGradient(W * 0.24, H * 0.3, 18, W * 0.5, H * 0.5, 420);
  bg.addColorStop(0, '#36271d');
  bg.addColorStop(0.45, '#191412');
  bg.addColorStop(1, '#090809');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle window blinds light projection on back wall
  ctx.fillStyle = 'rgba(245, 182, 110, 0.14)';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.translate(450, 72 + i * 34);
    ctx.rotate(-0.18);
    ctx.fillRect(0, 0, 145, 14 + bokehBoost * 4);
    ctx.restore();
  }

  // Warm background bokeh accents
  const pts = [
    { x: 112, y: 120 },
    { x: 525, y: 138 },
    { x: 486, y: 265 },
  ];
  pts.forEach((p) => {
    const r = 10 + bokehBoost * 20;
    const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r);
    g.addColorStop(0, 'rgba(245, 166, 75, 0.35)');
    g.addColorStop(1, 'rgba(245, 166, 75, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawChiaroscuroSubject(
  ctx: CanvasRenderingContext2D,
  time: number,
  motionBlurSamples: number
) {
  const cx = W * 0.5;
  const cy = H * 0.56;

  // Dramatic Rembrandt portrait bust
  const coat = ctx.createLinearGradient(cx - 85, cy, cx + 85, cy + 120);
  coat.addColorStop(0, '#5a3f2d');
  coat.addColorStop(0.45, '#1b1817');
  coat.addColorStop(1, '#0c0b0b');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.roundRect(cx - 82, cy + 18, 164, 150, [56, 56, 0, 0]);
  ctx.fill();

  // Neck
  ctx.fillStyle = '#8b5c40';
  ctx.fillRect(cx - 20, cy - 12, 40, 38);

  // Head with classic Rembrandt side lighting (left lit, right shadow + small cheek triangle)
  const face = ctx.createLinearGradient(cx - 56, cy - 78, cx + 52, cy - 52);
  face.addColorStop(0, '#f0be96');
  face.addColorStop(0.42, '#c5865d');
  face.addColorStop(0.68, '#4c2f21');
  face.addColorStop(1, '#1a110e');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 66, 48, 62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rembrandt light triangle on shadowed cheek
  ctx.fillStyle = 'rgba(240, 186, 138, 0.42)';
  ctx.beginPath();
  ctx.moveTo(cx + 12, cy - 60);
  ctx.lineTo(cx + 28, cy - 58);
  ctx.lineTo(cx + 18, cy - 42);
  ctx.closePath();
  ctx.fill();

  // Eyes catchlight
  ctx.fillStyle = '#1f1410';
  ctx.beginPath();
  ctx.ellipse(cx - 18, cy - 72, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 18, cy - 72, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff5e4';
  ctx.beginPath();
  ctx.arc(cx - 20, cy - 73, 1.8, 0, Math.PI * 2);
  ctx.arc(cx + 16, cy - 73, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Floating backlit dust motes drifting across the beam
  for (let i = 0; i < 14; i++) {
    const mx = ((i * 57 + time * (16 + (i % 4) * 5)) % W);
    const my = 60 + ((i * 39 + Math.sin(time + i) * 18) % 240);
    ctx.fillStyle = 'rgba(255, 215, 155, 0.35)';
    const stretch = 1 + (motionBlurSamples - 1) * 1.1;
    ctx.beginPath();
    ctx.ellipse(mx, my, 2 * stretch, 1.8, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

export const CameraCanvas = forwardRef<CameraCanvasHandle, CameraCanvasProps>(
  function CameraCanvas(
    { sceneId, iso, aperture, shutterDenom, evDelta, grid, showHistogram, flashAssist },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const noiseCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const histCanvasRef = useRef<HTMLCanvasElement | null>(null);

    useImperativeHandle(ref, () => ({
      captureFrame: () => {
        if (!canvasRef.current) return '';
        return canvasRef.current.toDataURL('image/jpeg', 0.86);
      },
    }));

    useEffect(() => {
      if (!bgCanvasRef.current) {
        const bg = document.createElement('canvas');
        bg.width = W;
        bg.height = H;
        bgCanvasRef.current = bg;
      }
      if (!noiseCanvasRef.current) {
        const nc = document.createElement('canvas');
        nc.width = 160;
        nc.height = 100;
        noiseCanvasRef.current = nc;
      }

      let rafId = 0;
      let start = performance.now();

      // Optical parameters derived from real triangle controls
      // Aperture bokeh: f/1.4 => max blur ~9.5px; f/22 => 0px
      const apertureStop = Math.log2(aperture / 1.4); // 0 .. ~8
      const bokehFactor = Math.max(0, 1 - apertureStop / 6.5);
      const bgBlurPx = Math.max(0, bokehFactor * 9.5);

      // Shutter motion blur samples: 1/15 => 10 samples; 1/500+ => 1 frozen frame
      const motionSamples =
        shutterDenom >= 500
          ? 1
          : shutterDenom >= 250
          ? 2
          : shutterDenom >= 125
          ? 4
          : shutterDenom >= 60
          ? 6
          : shutterDenom >= 30
          ? 8
          : 11;

      // ISO sensor grain intensity
      const isoFactor = Math.max(0, Math.log2(iso / 200) / 5); // 0 at <=200, 1 at 6400

      // EV exposure multiplier
      const clampedEV = Math.max(-4, Math.min(4, evDelta));
      const brightness = Math.pow(2, clampedEV * 0.62);

      const render = (now: number) => {
        const canvas = canvasRef.current;
        const bgCanvas = bgCanvasRef.current;
        const noiseCanvas = noiseCanvasRef.current;
        if (!canvas || !bgCanvas || !noiseCanvas) return;

        const ctx = canvas.getContext('2d');
        const bgCtx = bgCanvas.getContext('2d');
        if (!ctx || !bgCtx) return;

        const elapsed = (now - start) / 1000;

        // 1. Render Background layer onto offscreen canvas
        bgCtx.clearRect(0, 0, W, H);
        if (sceneId === 'studio') drawStudioBackground(bgCtx, elapsed, bokehFactor);
        else if (sceneId === 'night-street') drawNightStreetBackground(bgCtx, elapsed, bokehFactor);
        else if (sceneId === 'campus-action') drawCampusBackground(bgCtx, bokehFactor);
        else drawChiaroscuroBackground(bgCtx, bokehFactor);

        // 2. Composite Background with Aperture DOF blur + Exposure brightness
        ctx.save();
        ctx.clearRect(0, 0, W, H);
        ctx.filter = `blur(${bgBlurPx.toFixed(1)}px) brightness(${brightness.toFixed(2)})`;
        ctx.drawImage(bgCanvas, -bgBlurPx * 1.4, -bgBlurPx * 1.4, W + bgBlurPx * 2.8, H + bgBlurPx * 2.8);
        ctx.restore();

        // 3. Composite Sharp Midground Subject + Motion-Blurred moving subjects with Exposure
        ctx.save();
        ctx.filter = `brightness(${brightness.toFixed(2)})`;
        if (sceneId === 'studio') drawStudioSubjectAndMotion(ctx, elapsed, motionSamples);
        else if (sceneId === 'night-street')
          drawNightStreetSubjectAndMotion(ctx, elapsed, motionSamples);
        else if (sceneId === 'campus-action')
          drawCampusSubjectAndMotion(ctx, elapsed, motionSamples);
        else drawChiaroscuroSubject(ctx, elapsed, motionSamples);
        ctx.restore();

        // 4. Flash fill light subtle center sheen if enabled
        if (flashAssist) {
          const flashGrad = ctx.createRadialGradient(W * 0.5, H * 0.52, 20, W * 0.5, H * 0.52, 290);
          flashGrad.addColorStop(0, 'rgba(255, 252, 245, 0.22)');
          flashGrad.addColorStop(1, 'rgba(255, 252, 245, 0)');
          ctx.fillStyle = flashGrad;
          ctx.fillRect(0, 0, W, H);
        }

        // 5. Highlight blowout or deep shadow crush for extreme EV
        if (clampedEV > 1.2) {
          const alpha = Math.min(0.84, (clampedEV - 1.2) * 0.3);
          ctx.fillStyle = `rgba(255, 253, 246, ${alpha.toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
        } else if (clampedEV < -1.4) {
          const alpha = Math.min(0.82, Math.abs(clampedEV + 1.4) * 0.32);
          ctx.fillStyle = `rgba(4, 5, 8, ${alpha.toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
        }

        // 6. Authentic ISO digital noise grain overlay
        if (isoFactor > 0.08) {
          const nCtx = noiseCanvas.getContext('2d');
          if (nCtx) {
            const imgData = nCtx.createImageData(160, 100);
            const buf = imgData.data;
            const amp = Math.floor(isoFactor * 115);
            for (let i = 0; i < buf.length; i += 4) {
              const luma = (Math.random() - 0.5) * amp;
              const chroma = (Math.random() - 0.5) * amp * 0.45;
              buf[i] = 128 + luma + chroma;
              buf[i + 1] = 128 + luma;
              buf[i + 2] = 128 + luma - chroma;
              buf[i + 3] = Math.min(125, Math.floor(isoFactor * 95));
            }
            nCtx.putImageData(imgData, 0, 0);
            ctx.save();
            ctx.globalCompositeOperation = 'overlay';
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(noiseCanvas, 0, 0, W, H);
            ctx.restore();
          }
        }

        // 7. Subtle cinema vignette
        const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, W * 0.65);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(0,0,0,0.42)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);

        // 8. Live Histogram calculation (sampled lightly for speed)
        if (showHistogram && histCanvasRef.current) {
          const hCtx = histCanvasRef.current.getContext('2d');
          if (hCtx) {
            const bins = new Array<number>(32).fill(0);
            const centerLuma = Math.max(0.06, Math.min(0.94, 0.5 + clampedEV * 0.16));
            const spread = 0.16 + (sceneId === 'campus-action' ? 0.06 : 0.02) + isoFactor * 0.05;
            for (let i = 0; i < 32; i++) {
              const x = i / 31;
              const bell = Math.exp(-Math.pow((x - centerLuma) / spread, 2));
              const secondary =
                0.45 * Math.exp(-Math.pow((x - Math.min(0.96, centerLuma + 0.24)) / 0.14, 2));
              const wobble = 0.08 * Math.sin(elapsed * 2 + i * 0.7);
              bins[i] = Math.max(0.05, Math.min(1, bell + secondary + wobble));
            }
            hCtx.clearRect(0, 0, 96, 38);
            hCtx.fillStyle = 'rgba(11, 13, 17, 0.72)';
            hCtx.fillRect(0, 0, 96, 38);
            hCtx.fillStyle = 'rgba(245, 158, 11, 0.82)';
            bins.forEach((val, idx) => {
              const bh = Math.round(val * 32);
              hCtx.fillRect(idx * 3, 36 - bh, 2.2, bh);
            });
          }
        }

        rafId = requestAnimationFrame(render);
      };

      rafId = requestAnimationFrame(render);
      return () => cancelAnimationFrame(rafId);
    }, [sceneId, iso, aperture, shutterDenom, evDelta, showHistogram, flashAssist]);

    const focusBalanced = Math.abs(evDelta) <= 0.65;

    return (
      <div className="relative w-full aspect-[16/10] bg-black overflow-hidden select-none">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full h-full object-cover block"
        />

        {/* Composition Grid Overlays */}
        {grid === 'thirds' && (
          <svg
            viewBox="0 0 300 187.5"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <line x1="100" y1="0" x2="100" y2="187.5" stroke="rgba(255,255,255,0.22)" strokeWidth="0.7" />
            <line x1="200" y1="0" x2="200" y2="187.5" stroke="rgba(255,255,255,0.22)" strokeWidth="0.7" />
            <line x1="0" y1="62.5" x2="300" y2="62.5" stroke="rgba(255,255,255,0.22)" strokeWidth="0.7" />
            <line x1="0" y1="125" x2="300" y2="125" stroke="rgba(255,255,255,0.22)" strokeWidth="0.7" />
          </svg>
        )}

        {grid === 'golden' && (
          <svg
            viewBox="0 0 300 187.5"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <line x1="114.6" y1="0" x2="114.6" y2="187.5" stroke="rgba(245,158,11,0.34)" strokeWidth="0.7" />
            <line x1="185.4" y1="0" x2="185.4" y2="187.5" stroke="rgba(245,158,11,0.34)" strokeWidth="0.7" />
            <line x1="0" y1="71.6" x2="300" y2="71.6" stroke="rgba(245,158,11,0.34)" strokeWidth="0.7" />
            <line x1="0" y1="115.9" x2="300" y2="115.9" stroke="rgba(245,158,11,0.34)" strokeWidth="0.7" />
          </svg>
        )}

        {grid === 'crosshair' && (
          <svg
            viewBox="0 0 300 187.5"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <line x1="150" y1="78" x2="150" y2="109.5" stroke="rgba(255,255,255,0.45)" strokeWidth="0.8" />
            <line x1="134" y1="93.75" x2="166" y2="93.75" stroke="rgba(255,255,255,0.45)" strokeWidth="0.8" />
          </svg>
        )}

        {/* Center Cinema Focus Reticle Bracket */}
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <div
            className={`w-12 h-10 relative transition-colors duration-150 ${
              focusBalanced ? 'text-amber-400/90' : 'text-white/55'
            }`}
          >
            <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-current" />
            <span className="absolute top-0 right-0 w-2.5 h-2.5 border-t-2 border-r-2 border-current" />
            <span className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b-2 border-l-2 border-current" />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-current" />
          </div>
        </div>

        {/* Minimalist Cinema Viewfinder Corner HUD */}
        <div className="pointer-events-none absolute top-2.5 left-3 right-3 flex items-start justify-between text-[10px] font-mono tabular-nums tracking-tight text-white/85">
          <div className="flex items-center gap-2 bg-black/45 px-2 py-0.5 rounded">
            <span className="text-amber-400 font-semibold">24 FPS</span>
            <span className="text-white/40">|</span>
            <span>RAW 16:10</span>
          </div>
          {showHistogram && (
            <div className="rounded overflow-hidden border border-white/15">
              <canvas ref={histCanvasRef} width={96} height={38} className="block" />
            </div>
          )}
        </div>

        {/* Bottom HUD optical readout strip inside viewfinder */}
        <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px] font-mono tabular-nums text-white/90 bg-gradient-to-t from-black/75 via-black/35 to-transparent -mx-3 -mb-2 px-3 pb-2 pt-5">
          <span>ISO {iso}</span>
          <span>f/{aperture}</span>
          <span>1/{shutterDenom}s</span>
          <span
            className={
              focusBalanced
                ? 'text-emerald-400 font-semibold'
                : evDelta > 0
                ? 'text-amber-300 font-semibold'
                : 'text-sky-300 font-semibold'
            }
          >
            {evDelta >= 0 ? '+' : ''}
            {evDelta.toFixed(1)} EV
          </span>
        </div>
      </div>
    );
  }
);
