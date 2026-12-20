import * as THREE from 'three';
import type { FishPalette, FishSpeciesId, SocialPlatform } from '../lib/types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export interface ProceduralTexturePack {
  woodPlank: THREE.CanvasTexture;
  woodPiling: THREE.CanvasTexture;
  catFur: THREE.CanvasTexture;
  fishScales: Record<FishPalette, THREE.CanvasTexture>;
  butterflyBody: THREE.CanvasTexture;
  fishFin: THREE.CanvasTexture;
  seaFan: THREE.CanvasTexture;
  shingleRoof: THREE.CanvasTexture;
  lighthouse: THREE.CanvasTexture;
  marble: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  bubbleSprite: THREE.CanvasTexture;
  softPuffSprite: THREE.CanvasTexture;
  dropletSprite: THREE.CanvasTexture;
  wreckSail: THREE.CanvasTexture;
  sandBump: THREE.CanvasTexture;
  driftwoodBoard: THREE.CanvasTexture;
  dispose: () => void;
}

function createWoodPlankTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#7c5335';
  ctx.fillRect(0, 0, 512, 512);

  const plankCount = 6;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const toneShift = ((p * 17) % 19) - 9;
    const r = 132 + toneShift * 2;
    const g = 90 + toneShift * 1.4;
    const b = 56 + toneShift;
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    ctx.fillRect(0, y0 + 2, 512, plankH - 4);

    ctx.fillStyle = 'rgba(255, 224, 186, 0.14)';
    ctx.fillRect(0, y0 + 2, 512, 8);

    for (let i = 0; i < 42; i++) {
      const gy = y0 + 4 + ((i * 73 + p * 29) % (plankH - 8));
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(62, 34, 16, 0.28)' : 'rgba(186, 138, 92, 0.18)';
      ctx.lineWidth = 1 + (i % 2);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 32; x <= 512; x += 32) {
        const wave = Math.sin(x * 0.02 + p * 2.1 + i * 0.7) * 2.6;
        ctx.lineTo(x, gy + wave);
      }
      ctx.stroke();
    }

    ctx.fillStyle = '#2d1a0d';
    ctx.fillRect(0, y0, 512, 3);

    const seamX = p % 2 === 0 ? 18 : 492;
    ctx.fillStyle = '#2c2521';
    for (const ny of [y0 + 18, y0 + plankH - 18]) {
      ctx.beginPath();
      ctx.arc(seamX, ny, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(256 + (p % 2 === 0 ? -12 : 12), ny, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function createDriftwoodBoardTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#5e4028');
  grad.addColorStop(0.5, '#4b311e');
  grad.addColorStop(1, '#362112');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6; i++) {
    const y0 = i * (512 / 6);
    ctx.fillStyle = 'rgba(20, 10, 4, 0.45)';
    ctx.fillRect(0, y0, 512, 4);
    for (let g = 0; g < 18; g++) {
      const gy = y0 + 8 + ((g * 13 + i * 7) % 72);
      ctx.strokeStyle = g % 2 === 0 ? 'rgba(22, 12, 5, 0.25)' : 'rgba(182, 134, 88, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + 6, 340, gy - 6, 512, gy + 2);
      ctx.stroke();
    }
  }

  // Soft mossy/sea-salt patina on bottom edges
  const moss = ctx.createLinearGradient(0, 380, 0, 512);
  moss.addColorStop(0, 'rgba(34, 84, 72, 0)');
  moss.addColorStop(1, 'rgba(34, 84, 72, 0.32)');
  ctx.fillStyle = moss;
  ctx.fillRect(0, 380, 512, 132);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodPilingTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#6e4e34');
  grad.addColorStop(0.45, '#593e29');
  grad.addColorStop(0.58, '#384632');
  grad.addColorStop(0.85, '#2b3e30');
  grad.addColorStop(1.0, '#1f2e24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 64; i++) {
    const x = (i * 19) % 256;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(20, 14, 10, 0.25)' : 'rgba(180, 140, 100, 0.1)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + Math.sin(i) * 4, 512);
    ctx.stroke();
  }

  for (let i = 0; i < 95; i++) {
    const x = (i * 73) % 256;
    const y = 240 + ((i * 59) % 240);
    const r = 2 + (i % 4);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(218, 224, 210, 0.55)' : 'rgba(120, 145, 110, 0.45)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createCatFurTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#f59e0b');
  grad.addColorStop(0.5, '#ea580c');
  grad.addColorStop(1, '#fb923c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(154, 52, 18, 0.52)';
  for (let i = 0; i < 9; i++) {
    const y = i * 30;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(64, y + 14, 192, y - 10, 256, y + 8);
    ctx.lineTo(256, y + 20);
    ctx.bezierCurveTo(192, y + 2, 64, y + 24, 0, y + 12);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(255, 237, 213, 0.28)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 180; i++) {
    const x = (i * 47) % 256;
    const y = (i * 83) % 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 8, y + (i % 2 === 0 ? 3 : -3));
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createFishScaleTexture(palette: FishPalette): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const colors: Record<FishPalette, [string, string, string, string]> = {
    orange: ['#ea580c', '#fb923c', '#fde047', '#ffffff'],
    coral: ['#be123c', '#fb7185', '#fdba74', '#fff1f2'],
    gold: ['#b45309', '#f59e0b', '#fef08a', '#fef9c3'],
    cyan: ['#0369a1', '#22d3ee', '#67e8f9', '#ecfeff'],
  };
  const [dark, main, highlight, stripe] = colors[palette];

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, dark);
  grad.addColorStop(0.35, main);
  grad.addColorStop(0.75, highlight);
  grad.addColorStop(1.0, stripe);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const drawBand = (cx: number, width: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - width * 0.5, 0);
    ctx.quadraticCurveTo(cx + width * 0.25, 128, cx - width * 0.4, 256);
    ctx.lineTo(cx + width * 0.6, 256);
    ctx.quadraticCurveTo(cx + width * 1.15, 128, cx + width * 0.5, 0);
    ctx.closePath();
    ctx.fillStyle = stripe;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.stroke();
    ctx.restore();
  };

  drawBand(150, 42);
  drawBand(315, 52);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.6;
  const stepX = 24;
  const stepY = 20;
  for (let row = 0; row < 14; row++) {
    for (let col = 0; col < 24; col++) {
      const cx = col * stepX + (row % 2 === 0 ? 0 : stepX * 0.5);
      const cy = row * stepY;
      ctx.beginPath();
      ctx.arc(cx, cy, 11, -Math.PI * 0.4, Math.PI * 0.4);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createLighthouseTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  const bands = 6;
  const bh = 512 / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
    ctx.fillRect(0, i * bh, 256, bh + 1);
  }
  ctx.fillStyle = 'rgba(15,23,42,0.08)';
  for (let x = 0; x < 256; x += 24) {
    ctx.fillRect(x, 0, 2, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMarbleTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 24; i++) {
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(51, 65, 85, 0.25)' : 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    let x = (i * 37) % 256;
    ctx.moveTo(x, 0);
    for (let y = 0; y <= 256; y += 32) {
      x += Math.sin(y * 0.04 + i) * 14;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = 'rgba(45, 95, 86, 0.22)';
    ctx.beginPath();
    ctx.arc((i * 61) % 256, (i * 43) % 256, 2 + (i % 5), 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGlowSprite(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.3, 'rgba(186,230,253,0.7)');
  grad.addColorStop(0.7, 'rgba(56,189,248,0.18)');
  grad.addColorStop(1.0, 'rgba(56,189,248,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function createBubbleSprite(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  const grad = ctx.createRadialGradient(54, 52, 8, 64, 64, 56);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.08)');
  grad.addColorStop(0.65, 'rgba(186,230,253,0.22)');
  grad.addColorStop(0.88, 'rgba(224,242,254,0.85)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(44, 42, 11, 6, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
}

function createSoftPuffSprite(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.92)');
  grad.addColorStop(0.38, 'rgba(255,255,255,0.58)');
  grad.addColorStop(0.72, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function createSandBump(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const ripple = Math.sin(y * 0.22) * 0.5 + 0.5;
    const v = Math.floor(110 + ripple * 45);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

function createFishFinTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
  grad.addColorStop(0.62, 'rgba(255, 248, 232, 0.86)');
  grad.addColorStop(0.86, 'rgba(255, 232, 200, 0.62)');
  grad.addColorStop(0.95, 'rgba(30, 41, 59, 0.42)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 16; i++) {
    const endY = (i / 15) * 256;
    ctx.beginPath();
    ctx.moveTo(0, 128 + (endY - 128) * 0.22);
    ctx.quadraticCurveTo(130, 128 + (endY - 128) * 0.68, 256, endY);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createSeaFanTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.lineCap = 'round';

  const drawBranch = (x: number, y: number, len: number, ang: number, width: number, depth: number) => {
    if (depth <= 0 || len < 7) return;
    const nx = x + Math.sin(ang) * len;
    const ny = y - Math.cos(ang) * len;
    ctx.strokeStyle = depth > 2 ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 240, 232, 0.86)';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + nx) * 0.5 + (depth % 2 === 0 ? 4 : -4), (y + ny) * 0.5, nx, ny);
    ctx.stroke();
    drawBranch(nx, ny, len * 0.74, ang - 0.42 - depth * 0.03, width * 0.72, depth - 1);
    drawBranch(nx, ny, len * 0.78, ang + 0.36 + depth * 0.02, width * 0.72, depth - 1);
    if (depth >= 4) {
      drawBranch(nx, ny, len * 0.66, ang + 0.04, width * 0.65, depth - 1);
    }
  };
  drawBranch(128, 250, 52, 0.02, 10, 5);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.5;
  for (let r = 38; r < 185; r += 22) {
    ctx.beginPath();
    ctx.arc(128, 245, r, -Math.PI * 0.84, -Math.PI * 0.16);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShingleRoofTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9a3412';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 6;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + shift;
      const y = r * rh;
      const shade = ((r * 13 + c * 29) & 15) - 7;
      ctx.fillStyle = `rgb(${176 + shade * 2}, ${68 + shade}, ${24 + (shade >> 1)})`;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 1, cw - 4, rh - 2, [0, 0, 8, 8]);
      ctx.fill();
      ctx.strokeStyle = 'rgba(42, 14, 6, 0.42)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 210, 165, 0.14)';
      ctx.fillRect(x + 4, y + 3, cw - 8, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return tex;
}

function createDropletSprite(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);
  const grad = ctx.createRadialGradient(28, 26, 2, 32, 32, 18);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(224, 246, 255, 0.95)');
  grad.addColorStop(0.75, 'rgba(186, 230, 253, 0.35)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(32, 32, 15, 19, -0.1, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
}

function createWreckSailTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(14, 12);
  ctx.lineTo(242, 12);
  ctx.lineTo(248, 178);
  ctx.lineTo(212, 148);
  ctx.lineTo(188, 214);
  ctx.lineTo(156, 158);
  ctx.lineTo(132, 232);
  ctx.lineTo(100, 170);
  ctx.lineTo(68, 206);
  ctx.lineTo(44, 142);
  ctx.lineTo(8, 188);
  ctx.closePath();
  ctx.clip();

  const grad = ctx.createLinearGradient(0, 0, 0, 240);
  grad.addColorStop(0.0, 'rgba(165, 178, 172, 0.85)');
  grad.addColorStop(0.55, 'rgba(122, 144, 140, 0.72)');
  grad.addColorStop(1.0, 'rgba(72, 102, 104, 0.52)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(42, 58, 60, 0.45)';
  ctx.lineWidth = 2.5;
  for (let x = 36; x < 240; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x + 4, 240);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(30, 82, 74, 0.25)';
  for (const [mx, my, rx, ry] of [
    [68, 120, 32, 22],
    [176, 95, 28, 34],
    [124, 162, 34, 18],
  ]) {
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.ellipse(82, 96, 14, 20, 0.25, 0, Math.PI * 2);
  ctx.ellipse(192, 124, 18, 11, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSpeciesPreviewColor(id: FishSpeciesId): string {
  switch (id) {
    case 'clownfish':
      return '#fb923c';
    case 'butterfly':
      return '#facc15';
    case 'manta':
      return '#38bdf8';
    case 'turtle':
      return '#4ade80';
    case 'dolphin':
      return '#67e8f9';
    case 'shark':
      return '#94a3b8';
    case 'orca':
      return '#e2e8f0';
    case 'whale':
      return '#60a5fa';
  }
}

export function createSocialGlyphCanvas(platform: SocialPlatform, accentHex: string): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fillStyle = platform === 'email' ? '#0284c7' : accentHex;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = platform === 'github' ? '#1e293b' : 'rgba(255,255,255,0.85)';
  ctx.stroke();

  ctx.translate(64, 64);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(2, 6, 23, 0.35)';
  ctx.shadowBlur = 4;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (platform === 'instagram') {
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-24, -24, 48, 48, 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.stroke();
  } else if (platform === 'linkedin') {
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillText('in', 0, 2);
  } else if (platform === 'github') {
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 36px system-ui, sans-serif';
    ctx.fillText('GH', 0, 2);
  } else if (platform === 'whatsapp') {
    ctx.font = '800 36px system-ui, sans-serif';
    ctx.fillText('WA', 0, 2);
  } else if (platform === 'email') {
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-26, -18, 52, 36, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-24, -14);
    ctx.lineTo(0, 4);
    ctx.lineTo(24, -14);
    ctx.stroke();
  } else {
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText('↗', 0, 2);
  }
  return canvas;
}

function createButterflyBodyTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#eab308');
  grad.addColorStop(0.42, '#facc15');
  grad.addColorStop(0.82, '#fef08a');
  grad.addColorStop(1.0, '#fffbeb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Smooth vertical tropical bannerfish bands (drawn along sphere U longitude!)
  const bands = [
    { u: 0.14, w: 30, col: '#1e1b4b' },
    { u: 0.36, w: 38, col: '#1e1b4b' },
    { u: 0.64, w: 38, col: '#1e1b4b' },
    { u: 0.86, w: 30, col: '#1e1b4b' },
  ];
  for (const b of bands) {
    const cx = b.u * 512;
    ctx.fillStyle = b.col;
    ctx.fillRect(cx - b.w / 2, 0, b.w, 256);
  }

  // Subtle pearlescent fin scale sheen
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.4;
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 24; col++) {
      ctx.beginPath();
      ctx.arc(col * 22 + (row % 2) * 11, row * 22, 9, -Math.PI * 0.35, Math.PI * 0.35);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createProceduralTextures(): ProceduralTexturePack {
  const woodPlank = createWoodPlankTexture();
  const woodPiling = createWoodPilingTexture();
  const catFur = createCatFurTexture();
  const fishScales: Record<FishPalette, THREE.CanvasTexture> = {
    orange: createFishScaleTexture('orange'),
    coral: createFishScaleTexture('coral'),
    gold: createFishScaleTexture('gold'),
    cyan: createFishScaleTexture('cyan'),
  };
  const butterflyBody = createButterflyBodyTexture();
  const fishFin = createFishFinTexture();
  const seaFan = createSeaFanTexture();
  const shingleRoof = createShingleRoofTexture();
  const lighthouse = createLighthouseTexture();
  const marble = createMarbleTexture();
  const glowSprite = createGlowSprite();
  const bubbleSprite = createBubbleSprite();
  const softPuffSprite = createSoftPuffSprite();
  const dropletSprite = createDropletSprite();
  const wreckSail = createWreckSailTexture();
  const sandBump = createSandBump();
  const driftwoodBoard = createDriftwoodBoardTexture();

  return {
    woodPlank,
    woodPiling,
    catFur,
    fishScales,
    butterflyBody,
    fishFin,
    seaFan,
    shingleRoof,
    lighthouse,
    marble,
    glowSprite,
    bubbleSprite,
    softPuffSprite,
    dropletSprite,
    wreckSail,
    sandBump,
    driftwoodBoard,
    dispose() {
      woodPlank.dispose();
      woodPiling.dispose();
      catFur.dispose();
      Object.values(fishScales).forEach((t) => t.dispose());
      butterflyBody.dispose();
      fishFin.dispose();
      seaFan.dispose();
      shingleRoof.dispose();
      lighthouse.dispose();
      marble.dispose();
      glowSprite.dispose();
      bubbleSprite.dispose();
      softPuffSprite.dispose();
      dropletSprite.dispose();
      wreckSail.dispose();
      sandBump.dispose();
      driftwoodBoard.dispose();
    },
  };
}
