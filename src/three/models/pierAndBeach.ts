import {mergeGeometries as mergeFixed} from 'three/addons/utils/BufferGeometryUtils.js'
import * as THREE from 'three';
import { seabedHeight, waveHeightAt, type WeatherWaveParams } from '../noise';
import type { ColliderRegistry } from '../colliders';
import type { ProceduralTexturePack } from '../textures';

export interface PierController {
  root: THREE.Group;
  deckY: number;
  boatX: number;
  boatZ: number;
  setSignName: (name: string, role?: string) => void;
  update: (time: number, weather?: WeatherWaveParams, nightAmt?: number, windX?: number, windZ?: number) => void;
  dispose: () => void;
}

function drawHarborSignCanvas(name: string, subtitle: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0f2c4c');
  grad.addColorStop(1, '#081a30');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(12, 12, 744, 232, 26);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#fb923c';
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fde68a';
  ctx.beginPath();
  ctx.roundRect(26, 26, 716, 204, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cleanName = (name || 'M. ILMI ALFARIDZI').trim().toUpperCase();
  let fs = 58;
  ctx.font = `800 ${fs}px "Space Grotesk", system-ui, sans-serif`;
  while (ctx.measureText(cleanName).width > 640 && fs > 30) {
    fs -= 2;
    ctx.font = `800 ${fs}px "Space Grotesk", system-ui, sans-serif`;
  }
  ctx.fillStyle = 'rgba(0,10,20,0.65)';
  ctx.fillText(cleanName, 384, 108, 650);
  ctx.fillStyle = '#fff7ed';
  ctx.fillText(cleanName, 384, 102, 650);

  const cleanSub = (subtitle || 'PORTFOLIO LAUTAN 3D').trim().toUpperCase().slice(0, 46);
  ctx.font = '700 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(cleanSub, 384, 170, 636);
  return canvas;
}

/**
 * Simple stylized 3D extruded block-letter generator on the coastal sand beach (Bruno Simon homage!).
 */
function buildSandNameLetters(text: string, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const glyphs: Record<string, [number, number, number, number][]> = {
    I: [[0, 0, 0.34, 1.8]],
    L: [
      [-0.36, 0, 0.32, 1.8],
      [0.06, -0.74, 1.15, 0.32],
    ],
    M: [
      [-0.62, 0, 0.3, 1.8],
      [0.62, 0, 0.3, 1.8],
      [-0.25, 0.25, 0.32, 0.9],
      [0.25, 0.25, 0.32, 0.9],
      [0, -0.05, 0.32, 0.5],
    ],
    A: [
      [-0.4, 0, 0.3, 1.8],
      [0.4, 0, 0.3, 1.8],
      [0, 0.72, 0.85, 0.32],
      [0, 0.0, 0.8, 0.3],
    ],
  };

  let cursor = 0;
  for (const ch of text.toUpperCase()) {
    const boxes = glyphs[ch];
    if (!boxes) {
      cursor += 0.9;
      continue;
    }
    const letterG = new THREE.Group();
    letterG.position.x = cursor;
    for (const [bx, by, bw, bh] of boxes) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.48), mat);
      m.position.set(bx, by + 0.9, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      letterG.add(m);
    }
    g.add(letterG);
    cursor += ch === 'I' ? 0.95 : ch === 'M' ? 1.95 : 1.55;
  }
  // Center horizontally
  g.children.forEach((c) => {
    c.position.x -= (cursor - 1.1) * 0.5;
  });
  return g;
}

export function createHarborPierAndBeach(
  textures: ProceduralTexturePack,
  colliders: ColliderRegistry,
  initialName = 'M. Ilmi Alfaridzi',
  initialRole = 'Informatics Student • Developer'
): PierController {
  const root = new THREE.Group();
  root.name = 'PierAndBeachDiorama';
  const extraMats: THREE.Material[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    extraMats.push(m);
    return m;
  };

  const deckY = 2.65;
  const pierMinX = -2.2;
  const pierMaxX = 24.5; // extends right onto the sloped sandy beach shore!
  const pierLength = pierMaxX - pierMinX;
  const pierCenterX = (pierMinX + pierMaxX) / 2;
  const pierWidth = 4.5;

  const plankMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.86, metalness: 0.03 }));
  const pilingMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.woodPiling, roughness: 0.92 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4c321e', roughness: 0.9 }));
  const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c4a472', roughness: 0.95 }));
  const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55, metalness: 0.65 }));
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fbbf24', emissiveIntensity: 2.35, roughness: 0.16 })
  );
  const warmHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: '#fbbf24',
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const shutterMat = trackMat(new THREE.MeshStandardMaterial({ color: '#0e7490', roughness: 0.78 }));
  const brickMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.9 }));
  const crateMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.86, color: '#d4a373' }));
  const letterMat = trackMat(new THREE.MeshStandardMaterial({ color: '#a5b4fc', roughness: 0.64, metalness: 0.05 }));

  // Wooden bridge deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(pierLength, 0.28, pierWidth), plankMat);
  deck.position.set(pierCenterX, deckY - 0.14, 0);
  deck.receiveShadow = true;
  deck.castShadow = true;
  root.add(deck);

  // Register pier underside beam collider (prevents swimming sideways through planks) + strandable top deck!
  colliders.addOBB('pier-deck-underside', pierCenterX, deckY - 0.46, 0, pierLength * 0.5, 0.18, pierWidth * 0.48, 0, 'pier');
  colliders.addSurface({
    id: 'pier-deck',
    kind: 'pier',
    x: pierCenterX,
    z: 0,
    halfW: pierLength * 0.5,
    halfD: pierWidth * 0.5,
    rotY: 0,
    getSurfaceY: () => deckY,
  });

  // Raised plank strips on western edge
  const edgePlankGeo = new THREE.BoxGeometry(0.46, 0.05, pierWidth + 0.08);
  for (let i = 0; i < 12; i++) {
    const ep = new THREE.Mesh(edgePlankGeo, plankMat);
    ep.position.set(pierMinX + 0.26 + i * 0.5, deckY - 0.015, ((i % 3) - 1) * 0.04);
    ep.receiveShadow = true;
    ep.castShadow = true;
    root.add(ep);
  }

  // Stringer beams
  const beamGeo = new THREE.BoxGeometry(pierLength + 0.2, 0.34, 0.28);
  for (const bz of [-1.85, 0, 1.85]) {
    const beam = new THREE.Mesh(beamGeo, darkWoodMat);
    beam.position.set(pierCenterX, deckY - 0.42, bz);
    beam.castShadow = true;
    root.add(beam);
  }

  // Pilings anchored to seabed + SOLID cylinder colliders!
  const bollardPositionsX = [-1.6, 2.8, 7.2, 11.6, 16.0, 20.4];
  for (const px of bollardPositionsX) {
    for (const pz of [-2.05, 2.05]) {
      const floorY = seabedHeight(px, pz) - 1.4;
      const topY = px === -1.6 ? deckY + 0.52 : deckY + 1.15;
      const h = topY - floorY;
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, h, 10), pilingMat);
      piling.position.set(px, floorY + h / 2, pz);
      piling.castShadow = true;
      piling.receiveShadow = true;
      root.add(piling);

      colliders.addCylinder(`piling-${px}-${pz}`, px, pz, floorY, topY, 0.32, 'pier-piling');

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.09, 10), ironMat);
      cap.position.set(px, topY - 0.14, pz);
      root.add(cap);

      if (px === 2.8 || px === 7.2 || px === 16.0) {
        for (let r = 0; r < 3; r++) {
          const coil = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.036, 7, 16), ropeMat);
          coil.rotation.x = Math.PI / 2;
          coil.position.set(px, deckY + 0.24 + r * 0.068, pz);
          root.add(coil);
        }
      }
    }
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 4.1), darkWoodMat);
    brace.position.set(px, deckY - 1.85, 0);
    root.add(brace);
  }

  // Drooping hemp ropes (western launch edge left open!)
  for (const pz of [-2.05, 2.05]) {
    for (let i = 0; i < bollardPositionsX.length - 1; i++) {
      const x1 = bollardPositionsX[i];
      const x2 = bollardPositionsX[i + 1];
      const y1 = x1 === -1.6 ? deckY + 0.4 : deckY + 0.96;
      const y2 = deckY + 0.96;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x1, y1, pz),
        new THREE.Vector3((x1 + x2) / 2, Math.min(y1, y2) - 0.34, pz),
        new THREE.Vector3(x2, y2, pz),
      ]);
      root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.045, 6, false), ropeMat));
    }
  }

  // Warm harbor lanterns strictly ON the wooden bridge (ZERO lamps in open water!)
  const lanternLights: THREE.PointLight[] = [];
  const lanternHalos: THREE.Sprite[] = [];
  for (const [lx, lz] of [
    [2.8, -2.05],
    [11.6, 2.05],
    [20.4, -2.05],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 2.55, 8), darkWoodMat);
    post.position.set(lx, deckY + 2.15, lz);
    post.castShadow = true;
    root.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.72), darkWoodMat);
    arm.position.set(lx, deckY + 3.32, lz * 0.85);
    root.add(arm);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.115, 0.32, 6), lanternGlowMat);
    lantern.position.set(lx, deckY + 2.92, lz * 0.72);
    root.add(lantern);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 6), ironMat);
    cap.position.set(lx, deckY + 3.12, lz * 0.72);
    root.add(cap);
    const halo = new THREE.Sprite(trackMat(warmHaloMat.clone()));
    halo.position.set(lx, deckY + 2.92, lz * 0.72);
    halo.scale.set(1.5, 1.5, 1);
    root.add(halo);
    lanternHalos.push(halo);
    const pt = new THREE.PointLight('#fbbf24', 16, 22, 1.45);
    pt.position.set(lx, deckY + 2.75, lz * 0.72);
    root.add(pt);
    lanternLights.push(pt);
  }

  // Crates & barrels on bridge
  const addCrate = (cx: number, cy: number, cz: number, w: number, h: number, rot: number) => {
    const g = new THREE.Group();
    g.position.set(cx, cy + h / 2, cz);
    g.rotation.y = rot;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), crateMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    root.add(g);
  };
  addCrate(8.4, deckY, 1.38, 0.88, 0.74, 0.24);
  addCrate(9.25, deckY, 1.52, 0.66, 0.58, -0.35);
  addCrate(8.48, deckY + 0.74, 1.35, 0.54, 0.48, -0.18);
  addCrate(17.5, deckY, 1.45, 0.78, 0.66, 0.42);
  // Extra crates seated strictly level on a deeply grounded timber foundation beside the cottage!
  const palletX = 31.1, palletZ = 6.2;
  const palletTopY = Math.max(seabedHeight(palletX, palletZ), seabedHeight(palletX - 1.1, palletZ - 0.8), seabedHeight(palletX + 1.1, palletZ + 0.8)) - 0.08;
  const pallet = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.55, 1.65), darkWoodMat);
  pallet.position.set(palletX, palletTopY - 0.775, palletZ);
  pallet.rotation.y = -0.35;
  pallet.receiveShadow = true;
  pallet.castShadow = true;
  root.add(pallet);
  addCrate(palletX - 0.38, palletTopY, palletZ - 0.06, 0.9, 0.82, -0.3);
  addCrate(palletX + 0.52, palletTopY, palletZ + 0.14, 0.68, 0.64, -0.42);

  // Wooden harbor sign board
  let signTex = new THREE.CanvasTexture(drawHarborSignCanvas(initialName, initialRole));
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signMat = trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.48 }));
  const signGroup = new THREE.Group();
  signGroup.position.set(13.8, deckY, -2.55);
  signGroup.rotation.y = -0.82;
  for (const sx of [-2.05, 2.05]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.15, 8), darkWoodMat);
    post.position.set(sx, 0.85, -0.06);
    post.castShadow = true;
    signGroup.add(post);
  }
  const boardBack = new THREE.Mesh(new THREE.BoxGeometry(5.15, 1.72, 0.18), darkWoodMat);
  boardBack.position.set(0, 2.65, -0.06);
  boardBack.castShadow = true;
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(4.92, 1.58), signMat);
  boardFace.position.set(0, 2.65, 0.045);
  const boardFaceBack = new THREE.Mesh(new THREE.PlaneGeometry(4.92, 1.58), signMat);
  boardFaceBack.position.set(0, 2.65, -0.165);
  boardFaceBack.rotation.y = Math.PI;
  signGroup.add(boardBack, boardFace, boardFaceBack);
  root.add(signGroup);

  // Stylized 3D extruded name letters resting firmly on dry sunny beach sand!
  const beachLetters = buildSandNameLetters('ILMI', letterMat);
  const lx = 34.8, lz = -1.6;
  const ly = Math.min(seabedHeight(lx - 1.5, lz), seabedHeight(lx, lz), seabedHeight(lx + 1.5, lz));
  beachLetters.position.set(lx, ly - 0.12, lz);
  beachLetters.rotation.y = -0.78;
  root.add(beachLetters);

  // Beach cottage dockhouse sitting solidly on the sandy dune at (33.5, 4.5)
  const shackY = Math.max(1.8, seabedHeight(33.5, 4.5) - 0.35);
  const shack = new THREE.Group();
  shack.position.set(33.5, shackY, 4.5);
  shack.rotation.y = -0.35;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 3.6), trackMat(new THREE.MeshStandardMaterial({ color: '#eadcc3', roughness: 0.88 })));
  walls.position.y = 1.4;
  walls.castShadow = true;
  walls.receiveShadow = true;
  shack.add(walls);
  // Corner timber posts & front door trim for tactile Bruno Simon detail!
  for (const cx of [-2.05, 2.05]) {
    for (const cz of [-1.75, 1.75]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.85, 0.24), darkWoodMat);
      post.position.set(cx, 1.42, cz);
      shack.add(post);
    }
  }
  const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.14), darkWoodMat);
  frontDoor.position.set(-0.9, 0.92, 1.8);
  shack.add(frontDoor);
  const winGlassFront = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.72), lanternGlowMat);
  winGlassFront.position.set(0.85, 1.55, 1.82);
  shack.add(winGlassFront);
  const winFrameF = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.9, 0.08), darkWoodMat);
  winFrameF.position.set(0.85, 1.55, 1.78);
  shack.add(winFrameF);
  for (const sx of [0.22, 1.48]) {
    const shF = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.9, 0.08), shutterMat);
    shF.position.set(sx, 1.55, 1.82);
    shack.add(shF);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.7, 1.8, 4), trackMat(new THREE.MeshStandardMaterial({ map: textures.shingleRoof, roughness: 0.72 })));
  roof.position.y = 3.6;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.24, 1, 1.08);
  roof.castShadow = true;
  shack.add(roof);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.45, 0.62), brickMat);
  chimney.position.set(0.9, 3.65, -0.75);
  shack.add(chimney);
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.76), lanternGlowMat);
  winGlass.position.set(-2.12, 1.55, 0.5);
  winGlass.rotation.y = -Math.PI / 2;
  shack.add(winGlass);
  const sh1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 0.08), shutterMat);
  sh1.position.set(-2.12, 1.55, -0.15);
  sh1.rotation.y = -Math.PI / 2;
  shack.add(sh1);
  root.add(shack);
  colliders.addOBB('dockhouse', 33.5, shackY + 1.4, 4.5, 2.2, 1.6, 1.9, -0.35, 'cottage');

  // Striped Lighthouse on the high grassy crest (42, 6)
  const lhY = Math.max(2.6, seabedHeight(42, 6) - 0.6);
  const lighthouse = new THREE.Group();
  lighthouse.position.set(42, lhY, 6);
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.45, 4.2, 12), trackMat(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.92 })));
  lhBase.position.y = -0.8;
  const lhTower = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.62, 8.2, 16), trackMat(new THREE.MeshStandardMaterial({ map: textures.lighthouse, roughness: 0.58 })));
  lhTower.position.y = 4.6;
  lhTower.castShadow = true;
  const lhDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.28, 0.34, 16), ironMat);
  lhDeck.position.y = 8.7;
  const lhGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 1.16, 14), lanternGlowMat);
  lhGlass.position.y = 9.4;
  const lhRoof = new THREE.Mesh(new THREE.ConeGeometry(1.22, 1.28, 14), trackMat(new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.48 })));
  lhRoof.position.y = 10.55;
  const lhHalo = new THREE.Sprite(trackMat(warmHaloMat.clone()));
  lhHalo.position.y = 9.4;
  lhHalo.scale.set(3.2, 3.2, 1);
  lanternHalos.push(lhHalo);
  lighthouse.add(lhBase, lhTower, lhDeck, lhGlass, lhRoof, lhHalo);

  const beamPivot = new THREE.Group();
  beamPivot.position.y = 9.4;
  const lhBeamGeo = new THREE.ConeGeometry(3.2, 34, 18, 1, true);
  lhBeamGeo.rotateZ(Math.PI / 2);
  lhBeamGeo.translate(17, 0, 0);
  const beamMat = trackMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vUv; void main() { float fade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.88, vUv.y); gl_FragColor = vec4(1.0, 0.92, 0.65, fade * 0.16); }`,
    })
  );
  beamPivot.add(new THREE.Mesh(lhBeamGeo, beamMat));
  lighthouse.add(beamPivot);
  root.add(lighthouse);
  colliders.addCylinder('lighthouse', 42, 6, lhY - 2, lhY + 10, 2.5, 'lighthouse');

  // Beach Umbrella & driftwood log on sandy shore
  const umbX = 27.2, umbZ = 14.2;
  const umbY = seabedHeight(umbX, umbZ);
  const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), darkWoodMat);
  umbPole.position.set(umbX, umbY + 1.3, umbZ);
  umbPole.rotation.z = 0.12;
  const umbTop = new THREE.Mesh(new THREE.ConeGeometry(2.05, 0.85, 8), trackMat(new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.72, flatShading: true })));
  umbTop.position.set(umbX - 0.14, umbY + 2.65, umbZ);
  umbTop.rotation.z = 0.12;
  umbTop.castShadow = true;
  root.add(umbPole, umbTop);

  const dwX = 26.2, dwZ = 18.8;
  const dwA = seabedHeight(dwX - 1.4, dwZ + 1.2);
  const dwB = seabedHeight(dwX + 1.4, dwZ - 1.2);
  const driftwood = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 4.4, 8), darkWoodMat);
  driftwood.position.set(dwX, (dwA + dwB) * 0.5 + 0.04, dwZ);
  driftwood.rotation.set(0, 0.72, Math.PI / 2 - Math.atan2(dwB - dwA, 3.6) * 0.75);
  driftwood.castShadow = true;
  root.add(driftwood);

  // Stylized Coconut Palms along the dry beach & grassy ridge
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#78502e', roughness: 0.92 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.72, side: THREE.DoubleSide, flatShading: true }));
  const frondGeo = new THREE.PlaneGeometry(0.82, 3.6, 2, 6);
  frondGeo.rotateX(-Math.PI / 2);
  {
    const fp = frondGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fp.count; i++) {
      const rawZ = fp.getZ(i) + 1.8;
      const t = Math.max(0, Math.min(1, rawZ / 3.6));
      fp.setX(i, fp.getX(i) * Math.sin(Math.pow(t, 0.72) * Math.PI) * 1.15);
      fp.setY(i, Math.sin(t * Math.PI * 0.76) * 0.68 - t * t * 1.55);
      fp.setZ(i, rawZ);
    }
    frondGeo.computeVertexNormals();
  }
  const palmSpots: [number, number, number][] = [
    [35.2, -4.5, 1.08],
    [45.8, 12.2, 1.15],
    [38.5, 22.8, 0.92],
    [30.2, 18.2, 0.88],
    [48.0, 2.5, 1.02],
  ];
  for (const [tx, tz, sc] of palmSpots) {
    const ty = Math.max(0.6, seabedHeight(tx, tz) - 0.35);
    const palm = new THREE.Group();
    palm.position.set(tx, ty, tz);
    palm.scale.setScalar(sc);
    const lean = (tx > 38 ? -1 : 1) * 0.16;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 5.2, 7), trunkMat);
    trunk.position.y = 2.6;
    trunk.rotation.z = lean;
    trunk.castShadow = true;
    palm.add(trunk);
    const crown = new THREE.Group();
    crown.position.set(-Math.sin(lean) * 2.6, 5.05, 0);
    for (let f = 0; f < 8; f++) {
      const fr = new THREE.Mesh(frondGeo, leafMat);
      fr.rotation.y = (f / 8) * Math.PI * 2 + tx * 0.1;
      crown.add(fr);
    }
    palm.add(crown);
    root.add(palm);
    colliders.addCylinder(`palm-${tx}-${tz}`, tx, tz, ty, ty + 4.5, 0.38, 'palm');
  }

  // Lush clustered coastal grass clumps strictly on grassy upper crests (never sparse floating sand cones!)
  const clumpGeo = new THREE.ConeGeometry(0.14, 0.68, 4);
  clumpGeo.translate(0, 0.32, 0);
  const tuftMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3f7d20', roughness: 0.9, flatShading: true }));
  const tufts = new THREE.InstancedMesh(clumpGeo, tuftMat, 220);
  const dummy = new THREE.Object3D();
  let tIdx = 0;
  const clumpCenters: [number, number][] = [
    [36.5, -1.5], [38.5, 10.5], [44.5, 11.5], [39.5, 18.0], [45.0, 2.5], [34.5, 11.0],
  ];
  for (const [cx, cz] of clumpCenters) {
    for (let k = 0; k < 28 && tIdx < 220; k++) {
      const ang = (k / 28) * Math.PI * 2 + cx * 0.3;
      const rad = 0.3 + ((k * 37) % 100) / 38;
      const tx = cx + Math.cos(ang) * rad;
      const tz = cz + Math.sin(ang) * rad;
      const ty = seabedHeight(tx, tz);
      if (ty < 3.4 || Math.hypot(tx - 33.5, tz - 4.5) < 3.4 || Math.hypot(tx - 42, tz - 6) < 2.8) continue;
      dummy.position.set(tx, ty - 0.14, tz);
      dummy.rotation.set(Math.sin(ang) * 0.28, ang, Math.cos(ang) * 0.28);
      dummy.scale.setScalar(0.85 + (k % 4) * 0.16);
      dummy.updateMatrix();
      tufts.setMatrixAt(tIdx++, dummy.matrix);
    }
  }
  tufts.count = tIdx;
  tufts.instanceMatrix.needsUpdate = true;
  root.add(tufts);

  // Tactile beach shells & smooth warm pebbles scattered naturally along dry sand
  const pebbleGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const pebbleMat = trackMat(new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.9, flatShading: true }));
  const pebbles = new THREE.InstancedMesh(pebbleGeo, pebbleMat, 36);
  const pDummy = new THREE.Object3D();
  let pCount = 0;
  for (let i = 0; i < 42 && pCount < 36; i++) {
    const px = 22 + ((i * 37) % 24);
    const pz = -10 + ((i * 53) % 34);
    const py = seabedHeight(px, pz);
    if (py < 0.25 || py > 4.2) continue;
    pDummy.position.set(px, py - 0.04, pz);
    pDummy.scale.set(0.8 + (i % 3) * 0.45, 0.45, 0.7 + (i % 4) * 0.3);
    pDummy.rotation.set(0, i * 1.1, 0);
    pDummy.updateMatrix();
    pebbles.setMatrixAt(pCount++, pDummy.matrix);
  }
  pebbles.count = pCount;
  pebbles.instanceMatrix.needsUpdate = true;
  root.add(pebbles);

  // Coastal boulders + SOLID colliders
  const boulderMat = trackMat(new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.92, flatShading: true }));
  const beachRocks: [number, number, number][] = [
    [26.5, -10.5, 1.5],
    [47.5, -2.8, 1.9],
    [44.2, 24.5, 1.6],
    [21.8, 14.5, 1.1],
    [32.0, -14.2, 1.4],
  ];
  for (const [rx, rz, rs] of beachRocks) {
    const ry = seabedHeight(rx, rz);
    const rMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), boulderMat);
    rMesh.position.set(rx, ry + rs * 0.28, rz);
    rMesh.scale.set(1.25, 0.72, 1.05);
    rMesh.castShadow = true;
    root.add(rMesh);
    colliders.addSphere(`beach-rock-${rx}`, rx, ry + rs * 0.28, rz, rs * 0.95, 'rock');
  }

  // Moored Floating Wooden Sailboat framed cleanly in open water left of the pier in intro!
  const boatX = 4.6;
  const boatZ = -21.8;
  const boatRotY = -0.34;
  const boat = new THREE.Group();
  boat.position.set(boatX, 0.04, boatZ);
  boat.rotation.y = boatRotY;

  const hullMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.woodPlank, color: '#f5a962', roughness: 0.62 }));
  const hullTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.48 }));
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2.75, 0.0);
  hullShape.quadraticCurveTo(-1.8, 0.92, 0.0, 1.04);
  hullShape.quadraticCurveTo(1.65, 1.02, 2.35, 0.74);
  hullShape.lineTo(2.35, -0.74);
  hullShape.quadraticCurveTo(1.65, -1.02, 0.0, -1.04);
  hullShape.quadraticCurveTo(-1.8, -0.92, -2.75, 0.0);
  // Deep realistic draft so hull sits properly IN the water when viewed from underwater too!
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 1.38, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.08, bevelSegments: 2, curveSegments: 14 });
  hullGeo.rotateX(Math.PI / 2);
  {
    const hp = hullGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < hp.count; i++) {
      const y = hp.getY(i), x = hp.getX(i), z = hp.getZ(i);
      const tBot = THREE.MathUtils.clamp(-y / 1.54, 0, 1);
      hp.setZ(i, z * (1.0 - tBot * 0.62));
      hp.setY(i, y + 0.72 + Math.pow(Math.max(0, Math.abs(x) - 0.5) / 2.25, 1.8) * 0.18);
    }
    hullGeo.computeVertexNormals();
  }
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.castShadow = true;
  boat.add(hull);
  // Weighted dark timber keel beneath the waterline so underside silhouette reads unmistakably as a boat
  const keel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.44, 0.24), darkWoodMat);
  keel.position.set(-0.05, -0.82, 0);
  boat.add(keel);
  const deckBoatGeo = new THREE.ShapeGeometry(hullShape, 12);
  deckBoatGeo.rotateX(-Math.PI / 2);
  const deckBoat = new THREE.Mesh(deckBoatGeo, plankMat);
  deckBoat.scale.set(0.92, 1, 0.9);
  deckBoat.position.y = 0.84;
  boat.add(deckBoat);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.46, 1.02), trackMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 })));
  cabin.position.set(0.55, 1.04, 0);
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 1.12), hullTrimMat);
  cabinRoof.position.set(0.55, 1.32, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 4.9, 8), darkWoodMat);
  mast.position.set(0.05, 3.1, 0);
  const sailShape = new THREE.Shape();
  sailShape.moveTo(2.08, 0);
  sailShape.quadraticCurveTo(1.45, 1.55, 0.05, 3.6);
  sailShape.lineTo(0.05, 0);
  const sail = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sailShape, { depth: 0.03, bevelEnabled: false }),
    trackMat(new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.82, side: THREE.DoubleSide }))
  );
  sail.position.set(0.14, 1.65, 0);
  sail.rotation.y = 0.25;
  boat.add(cabin, cabinRoof, mast, sail);
  root.add(boat);

  // Lower hull solid collider (synced dynamically to live wave height!) + upper deck strandable surface!
  let latestWaveParams: WeatherWaveParams | undefined;
  colliders.addOBB('moored-boat-hull', boatX, -0.45, boatZ, 2.35, 0.72, 0.95, boatRotY, 'boat');
  const boatHullCollider = colliders.colliders[colliders.colliders.length - 1];
  colliders.addSurface({
    id: 'moored-boat-deck',
    kind: 'boat',
    x: boatX,
    z: boatZ,
    halfW: 2.1,
    halfD: 0.88,
    rotY: boatRotY,
    getSurfaceY: (time) => waveHeightAt(boatX, boatZ, time, latestWaveParams) + 0.92,
  });

  root.updateMatrixWorld(true)
  const fixed=new Map<THREE.Material,THREE.Mesh[]>()
  root.traverse(m=>{
    if(!(m instanceof THREE.Mesh)||m instanceof THREE.InstancedMesh||m.material.transparent||Array.isArray(m.material))return
    for(let p:THREE.Object3D|null=m;p;p=p.parent)if(p===boat||p===beamPivot)return
    if(!fixed.has(m.material))fixed.set(m.material,[])
    fixed.get(m.material)!.push(m)
  })
  for(const [mat,list] of fixed){
    if(list.length<2)continue
    const parts=list.map(m=>{
      const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
      g.applyMatrix4(m.matrixWorld);m.removeFromParent()
      return g
    })
    const batch=new THREE.Mesh(mergeFixed(parts),mat)
    batch.castShadow=batch.receiveShadow=true;root.add(batch)
    parts.forEach(g=>g.dispose())
  }
  return {
    root,
    deckY,
    boatX,
    boatZ,
    setSignName(name: string, role?: string) {
      const nextTex = new THREE.CanvasTexture(drawHarborSignCanvas(name, role || initialRole));
      nextTex.colorSpace = THREE.SRGBColorSpace;
      signMat.map = nextTex;
      signMat.needsUpdate = true;
      signTex.dispose();
      signTex = nextTex;
    },
    update(time: number, weather?: WeatherWaveParams, nightAmt = 0, _windX = 0.8, _windZ = 0.55) {
      latestWaveParams = weather;
      beamPivot.rotation.y = time * 0.42;
      const wY = waveHeightAt(boatX, boatZ, time, weather);
      const wAhead = waveHeightAt(boatX + 1.8, boatZ, time, weather);
      const wSide = waveHeightAt(boatX, boatZ + 1.0, time, weather);
      boat.position.y = wY + 0.04;
      if (boatHullCollider && boatHullCollider.kind === 'obb') {
        boatHullCollider.y = wY - 0.45;
      }
      // Realistic boat pitch & roll locked tightly to local wave slope!
      const slopeX = (wAhead - wY) / 1.8;
      const slopeZ = (wSide - wY) / 1.0;
      boat.rotation.x = THREE.MathUtils.clamp(slopeZ * 0.36 + Math.sin(time * 1.15) * 0.025, -0.32, 0.32);
      boat.rotation.z = THREE.MathUtils.clamp(-slopeX * 0.32 + Math.cos(time * 0.92) * 0.03, -0.32, 0.32);
      const glowBoost = 1.0 + nightAmt * 1.45;
      for (let i = 0; i < lanternLights.length; i++) {
        lanternLights[i].intensity = (4 + Math.sin(time * 3.1 + i * 1.7) * 2.4) * glowBoost;
      }
      for (let i = 0; i < lanternHalos.length; i++) {
        const base = i === lanternHalos.length - 1 ? 3.2 : 1.5;
        const s = base * (0.94 + Math.sin(time * 2.8 + i) * 0.08) * (1.0 + nightAmt * 0.48);
        lanternHalos[i].scale.set(s, s, 1);
      }
    },
    dispose() {
      const geos = new Set<THREE.BufferGeometry>();
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) geos.add(obj.geometry);
      });
      geos.forEach((g) => g.dispose());
      extraMats.forEach((m) => m.dispose());
      signTex.dispose();
    },
  };
}
