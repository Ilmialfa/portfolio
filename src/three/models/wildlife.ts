import * as THREE from 'three';
import { mantaFin } from './mantaFin';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {createHeroFish,type HeroFishController} from './fishSpecies'
import type {ProceduralTexturePack} from '../textures'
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
  observeShark: (time:number)=>void;
  observeKelp: (time:number)=>void;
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

export function createMarineWildlife(publications: PublicationItem[], textures:ProceduralTexturePack, water:THREE.ShaderMaterial): WildlifeController {
  const root = new THREE.Group();
  root.name = 'MarineWildlife';
  const rand = mulberry32(4207);

  // ── 1. Edible Baitfish Schools (+5 XP when eaten!) ──
  const schoolConfigs = [
    { cx:-315,cz:2,cy:-14,r:11,count:148,color:'#88dfe4',speed:.45},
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
    mesh.frustumCulled=true;mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(cfg.cx,cfg.cy,cfg.cz),cfg.r+18)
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

  const messengers: MessengerCreature[] = [];
  const messengerParts: { stroke?:ReturnType<typeof mantaFin>["stroke"]; lw?: THREE.Object3D; rw?: THREE.Object3D; m: MessengerCreature }[] = [];

  publications.forEach((pub, idx) => {
    const isLantern = pub.kind === 'Artikel Ilmiah' || idx >= 4;
    const g = new THREE.Group();
    const angOffset = idx * 0.92;
    if (!isLantern) {
      const foil=mantaFin(3,1.38,16)
      const mantaWingGeo=foil.mesh
      const lw = new THREE.Mesh(mantaWingGeo, mantaMat);
      lw.scale.x = -1;
      const rw = new THREE.Mesh(mantaWingGeo, mantaMat);
      lw.scale.z=rw.scale.z=-1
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
      if(idx===2)Object.assign(mc,{cx:-66,cz:18,cy:-7.8,rx:8,rz:8})
      const mantle=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),mantaMat)
      mantle.scale.set(.61,.252,1.46)
      const mouth=new THREE.Mesh(new THREE.SphereGeometry(1,12,7),scrollMat)
      mouth.scale.set(.48,.053,.155);mouth.position.set(0,-.079,1.28)
      const lobes=new THREE.CapsuleGeometry(.098,.43,4,8)
      for(const s of [-1,1]){
        const lobe=new THREE.Mesh(lobes,mantaMat)
        lobe.position.set(.379*s,.016,1.286)
        lobe.rotation.x=Math.PI/2
        g.add(lobe)
      }
      g.add(mantle,mouth)
      g.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=true})
      messengers.push(mc);
      messengerParts.push({ lw, rw, stroke:foil.stroke, m: mc });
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
      const caudal=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),lanternBodyMat)
      caudal.scale.set(.11,.58,.51);caudal.position.z=-1.43
      const jaw=new THREE.Mesh(new THREE.SphereGeometry(1,18,9),lanternBodyMat)
      jaw.scale.set(.58,.23,.6);jaw.position.set(0,-.4,.85)
      for(const side of [-1,1]){
        const iris=new THREE.Mesh(new THREE.SphereGeometry(.11,12,9),lanternLureMat)
        iris.position.set(side*.5,.19,.92)
        const fin=new THREE.Mesh(new THREE.SphereGeometry(1,12,9),lanternBodyMat)
        fin.position.set(side*.77,-.31,-.27);fin.scale.set(.4,.075,.5);fin.rotation.y=side*.69
        g.add(iris,fin)
      }
      g.add(body,lure,stalk,scroll,caudal,jaw)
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
      if(idx===0) Object.assign(mc,{cx:0,cz:-649,cy:seabedHeight(0,-650)+4,rx:4,rz:3})
      messengers.push(mc);
      messengerParts.push({m:mc,lw:caudal});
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

  // The observation route includes a non-aggressive pass in the open sand.
  const predators: {
    group: THREE.Group;
    animal: HeroFishController;
    home: THREE.Vector3;
    pos: THREE.Vector3;
    yaw: number;
    phase: number;
    chasing: boolean;
  }[] = [];

  let strikeAt=-100,attacker=-1
  const strikeTarget=new THREE.Vector3()
  const predatorHomes = [
    new THREE.Vector3(-68, -11.5, -34),
    new THREE.Vector3(56, -13.5, -30),
    new THREE.Vector3(10, -24.5, -96),
    new THREE.Vector3(-48, -12.5, 48),
    new THREE.Vector3(-24, seabedHeight(-24,-48)+2.27, -48),
  ];

  for (let i = 0; i < predatorHomes.length; i++) {
    const g = new THREE.Group();
    const animal=createHeroFish(textures,'orange',water)
    animal.setSpecies('shark')
    animal.root.rotation.y=Math.PI
    g.add(animal.root)
    g.position.copy(predatorHomes[i]);
    root.add(g);
    predators.push({ group: g, animal, home: predatorHomes[i].clone(), pos: predatorHomes[i].clone(), yaw: 0, phase: i * 1.7, chasing: false });
  }

  // ── 5. Peaceful Sea Turtles (with sculpted 4 flippers, carapace rim, tail & eyes!) ──
  const tShellMat = new THREE.MeshStandardMaterial({color:'#497546',roughness:.48});
  const tRimMat = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.72 });
  const tSkinMat = new THREE.MeshStandardMaterial({ color: '#84cc16', roughness: 0.68 });
  const tEyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const flipShape = new THREE.Shape();
  flipShape.moveTo(0, 0.14);
  flipShape.quadraticCurveTo(0.65, 0.28, 1.12, -0.08);
  flipShape.quadraticCurveTo(0.55, -0.22, 0, -0.14);
  flipShape.closePath();
  const flipGeo = new THREE.ExtrudeGeometry(flipShape, {depth:.032,bevelEnabled:true,bevelSize:.021,bevelThickness:.018,bevelSegments:2});
  flipGeo.rotateX(Math.PI / 2);

  const turtles: { group: THREE.Group; fl: THREE.Object3D; fr: THREE.Object3D; cx: number; cz: number; cy: number; r: number; speed: number; phase: number }[] = [];
  for (const [cx, cz, cy, r, ph] of [
    [-16, -18, -4.6, 12, 0.2],
    [-66, 18, -9.6, 10, 1.4],
    [40, -26, -7.8, 15, 2.5],
    [54, 42, -9.2, 14, 3.8],
  ]) {
    const g = new THREE.Group();
    const sh = new THREE.Mesh(new THREE.SphereGeometry(.9,28,16), tShellMat);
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
    const scutes=prep(new THREE.DodecahedronGeometry(1,0))
    scutes.scale(.223,.069,.265)
    for(let k=-2;k<3;k++){
      const height=.394-.034*k*k
      const plate=new THREE.Mesh(scutes,tRimMat)
      plate.position.set(0,height,k*.31);g.add(plate)
      if(Math.abs(k)===2)continue
      for(const s of [-1,1]){
        const border=new THREE.Mesh(scutes,tRimMat)
        border.position.set(.36*s,height-.073,k*.324+.061)
        border.rotation.z=-s*.34;g.add(border)
      }
    }
    g.add(sh, rim, hd, fl, fr, bl, br);
    g.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=true})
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
    observeKelp(time:number){
      const ray=messengers.find(m=>m.cx===-66&&m.kind==='manta')
      if(ray)ray.phase=1.15-time*ray.speed
      turtles[1].phase=1.57-time*turtles[1].speed
    },
    observeShark(t:number){
      const p=predators[predators.length-1]
      p.phase=-t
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
        s.mesh.visible=(playerPos.x-s.cfg.cx)**2+(playerPos.z-s.cfg.cz)**2<85**2
        if(!s.mesh.visible)continue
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
        if(mp.lw&&!mp.rw){mp.lw.rotation.y=Math.sin(time*5+m.phase)*.58;mp.lw.position.x=-mp.lw.rotation.y*.6}
        if (mp.lw && mp.rw) {
          const cycle=time*1.63+m.phase
          if(playerPos.distanceToSquared(m.position)<65*65)mp.stroke?.(cycle,.27)
          m.group.rotateZ(Math.sin(cycle*.45)*.085)
          m.group.rotateX(.043*Math.sin(cycle-.89))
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

      // Patrol sharks calmly as ambient wildlife (no chasing player!)
      for (const p of predators) {
        if(p===predators[predators.length-1]){
          const theta=(time+p.phase)*.244-.32
          const x=p.home.x+Math.sin(theta)*4.35,z=p.home.z+(Math.cos(theta)-1)*3.75
          p.pos.set(x,Math.max(p.home.y,seabedHeight(x,z)+1.3)+.1*Math.sin(theta*2),z)
          p.group.position.copy(p.pos)
          p.group.rotation.set(0,Math.atan2(4.35*Math.cos(theta),-3.75*Math.sin(theta)),0)
          if(p.group.visible)p.animal.update(time,2.9,.21,'swim')
          continue
        }
        const a = time * 0.25 + p.phase;
        tmpTarget.set(p.home.x + Math.cos(a) * 18, p.home.y + Math.sin(time * 0.8 + p.phase) * 1.8, p.home.z + Math.sin(a) * 18);
        p.chasing = false;
        const idx=predators.indexOf(p)
        if(!predatorImmune && time-strikeAt>38 && playerPos.distanceTo(p.pos)<9 && playerPos.z<0){
          attacker=idx;strikeAt=time;strikeTarget.copy(playerPos)
        }
        const age=time-strikeAt
        p.chasing=idx===attacker && age<1.55
        let speed=5.4
        if(p.chasing){
          chasedByPredator=true
          tmpTarget.copy(strikeTarget)
          speed=age<1.05?.28:21
          if(age>=1.05 && playerPos.distanceTo(p.pos)<2 && !predatorImmune){
            predatorPush=playerPos.clone().sub(p.pos).normalize();attacker=-1
          }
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
        if(p.group.visible)p.animal.update(time,p.chasing?15:5,0,'swim')
      }

      // Gentle Turtles
      for (const t of turtles) {
        const a = t.phase + time * t.speed;
        const x = t.cx + Math.cos(a) * t.r;
        const z = t.cz + Math.sin(a) * t.r;
        const y = Math.max(seabedHeight(x,z)+1.26,t.cy+Math.sin(time*.7+t.phase)*.6);
        t.group.position.set(x, y, z);
        t.group.lookAt(t.cx + Math.cos(a + 0.1) * t.r, y, t.cz + Math.sin(a + 0.1) * t.r);
        const glide=time*1.58+t.phase+.38*Math.sin(time*1.58+t.phase)
        t.group.rotateX(.045*Math.cos(glide-.67))
        t.group.rotateZ(.065*Math.sin(a*2)+.025*Math.sin(glide))
        t.group.position.y+=.052*Math.cos(glide-.24)
        const stroke=Math.sin(glide)+.18*Math.sin(glide*2)
        t.fl.rotation.y=.15+.36*Math.sin(glide-.55)
        t.fr.rotation.y=-t.fl.rotation.y+.048*Math.cos(glide)
        t.fl.rotation.x = stroke * 0.35;
        t.fr.rotation.x = stroke * 0.35;
        t.fl.rotation.z = Math.cos(glide)*.46;
        t.fr.rotation.z = -Math.cos(glide)*.46;
      }

      return { stungByJelly, chasedByPredator, predatorPush, preyEaten };
    },
    dispose() {
      const geos = new Set<THREE.BufferGeometry>([fishGeo, bellGeo, rimGeo, tentGeo]);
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
      predators.forEach(p=>p.animal.dispose())
      tShellMat.dispose();
      tRimMat.dispose();
      tSkinMat.dispose();
      tEyeMat.dispose();
      flipGeo.dispose();
    },
  };
}
