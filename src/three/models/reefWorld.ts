import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { OCEAN_ZONES } from '../../lib/portfolioStore';
import {
  CAVE_CENTER,
  CAVE_FLOOR_Y,
  isInsideCave,
  isInsideCaveTunnel,
  mulberry32,
  seabedHeight,
  TERRAIN_SIZE,
} from '../noise';
import type { ColliderRegistry } from '../colliders';
import { createGodRayMaterial, createSeabedMaterial, createSwayFanMaterial, createSwayPlantMaterial, SUN_DIRECTION } from '../shaders';
import type { ProceduralTexturePack } from '../textures';

export interface OceanCoin {
  id: number;
  mesh: THREE.Mesh;
  position: THREE.Vector3;
  collected: boolean;
  value: number; // XP & coin value
  phase: number;
}

export interface ReefWorldController {
  root: THREE.Group;
  seabedMat: THREE.ShaderMaterial;
  kelpMat: THREE.ShaderMaterial;
  seagrassMat: THREE.ShaderMaterial;
  seaFanMat: THREE.ShaderMaterial;
  godRayMat: THREE.ShaderMaterial;
  coins: OceanCoin[];
  resetCoins: () => void;
  update: (
    time: number,
    dt: number,
    fogColor: THREE.Color,
    fogNear: number,
    fogFar: number,
    causticMul?: number,
    godRayMul?: number,
    nightAmt?: number,
    lightning?: number,
    sunColor?: THREE.Color
  ) => void;
  dispose: () => void;
}

function prepGeo(geo: THREE.BufferGeometry, keepUv = false): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!keepUv) g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

function createStaghornGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const addBranch = (base: THREE.Vector3, dir: THREE.Vector3, len: number, rBot: number, rTop: number) => {
    const cyl = new THREE.CylinderGeometry(rTop, rBot, len, 6, 1);
    cyl.translate(0, len / 2, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    cyl.applyMatrix4(new THREE.Matrix4().compose(base, quat, new THREE.Vector3(1, 1, 1)));
    parts.push(prepGeo(cyl));
    cyl.dispose();
    return base.clone().addScaledVector(dir.clone().normalize(), len);
  };
  const top = addBranch(new THREE.Vector3(), new THREE.Vector3(0.05, 1, 0.03), 0.72, 0.16, 0.12);
  for (const d of [
    new THREE.Vector3(0.62, 0.85, 0.25),
    new THREE.Vector3(-0.58, 0.92, 0.3),
    new THREE.Vector3(0.18, 0.88, -0.64),
    new THREE.Vector3(-0.22, 0.82, 0.58),
  ]) {
    const mid = addBranch(top.clone().add(new THREE.Vector3(0, -0.18, 0)), d, 0.82, 0.11, 0.072);
    addBranch(mid, d.clone().add(new THREE.Vector3(0.32, 0.55, -0.18)), 0.52, 0.068, 0.04);
    addBranch(mid, d.clone().add(new THREE.Vector3(-0.28, 0.62, 0.24)), 0.46, 0.065, 0.038);
  }
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

function createBrainCoralGeometry(): THREE.BufferGeometry {
  const geo = new THREE.DodecahedronGeometry(0.95, 2);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = Math.max(-0.15, p.getY(i)), z = p.getZ(i);
    const groove = Math.sin(x * 6.5) * Math.cos(z * 6.5) * 0.08 + 1.0;
    p.setXYZ(i, x * groove * 1.1, y * 0.85, z * groove * 1.05);
  }
  geo.computeVertexNormals();
  return geo;
}

function createGiantKelpGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const totalH = 10.5;
  const stem = new THREE.CylinderGeometry(0.055, 0.098, totalH, 6, 10);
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

  for (let b = 0; b < 14; b++) {
    const t = 0.14 + (b / 14) * 0.84;
    const by = t * totalH;
    const sx = Math.sin(t * Math.PI * 2.2) * 0.18;
    const sz = Math.cos(t * Math.PI * 1.6) * 0.12;
    const yaw = b * 2.35;
    const bladeLen = 1.55 + Math.sin(t * Math.PI) * 0.95;
    const bladeGeo = new THREE.PlaneGeometry(bladeLen, 0.48, 5, 1);
    bladeGeo.rotateX(-Math.PI / 2);
    const bp = bladeGeo.attributes.position as THREE.BufferAttribute;
    const buv = bladeGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < bp.count; i++) {
      const u = THREE.MathUtils.clamp((bp.getX(i) + bladeLen / 2) / bladeLen, 0, 1);
      bp.setX(i, u * bladeLen);
      bp.setZ(i, bp.getZ(i) * (Math.sin(Math.pow(u, 0.7) * Math.PI) * 0.95 + 0.06));
      bp.setY(i, Math.sin(u * Math.PI) * 0.16 - u * u * 0.42);
      buv.setY(i, THREE.MathUtils.clamp(t + u * 0.04, 0, 1));
    }
    bladeGeo.rotateZ(0.18);
    bladeGeo.rotateY(yaw);
    bladeGeo.translate(sx + Math.cos(yaw) * 0.12, by, sz - Math.sin(yaw) * 0.12);
    parts.push(prepGeo(bladeGeo, true));
    bladeGeo.dispose();
  }
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

function createSeagrassTuftGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.PlaneGeometry(0.24, 1.9, 1, 4);
    const bp = blade.attributes.position as THREE.BufferAttribute;
    const buv = blade.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < bp.count; i++) {
      const t = (bp.getY(i) + 0.95) / 1.9;
      bp.setX(i, bp.getX(i) * (1 - t * 0.88));
      bp.setZ(i, Math.sin(t * 1.4) * 0.24);
      buv.setY(i, t);
    }
    blade.translate((b - 1.5) * 0.16, 0.95, b % 2 === 0 ? 0.1 : -0.1);
    blade.rotateY((b / 4) * Math.PI + 0.2);
    parts.push(prepGeo(blade, true));
    blade.dispose();
  }
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

function createStarfishGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const center = new THREE.SphereGeometry(0.22, 6, 5);
  center.scale(1, 0.35, 1);
  parts.push(prepGeo(center));
  center.dispose();
  for (let a = 0; a < 5; a++) {
    const arm = new THREE.ConeGeometry(0.14, 0.56, 5);
    arm.scale(1, 1, 0.42);
    arm.rotateX(Math.PI / 2);
    arm.translate(0, 0.03, 0.34);
    arm.rotateY((a / 5) * Math.PI * 2);
    parts.push(prepGeo(arm));
    arm.dispose();
  }
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

export function createReefWorld(
  textures: ProceduralTexturePack,
  colliders: ColliderRegistry,
  quality: 'high' | 'medium' | 'low'
): ReefWorldController {
  const root = new THREE.Group();
  root.name = 'OceanReefWorld';
  const rand = mulberry32(2026);

  // ── 1. Expanded Stylized Seabed Terrain (540m x 540m!) ──
  const segs = quality === 'low' ? 92 : quality === 'medium' ? 124 : 156;
  const terrainGeo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    posAttr.setY(i, seabedHeight(posAttr.getX(i), posAttr.getZ(i)));
  }
  terrainGeo.computeVertexNormals();
  const seabedMat = createSeabedMaterial();
  const terrainMesh = new THREE.Mesh(terrainGeo, seabedMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  const distToSegment = (px: number, pz: number, ax: number, az: number, bx: number, bz: number): number => {
    const abx = bx - ax, abz = bz - az;
    const lenSq = abx * abx + abz * abz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
    return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
  };

  const isClearOfZones = (x: number, z: number, pad = 12, isRock = false): boolean => {
    if (isInsideCave(x, z) || isInsideCaveTunnel(x, z)) return false;
    for (const zItem of OCEAN_ZONES) {
      if (Math.hypot(x - zItem.x, z - zItem.z) < pad) return false;
    }
    // Keep pier -> Gerbang Profil corridor crystal clear
    if (Math.abs(x + 1.5) < 7.5 && z < 4 && z > -28) return false;
    // Keep Shipwreck amphitheater + SE arrival sightline unobstructed for galleon hull & crates!
    if (distToSegment(x, z, -28, -16, -62, -40) < (isRock ? 14.5 : 10.5)) return false;
    if (Math.hypot(x + 62, z + 40) < (isRock ? 29.0 : 18.0)) return false;
    // Keep Social Cove open bay & arrival sightline crystal clear for all 5 sculptures!
    if (distToSegment(x, z, -6, 38, -6, 70) < (isRock ? 16.5 : 12.5)) return false;
    if (Math.hypot(x + 6, z - 64) < (isRock ? 22.0 : 16.0)) return false;
    // Keep Marble Ruins interior & open southern approach sightline clear!
    if (distToSegment(x, z, 60, 74, 72, 46) < (isRock ? 12.0 : 9.0)) return false;
    if (Math.hypot(x - 72, z - 46) < (isRock ? 21.5 : 15.0)) return false;
    // Keep Kelp Forest glade & eastern entrance sightline clear of boulders!
    if (distToSegment(x, z, -32, 30, -66, 30) < (isRock ? 11.5 : 8.5)) return false;
    return true;
  };

  // ── 2. Solid Reef Boulders (with real sphere colliders for nearby boulders!) ──
  const rockCount = quality === 'low' ? 120 : 210;
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const rockMat = new THREE.MeshStandardMaterial({ color: '#6b828e', roughness: 0.92, flatShading: true });
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const rockPalette = ['#546e7a', '#4a6b70', '#6d6860', '#455a64', '#4e6e68'];

  let placed = 0;
  for (let att = 0; att < rockCount * 8 && placed < rockCount; att++) {
    const r = 16 + Math.sqrt(rand()) * 155;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    // Keep shallow beach edge & landmark sightlines clean & natural!
    if (y > -1.5 || !isClearOfZones(x, z, 15.5, true)) continue;
    const sx = 1.6 + rand() * 3.8;
    const sy = 1.0 + rand() * 2.5;
    const sz = 1.5 + rand() * 3.4;
    dummy.position.set(x, y + sy * 0.2, z);
    dummy.rotation.set(rand() * 0.3, rand() * Math.PI * 2, rand() * 0.3);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(placed, dummy.matrix);
    color.set(rockPalette[placed % rockPalette.length]);
    rockMesh.setColorAt(placed, color);
    if (y < -3.2) {
      colliders.addSphere(`rock-${placed}`, x, y + sy * 0.2, z, Math.max(sx, sz) * 0.72, 'rock');
    }
    placed++;
  }
  rockMesh.count = placed;
  rockMesh.instanceMatrix.needsUpdate = true;
  if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
  root.add(rockMesh);

  const isGentleSlope = (x: number, z: number): boolean => {
    const dx = seabedHeight(x + 1.5, z) - seabedHeight(x - 1.5, z);
    const dz = seabedHeight(x, z + 1.5) - seabedHeight(x, z - 1.5);
    return Math.hypot(dx, dz) / 3.0 < 0.34;
  };

  // ── 3. Strict Depth-Zoned Coral Reefs (NO CORAL in shallow sandy beach y > -3.8!) ──
  const coralPalette = ['#fb7185', '#fb923c', '#facc15', '#2dd4bf', '#c084fc', '#38bdf8', '#f472b6'];

  // 3a. Brain Corals (-3.8 to -22m)
  const brainCount = quality === 'low' ? 110 : 210;
  const brainGeo = createBrainCoralGeometry();
  const brainMat = new THREE.MeshStandardMaterial({ roughness: 0.76, flatShading: true });
  const brainMesh = new THREE.InstancedMesh(brainGeo, brainMat, brainCount);
  placed = 0;
  for (let att = 0; att < brainCount * 10 && placed < brainCount; att++) {
    const r = 14 + Math.sqrt(rand()) * 145;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -3.8 || y < -22 || !isClearOfZones(x, z, 11.5) || !isGentleSlope(x, z)) continue;
    const sc = 0.65 + rand() * 1.25;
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
  root.add(brainMesh);

  // 3b. Branching Staghorn Corals (-4.2 to -21m)
  const stagCount = quality === 'low' ? 105 : 195;
  const stagGeo = createStaghornGeometry();
  const stagMat = new THREE.MeshStandardMaterial({ roughness: 0.68, flatShading: true });
  const stagMesh = new THREE.InstancedMesh(stagGeo, stagMat, stagCount);
  placed = 0;
  for (let att = 0; att < stagCount * 10 && placed < stagCount; att++) {
    const r = 16 + Math.sqrt(rand()) * 140;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -4.2 || y < -21 || !isClearOfZones(x, z, 11) || !isGentleSlope(x, z)) continue;
    const sc = 0.78 + rand() * 1.2;
    dummy.position.set(x, y - 0.08, z);
    dummy.rotation.set((rand() - 0.5) * 0.14, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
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
  root.add(stagMesh);

  // 3c. Fluted Table Corals with sturdy reef stalks seated solidly in sand (-4.5 to -20m)
  const plateCount = quality === 'low' ? 70 : 135;
  const plateParts: THREE.BufferGeometry[] = [];
  const capGeo = new THREE.CylinderGeometry(1.42, 0.42, 0.28, 16, 1);
  capGeo.translate(0, 0.72, 0);
  const stalkGeo = new THREE.CylinderGeometry(0.32, 0.56, 1.15, 10, 1);
  stalkGeo.translate(0, 0.14, 0);
  plateParts.push(prepGeo(capGeo), prepGeo(stalkGeo));
  capGeo.dispose();
  stalkGeo.dispose();
  const plateGeo = mergeGeometries(plateParts, false)!;
  plateParts.forEach((p) => p.dispose());
  plateGeo.computeVertexNormals();
  const plateMat = new THREE.MeshStandardMaterial({ roughness: 0.72, flatShading: true });
  const plateMesh = new THREE.InstancedMesh(plateGeo, plateMat, plateCount);
  placed = 0;
  for (let att = 0; att < plateCount * 10 && placed < plateCount; att++) {
    const r = 16 + Math.sqrt(rand()) * 135;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -4.5 || y < -20 || !isClearOfZones(x, z, 12) || !isGentleSlope(x, z)) continue;
    const sc = 0.7 + rand() * 1.1;
    dummy.position.set(x, y - 0.12, z);
    dummy.rotation.set((rand() - 0.5) * 0.1, rand() * Math.PI * 2, (rand() - 0.5) * 0.1);
    dummy.scale.set(sc * 1.12, sc, sc * 1.12);
    dummy.updateMatrix();
    plateMesh.setMatrixAt(placed, dummy.matrix);
    color.set(coralPalette[placed % coralPalette.length]);
    plateMesh.setColorAt(placed, color);
    placed++;
  }
  plateMesh.count = placed;
  plateMesh.instanceMatrix.needsUpdate = true;
  if (plateMesh.instanceColor) plateMesh.instanceColor.needsUpdate = true;
  root.add(plateMesh);

  // 3d. Lacy Gorgonian Sea Fans (-4.8 to -24m)
  const fanCount = quality === 'low' ? 75 : 145;
  const fanGeo = new THREE.PlaneGeometry(2.1, 2.3, 2, 4);
  fanGeo.translate(0, 1.1, 0);
  const seaFanMat = createSwayFanMaterial(textures.seaFan, 0.24);
  const fanMesh = new THREE.InstancedMesh(fanGeo, seaFanMat, fanCount);
  placed = 0;
  for (let att = 0; att < fanCount * 10 && placed < fanCount; att++) {
    const r = 18 + Math.sqrt(rand()) * 130;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -4.8 || y < -24 || !isClearOfZones(x, z, 11)) continue;
    dummy.position.set(x, y - 0.1, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.75 + rand() * 0.9);
    dummy.updateMatrix();
    fanMesh.setMatrixAt(placed, dummy.matrix);
    color.set(coralPalette[(placed + 1) % coralPalette.length]);
    fanMesh.setColorAt(placed, color);
    placed++;
  }
  fanMesh.count = placed;
  fanMesh.instanceMatrix.needsUpdate = true;
  if (fanMesh.instanceColor) fanMesh.instanceColor.needsUpdate = true;
  root.add(fanMesh);

  // 3e. Tide-line Starfish (allowed in shallow sand -0.6 to -18m!)
  const starCount = quality === 'low' ? 45 : 85;
  const starGeo = createStarfishGeometry();
  const starMat = new THREE.MeshStandardMaterial({ roughness: 0.78, flatShading: true });
  const starMesh = new THREE.InstancedMesh(starGeo, starMat, starCount);
  placed = 0;
  for (let att = 0; att < starCount * 8 && placed < starCount; att++) {
    const r = 8 + Math.sqrt(rand()) * 120;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -0.6 || y < -18 || isInsideCave(x, z)) continue;
    dummy.position.set(x, y + 0.05, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.7 + rand() * 0.85);
    dummy.updateMatrix();
    starMesh.setMatrixAt(placed, dummy.matrix);
    color.set(['#f97316', '#f43f5e', '#fbbf24', '#c084fc'][placed % 4]);
    starMesh.setColorAt(placed, color);
    placed++;
  }
  starMesh.count = placed;
  starMesh.instanceMatrix.needsUpdate = true;
  if (starMesh.instanceColor) starMesh.instanceColor.needsUpdate = true;
  root.add(starMesh);

  // ── 4. Giant Kelp Forest (around Experiences glade (-66, 30)) & Seagrass (-3.2 to -20m) ──
  const kelpCount = quality === 'low' ? 90 : 175;
  const kelpGeo = createGiantKelpGeometry();
  const kelpMat = createSwayPlantMaterial('#14532d', '#34d399', 0.88);
  const kelpMesh = new THREE.InstancedMesh(kelpGeo, kelpMat, kelpCount);
  placed = 0;
  for (let att = 0; att < kelpCount * 8 && placed < kelpCount; att++) {
    const inForest = placed < kelpCount * 0.72;
    const x = inForest ? -66 + (rand() - 0.5) * 68 : (rand() - 0.5) * 260;
    const z = inForest ? 30 + (rand() - 0.5) * 64 : (rand() - 0.5) * 260;
    if (Math.hypot(x + 66, z - 30) < 20) continue; // open glade for Experience totems
    if (!isClearOfZones(x, z, 18)) continue;
    const y = seabedHeight(x, z);
    if (y > -7.5) continue;
    const maxSy = Math.max(0.4, (-y - 2.0) / 10.5);
    dummy.position.set(x, y - 0.15, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(0.88 + rand() * 0.45, Math.min(maxSy, 0.55 + rand() * 0.92), 0.88 + rand() * 0.45);
    dummy.updateMatrix();
    kelpMesh.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  kelpMesh.count = placed;
  kelpMesh.instanceMatrix.needsUpdate = true;
  root.add(kelpMesh);

  const grassCount = quality === 'low' ? 200 : 390;
  const grassGeo = createSeagrassTuftGeometry();
  const seagrassMat = createSwayPlantMaterial('#14532d', '#4ade80', 0.36);
  const grassMesh = new THREE.InstancedMesh(grassGeo, seagrassMat, grassCount);
  placed = 0;
  for (let att = 0; att < grassCount * 6 && placed < grassCount; att++) {
    const r = 14 + Math.sqrt(rand()) * 130;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = seabedHeight(x, z);
    if (y > -3.4 || y < -19.5 || isInsideCave(x, z) || !isClearOfZones(x, z, 10, false) || colliders.isPointBlocked(x, y + 0.5, z, 1.0)) continue;
    dummy.position.set(x, y - 0.08, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.setScalar(0.6 + rand() * 0.88);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  grassMesh.count = placed;
  grassMesh.instanceMatrix.needsUpdate = true;
  root.add(grassMesh);

  // ── 5. Iconic Biome Landmarks (Solid Colliders on EVERY structure!) ──
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.marble, roughness: 0.78 });
  const woodWreckMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, color: '#9c7148', roughness: 0.86 });
  const darkWreckMat = new THREE.MeshStandardMaterial({ color: '#422c19', roughness: 0.92 });
  const crystalCyanMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 1.3, roughness: 0.16 });
  const crystalGoldMat = new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 1.0, roughness: 0.18, metalness: 0.55 });
  const warmLanternMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.7, roughness: 0.3 });

  // 5a. Gerbang Profil coral arch at (-2, -28) — cleanly submerged below waves!
  const archY = seabedHeight(-2, -28);
  const arch = new THREE.Group();
  arch.position.set(-2, archY, -28);
  arch.add(new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.96, 10, 26, Math.PI), stoneMat));
  const archGlow = new THREE.Mesh(new THREE.TorusGeometry(5.95, 0.12, 6, 30, Math.PI), crystalCyanMat);
  archGlow.position.z = 0.72;
  arch.add(archGlow);
  for (const sx of [-6.2, 6.2]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.75, 1.4, 10), stoneMat);
    base.position.set(sx, 0.2, 0);
    arch.add(base);
    colliders.addCylinder(`arch-leg-${sx}`, -2 + sx, -28, archY - 1, archY + 6.5, 1.5, 'arch');
  }
  root.add(arch);

  // 5b. Sunken Wooden Galleon Wreck at (-62, -40) — SOLID hull + strandable deck!
  const shipX = -62, shipZ = -40, shipRotY = 1.05;
  const shipY = seabedHeight(shipX, shipZ);
  const ship = new THREE.Group();
  ship.position.set(shipX, shipY + 1.8, shipZ);
  ship.rotation.set(0.05, shipRotY, -0.1);
  const gHullShape = new THREE.Shape();
  gHullShape.moveTo(0, 8.8);
  gHullShape.quadraticCurveTo(3.6, 5.4, 3.85, 0.5);
  gHullShape.quadraticCurveTo(3.75, -4.8, 2.65, -7.6);
  gHullShape.lineTo(-2.65, -7.6);
  gHullShape.quadraticCurveTo(-3.75, -4.8, -3.85, 0.5);
  gHullShape.quadraticCurveTo(-3.6, 5.4, 0, 8.8);
  const gHullGeo = new THREE.ExtrudeGeometry(gHullShape, { depth: 3.3, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.22, bevelSegments: 2 });
  gHullGeo.rotateX(Math.PI / 2);
  const gHull = new THREE.Mesh(gHullGeo, woodWreckMat);
  ship.add(gHull);
  const sternBase = new THREE.Mesh(new THREE.BoxGeometry(5.1, 2.5, 4.0), woodWreckMat);
  sternBase.position.set(0, 1.6, -5.2);
  ship.add(sternBase);
  for (const wx of [-1.45, 0, 1.45]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), warmLanternMat);
    win.position.set(wx, 1.8, -7.25);
    win.rotation.y = Math.PI;
    ship.add(win);
  }
  const mainMast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 13.0, 8), darkWreckMat);
  mainMast.position.set(0, 6.6, -0.4);
  mainMast.rotation.z = 0.14;
  ship.add(mainMast);
  const yardArm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 8.0, 6), darkWreckMat);
  yardArm.position.set(-0.55, 8.0, -0.15);
  yardArm.rotation.z = 1.48;
  ship.add(yardArm);
  const sailWreckMat = new THREE.MeshStandardMaterial({ map: textures.wreckSail, roughness: 0.9, side: THREE.DoubleSide, transparent: true, alphaTest: 0.14 });
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.4), sailWreckMat);
  sail.position.set(-0.35, 5.9, 0.22);
  ship.add(sail);
  const chestG = new THREE.Group();
  chestG.position.set(4.9, -1.2, 2.5);
  chestG.add(new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.1, 1.3), darkWreckMat));
  const goldM = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), crystalGoldMat);
  goldM.scale.set(1.15, 0.45, 0.72);
  goldM.position.y = 0.56;
  chestG.add(goldM);
  ship.add(chestG);
  const shipLight = new THREE.PointLight('#fbbf24', 82, 46, 1.28);
  shipLight.position.set(5.2, 3.6, 5.2);
  ship.add(shipLight);
  root.add(ship);

  // Hull OBB top cleanly below deck (shipY + 1.8 < deck shipY + 2.5) so even larger species rest smoothly!
  colliders.addOBB('shipwreck-hull', shipX, shipY + 0.15, shipZ, 3.8, 1.65, 7.6, shipRotY, 'shipwreck');
  colliders.addSurface({
    id: 'shipwreck-deck',
    kind: 'shipwreck',
    x: shipX,
    z: shipZ,
    halfW: 3.1,
    halfD: 6.2,
    rotY: shipRotY,
    getSurfaceY: () => shipY + 2.5,
  });

  // 5c. Crystal Trophy Alcove backdrop (58, -42)
  const achY = seabedHeight(58, -42);
  const crystalGroup = new THREE.Group();
  crystalGroup.position.set(58, achY, -42);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.42 + (i / 8) * Math.PI * 0.84;
    const rad = 22.0 + (i % 2) * 3.5;
    const h = 5.8 + (i % 3) * 2.8;
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), i % 2 === 0 ? crystalGoldMat : crystalCyanMat);
    sp.position.set(Math.cos(a) * rad, h * 0.48, Math.sin(a) * rad);
    sp.scale.set(0.92, h * 0.48, 0.92);
    crystalGroup.add(sp);
  }
  const achLight = new THREE.PointLight('#fbbf24', 72, 46, 1.3);
  achLight.position.set(0, 7.5, 0);
  crystalGroup.add(achLight);
  root.add(crystalGroup);

  // 5d. Ancient Marble Library Ruins (72, 46) — flat open seabed well clear of island cliff!
  const eduY = seabedHeight(72, 46);
  const ruins = new THREE.Group();
  ruins.position.set(72, eduY, 46);
  const colGeo = new THREE.CylinderGeometry(0.68, 0.82, 9.6, 12);
  for (let i = 0; i < 7; i++) {
    // Arc sweeps NW -> N -> E behind both Education tablets, opening cleanly toward the southern lagoon!
    const a = -Math.PI * 0.88 + (i / 6) * Math.PI * 0.96;
    const broken = i === 3;
    const cx = Math.cos(a) * 15.5;
    const cz = Math.sin(a) * 15.5;
    const col = new THREE.Mesh(colGeo, stoneMat);
    col.position.set(cx, broken ? 2.5 : 4.7, cz);
    if (broken) {
      col.scale.y = 0.56;
      col.rotation.z = 0.14;
    }
    ruins.add(col);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.72, 2.3), stoneMat);
    base.position.set(cx, 0.36, cz);
    ruins.add(base);
    colliders.addCylinder(`edu-col-${i}`, 72 + cx, 46 + cz, eduY, eduY + 9.6, 0.95, 'marble-column');
  }
  const eduLight = new THREE.PointLight('#a78bfa', 68, 44, 1.3);
  eduLight.position.set(0, 8, 0);
  ruins.add(eduLight);
  root.add(ruins);

  // 5e. Deep Abyssal Hydrothermal Vents (0, -104)
  const trenchY = seabedHeight(0, -104);
  const ventGroup = new THREE.Group();
  ventGroup.position.set(0, trenchY, -104);
  const ventMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.94, flatShading: true });
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * 0.94 + (i / 7) * Math.PI * 0.88;
    const rad = 22.0 + (i % 2) * 3.5;
    const h = 9.0 + (i % 3) * 3.6;
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2.7, h, 8), ventMat);
    vent.position.set(Math.cos(a) * rad, h / 2, Math.sin(a) * rad);
    ventGroup.add(vent);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.76, 8, 8), crystalCyanMat);
    cap.position.set(Math.cos(a) * rad, h + 0.15, Math.sin(a) * rad);
    ventGroup.add(cap);
    colliders.addCylinder(`vent-${i}`, Math.cos(a) * rad, -104 + Math.sin(a) * rad, trenchY, trenchY + h, 2.1, 'vent');
  }
  const trenchLight = new THREE.PointLight('#22d3ee', 120, 68, 1.25);
  trenchLight.position.set(0, 12, 5);
  ventGroup.add(trenchLight);
  root.add(ventGroup);

  // ── 6. Volumetric Sunbeam God-Rays (No ugly floating rings/dots!) ──
  const godRayMat = createGodRayMaterial();
  const rayGeo = new THREE.PlaneGeometry(16, 42);
  const sunTilt = Math.atan2(SUN_DIRECTION.x, SUN_DIRECTION.y) * 0.48;
  const rayPositions: [number, number, number][] = [
    [-6, -15, -8], [2, -16, -30], [-48, -16, -34], [48, -16, -36],
    [-58, -17, 26], [68, -17, 42], [-6, -13, 56], [18, -14, -14], [-22, -16, -16],
  ];
  rayPositions.forEach(([rx, ry, rz], i) => {
    const ray = new THREE.Mesh(rayGeo, godRayMat);
    ray.position.set(rx, ry, rz);
    ray.rotation.z = sunTilt;
    ray.rotation.y = (i / rayPositions.length) * Math.PI * 0.85;
    root.add(ray);
  });

  // ── 7. Collectible Koin Samudra (gleaming metallic embossed coins — strictly underwater & clear of crystals!) ──
  const coins: OceanCoin[] = [];
  const coinBodyGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.12, 18);
  coinBodyGeo.rotateX(Math.PI / 2);
  const coinRimGeo = new THREE.TorusGeometry(0.32, 0.068, 7, 18);
  const coinGeo = mergeGeometries([prepGeo(coinBodyGeo), prepGeo(coinRimGeo)], false)!;
  coinBodyGeo.dispose();
  coinRimGeo.dispose();
  coinGeo.computeVertexNormals();
  const coinMat = new THREE.MeshStandardMaterial({
    color: '#eab308',
    emissive: '#92400e',
    emissiveIntensity: 0.18,
    metalness: 0.86,
    roughness: 0.25,
  });
  const coinAdd = (cx: number, cy: number, cz: number, value: number) => {
    const fl = seabedHeight(cx, cz);
    if (fl > -2.8) return; // NEVER spawn coins inside dry beach sand!
    const safeY = Math.max(fl + 2.4, Math.min(-2.2, cy));
    const m = new THREE.Mesh(coinGeo, coinMat);
    m.position.set(cx, safeY, cz);
    root.add(m);
    coins.push({ id: coins.length, mesh: m, position: new THREE.Vector3(cx, safeY, cz), collected: false, value, phase: rand() * Math.PI * 2 });
  };
  // Breadcrumb trail curving off to the left toward the arch (never blocking spawn lens!)
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    coinAdd(-9.5 - t * 2.5, -6.5 - t * 1.5, -14 - t * 14, 15);
  }
  const trails: [number, number, number, number][] = [
    [-2, -28, -54, -36],
    [-2, -28, 52, -38],
    [-2, -28, 0, -92],
    [-8, 6, -58, 28],
    [10, 6, 56, 30],
    [-4, 12, -6, 62],
    [54, -36, 102, -88], // trail leading straight into Sea Cave mouth!
  ];
  for (const [x1, z1, x2, z2] of trails) {
    for (let s = 1; s <= 7; s++) {
      const t = s / 8;
      const x = x1 + (x2 - x1) * t + Math.sin(t * Math.PI * 2) * 3.5;
      const z = z1 + (z2 - z1) * t;
      const y = Math.min(-2.5, seabedHeight(x, z) + 3.2);
      coinAdd(x, y, z, 20);
    }
  }
  // Abundant Sea Cave treasure coins (+35 XP each!), spaced cleanly off crystal spires & treasure mound!
  const crystalPositions: [number, number][] = [];
  const caveTunAng = Math.atan2(-92 - CAVE_CENTER.z, 108 - CAVE_CENTER.x);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = 10 + (i % 3) * 4.5;
    if (Math.abs(a - caveTunAng) < 0.52) continue;
    crystalPositions.push([CAVE_CENTER.x + Math.cos(a) * r, CAVE_CENTER.z + Math.sin(a) * r]);
  }
  for (let c = 0; c < 18; c++) {
    const a = (c / 18) * Math.PI * 2 + 0.19;
    const r = c % 2 === 0 ? 7.4 : 12.6;
    const cx = CAVE_CENTER.x + Math.cos(a) * r;
    const cz = CAVE_CENTER.z + Math.sin(a) * r;
    if (Math.hypot(cx - (CAVE_CENTER.x + 3), cz - (CAVE_CENTER.z - 3)) < 5.4) continue;
    if (crystalPositions.some(([kx, kz]) => Math.hypot(cx - kx, cz - kz) < 3.6)) continue;
    coinAdd(cx, CAVE_FLOOR_Y + 3.0 + (c % 2) * 1.4, cz, 35);
  }
  // Deep trench bonus coins (+40 XP each!)
  for (let d = 0; d < 12; d++) {
    const a = (d / 12) * Math.PI * 2;
    const r = 10 + (d % 2) * 8;
    coinAdd(Math.cos(a) * r, seabedHeight(Math.cos(a) * r, -104 + Math.sin(a) * r) + 4.2, -104 + Math.sin(a) * r, 40);
  }

  // ── 8. Rising Bubbles & Marine Snow ──
  const bubbleCount = quality === 'low' ? 160 : 300;
  const bubblePos = new Float32Array(bubbleCount * 3);
  const bubbleSpd = new Float32Array(bubbleCount);
  for (let i = 0; i < bubbleCount; i++) {
    const inVent = i < bubbleCount * 0.35;
    const bx = inVent ? (rand() - 0.5) * 44 : (rand() - 0.5) * 260;
    const bz = inVent ? -104 + (rand() - 0.5) * 36 : (rand() - 0.5) * 260;
    const fl = seabedHeight(bx, bz);
    bubblePos[i * 3] = bx;
    bubblePos[i * 3 + 1] = Math.min(-0.8, fl + rand() * Math.max(2, -fl - 0.8));
    bubblePos[i * 3 + 2] = bz;
    bubbleSpd[i] = 1.2 + rand() * 2.4;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
  const bubbleMat = new THREE.PointsMaterial({ map: textures.bubbleSprite, size: 0.6, transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending });
  root.add(new THREE.Points(bubbleGeo, bubbleMat));

  const snowCount = quality === 'low' ? 320 : 620;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (rand() - 0.5) * 280;
    snowPos[i * 3 + 1] = -1 - rand() * 44;
    snowPos[i * 3 + 2] = (rand() - 0.5) * 280;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({ map: textures.glowSprite, size: 0.36, color: '#bae6fd', transparent: true, opacity: 0.42, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat);
  root.add(snow);

  return {
    root,
    seabedMat,
    kelpMat,
    seagrassMat,
    seaFanMat,
    godRayMat,
    coins,
    resetCoins() {
      for (const c of coins) {
        c.collected = false;
        c.mesh.visible = true;
      }
    },
    update(time, dt, fogColor, fogNear, fogFar, causticMul = 1.0, godRayMul = 1.0, nightAmt = 0.0, lightning = 0.0, sunColor) {
      const safeDt = Math.min(dt, 0.05);
      for (const mat of [seabedMat, kelpMat, seagrassMat, seaFanMat]) {
        mat.uniforms.uTime.value = time;
        mat.uniforms.uFogColor.value.copy(fogColor);
        mat.uniforms.uFogNear.value = fogNear;
        mat.uniforms.uFogFar.value = fogFar;
      }
      seabedMat.uniforms.uCausticMul.value = causticMul;
      seabedMat.uniforms.uNight.value = nightAmt;
      seabedMat.uniforms.uLightning.value = lightning;
      if (sunColor) seabedMat.uniforms.uSunColor.value.copy(sunColor);
      godRayMat.uniforms.uTime.value = time;
      godRayMat.uniforms.uIntensity.value = godRayMul + lightning * 1.4;
      snowMat.opacity = 0.42 + nightAmt * 0.42;
      snowMat.size = 0.36 + nightAmt * 0.16;
      snowMat.color.set(nightAmt > 0.35 ? '#22d3ee' : '#bae6fd');
      for (let i = 0; i < coins.length; i++) {
        const c = coins[i];
        if (!c.collected) {
          c.mesh.rotation.y = time * 2.2 + c.phase;
          c.mesh.position.y = c.position.y + Math.sin(time * 2.6 + c.phase) * 0.25;
        }
      }
      const bAttr = bubbleGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < bubbleCount; i++) {
        let y = bAttr.getY(i) + bubbleSpd[i] * safeDt;
        const x = bAttr.getX(i) + Math.sin(time * 2.1 + i) * 0.008;
        if (y > -0.4) {
          y = seabedHeight(x, bAttr.getZ(i)) + 0.5;
        }
        bAttr.setXY(i, x, y);
      }
      bAttr.needsUpdate = true;
      snow.rotation.y = Math.sin(time * 0.04) * 0.06;
    },
    dispose() {
      const geos = new Set<THREE.BufferGeometry>();
      root.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points) geos.add(o.geometry);
      });
      geos.forEach((g) => g.dispose());
      for (const m of [seabedMat, kelpMat, seagrassMat, seaFanMat, godRayMat, rockMat, brainMat, stagMat, plateMat, starMat, stoneMat, woodWreckMat, darkWreckMat, sailWreckMat, brassMat, crystalCyanMat, crystalGoldMat, warmLanternMat, ventMat, coinMat, bubbleMat, snowMat]) {
        m.dispose();
      }
    },
  };
}
