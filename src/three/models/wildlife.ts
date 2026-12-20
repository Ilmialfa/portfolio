import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PublicationItem } from '../../lib/types';
import { CAVE_CENTER, CAVE_FLOOR_Y, isInsideCave, mulberry32, seabedHeight } from '../noise';

export interface MessengerCreature {
  id: string;
  group: THREE.Group;
  position: THREE.Vector3;
  publication: PublicationItem;
  kind: 'manta' | 'lanternfish';
  phase: number;
  cx: number;
  cz: number;
  cy: number;
  rx: number;
  rz: number;
  speed: number;
}

export interface WildlifeUpdateResult {
  stungByJelly: THREE.Vector3 | null;
  chasedByPredator: boolean;
  predatorPush: THREE.Vector3 | null;
  preyEaten: number;
}

export interface WildlifeController {
  root: THREE.Group;
  messengers: MessengerCreature[];
  getJellyInfos: () => { x: number; y: number; z: number; radius: number }[];
  getPredatorInfos: () => { x: number; y: number; z: number; chasing: boolean }[];
  update: (time: number, dt: number, playerPos: THREE.Vector3, predatorImmune: boolean, nightAmt?: number, stormAmt?: number) => WildlifeUpdateResult;
  dispose: () => void;
}

function prep(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

function createTropicalFishGeo(): THREE.BufferGeometry {
  const body = new THREE.SphereGeometry(0.18, 9, 7);
  body.scale(0.56, 0.92, 1.95);
  const tail = new THREE.ConeGeometry(0.18, 0.36, 4);
  tail.rotateX(Math.PI / 2);
  tail.scale(0.28, 1.0, 1.0);
  tail.translate(0, 0, -0.36);
  const merged = mergeGeometries([prep(body), prep(tail)], false)!;
  body.dispose();
  tail.dispose();
  merged.computeVertexNormals();
  return merged;
}

export function createMarineWildlife(publications: PublicationItem[]): WildlifeController {
  const root = new THREE.Group();
  root.name = 'MarineWildlife';
  const rand = mulberry32(4207);

  // ── 1. Edible Baitfish Schools (+5 XP when eaten!) ──
  const schoolConfigs = [
    { cx: -16, cz: -24, cy: -7.5, r: 9, count: 40, color: '#facc15', speed: 0.45 },
    { cx: -48, cz: -34, cy: -10.5, r: 15, count: 44, color: '#2dd4bf', speed: 0.38 },
    { cx: 52, cz: -36, cy: -10.8, r: 14, count: 40, color: '#fb7185', speed: 0.4 },
    { cx: -60, cz: 26, cy: -11.5, r: 16, count: 44, color: '#4ade80', speed: 0.34 },
    { cx: 60, cz: 32, cy: -13.0, r: 14, count: 38, color: '#c084fc', speed: 0.35 },
    { cx: -6, cz: 58, cy: -5.5, r: 15, count: 40, color: '#e2e8f0', speed: 0.48 },
    { cx: 0, cz: -98, cy: -28.0, r: 18, count: 44, color: '#22d3ee', speed: 0.38 },
    { cx: CAVE_CENTER.x, cz: CAVE_CENTER.z, cy: CAVE_FLOOR_Y + 7, r: 12, count: 28, color: '#f472b6', speed: 0.4 },
  ];
  const fishGeo = createTropicalFishGeo();
  const dummy = new THREE.Object3D();
  const schools: {
    mesh: THREE.InstancedMesh;
    mat: THREE.MeshStandardMaterial;
    cfg: (typeof schoolConfigs)[0];
    boids: { angle: number; ro: number; yo: number; phase: number; respawnAt: number; flee: THREE.Vector3; pos: THREE.Vector3 }[];
  }[] = [];

  for (const cfg of schoolConfigs) {
    const mat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      emissive: cfg.color,
      emissiveIntensity: cfg.cy < -20 ? 0.8 : 0.25,
      roughness: 0.35,
    });
    const mesh = new THREE.InstancedMesh(fishGeo, mat, cfg.count);
    mesh.frustumCulled = false;
    const boids = [];
    for (let i = 0; i < cfg.count; i++) {
      boids.push({
        angle: rand() * Math.PI * 2,
        ro: (rand() - 0.5) * 6,
        yo: (rand() - 0.5) * 4,
        phase: rand() * Math.PI * 2,
        respawnAt: 0,
        flee: new THREE.Vector3(),
        pos: new THREE.Vector3(),
      });
    }
    root.add(mesh);
    schools.push({ mesh, mat, cfg, boids });
  }

  // ── 2. Living Messenger Manta Rays & Abyssal Lanternfish carrying Publications! ──
  const mantaMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', emissive: '#0284c7', emissiveIntensity: 0.35, roughness: 0.4, side: THREE.DoubleSide });
  const scrollMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0.95, roughness: 0.3 });
  const lanternBodyMat = new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#0e7490', emissiveIntensity: 0.55, roughness: 0.42 });
  const lanternLureMat = new THREE.MeshStandardMaterial({ color: '#67e8f9', emissive: '#22d3ee', emissiveIntensity: 2.2 });

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -1.4);
  wingShape.quadraticCurveTo(1.85, -0.5, 3.0, 0.25);
  wingShape.quadraticCurveTo(1.65, 0.85, 0, 1.38);
  const mantaWingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.08, bevelEnabled: false });
  mantaWingGeo.rotateX(Math.PI / 2);

  const messengers: MessengerCreature[] = [];
  const messengerParts: { lw?: THREE.Object3D; rw?: THREE.Object3D; m: MessengerCreature }[] = [];

  publications.forEach((pub, idx) => {
    const isLantern = pub.kind === 'Artikel Ilmiah' || idx >= 4;
    const g = new THREE.Group();
    const angOffset = idx * 0.92;
    if (!isLantern) {
      const lw = new THREE.Mesh(mantaWingGeo, mantaMat);
      lw.scale.x = -1;
      const rw = new THREE.Mesh(mantaWingGeo, mantaMat);
      const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.35, 8), scrollMat);
      scroll.rotation.z = Math.PI / 2;
      scroll.position.set(0, 0.36, 0.1);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.11, 2.1, 6), mantaMat);
      tail.rotation.x = Math.PI / 2;
      tail.position.z = -1.95;
      g.add(lw, rw, scroll, tail);
      g.scale.setScalar(1.05);
      const mc: MessengerCreature = {
        id: `pub-${pub.id}`,
        group: g,
        position: new THREE.Vector3(),
        publication: pub,
        kind: 'manta',
        phase: angOffset,
        cx: idx % 2 === 0 ? -4 : 18,
        cz: -52 - idx * 4,
        cy: -9.5 - (idx % 3) * 2.2,
        rx: 26 + idx * 3,
        rz: 16 + idx * 2,
        speed: 0.12 + (idx % 3) * 0.02,
      };
      messengers.push(mc);
      messengerParts.push({ lw, rw, m: mc });
    } else {
      // Glowing deep-sea Lanternfish (Anglerfish) carrying scientific article/book in the Abyssal Trench!
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), lanternBodyMat);
      body.scale.set(0.85, 0.95, 1.35);
      const lure = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), lanternLureMat);
      lure.position.set(0, 0.95, 1.65);
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.4, 5), lanternBodyMat);
      stalk.position.set(0, 0.72, 1.05);
      stalk.rotation.x = 0.65;
      const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.15, 8), scrollMat);
      scroll.rotation.z = Math.PI / 2;
      scroll.position.set(0, 1.0, 0);
      g.add(body, lure, stalk, scroll);
      const mc: MessengerCreature = {
        id: `pub-${pub.id}`,
        group: g,
        position: new THREE.Vector3(),
        publication: pub,
        kind: 'lanternfish',
        phase: angOffset,
        cx: ((idx % 3) - 1) * 6,
        cz: -102 + ((idx % 2) - 0.5) * 8,
        cy: -24.5 - (idx % 2) * 3.5,
        rx: 18 + (idx % 3) * 3,
        rz: 13 + (idx % 2) * 3,
        speed: 0.14 + (idx % 2) * 0.03,
      };
      messengers.push(mc);
      messengerParts.push({ m: mc });
    }
    root.add(g);
  });

  // ── 3. Stinging Bioluminescent Jellyfish (sculpted dome rim + undulating curved ribbon tentacles!) ──
  const jellies: { group: THREE.Group; bell: THREE.Mesh; tents: THREE.Group; baseX: number; baseY: number; baseZ: number; phase: number; radius: number }[] = [];
  const jellyMats: THREE.MeshStandardMaterial[] = [];
  const bellGeo = new THREE.SphereGeometry(0.88, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const rimGeo = new THREE.TorusGeometry(0.83, 0.08, 6, 18);
  rimGeo.rotateX(Math.PI / 2);
  const tentCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, -0.7, 0.04),
    new THREE.Vector3(-0.09, -1.5, -0.06),
    new THREE.Vector3(0.06, -2.35, 0.05),
    new THREE.Vector3(-0.04, -3.0, -0.02),
  ]);
  const tentGeo = new THREE.TubeGeometry(tentCurve, 12, 0.032, 5, false);
  const jellyColors = ['#22d3ee', '#e879f9', '#a78bfa', '#5eead4'];

  for (let i = 0; i < 28; i++) {
    const inTrench = i < 12;
    const x = inTrench ? (rand() - 0.5) * 76 : (rand() - 0.5) * 195;
    const z = inTrench ? -98 + (rand() - 0.5) * 34 : (rand() - 0.5) * 185;
    // Keep pier drop zone, Gerbang Profil camera/monument corridor, shallow beach, and hidden cave clear
    if (Math.hypot(x - 16, z - 2) < 36 || Math.hypot(x + 2, z + 22) < 28 || isInsideCave(x, z)) continue;
    const floor = seabedHeight(x, z);
    if (floor > -4.8) continue;
    const y = Math.min(-4.2, floor + 5.5 + rand() * (inTrench ? 14 : 7));
    const col = jellyColors[i % jellyColors.length];
    const mat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.95,
      transparent: true,
      opacity: 0.62,
      roughness: 0.25,
      side: THREE.DoubleSide,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      emissive: col,
      emissiveIntensity: 0.82,
      transparent: true,
      opacity: 0.46,
    });
    jellyMats.push(mat, innerMat);
    const g = new THREE.Group();
    const bell = new THREE.Mesh(bellGeo, mat);
    const rim = new THREE.Mesh(rimGeo, innerMat);
    rim.position.y = -0.18;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), innerMat);
    core.scale.set(1, 0.72, 1);
    core.position.y = 0.08;
    bell.add(rim, core);
    g.add(bell);
    const tents = new THREE.Group();
    for (let t = 0; t < 6; t++) {
      const a = (t / 6) * Math.PI * 2;
      const tent = new THREE.Mesh(tentGeo, mat);
      tent.position.set(Math.cos(a) * 0.42, -0.16, Math.sin(a) * 0.42);
      tent.rotation.y = a;
      tents.add(tent);
    }
    g.add(tents);
    const sc = 0.68 + rand() * 0.56;
    g.scale.setScalar(sc);
    g.position.set(x, y, z);
    root.add(g);
    jellies.push({ group: g, bell, tents, baseX: x, baseY: y, baseZ: z, phase: rand() * Math.PI * 2, radius: 2.35 * sc });
  }

  // ── 4. Patrol Predator Sharks (chase small fish; flee from Dolphin/Shark/Orca/Whale!) ──
  const sharkMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.15 });
  const sharkBellyMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.55 });
  const sharkEyeMat = new THREE.MeshBasicMaterial({ color: '#fb7185' });
  const predators: {
    group: THREE.Group;
    tail: THREE.Object3D;
    home: THREE.Vector3;
    pos: THREE.Vector3;
    yaw: number;
    phase: number;
    chasing: boolean;
  }[] = [];

  const predatorHomes = [
    new THREE.Vector3(-68, -11.5, -34),
    new THREE.Vector3(56, -13.5, -30),
    new THREE.Vector3(10, -24.5, -96),
    new THREE.Vector3(-48, -12.5, 48),
  ];

  for (let i = 0; i < predatorHomes.length; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.66, 14, 10), sharkMat);
    body.scale.set(0.75, 0.76, 2.75);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), sharkBellyMat);
    belly.scale.set(0.72, 0.3, 2.1);
    belly.position.set(0, -0.22, 0.15);
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.25, 4), sharkMat);
    dorsal.scale.set(0.28, 1.0, 0.9);
    dorsal.position.set(0, 0.72, 0);
    dorsal.rotation.x = -0.3;
    const tail = new THREE.Group();
    tail.position.set(0, 0, -1.65);
    const tFin = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.35, 4), sharkMat);
    tFin.scale.set(0.22, 1.0, 1.0);
    tFin.rotation.x = -Math.PI / 2;
    tFin.position.z = -0.5;
    tail.add(tFin);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), sharkEyeMat);
      eye.position.set(s * 0.34, 0.1, 1.25);
      g.add(eye);
    }
    g.add(body, belly, dorsal, tail);
    g.scale.setScalar(1.22);
    g.position.copy(predatorHomes[i]);
    root.add(g);
    predators.push({ group: g, tail, home: predatorHomes[i].clone(), pos: predatorHomes[i].clone(), yaw: 0, phase: i * 1.7, chasing: false });
  }

  // ── 5. Peaceful Sea Turtles (with sculpted 4 flippers, carapace rim, tail & eyes!) ──
  const tShellMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.6, flatShading: true });
  const tRimMat = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.72 });
  const tSkinMat = new THREE.MeshStandardMaterial({ color: '#84cc16', roughness: 0.68 });
  const tEyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const flipShape = new THREE.Shape();
  flipShape.moveTo(0, 0.14);
  flipShape.quadraticCurveTo(0.65, 0.28, 1.12, -0.08);
  flipShape.quadraticCurveTo(0.55, -0.22, 0, -0.14);
  flipShape.closePath();
  const flipGeo = new THREE.ExtrudeGeometry(flipShape, { depth: 0.06, bevelEnabled: false });
  flipGeo.rotateX(Math.PI / 2);

  const turtles: { group: THREE.Group; fl: THREE.Object3D; fr: THREE.Object3D; cx: number; cz: number; cy: number; r: number; speed: number; phase: number }[] = [];
  for (const [cx, cz, cy, r, ph] of [
    [-16, -18, -4.6, 12, 0.2],
    [-46, 12, -8.5, 16, 1.4],
    [40, -26, -7.8, 15, 2.5],
    [54, 42, -9.2, 14, 3.8],
  ]) {
    const g = new THREE.Group();
    const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 1), tShellMat);
    sh.scale.set(0.88, 0.45, 1.18);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.09, 6, 18), tRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(0.95, 1.24, 1);
    rim.position.y = -0.08;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), tSkinMat);
    hd.position.set(0, -0.04, 1.12);
    for (const s of [-1, 1]) {
      const ey = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), tEyeMat);
      ey.position.set(s * 0.14, 0.06, 1.32);
      g.add(ey);
    }
    const fl = new THREE.Mesh(flipGeo, tSkinMat);
    fl.scale.x = -1;
    fl.position.set(-0.62, -0.06, 0.42);
    const fr = new THREE.Mesh(flipGeo, tSkinMat);
    fr.position.set(0.62, -0.06, 0.42);
    const bl = new THREE.Mesh(flipGeo, tSkinMat);
    bl.scale.set(-0.48, 0.72, 0.52);
    bl.position.set(-0.44, -0.1, -0.78);
    const br = new THREE.Mesh(flipGeo, tSkinMat);
    br.scale.set(0.48, 0.72, 0.52);
    br.position.set(0.44, -0.1, -0.78);
    g.add(sh, rim, hd, fl, fr, bl, br);
    root.add(g);
    turtles.push({ group: g, fl, fr, cx, cz, cy, r, speed: 0.12, phase: ph });
  }

  const tmpVec = new THREE.Vector3();
  const tmpNext = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();

  return {
    root,
    messengers,
    getJellyInfos() {
      return jellies.map((j) => ({ x: j.group.position.x, y: j.group.position.y, z: j.group.position.z, radius: j.radius }));
    },
    getPredatorInfos() {
      return predators.map((p) => ({ x: p.pos.x, y: p.pos.y, z: p.pos.z, chasing: p.chasing }));
    },
    update(time, dt, playerPos, predatorImmune, nightAmt = 0, stormAmt = 0) {
      const safeDt = Math.min(dt, 0.05);
      let preyEaten = 0;
      let stungByJelly: THREE.Vector3 | null = null;
      let chasedByPredator = false;
      let predatorPush: THREE.Vector3 | null = null;
      // Boost jellyfish bioluminescence vividly at night & during storms!
      for (let m = 0; m < jellyMats.length; m++) {
        jellyMats[m].emissiveIntensity = (m % 2 === 0 ? 0.95 : 0.82) + nightAmt * 1.15 + stormAmt * 0.35;
      }

      // Baitfish schools (flee + edible!)
      for (const s of schools) {
        for (let i = 0; i < s.boids.length; i++) {
          const b = s.boids[i];
          if (time < b.respawnAt) {
            dummy.scale.setScalar(0.0001);
            dummy.updateMatrix();
            s.mesh.setMatrixAt(i, dummy.matrix);
            continue;
          }
          const a = b.angle + time * s.cfg.speed;
          const r = s.cfg.r + b.ro;
          const tx = s.cfg.cx + Math.cos(a) * r;
          const tz = s.cfg.cz + Math.sin(a) * r;
          const ty = s.cfg.cy + b.yo + Math.sin(time * 1.4 + b.phase) * 0.6;
          tmpVec.set(tx + b.flee.x - playerPos.x, ty + b.flee.y - playerPos.y, tz + b.flee.z - playerPos.z);
          const d = tmpVec.length();
          if (d < 1.85) {
            b.respawnAt = time + 18;
            preyEaten++;
          } else if (d < 7.5 && d > 0.01) {
            b.flee.addScaledVector(tmpVec.normalize(), (7.5 - d) * safeDt * 6);
            b.flee.clampLength(0, 8);
          } else {
            b.flee.multiplyScalar(Math.pow(0.3, safeDt));
          }
          b.pos.set(tx + b.flee.x, Math.min(-1.4, Math.max(seabedHeight(tx, tz) + 1.4, ty + b.flee.y)), tz + b.flee.z);
          tmpNext.set(s.cfg.cx + Math.cos(a + 0.14) * r + b.flee.x, b.pos.y, s.cfg.cz + Math.sin(a + 0.14) * r + b.flee.z);
          dummy.position.copy(b.pos);
          dummy.lookAt(tmpNext);
          dummy.scale.setScalar(0.92);
          dummy.updateMatrix();
          s.mesh.setMatrixAt(i, dummy.matrix);
        }
        s.mesh.instanceMatrix.needsUpdate = true;
      }

      // Messenger Mantas & Lanternfish (always clamped cleanly above seabed!)
      for (const mp of messengerParts) {
        const m = mp.m;
        const a = m.phase + time * m.speed;
        const x = m.cx + Math.cos(a) * m.rx;
        const z = m.cz + Math.sin(a) * m.rz;
        const floorClear = seabedHeight(x, z) + 3.0;
        const y = Math.min(-3.2, Math.max(floorClear, m.cy + Math.sin(time * 0.7 + m.phase) * 1.1));
        m.position.set(x, y, z);
        m.group.position.copy(m.position);
        const nx = m.cx + Math.cos(a + 0.12) * m.rx;
        const nz = m.cz + Math.sin(a + 0.12) * m.rz;
        m.group.lookAt(nx, Math.max(seabedHeight(nx, nz) + 3.0, y), nz);
        if (mp.lw && mp.rw) {
          const flap = Math.sin(time * 1.9 + m.phase) * 0.25;
          mp.lw.rotation.z = flap;
          mp.rw.rotation.z = -flap;
        }
      }

      // Stinging Jellyfish
      for (const j of jellies) {
        const pulse = Math.sin(time * 2.0 + j.phase);
        j.bell.scale.set(1 + pulse * 0.12, 1 - pulse * 0.14, 1 + pulse * 0.12);
        j.tents.rotation.y = Math.sin(time * 0.7 + j.phase) * 0.22;
        j.group.position.y = j.baseY + Math.sin(time * 0.55 + j.phase) * 1.6;
        j.group.position.x = j.baseX + Math.sin(time * 0.3 + j.phase) * 1.2;
        if (!stungByJelly) {
          const dist = playerPos.distanceTo(j.group.position);
          if (dist < j.radius) {
            stungByJelly = new THREE.Vector3().subVectors(playerPos, j.group.position).normalize();
          }
        }
      }

      // Patrol Predators (Hutan Kelp forest breaks aggro!)
      const hiddenInKelp = Math.hypot(playerPos.x + 66, playerPos.z - 30) < 35;
      for (const p of predators) {
        const distPlayer = p.pos.distanceTo(playerPos);
        const distHome = p.pos.distanceTo(p.home);
        let speed = 5.4;
        if (distPlayer < 26 && distHome < 54 && playerPos.y < -2.2 && !hiddenInKelp) {
          if (predatorImmune) {
            // Flee away from giant evolved player!
            tmpDir.subVectors(p.pos, playerPos).normalize();
            tmpTarget.copy(p.pos).addScaledVector(tmpDir, 14);
            speed = 11.5;
            p.chasing = false;
          } else {
            // Chase small player!
            tmpTarget.copy(playerPos);
            speed = 9.2;
            p.chasing = true;
            chasedByPredator = true;
            if (distPlayer < 3.0) {
              predatorPush = new THREE.Vector3().subVectors(playerPos, p.pos).normalize().multiplyScalar(16);
            }
          }
        } else {
          const a = time * 0.25 + p.phase;
          tmpTarget.set(p.home.x + Math.cos(a) * 18, p.home.y + Math.sin(time * 0.8 + p.phase) * 1.8, p.home.z + Math.sin(a) * 18);
          p.chasing = false;
        }
        tmpVec.copy(tmpTarget).sub(p.pos);
        if (tmpVec.lengthSq() > 0.1) {
          tmpVec.normalize();
          p.pos.addScaledVector(tmpVec, speed * safeDt);
          const fl = seabedHeight(p.pos.x, p.pos.z) + 1.8;
          p.pos.y = Math.min(-2.5, Math.max(fl, p.pos.y));
          p.group.position.copy(p.pos);
          p.group.lookAt(p.pos.x + tmpVec.x * 5, p.pos.y + tmpVec.y * 2, p.pos.z + tmpVec.z * 5);
        }
        p.tail.rotation.y = Math.sin(time * (p.chasing ? 15 : 7) + p.phase) * 0.36;
      }

      // Gentle Turtles
      for (const t of turtles) {
        const a = t.phase + time * t.speed;
        const x = t.cx + Math.cos(a) * t.r;
        const z = t.cz + Math.sin(a) * t.r;
        const y = t.cy + Math.sin(time * 0.7 + t.phase) * 0.6;
        t.group.position.set(x, y, z);
        t.group.lookAt(t.cx + Math.cos(a + 0.1) * t.r, y, t.cz + Math.sin(a + 0.1) * t.r);
        const stroke = Math.sin(time * 2.4 + t.phase);
        t.fl.rotation.x = stroke * 0.35;
        t.fr.rotation.x = stroke * 0.35;
        t.fl.rotation.z = Math.cos(time * 2.4 + t.phase) * 0.18;
        t.fr.rotation.z = -Math.cos(time * 2.4 + t.phase) * 0.18;
      }

      return { stungByJelly, chasedByPredator, predatorPush, preyEaten };
    },
    dispose() {
      const geos = new Set<THREE.BufferGeometry>([fishGeo, mantaWingGeo, bellGeo, rimGeo, tentGeo]);
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) geos.add(o.geometry);
      });
      geos.forEach((g) => g.dispose());
      schools.forEach((s) => s.mat.dispose());
      mantaMat.dispose();
      scrollMat.dispose();
      lanternBodyMat.dispose();
      lanternLureMat.dispose();
      jellyMats.forEach((m) => m.dispose());
      sharkMat.dispose();
      sharkBellyMat.dispose();
      sharkEyeMat.dispose();
      tShellMat.dispose();
      tRimMat.dispose();
      tSkinMat.dispose();
      tEyeMat.dispose();
      flipGeo.dispose();
    },
  };
}
