import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32, seabedHeight } from '../noise';

export interface WildlifeController {
  root: THREE.Group;
  update: (time: number, dt: number, playerPos: THREE.Vector3) => void;
  dispose: () => void;
}

interface SchoolConfig {
  center: THREE.Vector3;
  radius: number;
  count: number;
  color: string;
  speed: number;
  scale: number;
  verticalSpread?: number;
}

interface Boid {
  angle: number;
  radOffset: number;
  yOffset: number;
  speedMul: number;
  phase: number;
  fleeOffset: THREE.Vector3;
  pos: THREE.Vector3;
}

function prepForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

/**
 * Builds a sleek 3D fusiform tropical fish facing +Z (nose at +Z so lookAt aims nose-first).
 */
function createTropicalFishGeometry(): THREE.BufferGeometry {
  const body = new THREE.SphereGeometry(0.18, 10, 8);
  body.scale(0.56, 0.92, 1.95);

  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.14, 0.08);
  dorsalShape.quadraticCurveTo(-0.04, 0.34, -0.22, 0.14);
  dorsalShape.lineTo(-0.22, 0.04);
  dorsalShape.closePath();
  const dorsal = new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.025, bevelEnabled: false });
  dorsal.rotateY(-Math.PI / 2);
  dorsal.translate(0.0125, 0, 0);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.06);
  tailShape.lineTo(0.28, 0.24);
  tailShape.quadraticCurveTo(0.16, 0, 0.28, -0.24);
  tailShape.lineTo(0, -0.06);
  tailShape.closePath();
  const tail = new THREE.ExtrudeGeometry(tailShape, { depth: 0.022, bevelEnabled: false });
  tail.rotateY(-Math.PI / 2);
  tail.translate(0.011, 0, -0.32);

  const merged = mergeGeometries([prepForMerge(body), prepForMerge(dorsal), prepForMerge(tail)], false);
  body.dispose();
  dorsal.dispose();
  tail.dispose();
  if (!merged) throw new Error('Failed to merge tropical fish geometry');
  merged.computeVertexNormals();
  return merged;
}

export function createMarineWildlife(): WildlifeController {
  const root = new THREE.Group();
  root.name = 'MarineWildlife';
  const rand = mulberry32(4207);

  // ── 1. Dense Instanced Schooling Fish (10 vibrant schools = 10 draw calls!) ──
  const schoolConfigs: SchoolConfig[] = [
    // Right ahead of spawn dancing through Gerbang Profil
    { center: new THREE.Vector3(-2, -6.4, -19), radius: 5.5, count: 48, color: '#facc15', speed: 0.44, scale: 0.92 },
    { center: new THREE.Vector3(6, -6.8, -21), radius: 7.5, count: 44, color: '#38bdf8', speed: 0.39, scale: 0.86 },
    // Shipwreck & Projects amphitheater
    { center: new THREE.Vector3(-38, -10.5, -28), radius: 13.0, count: 56, color: '#2dd4bf', speed: 0.36, scale: 0.95 },
    { center: new THREE.Vector3(-50, -11.5, -40), radius: 11.0, count: 46, color: '#fb923c', speed: 0.42, scale: 0.82 },
    // Crystal Trophy Cavern (Achievements)
    { center: new THREE.Vector3(40, -11.0, -28), radius: 11.5, count: 50, color: '#fb7185', speed: 0.38, scale: 0.9 },
    { center: new THREE.Vector3(48, -12.5, -36), radius: 9.5, count: 38, color: '#fde047', speed: 0.46, scale: 0.78 },
    // Giant Kelp Forest (Experiences)
    { center: new THREE.Vector3(-48, -11.2, 22), radius: 13.5, count: 52, color: '#4ade80', speed: 0.33, scale: 0.92 },
    // Ancient Marble Library (Education)
    { center: new THREE.Vector3(46, -13.0, 26), radius: 11.0, count: 44, color: '#c084fc', speed: 0.34, scale: 0.86 },
    // Sunlit Social Cove
    { center: new THREE.Vector3(-2, -5.8, 44), radius: 12.5, count: 48, color: '#e2e8f0', speed: 0.5, scale: 0.8 },
    // Abyssal Trench glowing lanternfish swarm!
    { center: new THREE.Vector3(0, -24.0, -76), radius: 14.0, count: 52, color: '#22d3ee', speed: 0.36, scale: 0.82, verticalSpread: 5.5 },
  ];

  const fishGeo = createTropicalFishGeometry();
  const schools: { mesh: THREE.InstancedMesh; cfg: SchoolConfig; boids: Boid[]; mat: THREE.MeshStandardMaterial }[] = [];
  const dummy = new THREE.Object3D();
  const nextTarget = new THREE.Vector3();
  const dirVec = new THREE.Vector3();

  for (const cfg of schoolConfigs) {
    const mat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      emissive: cfg.color,
      emissiveIntensity: cfg.center.y < -20 ? 0.65 : 0.24,
      roughness: 0.32,
      metalness: 0.22,
    });
    const mesh = new THREE.InstancedMesh(fishGeo, mat, cfg.count);
    mesh.frustumCulled = false; // dynamic schools live far from world origin (0,0,0)
    const boids: Boid[] = [];
    const vSpread = cfg.verticalSpread ?? 3.6;
    for (let i = 0; i < cfg.count; i++) {
      const bAngle = rand() * Math.PI * 2;
      const bRadOffset = (rand() - 0.5) * 6.0;
      const bYOffset = (rand() - 0.5) * vSpread;
      const r = cfg.radius + bRadOffset;
      const bx = cfg.center.x + Math.cos(bAngle) * r;
      const bz = cfg.center.z + Math.sin(bAngle) * r;
      const by = Math.min(-1.2, Math.max(seabedHeight(bx, bz) + 1.4, cfg.center.y + bYOffset));
      const pos = new THREE.Vector3(bx, by, bz);
      dummy.position.copy(pos);
      dummy.lookAt(cfg.center.x + Math.cos(bAngle + 0.14) * r, by, cfg.center.z + Math.sin(bAngle + 0.14) * r);
      dummy.scale.setScalar(cfg.scale * 1.18);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      boids.push({
        angle: bAngle,
        radOffset: bRadOffset,
        yOffset: bYOffset,
        speedMul: 0.84 + rand() * 0.34,
        phase: rand() * Math.PI * 2,
        fleeOffset: new THREE.Vector3(),
        pos,
      });
    }
    mesh.instanceMatrix.needsUpdate = true;
    root.add(mesh);
    schools.push({ mesh, cfg, boids, mat });
  }

  // ── 2. Graceful Manta Rays gliding across major sightlines (6 rays, kept high above badges!) ──
  const mantaMat = new THREE.MeshStandardMaterial({
    color: '#1e3a5f',
    emissive: '#0c4a6e',
    emissiveIntensity: 0.26,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });
  const mantaBellyMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.55 });
  const mantas: { group: THREE.Group; lw: THREE.Mesh; rw: THREE.Mesh; cx: number; cz: number; cy: number; rx: number; rz: number; speed: number; phase: number }[] = [];

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -1.45);
  wingShape.quadraticCurveTo(1.85, -0.5, 3.0, 0.25);
  wingShape.quadraticCurveTo(1.65, 0.85, 0, 1.38);
  const mantaWingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
  mantaWingGeo.rotateX(Math.PI / 2);

  const mantaSpecs = [
    { cx: 2, cz: -18, cy: -3.8, rx: 22, rz: 16, speed: 0.14, phase: 0.6 },
    { cx: -38, cz: -32, cy: -5.2, rx: 22, rz: 18, speed: 0.12, phase: 2.1 },
    { cx: 36, cz: -24, cy: -5.8, rx: 20, rz: 16, speed: 0.15, phase: 3.4 },
    { cx: -46, cz: 18, cy: -6.4, rx: 22, rz: 18, speed: 0.13, phase: 1.4 },
    { cx: 44, cz: 22, cy: -7.2, rx: 20, rz: 16, speed: 0.14, phase: 4.5 },
    { cx: -2, cz: 62, cy: -3.6, rx: 24, rz: 12, speed: 0.13, phase: 5.2 },
  ];

  for (const spec of mantaSpecs) {
    const g = new THREE.Group();
    const model = new THREE.Group();
    model.rotation.y = Math.PI;
    const lw = new THREE.Mesh(mantaWingGeo, mantaMat);
    lw.scale.x = -1;
    const rw = new THREE.Mesh(mantaWingGeo, mantaMat);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 8), mantaBellyMat);
    belly.scale.set(1.12, 0.28, 1.92);
    belly.position.y = -0.08;
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.058, 3.1, 6), mantaMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.z = 2.65;
    // Cephalic lobes flanking mouth
    for (const sx of [-0.36, 0.36]) {
      const lobe = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.42, 4, 6), mantaMat);
      lobe.rotation.x = Math.PI / 2;
      lobe.position.set(sx, -0.02, -1.48);
      model.add(lobe);
    }
    model.add(lw, rw, belly, tail);
    g.add(model);
    g.scale.setScalar(1.12 + (spec.phase % 0.35));
    root.add(g);
    mantas.push({ group: g, lw, rw, ...spec });
  }

  // ── 3. Sculpted Sea Turtles paddling across reefs, kelp & coves (6 turtles!) ──
  const shellMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.52 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#854d0e', roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#84cc16', roughness: 0.62 });
  const turtles: { group: THREE.Group; fl: THREE.Mesh; fr: THREE.Mesh; cx: number; cz: number; cy: number; r: number; speed: number; phase: number }[] = [];

  const flipShape = new THREE.Shape();
  flipShape.moveTo(0, 0.14);
  flipShape.quadraticCurveTo(0.65, 0.24, 1.08, -0.08);
  flipShape.quadraticCurveTo(0.55, -0.22, 0, -0.14);
  flipShape.closePath();
  const flipGeo = new THREE.ExtrudeGeometry(flipShape, { depth: 0.06, bevelEnabled: false });
  flipGeo.rotateX(Math.PI / 2);

  const turtleSpecs = [
    { cx: -11, cz: -18, cy: -4.2, r: 9, speed: 0.15, phase: 0.2 },
    { cx: -44, cz: 12, cy: -8.2, r: 12, speed: 0.12, phase: 0.9 },
    { cx: -34, cz: -40, cy: -7.2, r: 12, speed: 0.13, phase: 2.1 },
    { cx: 34, cz: -34, cy: -7.8, r: 11, speed: 0.14, phase: 3.1 },
    { cx: 48, cz: 32, cy: -8.6, r: 11, speed: 0.13, phase: 4.4 },
    { cx: 14, cz: 44, cy: -4.2, r: 10, speed: 0.16, phase: 5.5 },
  ];

  for (const spec of turtleSpecs) {
    const g = new THREE.Group();
    const model = new THREE.Group();
    model.rotation.y = Math.PI;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.84, 14, 10), shellMat);
    shell.scale.set(0.86, 0.44, 1.15);
    const shellRim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.09, 6, 16), rimMat);
    shellRim.rotation.x = Math.PI / 2;
    shellRim.scale.set(0.95, 1.24, 1);
    shellRim.position.y = -0.08;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), skinMat);
    head.scale.set(0.92, 0.85, 1.2);
    head.position.set(0, -0.04, -1.08);
    const fl = new THREE.Mesh(flipGeo, skinMat);
    fl.scale.x = -1;
    fl.position.set(-0.62, -0.06, -0.45);
    const fr = new THREE.Mesh(flipGeo, skinMat);
    fr.position.set(0.62, -0.06, -0.45);
    const bl = new THREE.Mesh(flipGeo, skinMat);
    bl.scale.set(-0.48, 0.7, 0.52);
    bl.position.set(-0.42, -0.1, 0.78);
    const br = new THREE.Mesh(flipGeo, skinMat);
    br.scale.set(0.48, 0.7, 0.52);
    br.position.set(0.42, -0.1, 0.78);
    model.add(shell, shellRim, head, fl, fr, bl, br);
    g.add(model);
    root.add(g);
    turtles.push({ group: g, fl, fr, ...spec });
  }

  // ── 4. Bioluminescent Jellyfish Clusters (placed around backdrops, never blocking badges or cameras!) ──
  const jellies: { group: THREE.Group; bell: THREE.Mesh; baseX: number; baseZ: number; baseY: number; phase: number; range: number }[] = [];
  const jellyMats: THREE.MeshStandardMaterial[] = [];
  const jellyColors = ['#22d3ee', '#e879f9', '#38bdf8', '#c084fc', '#5eead4'];
  const bellGeo = new THREE.SphereGeometry(0.76, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const tentacleGeo = new THREE.CylinderGeometry(0.016, 0.006, 2.35, 5);

  const isBadJellySpot = (jx: number, jz: number): boolean => {
    // Keep camera approach cones, Gerbang Profil arch, and all monument clusters crystal-clear!
    const avoid: [number, number, number][] = [
      [0, -24, 11.5],     // Gerbang Profil arch + shrine
      [-1, -11, 9.0],     // spawn view
      [-20, -34, 12.0],   // Projects camera
      [-48, -34, 14.0],   // Shipwreck center
      [24, -30, 12.0],    // Achievements camera
      [42, -30, 13.0],    // Achievements cluster
      [-30, 22, 13.0],    // Experiences camera
      [-55, 22, 14.0],    // Experiences lanterns
      [31, 14, 14.0],     // Education camera
      [48, 26, 13.0],     // Education shrines
      [-2, 34, 14.0],     // Social camera
      [-2, 54, 16.0],     // Social buoys
      [0, -56, 16.0],     // Skills camera (no jellyfish under lens!)
      [0, -76, 16.0],     // Skills spire grid
    ];
    for (const [ax, az, ar] of avoid) {
      if (Math.hypot(jx - ax, jz - az) < ar) return true;
    }
    return false;
  };

  for (let i = 0; i < 30; i++) {
    const inTrench = i < 14;
    const inLibrary = i >= 14 && i < 20;
    let x = 0;
    let z = 0;
    for (let tries = 0; tries < 24; tries++) {
      x = inTrench
        ? (rand() - 0.5) * 60
        : inLibrary
          ? 52 + (rand() - 0.5) * 44
          : (rand() - 0.5) * 110;
      z = inTrench
        ? -84 - rand() * 22
        : inLibrary
          ? 24 + (rand() - 0.5) * 44
          : -54 + rand() * 102;
      if (!isBadJellySpot(x, z)) break;
    }
    if (isBadJellySpot(x, z)) {
      const ang = (i / 30) * Math.PI * 2;
      x = Math.cos(ang) * 72;
      z = Math.sin(ang) * 68;
    }
    const floor = seabedHeight(x, z);
    const y = Math.min(-3.8, floor + 5.2 + rand() * (inTrench ? 15 : 8));
    const col = jellyColors[i % jellyColors.length];
    const mat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.1,
      transparent: true,
      opacity: 0.62,
      roughness: 0.14,
      side: THREE.DoubleSide,
    });
    jellyMats.push(mat);

    const g = new THREE.Group();
    const bell = new THREE.Mesh(bellGeo, mat);
    g.add(bell);
    for (let t = 0; t < 6; t++) {
      const a = (t / 6) * Math.PI * 2;
      const tent = new THREE.Mesh(tentacleGeo, mat);
      tent.position.set(Math.cos(a) * 0.34, -1.08, Math.sin(a) * 0.34);
      tent.rotation.z = Math.sin(t) * 0.12;
      g.add(tent);
    }
    const sc = 0.62 + rand() * 0.72;
    g.scale.setScalar(sc);
    g.position.set(x, y, z);
    root.add(g);
    jellies.push({ group: g, bell, baseX: x, baseZ: z, baseY: y, phase: rand() * Math.PI * 2, range: 1.4 + rand() * 1.9 });
  }

  return {
    root,
    update(time, dt, playerPos) {
      const safeDt = Math.min(dt, 0.05);

      for (const s of schools) {
        for (let i = 0; i < s.boids.length; i++) {
          const b = s.boids[i];
          const a = b.angle + time * s.cfg.speed * b.speedMul;
          const r = s.cfg.radius + b.radOffset + Math.sin(time * 0.9 + b.phase) * 1.4;
          const tx = s.cfg.center.x + Math.cos(a) * r;
          const tz = s.cfg.center.z + Math.sin(a) * r;
          const ty = s.cfg.center.y + b.yOffset + Math.sin(time * 1.6 + b.phase) * 0.7;

          dirVec.set(tx + b.fleeOffset.x - playerPos.x, ty + b.fleeOffset.y - playerPos.y, tz + b.fleeOffset.z - playerPos.z);
          const distSq = dirVec.lengthSq();
          if (distSq < 64 && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            const push = (8 - dist) * 0.85 * safeDt * 10;
            dirVec.normalize();
            b.fleeOffset.addScaledVector(dirVec, push);
            b.fleeOffset.clampLength(0, 7.5);
          } else {
            b.fleeOffset.multiplyScalar(Math.pow(0.28, safeDt));
          }

          const bx = tx + b.fleeOffset.x;
          const bz = tz + b.fleeOffset.z;
          b.pos.set(bx, Math.min(-1.2, Math.max(seabedHeight(bx, bz) + 1.4, ty + b.fleeOffset.y)), bz);

          nextTarget.set(
            s.cfg.center.x + Math.cos(a + 0.14) * r + b.fleeOffset.x,
            b.pos.y,
            s.cfg.center.z + Math.sin(a + 0.14) * r + b.fleeOffset.z
          );
          dummy.position.copy(b.pos);
          dummy.lookAt(nextTarget);
          const wiggle = Math.sin(time * 12 + b.phase) * 0.14;
          dummy.rotateY(wiggle);
          dummy.scale.setScalar(s.cfg.scale * 1.18);
          dummy.updateMatrix();
          s.mesh.setMatrixAt(i, dummy.matrix);
        }
        s.mesh.instanceMatrix.needsUpdate = true;
      }

      for (const m of mantas) {
        const a = m.phase + time * m.speed;
        const x = m.cx + Math.cos(a) * m.rx;
        const z = m.cz + Math.sin(a) * m.rz;
        const y = m.cy + Math.sin(time * 0.6 + m.phase) * 1.3;
        m.group.position.set(x, y, z);
        const nx = m.cx + Math.cos(a + 0.1) * m.rx;
        const nz = m.cz + Math.sin(a + 0.1) * m.rz;
        m.group.lookAt(nx, y, nz);
        const flap = Math.sin(time * 1.85 + m.phase) * 0.25;
        m.lw.rotation.z = flap;
        m.rw.rotation.z = -flap;
      }

      for (const t of turtles) {
        const a = t.phase + time * t.speed;
        const x = t.cx + Math.cos(a) * t.r;
        const z = t.cz + Math.sin(a) * t.r;
        const y = t.cy + Math.sin(time * 0.8 + t.phase) * 0.7;
        t.group.position.set(x, y, z);
        t.group.lookAt(t.cx + Math.cos(a + 0.12) * t.r, y, t.cz + Math.sin(a + 0.12) * t.r);
        const stroke = Math.sin(time * 2.4 + t.phase);
        t.fl.rotation.x = stroke * 0.45;
        t.fr.rotation.x = stroke * 0.45;
        t.fl.rotation.z = Math.cos(time * 2.4 + t.phase) * 0.2;
        t.fr.rotation.z = -Math.cos(time * 2.4 + t.phase) * 0.2;
      }

      for (const j of jellies) {
        const pulse = Math.sin(time * 1.9 + j.phase);
        j.bell.scale.set(1 + pulse * 0.12, 1 - pulse * 0.14, 1 + pulse * 0.12);
        j.group.position.y = j.baseY + Math.sin(time * 0.48 + j.phase) * j.range;
        j.group.position.x = j.baseX + Math.sin(time * 0.25 + j.phase) * 1.4;
        j.group.rotation.y = time * 0.12 + j.phase;
      }
    },
    dispose() {
      const geos = new Set<THREE.BufferGeometry>([fishGeo, mantaWingGeo, flipGeo, bellGeo, tentacleGeo]);
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) geos.add(obj.geometry);
      });
      geos.forEach((g) => g.dispose());
      schools.forEach((s) => s.mat.dispose());
      mantaMat.dispose();
      mantaBellyMat.dispose();
      shellMat.dispose();
      rimMat.dispose();
      skinMat.dispose();
      jellyMats.forEach((m) => m.dispose());
    },
  };
}
