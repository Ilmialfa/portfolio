import * as THREE from 'three';
import { CAVE_CENTER, CAVE_ENTRANCE, CAVE_FLOOR_Y, CAVE_RADIUS, mulberry32 } from '../noise';
import type { ColliderRegistry } from '../colliders';
import type { ProceduralTexturePack } from '../textures';

export interface SeaCaveController {
  root: THREE.Group;
  exitBeaconPos: THREE.Vector3;
  update: (time: number) => void;
  dispose: () => void;
}

/**
 * Full hidden Underwater Sea Cave World ("Goa Bawah Laut Rahasia")!
 * Accessible two ways:
 * 1. Entering the glowing outer Storm Maelstrom vortex (whirls you right inside!)
 * 2. Swimming directly through the wide navigable rock tunnel arch facing the lagoon!
 */
export function createSeaCave(textures: ProceduralTexturePack, colliders: ColliderRegistry): SeaCaveController {
  const root = new THREE.Group();
  root.name = 'HiddenSeaCave';
  const rand = mulberry32(9901);

  const rockMat = new THREE.MeshStandardMaterial({ color: '#1e2f3d', roughness: 0.94, flatShading: true, side: THREE.DoubleSide });
  const crystalCyanMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#06b6d4',
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.2,
  });
  const crystalPinkMat = new THREE.MeshStandardMaterial({
    color: '#f472b6',
    emissive: '#be185d',
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#d4941a',
    emissive: '#6e3f06',
    emissiveIntensity: 0.14,
    metalness: 0.78,
    roughness: 0.38,
    flatShading: true,
  });
  const coinHeapMat = new THREE.MeshStandardMaterial({
    color: '#eab308',
    emissive: '#784808',
    emissiveIntensity: 0.18,
    metalness: 0.82,
    roughness: 0.28,
  });

  const g = new THREE.Group();
  g.position.set(CAVE_CENTER.x, CAVE_FLOOR_Y, CAVE_CENTER.z);
  root.add(g);

  // Outer carved dome ceiling with REAL triangle doorway cut open toward lagoon SW direction!
  const tunnelAngle = Math.atan2(CAVE_ENTRANCE.z - CAVE_CENTER.z, CAVE_ENTRANCE.x - CAVE_CENTER.x); // facing lagoon
  const tunnelDirX = Math.cos(tunnelAngle);
  const tunnelDirZ = Math.sin(tunnelAngle);
  const domeRaw = new THREE.SphereGeometry(CAVE_RADIUS + 2.5, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const dp = domeRaw.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i), y = dp.getY(i), z = dp.getZ(i);
    const bumps = 1.0 + Math.sin(x * 0.35 + z * 0.28) * 0.08 + Math.cos(y * 0.45) * 0.06;
    dp.setXYZ(i, x * bumps, y * 0.85, z * bumps);
  }
  const srcIdx = domeRaw.index!;
  const keptIdx: number[] = [];
  for (let i = 0; i < srcIdx.count; i += 3) {
    const a = srcIdx.getX(i), b = srcIdx.getX(i + 1), c = srcIdx.getX(i + 2);
    const cx = (dp.getX(a) + dp.getX(b) + dp.getX(c)) / 3;
    const cy = (dp.getY(a) + dp.getY(b) + dp.getY(c)) / 3;
    const cz = (dp.getZ(a) + dp.getZ(b) + dp.getZ(c)) / 3;
    const horiz = Math.hypot(cx, cz) || 1;
    const dot = (cx / horiz) * tunnelDirX + (cz / horiz) * tunnelDirZ;
    // Carve wide tall navigable tunnel opening facing lagoon!
    if (dot > Math.cos(0.46) && cy < 13.5) continue;
    keptIdx.push(a, b, c);
  }
  domeRaw.setIndex(keptIdx);
  domeRaw.computeVertexNormals();
  const dome = new THREE.Mesh(domeRaw, rockMat);
  dome.position.y = 0;
  g.add(dome);

  // Ring of solid rock wall colliders leaving the wide entrance tunnel cleanly OPEN!
  const wallSegments = 20;
  for (let i = 0; i < wallSegments; i++) {
    const ang = (i / wallSegments) * Math.PI * 2;
    let dAng = ang - tunnelAngle;
    while (dAng > Math.PI) dAng -= Math.PI * 2;
    while (dAng < -Math.PI) dAng += Math.PI * 2;
    // Leave wide ~50 deg opening facing lagoon!
    if (Math.abs(dAng) < 0.45) continue;

    const wx = CAVE_CENTER.x + Math.cos(ang) * (CAVE_RADIUS - 0.5);
    const wz = CAVE_CENTER.z + Math.sin(ang) * (CAVE_RADIUS - 0.5);
    const pillar = new THREE.Mesh(new THREE.DodecahedronGeometry(5.6, 1), rockMat);
    pillar.position.set(Math.cos(ang) * (CAVE_RADIUS - 0.5), 6.5, Math.sin(ang) * (CAVE_RADIUS - 0.5));
    pillar.scale.set(1.0, 2.2, 1.0);
    g.add(pillar);

    colliders.addCylinder(`cave-wall-${i}`, wx, wz, CAVE_FLOOR_Y - 2, CAVE_FLOOR_Y + 26, 5.0, 'cave-wall');
  }

  // Wide glowing Archway marking tunnel exit/entrance so players clearly spot how to leave/enter!
  const arch = new THREE.Group();
  const dx = CAVE_ENTRANCE.x - CAVE_CENTER.x;
  const dz = CAVE_ENTRANCE.z - CAVE_CENTER.z;
  arch.position.set(dx * 0.86, 0, dz * 0.86);
  arch.rotation.y = -tunnelAngle + Math.PI / 2;
  const archMesh = new THREE.Mesh(new THREE.TorusGeometry(9.6, 1.85, 8, 20, Math.PI), rockMat);
  archMesh.position.y = 0.8;
  arch.add(archMesh);
  const archRim = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.22, 6, 26, Math.PI), crystalCyanMat);
  archRim.position.y = 0.8;
  arch.add(archRim);
  g.add(arch);

  // Exterior lagoon beacon arch + rock tunnel ribs connecting lagoon mouth directly into cave chamber!
  const outerArch = new THREE.Group();
  outerArch.position.set(CAVE_ENTRANCE.x - 10, CAVE_FLOOR_Y + 3.2, CAVE_ENTRANCE.z + 7);
  outerArch.rotation.y = -tunnelAngle + Math.PI / 2;
  outerArch.add(new THREE.Mesh(new THREE.TorusGeometry(10.8, 2.0, 8, 18, Math.PI), rockMat));
  const outerGlow = new THREE.Mesh(new THREE.TorusGeometry(9.4, 0.24, 6, 24, Math.PI), crystalCyanMat);
  outerArch.add(outerGlow);
  root.add(outerArch);

  // Connecting rock tunnel ribs so swimming between lagoon & cave feels like traversing a real sea cavern!
  for (let rIdx = 1; rIdx <= 3; rIdx++) {
    const t = rIdx / 4;
    const tx = THREE.MathUtils.lerp(CAVE_ENTRANCE.x - 10, CAVE_CENTER.x + dx * 0.86, t);
    const tz = THREE.MathUtils.lerp(CAVE_ENTRANCE.z + 7, CAVE_CENTER.z + dz * 0.86, t);
    const rib = new THREE.Group();
    rib.position.set(tx, CAVE_FLOOR_Y + THREE.MathUtils.lerp(3.2, 0.8, t), tz);
    rib.rotation.y = -tunnelAngle + Math.PI / 2;
    rib.add(new THREE.Mesh(new THREE.TorusGeometry(10.2, 1.9, 8, 18, Math.PI), rockMat));
    if (rIdx === 2) {
      const midGlow = new THREE.Mesh(new THREE.TorusGeometry(8.8, 0.16, 6, 24, Math.PI), crystalPinkMat);
      rib.add(midGlow);
    }
    root.add(rib);
  }

  // Hanging stalactites & rising stalagmites inside cave
  const stalGeo = new THREE.ConeGeometry(1.15, 5.8, 7);
  for (let i = 0; i < 22; i++) {
    const a = rand() * Math.PI * 2;
    const r = 6 + rand() * 17;
    const st = new THREE.Mesh(stalGeo, rockMat);
    st.position.set(Math.cos(a) * r, 18.5 + rand() * 2, Math.sin(a) * r);
    st.rotation.x = Math.PI;
    st.scale.setScalar(0.65 + rand() * 0.9);
    g.add(st);
  }

  // Glowing crystal clusters illuminating the secret cave world!
  const crystalGeo = new THREE.OctahedronGeometry(1.5, 0);
  const crystals: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = 10 + (i % 3) * 4.5;
    if (Math.abs(a - tunnelAngle) < 0.52) continue;
    const mat = i % 3 === 0 ? crystalPinkMat : crystalCyanMat;
    const c = new THREE.Mesh(crystalGeo, mat);
    c.position.set(Math.cos(a) * r, 2.2 + (i % 3) * 1.1, Math.sin(a) * r);
    c.scale.set(0.75, 1.85 + rand() * 1.3, 0.75);
    c.rotation.set((rand() - 0.5) * 0.4, a, (rand() - 0.5) * 0.4);
    g.add(c);
    crystals.push(c);
  }

  // Central Sculpted Treasure Mound & Coins Heap (rich metallic contrast, zero bloom blowout!)
  const moundGeo = new THREE.DodecahedronGeometry(3.8, 2);
  const mp = moundGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < mp.count; i++) {
    const vx = mp.getX(i), vy = mp.getY(i), vz = mp.getZ(i);
    const ripple = 1.0 + Math.sin(vx * 2.1 + vz * 1.7) * 0.08 + Math.cos(vx * 1.3 - vz * 2.4) * 0.06;
    mp.setXYZ(i, vx * ripple * 1.28, Math.max(-0.2, vy) * 0.44 * ripple, vz * ripple * 1.15);
  }
  moundGeo.computeVertexNormals();
  const mound = new THREE.Mesh(moundGeo, goldMat);
  mound.position.set(3, 0.25, -3);
  g.add(mound);
  // Scattered bullion bars & gems breaking up the silhouette cleanly
  const barGeo = new THREE.BoxGeometry(0.62, 0.22, 0.28);
  for (let b = 0; b < 14; b++) {
    const a = (b / 14) * Math.PI * 2 + rand() * 0.4;
    const rad = 1.2 + rand() * 2.8;
    const bar = new THREE.Mesh(barGeo, coinHeapMat);
    bar.position.set(3 + Math.cos(a) * rad, 0.65 + (1 - rad / 4.2) * 1.05, -3 + Math.sin(a) * rad);
    bar.rotation.set((rand() - 0.5) * 0.45, rand() * Math.PI, (rand() - 0.5) * 0.45);
    g.add(bar);
  }
  for (let gem = 0; gem < 6; gem++) {
    const a = (gem / 6) * Math.PI * 2 + 0.3;
    const gm = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), gem % 2 === 0 ? crystalCyanMat : crystalPinkMat);
    gm.position.set(3 + Math.cos(a) * 1.9, 1.35 + (gem % 2) * 0.22, -3 + Math.sin(a) * 1.7);
    gm.rotation.set(0.25, a, -0.2);
    g.add(gm);
  }
  colliders.addSphere('cave-treasure-mound', CAVE_CENTER.x + 3, CAVE_FLOOR_Y + 0.4, CAVE_CENTER.z - 3, 3.6, 'treasure-mound');
  const coreLightA = new THREE.PointLight('#22d3ee', 128, 72, 1.55);
  coreLightA.position.set(-2, 13, 2);
  const coreLightB = new THREE.PointLight('#f472b6', 82, 54, 1.5);
  coreLightB.position.set(9, 8, -9);
  g.add(coreLightA, coreLightB);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: '#67e8f9',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  halo.position.set(dx * 0.86, 6.5, dz * 0.86);
  halo.scale.set(14, 14, 1);
  g.add(halo);

  return {
    root,
    exitBeaconPos: new THREE.Vector3(CAVE_ENTRANCE.x - 14, CAVE_FLOOR_Y + 8, CAVE_ENTRANCE.z + 10),
    update(time: number) {
      halo.scale.setScalar(13.5 + Math.sin(time * 2.1) * 1.6);
      coreLightA.intensity = 124 + Math.sin(time * 1.8) * 16;
      for (let i = 0; i < crystals.length; i++) {
        crystals[i].rotation.y += 0.002 * (i % 2 === 0 ? 1 : -1);
      }
    },
    dispose() {
      const geos = new Set<THREE.BufferGeometry>();
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) geos.add(o.geometry);
      });
      geos.forEach((geo) => geo.dispose());
      rockMat.dispose();
      crystalCyanMat.dispose();
      crystalPinkMat.dispose();
      goldMat.dispose();
      coinHeapMat.dispose();
      halo.material.dispose();
    },
  };
}
