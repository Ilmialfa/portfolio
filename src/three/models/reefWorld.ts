import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { OCEAN_ZONES } from '../../lib/portfolioStore';
import { mulberry32, seabedHeight, TERRAIN_SIZE, WORLD_RADIUS } from '../noise';
import { createGodRayMaterial, createSeabedMaterial, createSwayFanMaterial, createSwayPlantMaterial, SUN_DIRECTION } from '../shaders';
import type { ProceduralTexturePack } from '../textures';

export interface PearlRing {
  mesh: THREE.Group;
  position: THREE.Vector3;
  collected: boolean;
}

export interface ReefWorldController {
  root: THREE.Group;
  seabedMat: THREE.ShaderMaterial;
  kelpMat: THREE.ShaderMaterial;
  seagrassMat: THREE.ShaderMaterial;
  seaFanMat: THREE.ShaderMaterial;
  godRayMat: THREE.ShaderMaterial;
  pearlRings: PearlRing[];
  resetPearls: () => void;
  update: (time: number, dt: number, fogColor: THREE.Color, fogNear: number, fogFar: number) => void;
  dispose: () => void;
}

function prepGeo(geo: THREE.BufferGeometry, keepUv = false): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!keepUv) g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

/**
 * Multi-branch organic Y-forked staghorn coral cluster.
 */
function createStaghornGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const addBranch = (base: THREE.Vector3, dir: THREE.Vector3, len: number, rBot: number, rTop: number) => {
    const cyl = new THREE.CylinderGeometry(rTop, rBot, len, 6, 2);
    cyl.translate(0, len / 2, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const mat = new THREE.Matrix4().compose(base, quat, new THREE.Vector3(1, 1, 1));
    cyl.applyMatrix4(mat);
    parts.push(prepGeo(cyl));
    cyl.dispose();

    const tipPos = base.clone().addScaledVector(dir.clone().normalize(), len);
    const cap = new THREE.SphereGeometry(rTop * 1.08, 6, 5);
    cap.translate(tipPos.x, tipPos.y, tipPos.z);
    parts.push(prepGeo(cap));
    cap.dispose();
    return tipPos;
  };

  // Central trunk + 4 fanning primary branches + forked secondary antlers
  const trunkTop = addBranch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 1, 0.03), 0.72, 0.16, 0.12);
  const dirs = [
    new THREE.Vector3(0.62, 0.85, 0.25),
    new THREE.Vector3(-0.58, 0.92, 0.3),
    new THREE.Vector3(0.18, 0.88, -0.64),
    new THREE.Vector3(-0.22, 0.82, 0.58),
  ];
  dirs.forEach((d, idx) => {
    const mid = addBranch(trunkTop.clone().add(new THREE.Vector3(0, -0.18, 0)), d, 0.78 + (idx % 2) * 0.22, 0.11, 0.075);
    const subA = d.clone().add(new THREE.Vector3(0.32, 0.55, -0.18));
    const subB = d.clone().add(new THREE.Vector3(-0.28, 0.62, 0.24));
    addBranch(mid, subA, 0.56, 0.07, 0.042);
    addBranch(mid, subB, 0.48, 0.068, 0.04);
  });

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error('Staghorn merge failed');
  merged.computeVertexNormals();
  return merged;
}

/**
 * Grooved labyrinth brain coral dome.
 */
function createBrainCoralGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.95, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const groove = Math.sin(x * 7.2 + Math.sin(z * 5.8) * 1.6) * Math.cos(z * 7.0 + Math.cos(y * 6.2) * 1.4);
    const bump = 1.0 + groove * 0.095;
    p.setXYZ(i, x * bump * 1.12, y * (0.86 + groove * 0.06), z * bump * 1.05);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Clustered hollow tube sponge chimneys.
 */
function createTubeSpongeGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const specs: [number, number, number, number, number][] = [
    [0, 0, 1.55, 0.22, 0.14],
    [0.28, 0.12, 1.12, 0.18, 0.1],
    [-0.25, 0.16, 1.28, 0.19, 0.12],
    [0.08, -0.26, 0.88, 0.15, 0.09],
  ];
  for (const [ox, oz, h, r, tilt] of specs) {
    const cyl = new THREE.CylinderGeometry(r * 1.08, r * 0.82, h, 9, 2, true);
    cyl.translate(0, h / 2, 0);
    cyl.rotateZ(tilt * (ox >= 0 ? -1 : 1));
    cyl.rotateX(tilt * (oz >= 0 ? 1 : -1));
    cyl.translate(ox, 0, oz);
    const lip = new THREE.TorusGeometry(r * 1.02, r * 0.16, 6, 10);
    lip.rotateX(Math.PI / 2);
    lip.translate(0, h, 0);
    lip.rotateZ(tilt * (ox >= 0 ? -1 : 1));
    lip.rotateX(tilt * (oz >= 0 ? 1 : -1));
    lip.translate(ox, 0, oz);
    parts.push(prepGeo(cyl), prepGeo(lip));
    cyl.dispose();
    lip.dispose();
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error('Tube sponge merge failed');
  merged.computeVertexNormals();
  return merged;
}

/**
 * True multi-part giant kelp stalk: central flexible stem + alternating curved tapered lateral blades + pneumatocyst bulbs!
 * Stores normalized height (0..1) inside uv.y so createSwayPlantMaterial bends the entire kelp stalk smoothly!
 */
function createGiantKelpGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const totalH = 9.8;

  // Slender central flexible stipe (stem) — slightly thicker so kelp silhouettes read lushly from glade!
  const stem = new THREE.CylinderGeometry(0.052, 0.096, totalH, 6, 12);
  stem.translate(0, totalH / 2, 0);
  {
    const sp = stem.attributes.position as THREE.BufferAttribute;
    const suv = stem.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) {
      const t = sp.getY(i) / totalH;
      sp.setX(i, sp.getX(i) + Math.sin(t * Math.PI * 2.2) * 0.18);
      sp.setZ(i, sp.getZ(i) + Math.cos(t * Math.PI * 1.6) * 0.12);
      suv.setY(i, THREE.MathUtils.clamp(t, 0, 1));
    }
  }
  parts.push(prepGeo(stem, true));
  stem.dispose();

  // Alternating curved tapered leaf blades + round pneumatocyst bulbs along the stalk
  const bladeCount = 16;
  for (let b = 0; b < bladeCount; b++) {
    const t = 0.12 + (b / bladeCount) * 0.86;
    const by = t * totalH;
    const sx = Math.sin(t * Math.PI * 2.2) * 0.18;
    const sz = Math.cos(t * Math.PI * 1.6) * 0.12;
    const yaw = b * 2.35;
    const bladeLen = 1.45 + Math.sin(t * Math.PI) * 1.05;
    const bladeW = 0.44 + Math.sin(t * Math.PI) * 0.24;

    // Pneumatocyst float bulb at blade base
    const bulb = new THREE.SphereGeometry(0.075, 6, 5);
    const buv = bulb.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < buv.count; i++) buv.setY(i, t);
    bulb.translate(sx + Math.cos(yaw) * 0.09, by, sz + Math.sin(yaw) * 0.09);
    parts.push(prepGeo(bulb, true));
    bulb.dispose();

    // Gently drooping ruffled tapered leaf blade
    const bladeGeo = new THREE.PlaneGeometry(bladeLen, bladeW, 6, 1);
    bladeGeo.rotateX(-Math.PI / 2);
    const bp = bladeGeo.attributes.position as THREE.BufferAttribute;
    const bUv = bladeGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < bp.count; i++) {
      const u = THREE.MathUtils.clamp((bp.getX(i) + bladeLen / 2) / bladeLen, 0, 1);
      const taper = Math.sin(Math.pow(u, 0.7) * Math.PI) * 0.95 + 0.06;
      const edgeRuffle = Math.sin(u * Math.PI * 3.5) * 0.06;
      bp.setX(i, u * bladeLen);
      bp.setZ(i, bp.getZ(i) * taper);
      bp.setY(i, Math.sin(u * Math.PI) * 0.18 - u * u * 0.46 + edgeRuffle * (Math.abs(bp.getZ(i)) > 0.05 ? 1 : 0));
      bUv.setY(i, THREE.MathUtils.clamp(t + u * 0.04, 0, 1));
    }
    bladeGeo.rotateZ(0.18);
    bladeGeo.rotateY(yaw);
    bladeGeo.translate(sx + Math.cos(yaw) * 0.12, by, sz - Math.sin(yaw) * 0.12);
    parts.push(prepGeo(bladeGeo, true));
    bladeGeo.dispose();
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error('Giant kelp merge failed');
  merged.computeVertexNormals();
  return merged;
}

/**
 * Multi-blade lush seagrass clump (4 curved tapered crossing blades per instance!).
 */
function createSeagrassTuftGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.PlaneGeometry(0.24, 1.95, 1, 5);
    const bp = blade.attributes.position as THREE.BufferAttribute;
    const buv = blade.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < bp.count; i++) {
      const t = (bp.getY(i) + 0.975) / 1.95;
      bp.setX(i, bp.getX(i) * (1 - t * 0.88));
      bp.setZ(i, Math.sin(t * 1.4) * 0.24);
      buv.setY(i, t);
    }
    blade.translate((b - 1.5) * 0.16, 0.975, (b % 2 === 0 ? 0.1 : -0.1));
    blade.rotateY((b / 4) * Math.PI + 0.2);
    parts.push(prepGeo(blade, true));
    blade.dispose();
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error('Seagrass tuft merge failed');
  merged.computeVertexNormals();
  return merged;
}

/**
 * Five-arm sculpted starfish resting cleanly on the sandy seabed.
 */
function createStarfishGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const center = new THREE.SphereGeometry(0.22, 8, 6);
  center.scale(1, 0.35, 1);
  parts.push(prepGeo(center));
  center.dispose();
  for (let a = 0; a < 5; a++) {
    const ang = (a / 5) * Math.PI * 2;
    const arm = new THREE.ConeGeometry(0.14, 0.56, 6);
    arm.scale(1, 1, 0.42);
    arm.rotateX(Math.PI / 2);
    arm.translate(0, 0.03, 0.34);
    arm.rotateY(ang);
    parts.push(prepGeo(arm));
    arm.dispose();
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error('Starfish merge failed');
  merged.computeVertexNormals();
  return merged;
}

/**
 * Cushion anemone with swaying rounded tentacle tips.
 */
function createAnemoneGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const base = new THREE.SphereGeometry(0.45, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
  base.scale(1.1, 0.52, 1.1);
  const buv = base.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < buv.count; i++) buv.setY(i, 0.15);
  parts.push(prepGeo(base, true));
  base.dispose();

  for (let t = 0; t < 11; t++) {
    const r = t < 4 ? 0.16 : 0.32;
    const ang = t < 4 ? (t / 4) * Math.PI * 2 : ((t - 4) / 7) * Math.PI * 2 + 0.35;
    const h = 0.52 + (t % 3) * 0.12;
    const tent = new THREE.CylinderGeometry(0.055, 0.04, h, 5, 2);
    tent.translate(0, h / 2, 0);
    const tuv = tent.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < tuv.count; i++) {
      tuv.setY(i, THREE.MathUtils.clamp((tent.attributes.position as THREE.BufferAttribute).getY(i) / 0.8, 0.2, 1));
    }
    tent.rotateZ((t < 4 ? 0.18 : 0.48) * -Math.cos(ang));
    tent.rotateX((t < 4 ? 0.18 : 0.48) * Math.sin(ang));
    tent.translate(Math.cos(ang) * r, 0.14, Math.sin(ang) * r);
    parts.push(prepGeo(tent, true));
    tent.dispose();
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error('Anemone merge failed');
  merged.computeVertexNormals();
  return merged;
}

export function createReefWorld(textures: ProceduralTexturePack, quality: 'high' | 'medium' | 'low'): ReefWorldController {
  const root = new THREE.Group();
  root.name = 'OceanReefWorld';
  const rand = mulberry32(1337);

  // ── 1. Sculpted Seabed Terrain with Animated Voronoi Cellular Caustics ──
  const segs = quality === 'low' ? 72 : quality === 'medium' ? 96 : 124;
  const terrainGeo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, seabedHeight(x, z));
  }
  terrainGeo.computeVertexNormals();
  const seabedMat = createSeabedMaterial();
  const terrainMesh = new THREE.Mesh(terrainGeo, seabedMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // Helper: clear monument amphitheaters & spawn/approach corridors completely!
  const isClearOfZonesAndCorridors = (x: number, z: number, pad = 11.5): boolean => {
    for (const zItem of OCEAN_ZONES) {
      if (Math.hypot(x - zItem.x, z - zItem.z) < pad) return false;
    }
    // Keep spawn corridor (-2.6,-7.2) -> Gerbang Profil (0,-24) wide open
    if (Math.abs(x + 1.0) < 6.8 && z < -3 && z > -24) return false;
    // Keep Social Cove front sightline completely clear of tall props
    if (Math.abs(x + 2.0) < 14.0 && z > 24 && z < 60) return false;
    // Keep biome postcard camera vantage points clear of blocking kelp/boulders
    const clearPts: [number, number][] = [
      [-19, -34], [22, -30], [-30, 22], [31, 22], [-2, 34], [0, -55],
    ];
    for (const [cx, cz] of clearPts) {
      if (Math.hypot(x - cx, z - cz) < 12.5) return false;
    }
    return true;
  };

  // ── 2. Instanced Stratified Reef Boulders + Natural Rock Arches ──
  const rockCount = quality === 'low' ? 90 : 165;
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 2);
  {
    const rp = rockGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rp.count; i++) {
      const y = rp.getY(i);
      const strata = Math.sin(y * 7.5) * 0.08 + 1.0;
      rp.setXYZ(i, rp.getX(i) * strata, y * 0.85, rp.getZ(i) * strata);
    }
    rockGeo.computeVertexNormals();
  }
  const rockMat = new THREE.MeshStandardMaterial({ color: '#8da3a8', roughness: 0.9 });
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const rockPalette = ['#5f7982', '#527778', '#786e60', '#486670', '#4b736d'];

  let placed = 0;
  let attempts = 0;
  while (placed < rockCount && attempts < rockCount * 10) {
    attempts++;
    const r = 10 + Math.sqrt(rand()) * 98;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -1.2 || !isClearOfZonesAndCorridors(x, z, 14.5)) continue;
    const sx = 1.3 + rand() * 3.2;
    const sy = 0.8 + rand() * 2.2;
    const sz = 1.3 + rand() * 2.8;
    dummy.position.set(x, y + sy * 0.22, z);
    dummy.rotation.set(rand() * 0.35, rand() * Math.PI * 2, rand() * 0.35);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(placed, dummy.matrix);
    color.set(rockPalette[placed % rockPalette.length]);
    rockMesh.setColorAt(placed, color);
    placed++;
  }
  rockMesh.count = placed;
  rockMesh.instanceMatrix.needsUpdate = true;
  if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
  rockMesh.computeBoundingSphere();
  root.add(rockMesh);

  // Scenic natural rock arches flanking inter-zone vistas (never blocking sightlines!)
  const archRockMat = new THREE.MeshStandardMaterial({ color: '#47656f', roughness: 0.92, flatShading: true });
  const naturalArches: [number, number, number, number][] = [
    [-25, -56, 0.35, 1.0],
    [24, -52, -0.45, 0.95],
    [-22, -4, 1.15, 0.88],
    [34, 4, -1.0, 0.96],
  ];
  for (const [ax, az, rotY, sc] of naturalArches) {
    const ay = seabedHeight(ax, az);
    const ag = new THREE.Group();
    ag.position.set(ax, ay - 0.5, az);
    ag.rotation.y = rotY;
    ag.scale.setScalar(sc);
    const span = new THREE.Mesh(new THREE.TorusGeometry(6.8, 1.45, 8, 18, Math.PI), archRockMat);
    ag.add(span);
    root.add(ag);
  }

  // ── 3. Rich Instanced Reef Coral Biodiversity ──
  const coralPalette = ['#fb7185', '#fb923c', '#facc15', '#2dd4bf', '#c084fc', '#38bdf8', '#f472b6', '#f97316'];

  // 3a. Grooved Brain Corals
  const brainCount = quality === 'low' ? 95 : 185;
  const brainGeo = createBrainCoralGeometry();
  const brainMat = new THREE.MeshStandardMaterial({ roughness: 0.68 });
  const brainMesh = new THREE.InstancedMesh(brainGeo, brainMat, brainCount);
  placed = 0;
  attempts = 0;
  while (placed < brainCount && attempts < brainCount * 10) {
    attempts++;
    const r = 6 + Math.sqrt(rand()) * 86;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -2.4 || y < -24 || !isClearOfZonesAndCorridors(x, z, 11.2)) continue;
    const sc = 0.58 + rand() * 1.15;
    dummy.position.set(x, y - 0.05, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    brainMesh.setMatrixAt(placed, dummy.matrix);
    color.set(coralPalette[Math.floor(rand() * coralPalette.length)]);
    brainMesh.setColorAt(placed, color);
    placed++;
  }
  brainMesh.count = placed;
  brainMesh.instanceMatrix.needsUpdate = true;
  if (brainMesh.instanceColor) brainMesh.instanceColor.needsUpdate = true;
  brainMesh.computeBoundingSphere();
  root.add(brainMesh);

  // 3b. Multi-tiered Fluted Table / Plate Corals
  const plateCount = quality === 'low' ? 65 : 120;
  const plateGeo = new THREE.CylinderGeometry(1.28, 0.34, 0.24, 24, 1);
  {
    const pp = plateGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) {
      const px = pp.getX(i);
      const pz = pp.getZ(i);
      const py = pp.getY(i);
      const ang = Math.atan2(pz, px);
      const rad = Math.hypot(px, pz);
      if (rad > 0.55 && py > 0) {
        const wave = 1 + Math.sin(ang * 7) * 0.075 + Math.cos(ang * 3) * 0.04;
        pp.setX(i, px * wave);
        pp.setZ(i, pz * wave);
        pp.setY(i, py + Math.sin(ang * 5) * 0.036);
      }
    }
    plateGeo.computeVertexNormals();
  }
  const plateMat = new THREE.MeshStandardMaterial({ roughness: 0.62 });
  const plateMesh = new THREE.InstancedMesh(plateGeo, plateMat, plateCount * 2);
  placed = 0;
  attempts = 0;
  while (placed < plateCount * 2 - 1 && attempts < plateCount * 10) {
    attempts++;
    const r = 8 + Math.sqrt(rand()) * 78;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -2.8 || y < -22 || !isClearOfZonesAndCorridors(x, z, 11.5)) continue;
    const sc = 0.58 + rand() * 0.95;
    const tint = coralPalette[placed % coralPalette.length];
    dummy.position.set(x, y + sc * 0.42, z);
    dummy.rotation.set((rand() - 0.5) * 0.14, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
    dummy.scale.set(sc * 1.12, sc * 0.95, sc * 1.12);
    dummy.updateMatrix();
    plateMesh.setMatrixAt(placed, dummy.matrix);
    color.set(tint);
    plateMesh.setColorAt(placed, color);
    placed++;

    dummy.position.set(x + (rand() - 0.5) * 0.45, y + sc * 0.92, z + (rand() - 0.5) * 0.45);
    dummy.scale.set(sc * 0.66, sc * 0.85, sc * 0.66);
    dummy.updateMatrix();
    plateMesh.setMatrixAt(placed, dummy.matrix);
    color.set(tint).offsetHSL(0.03, 0.04, 0.08);
    plateMesh.setColorAt(placed, color);
    placed++;
  }
  plateMesh.count = placed;
  plateMesh.instanceMatrix.needsUpdate = true;
  if (plateMesh.instanceColor) plateMesh.instanceColor.needsUpdate = true;
  plateMesh.computeBoundingSphere();
  root.add(plateMesh);

  // 3c. True Branching Staghorn / Elkhorn Antler Corals
  const stagCount = quality === 'low' ? 90 : 175;
  const stagGeo = createStaghornGeometry();
  const stagMat = new THREE.MeshStandardMaterial({ roughness: 0.56 });
  const stagMesh = new THREE.InstancedMesh(stagGeo, stagMat, stagCount);
  placed = 0;
  attempts = 0;
  while (placed < stagCount && attempts < stagCount * 10) {
    attempts++;
    const r = 5 + Math.sqrt(rand()) * 84;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -2.5 || y < -25 || !isClearOfZonesAndCorridors(x, z, 10.5)) continue;
    const sc = 0.72 + rand() * 1.15;
    dummy.position.set(x, y - 0.08, z);
    dummy.rotation.set((rand() - 0.5) * 0.16, rand() * Math.PI * 2, (rand() - 0.5) * 0.16);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    stagMesh.setMatrixAt(placed, dummy.matrix);
    color.set(coralPalette[(placed + 3) % coralPalette.length]);
    stagMesh.setColorAt(placed, color);
    placed++;
  }
  stagMesh.count = placed;
  stagMesh.instanceMatrix.needsUpdate = true;
  if (stagMesh.instanceColor) stagMesh.instanceColor.needsUpdate = true;
  stagMesh.computeBoundingSphere();
  root.add(stagMesh);

  // 3d. Hollowed Tube Sponges
  const spongeCount = quality === 'low' ? 50 : 100;
  const spongeGeo = createTubeSpongeGeometry();
  const spongeMat = new THREE.MeshStandardMaterial({ roughness: 0.72, side: THREE.DoubleSide });
  const spongeMesh = new THREE.InstancedMesh(spongeGeo, spongeMat, spongeCount);
  const spongeCols = ['#a855f7', '#eab308', '#ec4899', '#14b8a6', '#f97316'];
  placed = 0;
  attempts = 0;
  while (placed < spongeCount && attempts < spongeCount * 10) {
    attempts++;
    const r = 7 + Math.sqrt(rand()) * 82;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -2.8 || y < -25 || !isClearOfZonesAndCorridors(x, z, 10.2)) continue;
    const sc = 0.65 + rand() * 0.95;
    dummy.position.set(x, y - 0.05, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    spongeMesh.setMatrixAt(placed, dummy.matrix);
    color.set(spongeCols[placed % spongeCols.length]);
    spongeMesh.setColorAt(placed, color);
    placed++;
  }
  spongeMesh.count = placed;
  spongeMesh.instanceMatrix.needsUpdate = true;
  if (spongeMesh.instanceColor) spongeMesh.instanceColor.needsUpdate = true;
  spongeMesh.computeBoundingSphere();
  root.add(spongeMesh);

  // 3e. Swaying Lacy Gorgonian Sea Fans (alpha-cutout shader!)
  const fanCount = quality === 'low' ? 70 : 135;
  const fanGeo = new THREE.PlaneGeometry(2.1, 2.3, 2, 4);
  fanGeo.translate(0, 1.1, 0);
  const seaFanMat = createSwayFanMaterial(textures.seaFan, 0.24);
  const fanMesh = new THREE.InstancedMesh(fanGeo, seaFanMat, fanCount);
  const fanPalette = ['#f43f5e', '#fb923c', '#e879f9', '#facc15', '#2dd4bf'];
  placed = 0;
  attempts = 0;
  while (placed < fanCount && attempts < fanCount * 10) {
    attempts++;
    const r = 7 + Math.sqrt(rand()) * 80;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -3.2 || y < -24 || !isClearOfZonesAndCorridors(x, z, 10.8)) continue;
    const sc = 0.72 + rand() * 0.9;
    dummy.position.set(x, y - 0.1, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    fanMesh.setMatrixAt(placed, dummy.matrix);
    color.set(fanPalette[placed % fanPalette.length]);
    fanMesh.setColorAt(placed, color);
    placed++;
  }
  fanMesh.count = placed;
  fanMesh.instanceMatrix.needsUpdate = true;
  if (fanMesh.instanceColor) fanMesh.instanceColor.needsUpdate = true;
  fanMesh.computeBoundingSphere();
  root.add(fanMesh);

  // 3f. Swaying Sea Anemones & Starfish resting on sandy floor
  const anemoneCount = quality === 'low' ? 50 : 95;
  const anemoneGeo = createAnemoneGeometry();
  const anemoneMat = createSwayPlantMaterial('#be185d', '#fbcfe8', 0.18);
  const anemoneMesh = new THREE.InstancedMesh(anemoneGeo, anemoneMat, anemoneCount);
  placed = 0;
  attempts = 0;
  while (placed < anemoneCount && attempts < anemoneCount * 10) {
    attempts++;
    const r = 6 + Math.sqrt(rand()) * 72;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -2.5 || y < -21 || !isClearOfZonesAndCorridors(x, z, 9.0)) continue;
    const sc = 0.7 + rand() * 0.85;
    dummy.position.set(x, y - 0.04, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    anemoneMesh.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  anemoneMesh.count = placed;
  anemoneMesh.instanceMatrix.needsUpdate = true;
  anemoneMesh.computeBoundingSphere();
  root.add(anemoneMesh);

  const starCount = quality === 'low' ? 40 : 80;
  const starGeo = createStarfishGeometry();
  const starMat = new THREE.MeshStandardMaterial({ roughness: 0.72 });
  const starMesh = new THREE.InstancedMesh(starGeo, starMat, starCount);
  const starCols = ['#f97316', '#f43f5e', '#fbbf24', '#c084fc'];
  placed = 0;
  attempts = 0;
  while (placed < starCount && attempts < starCount * 10) {
    attempts++;
    const r = 5 + Math.sqrt(rand()) * 72;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -2.2 || y < -22) continue;
    const sc = 0.75 + rand() * 0.85;
    dummy.position.set(x, y + 0.04, z);
    dummy.rotation.set((rand() - 0.5) * 0.14, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    starMesh.setMatrixAt(placed, dummy.matrix);
    color.set(starCols[placed % starCols.length]);
    starMesh.setColorAt(placed, color);
    placed++;
  }
  starMesh.count = placed;
  starMesh.instanceMatrix.needsUpdate = true;
  if (starMesh.instanceColor) starMesh.instanceColor.needsUpdate = true;
  starMesh.computeBoundingSphere();
  root.add(starMesh);

  // ── 4. True Multi-Part Giant Kelp Forest (framed AROUND Experience clearing, zero blocking!) ──
  const kelpCount = quality === 'low' ? 80 : 155;
  const kelpGeo = createGiantKelpGeometry();
  const kelpMat = createSwayPlantMaterial('#14532d', '#34d399', 0.88);
  const kelpMesh = new THREE.InstancedMesh(kelpGeo, kelpMat, kelpCount);
  placed = 0;
  attempts = 0;
  while (placed < kelpCount && attempts < kelpCount * 8) {
    attempts++;
    const inForest = placed < kelpCount * 0.65;
    const x = inForest ? -50 + (rand() - 0.5) * 52 : (rand() - 0.5) * 165;
    const z = inForest ? 22 + (rand() - 0.5) * 50 : (rand() - 0.5) * 165;
    // Carve WIDE open clearing inside Hutan Pengalaman glade & away from ALL biome camera sightlines!
    if (Math.hypot(x + 50, z - 22) < 18.0) continue;
    if (x > -48 && x < -14 && z > 6 && z < 32) continue; // open approach corridor from pier!
    if (Math.hypot(x + 44, z + 34) < 34) continue; // keep Shipwreck amphitheater totally free of kelp!
    if (Math.hypot(x - 44, z + 30) < 32) continue; // keep Crystal Cavern totally free of kelp!
    if (Math.hypot(x - 48, z - 26) < 30) continue; // keep Marble Library totally free of kelp!
    if (Math.hypot(x + 2, z - 52) < 30) continue; // keep Social Cove totally free of kelp!
    if (!isClearOfZonesAndCorridors(x, z, 17.0)) continue;
    const y = seabedHeight(x, z);
    if (y > -7.0) continue;
    const maxScaleY = Math.max(0.35, (-y - 1.8) / 9.8);
    const sc = Math.min(maxScaleY, 0.55 + rand() * 0.88);
    dummy.position.set(x, y - 0.15, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(0.85 + rand() * 0.45, sc, 0.85 + rand() * 0.45);
    dummy.updateMatrix();
    kelpMesh.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  kelpMesh.count = placed;
  kelpMesh.instanceMatrix.needsUpdate = true;
  kelpMesh.computeBoundingSphere();
  root.add(kelpMesh);

  // Dense lush multi-blade Seagrass Beds
  const grassCount = quality === 'low' ? 190 : 380;
  const grassGeo = createSeagrassTuftGeometry();
  const seagrassMat = createSwayPlantMaterial('#14532d', '#4ade80', 0.36);
  const grassMesh = new THREE.InstancedMesh(grassGeo, seagrassMat, grassCount);
  placed = 0;
  attempts = 0;
  while (placed < grassCount && attempts < grassCount * 6) {
    attempts++;
    const r = 4 + Math.sqrt(rand()) * 72;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -3.0 || y < -19.5) continue;
    if (Math.hypot(x + 2, z - 52) < 16 || Math.hypot(x + 2, z - 34) < 11) continue;
    const maxScaleY = Math.max(0.28, (-y - 1.0) / 1.95);
    dummy.position.set(x, y - 0.08, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.setScalar(Math.min(maxScaleY, 0.58 + rand() * 0.88));
    dummy.updateMatrix();
    grassMesh.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  grassMesh.count = placed;
  grassMesh.instanceMatrix.needsUpdate = true;
  grassMesh.computeBoundingSphere();
  root.add(grassMesh);

  // ── 5. Iconic Biome Architectural Landmarks (Open Horseshoe Framing = Zero Obstacle Blocking!) ──
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.marble, roughness: 0.72 });
  const woodWreckMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlank,
    color: '#9c7148',
    emissive: '#26170b',
    emissiveIntensity: 0.32,
    roughness: 0.78,
    metalness: 0.06,
  });
  const darkWreckMat = new THREE.MeshStandardMaterial({ color: '#422c19', roughness: 0.88 });
  const crystalCyanMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.9,
    roughness: 0.14,
    metalness: 0.25,
  });
  const crystalGoldMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 0.8,
    roughness: 0.18,
    metalness: 0.6,
  });
  const warmLanternMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });

  // 5a. Gerbang Profil — Sculpted Coral Welcome Arch at (0, -24)
  const archY = seabedHeight(0, -24);
  const arch = new THREE.Group();
  arch.position.set(0, archY, -24);
  const archRing = new THREE.Mesh(new THREE.TorusGeometry(7.6, 1.05, 12, 32, Math.PI), stoneMat);
  archRing.position.y = 0.6;
  arch.add(archRing);
  const archGlow = new THREE.Mesh(new THREE.TorusGeometry(7.4, 0.13, 8, 36, Math.PI), crystalCyanMat);
  archGlow.position.set(0, 0.6, 0.78);
  arch.add(archGlow);
  for (const sx of [-7.6, 7.6]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.85, 1.4, 10), stoneMat);
    base.position.set(sx, 0.2, 0);
    arch.add(base);
  }
  root.add(arch);

  // 5b. Detailed Sunken Wooden Galleon Shipwreck tucked slightly back at (-53, -36) so project orbs sit unobstructed!
  const shipY = seabedHeight(-53, -36);
  const ship = new THREE.Group();
  ship.position.set(-53, shipY + 1.8, -36);
  ship.rotation.set(0.06, 1.05, -0.14);

  const brassMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.7, roughness: 0.3 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.65, roughness: 0.5 });
  const sailWreckMat = new THREE.MeshStandardMaterial({
    map: textures.wreckSail,
    color: '#d8e4e2',
    roughness: 0.9,
    side: THREE.DoubleSide,
    transparent: true,
    alphaTest: 0.14,
  });

  // Sculpted lofted curved wooden hull (sharp curved bow, rounded flared flanks, high stern transom!)
  const gHullShape = new THREE.Shape();
  gHullShape.moveTo(0, 8.2); // bow (+Z)
  gHullShape.quadraticCurveTo(3.4, 5.2, 3.65, 0.5);
  gHullShape.quadraticCurveTo(3.6, -4.6, 2.55, -7.2);
  gHullShape.lineTo(-2.55, -7.2);
  gHullShape.quadraticCurveTo(-3.6, -4.6, -3.65, 0.5);
  gHullShape.quadraticCurveTo(-3.4, 5.2, 0, 8.2);
  const gHullGeo = new THREE.ExtrudeGeometry(gHullShape, {
    depth: 3.1,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.22,
    bevelSegments: 3,
    curveSegments: 14,
  });
  gHullGeo.rotateX(Math.PI / 2); // XY -> XZ, extrude down into -Y
  {
    const hp = gHullGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < hp.count; i++) {
      const x = hp.getX(i);
      const y = hp.getY(i);
      const z = hp.getZ(i);
      const tBot = THREE.MathUtils.clamp(-y / 3.45, 0, 1);
      // Curved galleon tumblehome/flare tapering toward keel
      hp.setX(i, x * (1.0 - tBot * 0.52));
      // Raised prow & stern sheer curve!
      const sheer = z > 1.5 ? Math.pow((z - 1.5) / 6.8, 1.8) * 1.45 : z < -2.0 ? Math.pow((-2.0 - z) / 5.4, 1.7) * 1.8 : 0;
      hp.setY(i, y + 1.5 + sheer);
    }
    gHullGeo.computeVertexNormals();
  }
  const gHull = new THREE.Mesh(gHullGeo, woodWreckMat);
  ship.add(gHull);

  // Curved exposed ribs arching along deck
  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(3.25 - Math.abs(i) * 0.22, 0.16, 6, 16, Math.PI), darkWreckMat);
    rib.position.set(0, 1.6, i * 1.85);
    rib.rotation.z = Math.PI;
    ship.add(rib);
  }

  // Ornate stepped stern captain's castle with arched roof overhang & glowing windows
  const sternBase = new THREE.Mesh(new THREE.BoxGeometry(4.9, 2.35, 3.85), woodWreckMat);
  sternBase.position.set(0, 2.85, -5.0);
  ship.add(sternBase);
  const sternTrimMid = new THREE.Mesh(new THREE.BoxGeometry(5.22, 0.24, 4.18), darkWreckMat);
  sternTrimMid.position.set(0, 2.15, -5.0);
  ship.add(sternTrimMid);
  const sternRail = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.22, 4.35), darkWreckMat);
  sternRail.position.set(0, 4.08, -5.0);
  ship.add(sternRail);
  const sternArchRoof = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 3.8, 14, 1, false, 0, Math.PI), darkWreckMat);
  sternArchRoof.rotation.z = Math.PI / 2;
  sternArchRoof.rotation.y = Math.PI / 2;
  sternArchRoof.scale.set(0.32, 1, 1);
  sternArchRoof.position.set(0, 4.16, -5.0);
  ship.add(sternArchRoof);
  for (const wx of [-1.45, 0, 1.45]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.15, 0.18), darkWreckMat);
    frame.position.set(wx, 3.05, -6.96);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.9), warmLanternMat);
    glass.position.set(wx, 3.05, -7.08);
    glass.rotation.y = Math.PI;
    ship.add(frame, glass);
  }
  // Stern railing posts
  for (let r = -2; r <= 2; r++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.85, 5), darkWreckMat);
    post.position.set(r * 1.18, 4.58, -6.95);
    ship.add(post);
  }
  const sternCapRail = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 0.18), darkWreckMat);
  sternCapRail.position.set(0, 5.02, -6.95);
  ship.add(sternCapRail);

  // Warm glowing brass porthole lanterns along BOTH flanks
  for (const sx of [-3.32, 3.32]) {
    for (const sz of [-2.4, 0.0, 2.4, 4.4]) {
      const bz = Math.abs(sz) > 3 ? sx * 0.85 : sx;
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.08, 8, 14), brassMat);
      bezel.position.set(bz, 0.85, sz);
      bezel.rotation.y = Math.PI / 2;
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.3, 12), warmLanternMat);
      glass.position.set(bz + (sx > 0 ? 0.03 : -0.03), 0.85, sz);
      glass.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      ship.add(bezel, glass);
    }
  }

  // Bowsprit + dolphin-striker spar
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.28, 6.8, 8), darkWreckMat);
  bowsprit.position.set(0, 3.35, 9.6);
  bowsprit.rotation.x = 1.24;
  ship.add(bowsprit);

  // Main broken mast + crow's nest + yardarms + tattered curved billowing sail + fore mast stub
  const mainMast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 12.6, 10), darkWreckMat);
  mainMast.position.set(0, 6.8, -0.4);
  mainMast.rotation.z = 0.14;
  ship.add(mainMast);
  const crowsNest = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.96, 0.82, 10), darkWreckMat);
  crowsNest.position.set(-0.62, 10.1, -0.4);
  ship.add(crowsNest);
  const yardArm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 7.8, 8), darkWreckMat);
  yardArm.position.set(-0.55, 8.2, -0.15);
  yardArm.rotation.z = 1.48;
  ship.add(yardArm);
  const tatteredGeo = new THREE.PlaneGeometry(6.2, 4.2, 6, 4);
  {
    const sp = tatteredGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) {
      const y = sp.getY(i);
      const x = sp.getX(i);
      // Billowing curve + subtle tattered bottom edge
      sp.setZ(i, Math.cos(x * 0.42) * 0.68 + Math.sin(y * 0.72) * 0.25);
      if (y < -1.5) sp.setY(i, y + Math.sin(x * 2.2) * 0.35);
    }
    tatteredGeo.computeVertexNormals();
  }
  const tatteredSail = new THREE.Mesh(tatteredGeo, sailWreckMat);
  tatteredSail.position.set(-0.35, 6.1, 0.18);
  tatteredSail.rotation.y = 0.14;
  ship.add(tatteredSail);

  const foreMast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 6.4, 8), darkWreckMat);
  foreMast.position.set(0.2, 4.6, 4.2);
  foreMast.rotation.z = -0.22;
  ship.add(foreMast);

  // Heavy iron anchor hanging from starboard bow with draped chain
  const anchorG = new THREE.Group();
  anchorG.position.set(2.85, -1.35, 5.2);
  anchorG.rotation.set(0.25, 0.6, 0.35);
  anchorG.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.2, 6), ironMat));
  const aBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.18), ironMat);
  aBar.position.y = 0.72;
  const aArc = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.13, 6, 12, Math.PI), ironMat);
  aArc.position.y = -0.5;
  aArc.rotation.z = Math.PI;
  anchorG.add(aBar, aArc);
  ship.add(anchorG);
  for (let c = 0; c < 6; c++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 5, 10), ironMat);
    link.position.set(2.65 + Math.sin(c * 0.4) * 0.12, 0.9 - c * 0.36, 5.05);
    link.rotation.y = c % 2 === 0 ? 0 : Math.PI / 2;
    ship.add(link);
  }

  // Open ornate wooden/brass treasure chest overflowing with gold!
  const chestG = new THREE.Group();
  chestG.position.set(4.9, -1.35, 2.5);
  chestG.rotation.y = -0.55;
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.05, 1.28), darkWreckMat);
  const cTrim = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.14, 1.36), brassMat);
  cTrim.position.y = 0.46;
  const cLid = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 1.9, 12, 1, false, 0, Math.PI), darkWreckMat);
  cLid.rotation.z = Math.PI / 2;
  cLid.rotation.y = 0.6;
  cLid.position.set(0, 0.88, -0.52);
  const goldMound = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 8), crystalGoldMat);
  goldMound.scale.set(1.15, 0.48, 0.72);
  goldMound.position.y = 0.56;
  chestG.add(cBase, cTrim, cLid, goldMound);
  ship.add(chestG);

  // Coral overgrowth clinging to wreck hull
  const wreckCoralMat = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.7 });
  const wc1 = new THREE.Mesh(stagGeo, wreckCoralMat);
  wc1.position.set(-2.9, 1.2, 1.6);
  wc1.scale.setScalar(0.85);
  const wc2 = new THREE.Mesh(brainGeo, new THREE.MeshStandardMaterial({ color: '#2dd4bf', roughness: 0.7 }));
  wc2.position.set(2.4, 1.4, -1.5);
  wc2.scale.setScalar(0.72);
  ship.add(wc1, wc2);

  // Warm-vs-cool lighting around galleon wreck
  const shipKeyLight = new THREE.PointLight('#fbbf24', 52, 28, 1.35);
  shipKeyLight.position.set(5.2, 1.2, 3.2);
  const shipRimLight = new THREE.PointLight('#38bdf8', 48, 38, 1.3);
  shipRimLight.position.set(-3.0, 7.5, 6.0);
  ship.add(shipKeyLight, shipRimLight);
  root.add(ship);

  // 5c. Crystal Trophy Cavern Spires — pushed cleanly behind trophies as a glowing East backdrop crescent!
  const achY = seabedHeight(44, -30);
  const crystalGroup = new THREE.Group();
  crystalGroup.position.set(44, achY, -30);
  for (let i = 0; i < 8; i++) {
    // Rear East semicircle (-PI*0.42 to +PI*0.42) well behind the trophy pedestals!
    const a = -Math.PI * 0.42 + (i / 7) * Math.PI * 0.84;
    const rad = 18.5 + (i % 2) * 3.2;
    const h = 5.4 + (i % 3) * 2.6;
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(1.42, 0), i % 2 === 0 ? crystalGoldMat : crystalCyanMat);
    spire.position.set(Math.cos(a) * rad, h * 0.46, Math.sin(a) * rad);
    spire.scale.set(0.92, h * 0.46, 0.92);
    spire.rotation.set((rand() - 0.5) * 0.25, a, (rand() - 0.5) * 0.25);
    crystalGroup.add(spire);
  }
  const achLight = new THREE.PointLight('#fbbf24', 58, 38, 1.35);
  achLight.position.set(0, 6.5, 0);
  crystalGroup.add(achLight);
  root.add(crystalGroup);

  // 5d. Ancient Atlantean Marble Library — open rear semicircle opening completely toward NW camera stop!
  const eduY = seabedHeight(48, 26);
  const ruins = new THREE.Group();
  ruins.position.set(48, eduY, 26);
  const colGeo = new THREE.CylinderGeometry(0.64, 0.78, 9.2, 16);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.30 + (i / 6) * Math.PI * 1.0;
    const broken = i === 3;
    const cx = Math.cos(a) * 14.0;
    const cz = Math.sin(a) * 14.0;
    const col = new THREE.Mesh(colGeo, stoneMat);
    col.position.set(cx, broken ? 2.4 : 4.5, cz);
    if (broken) {
      col.scale.y = 0.56;
      col.rotation.z = 0.14;
    }
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 2.2), stoneMat);
    base.position.set(cx, 0.35, cz);
    ruins.add(col, base);
    if (!broken) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.55, 2.15), stoneMat);
      cap.position.set(cx, 9.2, cz);
      ruins.add(cap);
    }
  }
  const runeRingMat = new THREE.MeshBasicMaterial({ color: '#a78bfa', transparent: true, opacity: 0.76 });
  const runeRing = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.14, 8, 48), runeRingMat);
  runeRing.rotation.x = Math.PI / 2;
  runeRing.position.y = 1.4;
  ruins.add(runeRing);
  const eduLight = new THREE.PointLight('#a78bfa', 55, 38, 1.3);
  eduLight.position.set(0, 7.5, 0);
  ruins.add(eduLight);
  root.add(ruins);

  // 5e. Abyssal Hydrothermal Vents — rear amphitheater crescent opening wide toward south (+Z) approach!
  const trenchY = seabedHeight(0, -78);
  const ventGroup = new THREE.Group();
  ventGroup.position.set(0, trenchY, -78);
  const ventMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.94, flatShading: true });
  for (let i = 0; i < 7; i++) {
    // Back northern arc (-PI to 0 in XZ -> z < 0) right behind the two-tier skills amphitheater!
    const a = -Math.PI * 0.92 + (i / 6) * Math.PI * 0.84;
    const rad = 16.5 + (i % 2) * 3.0;
    const h = 7.2 + (i % 3) * 2.8;
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 2.3, h, 8), ventMat);
    vent.position.set(Math.cos(a) * rad, h / 2, Math.sin(a) * rad);
    ventGroup.add(vent);
    const capGlow = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), crystalCyanMat);
    capGlow.position.set(Math.cos(a) * rad, h + 0.15, Math.sin(a) * rad);
    ventGroup.add(capGlow);
  }
  const trenchLight = new THREE.PointLight('#22d3ee', 95, 58, 1.3);
  trenchLight.position.set(0, 10, 4);
  ventGroup.add(trenchLight);
  root.add(ventGroup);

  // ── 6. Guiding Bioluminescent Seabed Current Breadcrumbs ──
  const pathRoutes: [number, number, number, number][] = [
    [-4, -4, 0, -24],
    [0, -24, -44, -34],
    [0, -24, 44, -30],
    [0, -24, 0, -78],
    [-4, 2, -50, 22],
    [4, 4, 48, 26],
    [-2, 4, -2, 52],
  ];
  const dotMat = new THREE.MeshBasicMaterial({ color: '#67e8f9', transparent: true, opacity: 0.62 });
  const dotGeo = new THREE.SphereGeometry(0.28, 8, 8);
  const pathDots: THREE.Mesh[] = [];
  for (const [x1, z1, x2, z2] of pathRoutes) {
    const steps = 6;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const x = x1 + (x2 - x1) * t;
      const z = z1 + (z2 - z1) * t;
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.set(x, seabedHeight(x, z) + 0.55, z);
      root.add(dot);
      pathDots.push(dot);
    }
  }

  // ── 7. Volumetric Slanted Sunbeam God-Ray Shafts (aligned toward SUN_DIRECTION!) ──
  const godRayMat = createGodRayMaterial();
  const rayGeo = new THREE.PlaneGeometry(14, 38);
  const rayPositions: [number, number, number][] = [
    [-6, -15, -8],
    [4, -15, -26],
    [-38, -16, -32],
    [38, -16, -28],
    [-46, -17, 20],
    [42, -17, 22],
    [-2, -13, 46],
    [14, -14, -12],
    [-16, -16, -18],
    [18, -15, 6],
  ];
  const sunTilt = Math.atan2(SUN_DIRECTION.x, SUN_DIRECTION.y) * 0.48;
  for (let i = 0; i < rayPositions.length; i++) {
    const [rx, ry, rz] = rayPositions[i];
    const ray = new THREE.Mesh(rayGeo, godRayMat);
    ray.position.set(rx, ry, rz);
    ray.rotation.z = sunTilt;
    ray.rotation.y = (i / rayPositions.length) * Math.PI * 0.85;
    root.add(ray);
  }

  // ── 8. Interactive Golden Pearl Boost Rings (strictly on open corridors — ZERO spawn, badge, or postcard framing overlap!) ──
  const pearlSpecs: [number, number, number][] = [
    [-22, -7.2, -15],   // open western reef corridor far off spawn frame
    [22, -7.2, -15],    // open eastern reef corridor far off spawn frame
    [-26, -9.2, -16],   // outer corridor approaching Shipwreck
    [-36, -10.2, -6],   // southern reef corridor into Projects
    [20, -9.6, -16],    // open corridor approaching Crystal Cavern
    [30, -10.2, -6],    // side corridor to Achievements
    [-22, -9.5, 10],    // corridor to Kelp Forest
    [-28, -10.2, 42],   // outer edge of Kelp Forest
    [24, -10.5, 6],     // corridor to Ancient Library
    [26, -11.2, 38],    // outer approach to Education
    [-2, -5.2, 18],     // open corridor heading toward Social Cove (clear of buoys!)
    [0, -13.0, -40],    // descending entrance into Abyssal Trench (well behind camera at -55!)
  ];
  const pearlRings: PearlRing[] = [];
  const ringMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 1.0,
    metalness: 0.65,
    roughness: 0.2,
  });
  const pearlCoreMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fde68a',
    emissiveIntensity: 1.25,
    roughness: 0.1,
  });
  const ringGeo = new THREE.TorusGeometry(2.1, 0.11, 12, 32);
  const pearlCoreGeo = new THREE.SphereGeometry(0.38, 14, 14);
  const pearlHaloMat = new THREE.SpriteMaterial({
    map: textures.glowSprite,
    color: '#fde047',
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  for (const [px, py, pz] of pearlSpecs) {
    const g = new THREE.Group();
    g.position.set(px, py, pz);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    const core = new THREE.Mesh(pearlCoreGeo, pearlCoreMat);
    const halo = new THREE.Sprite(pearlHaloMat);
    halo.scale.set(3.4, 3.4, 1);
    g.add(ring, core, halo);
    root.add(g);
    pearlRings.push({ mesh: g, position: new THREE.Vector3(px, py, pz), collected: false });
  }

  // ── 9. Rising Bubble Particles & Marine Snow Plankton ──
  const bubbleCount = quality === 'low' ? 140 : 280;
  const bubblePositions = new Float32Array(bubbleCount * 3);
  const bubbleSpeeds = new Float32Array(bubbleCount);
  for (let i = 0; i < bubbleCount; i++) {
    const inVent = i < bubbleCount * 0.35;
    let bx = 0;
    let bz = 0;
    let floor = -5;
    for (let tries = 0; tries < 8; tries++) {
      bx = inVent ? (rand() - 0.5) * 32 : (rand() - 0.5) * 145;
      bz = inVent ? -78 + (rand() - 0.5) * 26 : (rand() - 0.5) * 145;
      floor = seabedHeight(bx, bz);
      if (floor < -1.5) break;
    }
    if (floor >= -1.5) {
      bx = 0;
      bz = -16;
      floor = seabedHeight(bx, bz);
    }
    bubblePositions[i * 3] = bx;
    bubblePositions[i * 3 + 1] = floor + rand() * Math.max(2, -floor - 0.5);
    bubblePositions[i * 3 + 2] = bz;
    bubbleSpeeds[i] = 1.2 + rand() * 2.4;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePositions, 3));
  const bubbleMat = new THREE.PointsMaterial({
    map: textures.bubbleSprite,
    size: 0.62,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const bubbles = new THREE.Points(bubbleGeo, bubbleMat);
  root.add(bubbles);

  // Drifting marine snow plankton specks
  const snowCount = quality === 'low' ? 320 : 640;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (rand() - 0.5) * 170;
    snowPos[i * 3 + 1] = -1 - rand() * 34;
    snowPos[i * 3 + 2] = (rand() - 0.5) * 170;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    map: textures.glowSprite,
    size: 0.36,
    color: '#bae6fd',
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const snow = new THREE.Points(snowGeo, snowMat);
  root.add(snow);

  // ── 10. Subtle Glowing Outer Current Perimeter Ring (tucked softly near seabed so no bright sky band!) ──
  const boundaryRingMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.08 });
  const boundaryRing = new THREE.Mesh(new THREE.TorusGeometry(WORLD_RADIUS - 3, 0.14, 6, 96), boundaryRingMat);
  boundaryRing.rotation.x = Math.PI / 2;
  boundaryRing.position.y = -18;
  root.add(boundaryRing);

  return {
    root,
    seabedMat,
    kelpMat,
    seagrassMat,
    seaFanMat,
    godRayMat,
    pearlRings,
    resetPearls() {
      for (const p of pearlRings) {
        p.collected = false;
        p.mesh.visible = true;
      }
    },
    update(time, dt, fogColor, fogNear, fogFar) {
      const safeDt = Math.min(dt, 0.05);
      for (const mat of [seabedMat, kelpMat, seagrassMat, seaFanMat, anemoneMat]) {
        mat.uniforms.uTime.value = time;
        mat.uniforms.uFogColor.value.copy(fogColor);
        mat.uniforms.uFogNear.value = fogNear;
        mat.uniforms.uFogFar.value = fogFar;
      }

      godRayMat.uniforms.uTime.value = time;
      runeRing.rotation.z = time * 0.35;

      for (let i = 0; i < pathDots.length; i++) {
        const s = 0.8 + Math.sin(time * 2.8 - i * 0.45) * 0.25;
        pathDots[i].scale.setScalar(s);
      }

      for (let i = 0; i < pearlRings.length; i++) {
        const p = pearlRings[i];
        if (!p.collected) {
          p.mesh.rotation.y = time * 0.9 + i * 0.5;
          p.mesh.position.y = p.position.y + Math.sin(time * 1.8 + i) * 0.35;
        }
      }

      const bAttr = bubbleGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < bubbleCount; i++) {
        let y = bAttr.getY(i) + bubbleSpeeds[i] * safeDt;
        const x = bAttr.getX(i) + Math.sin(time * 2.1 + i) * 0.008;
        if (y > -0.3) {
          y = seabedHeight(x, bAttr.getZ(i)) + 0.5;
        }
        bAttr.setXY(i, x, y);
      }
      bAttr.needsUpdate = true;

      snow.rotation.y = Math.sin(time * 0.05) * 0.08;
    },
    dispose() {
      const geos = new Set<THREE.BufferGeometry>();
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          geos.add(obj.geometry);
        }
      });
      geos.forEach((g) => g.dispose());
      seabedMat.dispose();
      kelpMat.dispose();
      seagrassMat.dispose();
      seaFanMat.dispose();
      anemoneMat.dispose();
      godRayMat.dispose();
      rockMat.dispose();
      archRockMat.dispose();
      brainMat.dispose();
      plateMat.dispose();
      stagMat.dispose();
      spongeMat.dispose();
      starMat.dispose();
      stoneMat.dispose();
      woodWreckMat.dispose();
      darkWreckMat.dispose();
      brassMat.dispose();
      ironMat.dispose();
      sailWreckMat.dispose();
      warmLanternMat.dispose();
      wreckCoralMat.dispose();
      crystalCyanMat.dispose();
      crystalGoldMat.dispose();
      ventMat.dispose();
      dotMat.dispose();
      ringMat.dispose();
      pearlCoreMat.dispose();
      pearlHaloMat.dispose();
      bubbleMat.dispose();
      snowMat.dispose();
      runeRingMat.dispose();
      boundaryRingMat.dispose();
    },
  };
}
