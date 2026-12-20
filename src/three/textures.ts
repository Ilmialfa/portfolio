import * as THREE from 'three';
import type { FishPalette, SocialPlatform } from '../lib/types';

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
  fishFin: THREE.CanvasTexture;
  seaFan: THREE.CanvasTexture;
  shingleRoof: THREE.CanvasTexture;
  lighthouse: THREE.CanvasTexture;
  marble: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  bubbleSprite: THREE.CanvasTexture;
  dropletSprite: THREE.CanvasTexture;
  wreckSail: THREE.CanvasTexture;
  sandBump: THREE.CanvasTexture;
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
    const r = 128 + toneShift * 2;
    const g = 86 + toneShift * 1.4;
    const b = 52 + toneShift;
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    ctx.fillRect(0, y0 + 2, 512, plankH - 4);

    // Subtle salt-weathered highlight along top edge
    ctx.fillStyle = 'rgba(255, 224, 186, 0.14)';
    ctx.fillRect(0, y0 + 2, 512, 8);

    // Fine wood grain lines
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

    // Gap seam between planks
    ctx.fillStyle = '#2d1a0d';
    ctx.fillRect(0, y0, 512, 3);

    // Iron nail heads near plank joints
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

function createWoodPilingTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#6e4e34');
  grad.addColorStop(0.45, '#593e29');
  grad.addColorStop(0.58, '#384632'); // waterline algae
  grad.addColorStop(0.85, '#2b3e30');
  grad.addColorStop(1.0, '#1f2e24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Vertical bark grain
  for (let i = 0; i < 64; i++) {
    const x = (i * 19) % 256;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(20, 14, 10, 0.25)' : 'rgba(180, 140, 100, 0.1)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + Math.sin(i) * 4, 512);
    ctx.stroke();
  }

  // Barnacle speckles near the wet lower half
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

  // Classic orange tabby mackerel stripes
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

  // Soft cream underfur strokes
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

  // Dorsal-to-belly gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, dark);
  grad.addColorStop(0.35, main);
  grad.addColorStop(0.75, highlight);
  grad.addColorStop(1.0, stripe);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Iconic reef clownfish / anthias white vertical bands with dark crisp outlines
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

  // Shimmering overlapping scale arcs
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
  // Subtle mossy patina speckles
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
  // Specular highlight arc
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(44, 42, 11, 6, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();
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
  // Base warm-to-translucent gradient (U goes 0 = root -> 1 = delicate outer edge)
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
  grad.addColorStop(0.62, 'rgba(255, 248, 232, 0.86)');
  grad.addColorStop(0.86, 'rgba(255, 232, 200, 0.62)');
  grad.addColorStop(0.95, 'rgba(30, 41, 59, 0.42)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle organic fan rays radiating outward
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
    ctx.quadraticCurveTo(
      (x + nx) * 0.5 + (depth % 2 === 0 ? 4 : -4),
      (y + ny) * 0.5,
      nx,
      ny
    );
    ctx.stroke();
    drawBranch(nx, ny, len * 0.74, ang - 0.42 - (depth * 0.03), width * 0.72, depth - 1);
    drawBranch(nx, ny, len * 0.78, ang + 0.36 + (depth * 0.02), width * 0.72, depth - 1);
    if (depth >= 4) {
      drawBranch(nx, ny, len * 0.66, ang + 0.04, width * 0.65, depth - 1);
    }
  };
  drawBranch(128, 250, 52, 0.02, 10, 5);

  // Fine cross-veins creating lacy gorgonian mesh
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
  // Crisp sparkling water droplet (sharp core, minimal blur so spray never reads as sky bokeh!)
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
  // Tattered sea-stained canvas sail silhouette with jagged bottom rips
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

  // Vertical stitched panel seams
  ctx.strokeStyle = 'rgba(42, 58, 60, 0.45)';
  ctx.lineWidth = 2.5;
  for (let x = 36; x < 240; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x + 4, 240);
    ctx.stroke();
  }
  // Algae/salt mottling patches
  ctx.fillStyle = 'rgba(30, 82, 74, 0.25)';
  for (const [mx, my, rx, ry] of [[68, 120, 32, 22], [176, 95, 28, 34], [124, 162, 34, 18]]) {
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Punch two small worn tear holes inside canvas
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
  const fishFin = createFishFinTexture();
  const seaFan = createSeaFanTexture();
  const shingleRoof = createShingleRoofTexture();
  const lighthouse = createLighthouseTexture();
  const marble = createMarbleTexture();
  const glowSprite = createGlowSprite();
  const bubbleSprite = createBubbleSprite();
  const dropletSprite = createDropletSprite();
  const wreckSail = createWreckSailTexture();
  const sandBump = createSandBump();

  return {
    woodPlank,
    woodPiling,
    catFur,
    fishScales,
    fishFin,
    seaFan,
    shingleRoof,
    lighthouse,
    marble,
    glowSprite,
    bubbleSprite,
    dropletSprite,
    wreckSail,
    sandBump,
    dispose() {
      woodPlank.dispose();
      woodPiling.dispose();
      catFur.dispose();
      Object.values(fishScales).forEach((t) => t.dispose());
      fishFin.dispose();
      seaFan.dispose();
      shingleRoof.dispose();
      lighthouse.dispose();
      marble.dispose();
      glowSprite.dispose();
      bubbleSprite.dispose();
      dropletSprite.dispose();
      wreckSail.dispose();
      sandBump.dispose();
    },
  };
}

/**
 * Generates a crisp circular badge sprite for floating underwater zone/social markers.
 */
function wrapBadgeLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines - 1) {
        current = word;
        break;
      }
      current = word;
    }
  }
  const consumedWords = lines.join(' ').trim().split(/\s+/).filter(Boolean).length;
  const remaining = lines.length === maxLines - 1 ? words.slice(consumedWords).join(' ') : current;
  if (remaining) {
    let tail = remaining;
    while (ctx.measureText(tail).width > maxWidth && tail.length > 4) {
      tail = tail.slice(0, -2) + '…';
    }
    lines.push(tail);
  }
  return lines.length > 0 ? lines : [text];
}

export function createBadgeTexture(
  label: string,
  accentHex: string,
  sublabel?: string,
  platform?: SocialPlatform
): THREE.CanvasTexture {
  const W = 560;
  const H = 180;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.clearRect(0, 0, W, H);

  // Compact high-contrast frosted ocean pill (bigger bolder text ratio for crisp 3D readability!)
  const pad = 10;
  const w = W - pad * 2;
  const h = H - pad * 2;
  const r = 42;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, w, h, r);
  const bgGrad = ctx.createLinearGradient(0, pad, 0, pad + h);
  bgGrad.addColorStop(0, 'rgba(6, 28, 52, 0.96)');
  bgGrad.addColorStop(1, 'rgba(3, 14, 28, 0.94)');
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  // Inner top sheen highlight
  ctx.beginPath();
  ctx.roundRect(pad + 6, pad + 5, w - 12, h * 0.42, [r - 4, r - 4, 16, 16]);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.restore();

  // Accent orb on left with optional crisp social platform glyph
  const iconX = 68;
  const iconY = H / 2;
  ctx.beginPath();
  ctx.arc(iconX, iconY, 31, 0, Math.PI * 2);
  ctx.fillStyle = accentHex;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.stroke();

  if (platform) {
    ctx.save();
    ctx.translate(iconX, iconY);
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (platform === 'instagram') {
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.roundRect(-14, -14, 28, 28, 7.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 6.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8, -8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (platform === 'linkedin') {
      ctx.font = '800 26px system-ui, -apple-system, sans-serif';
      ctx.fillText('in', 0, 1);
    } else if (platform === 'github') {
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.fillText('GH', 0, 1);
    } else if (platform === 'email') {
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.roundRect(-15, -11, 30, 22, 3.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-14, -9);
      ctx.lineTo(0, 2.5);
      ctx.lineTo(14, -9);
      ctx.stroke();
    } else if (platform === 'youtube') {
      ctx.beginPath();
      ctx.moveTo(-8, -11);
      ctx.lineTo(12, 0);
      ctx.lineTo(-8, 11);
      ctx.closePath();
      ctx.fill();
    } else if (platform === 'x') {
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 28px system-ui, -apple-system, sans-serif';
      ctx.fillText('𝕏', 0, 1);
    } else if (platform === 'tiktok') {
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('TT', 0, 1);
    } else {
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.lineTo(13, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Bold crisp titles that stay readable even at biome postcard distances!
  const textX = 114;
  const maxTextW = W - textX - 28;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc';

  const singleFont = label.length <= 16 ? 44 : 38;
  ctx.font = `800 ${singleFont}px system-ui, -apple-system, sans-serif`;
  const fitsOneLine = ctx.measureText(label).width <= maxTextW;

  if (fitsOneLine) {
    ctx.fillText(label, textX, sublabel ? 68 : H / 2);
    if (sublabel) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.94)';
      let subFont = 24;
      ctx.font = `600 ${subFont}px system-ui, -apple-system, sans-serif`;
      while (ctx.measureText(sublabel).width > maxTextW && subFont > 15) {
        subFont -= 1;
        ctx.font = `600 ${subFont}px system-ui, -apple-system, sans-serif`;
      }
      let safeSub = sublabel;
      while (ctx.measureText(safeSub).width > maxTextW && safeSub.length > 6) {
        safeSub = safeSub.slice(0, -2) + '…';
      }
      ctx.fillText(safeSub, textX, 114);
    }
  } else {
    ctx.font = '800 32px system-ui, -apple-system, sans-serif';
    const lines = wrapBadgeLines(ctx, label, maxTextW, 2);
    if (lines.length === 1) {
      ctx.fillText(lines[0], textX, sublabel ? 68 : H / 2);
      if (sublabel) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
        ctx.font = '600 24px system-ui, -apple-system, sans-serif';
        ctx.fillText(sublabel, textX, 114, maxTextW);
      }
    } else {
      ctx.fillText(lines[0], textX, sublabel ? 52 : 70);
      ctx.fillText(lines[1], textX, sublabel ? 88 : 108);
      if (sublabel) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
        ctx.font = '600 22px system-ui, -apple-system, sans-serif';
        ctx.fillText(sublabel, textX, 128, maxTextW);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
