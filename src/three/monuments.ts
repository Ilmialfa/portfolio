import * as THREE from 'three';
import type { MonumentPayload, PortfolioData } from '../lib/types';
import { CAVE_CENTER, CAVE_FLOOR_Y, seabedHeight, waveHeightAt } from './noise';
import { createSocialGlyphCanvas, type ProceduralTexturePack } from './textures';
import type { MessengerCreature } from './models/wildlife';

export interface InteractiveMonument {
  id: string;
  group?: THREE.Group;
  hitMesh?: THREE.Mesh;
  worldPos: THREE.Vector3;
  baseY: number;
  label: string;
  accent: string;
  payload: MonumentPayload;
  spinTarget?: THREE.Object3D;
  messenger?: MessengerCreature;
  isFloatingBottle?: boolean;
  phase: number;
}

export interface MonumentSystem {
  root: THREE.Group;
  items: InteractiveMonument[];
  hitMeshes: THREE.Mesh[];
  rebuild: (data: PortfolioData, messengers: MessengerCreature[]) => void;
  update: (time: number) => void;
  dispose: () => void;
}

/**
 * Diegetic Natural Monument System!
 * - ZERO floating text billboard walls cluttering the ocean!
 * - ZERO ugly lamp poles standing in the sea!
 * - Projects sit naturally inside reef alcoves/shipwreck compartments.
 * - Socials float as sunlit glass message bottles near the shallow bay.
 * - Publications ride directly on LIVING Manta Rays & deep-sea Lanternfish!
 */
export function createMonumentSystem(
  textures: ProceduralTexturePack,
  initialData: PortfolioData,
  initialMessengers: MessengerCreature[]
): MonumentSystem {
  const root = new THREE.Group();
  root.name = 'NaturalMonuments';

  let items: InteractiveMonument[] = [];
  let hitMeshes: THREE.Mesh[] = [];
  const dGeos: THREE.BufferGeometry[] = [];
  const dMats: THREE.Material[] = [];
  const dTex: THREE.Texture[] = [];

  const tGeo = <T extends THREE.BufferGeometry>(g: T) => (dGeos.push(g), g);
  const tMat = <T extends THREE.Material>(m: T) => (dMats.push(m), m);
  const tTex = <T extends THREE.Texture>(t: T) => (dTex.push(t), t);

  const clear = () => {
    while (root.children.length > 0) root.remove(root.children[0]);
    for (const m of items) {
      if (m.messenger && m.hitMesh) {
        m.messenger.group.remove(m.hitMesh);
      }
    }
    dGeos.forEach((g) => g.dispose());
    dMats.forEach((m) => m.dispose());
    dTex.forEach((t) => t.dispose());
    dGeos.length = 0;
    dMats.length = 0;
    dTex.length = 0;
    items = [];
    hitMeshes = [];
  };

  const addDiegeticItem = (
    id: string,
    x: number,
    y: number,
    z: number,
    accent: string,
    label: string,
    payload: MonumentPayload,
    style: 'clam' | 'crate' | 'crystal' | 'tablet' | 'bottle' | 'ventCrystal' | 'caveStone',
    idx: number
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const accentMat = tMat(
      new THREE.MeshStandardMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: style === 'bottle' ? 0.48 : 0.92,
        roughness: 0.22,
        metalness: 0.2,
      })
    );
    const stoneMat = tMat(new THREE.MeshStandardMaterial({ map: textures.marble, roughness: 0.82 }));
    const woodMat = tMat(new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.88 }));
    const shellMat = tMat(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.48, side: THREE.DoubleSide }));
    const spinTarget = new THREE.Group();
    spinTarget.position.y = 1.4;
    g.add(spinTarget);

    let hitR = 2.4;
    let isFloatingBottle = false;

    if (style === 'clam') {
      const mound = new THREE.Mesh(tGeo(new THREE.DodecahedronGeometry(1.75, 1)), stoneMat);
      mound.scale.set(1.25, 0.42, 1.05);
      mound.position.y = -0.1;
      const lower = new THREE.Mesh(tGeo(new THREE.SphereGeometry(1.85, 16, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)), shellMat);
      lower.scale.set(1.14, 0.52, 0.96);
      lower.position.y = 0.72;
      const upper = new THREE.Mesh(tGeo(new THREE.SphereGeometry(1.78, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48)), shellMat);
      upper.scale.set(1.12, 0.52, 0.88);
      upper.position.set(0, 1.25, -0.95);
      upper.rotation.x = -0.92;
      const pearl = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.88, 18, 14)), accentMat);
      spinTarget.position.y = 1.15;
      spinTarget.add(pearl);
      g.add(mound, lower, upper);
      hitR = 3.2;
    } else if (style === 'crate') {
      // Natural sunken wooden cargo relic / treasure chest nestled on seabed!
      const base = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.85, 1.15, 1.35)), woodMat);
      base.position.y = 0.55;
      const glowGem = new THREE.Mesh(tGeo(new THREE.OctahedronGeometry(0.58, 0)), accentMat);
      glowGem.position.y = 0.42;
      spinTarget.add(glowGem);
      g.add(base);
    } else if (style === 'crystal') {
      const rock = new THREE.Mesh(tGeo(new THREE.DodecahedronGeometry(1.15, 0)), stoneMat);
      rock.scale.set(1.15, 0.65, 1.1);
      rock.position.y = 0.35;
      const spire = new THREE.Mesh(tGeo(new THREE.OctahedronGeometry(0.72, 0)), accentMat);
      spire.scale.set(0.8, 1.45, 0.8);
      spinTarget.add(spire);
      g.add(rock);
    } else if (style === 'tablet' || style === 'caveStone') {
      const slab = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.65, 2.2, 0.32)), stoneMat);
      slab.position.y = 1.15;
      const rune = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.15, 1.55, 0.38)), accentMat);
      rune.position.y = 1.18;
      g.add(slab, rune);
      hitR = 2.6;
    } else if (style === 'bottle') {
      // Sculpted coral-stone pedestal deeply anchored into sandy seabed so slopes never expose floating edges!
      const plinth = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.15, 2.8, 2.15)), stoneMat);
      plinth.position.y = -0.78;
      const rim = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.38, 0.2, 2.38)), accentMat);
      rim.position.y = 0.68;
      const neck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.32, 0.48, 0.72, 10)), stoneMat);
      neck.position.y = 1.05;
      const haloRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(1.18, 0.14, 10, 24)), accentMat);
      haloRing.position.y = 0.72;
      const backing = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(1.06, 1.06, 0.24, 24)), stoneMat);
      backing.rotation.x = Math.PI / 2;
      backing.position.y = 0.72;
      spinTarget.position.y = 1.65;
      spinTarget.add(haloRing, backing);
      if (payload.kind === 'social') {
        const iconTex = tTex(new THREE.CanvasTexture(createSocialGlyphCanvas(payload.data.platform, accent)));
        iconTex.colorSpace = THREE.SRGBColorSpace;
        const faceMat = tMat(new THREE.MeshBasicMaterial({ map: iconTex, transparent: true }));
        const faceA = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(1.88, 1.88)), faceMat);
        faceA.position.set(0, 0.72, 0.15);
        const faceB = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(1.88, 1.88)), faceMat);
        faceB.position.set(0, 0.72, -0.15);
        faceB.rotation.y = Math.PI;
        spinTarget.add(faceA, faceB);
      }
      g.add(plinth, rim, neck);
      hitR = 2.8;
    } else {
      // Abyssal hydrothermal glowing crystal cluster
      const spire = new THREE.Mesh(tGeo(new THREE.OctahedronGeometry(0.85, 0)), accentMat);
      spire.scale.set(0.75, 1.65, 0.75);
      const s2 = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.35, 1.15, 5)), accentMat);
      s2.position.set(0.5, -0.3, 0.2);
      s2.rotation.z = -0.35;
      spinTarget.add(spire, s2);
    }

    // Soft subtle bloom halo (small, NOT cluttered rings!)
    const glow = new THREE.Sprite(
      tMat(
        new THREE.SpriteMaterial({
          map: textures.glowSprite,
          color: accent,
          transparent: true,
          opacity: style === 'caveStone' || style === 'ventCrystal' ? 0.55 : style === 'bottle' ? 0.18 : 0.32,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    glow.position.y = style === 'bottle' ? 2.25 : 1.5;
    glow.scale.set(style === 'bottle' ? 4.4 : 3.8, style === 'bottle' ? 4.4 : 3.8, 1);
    g.add(glow);

    const hitMesh = new THREE.Mesh(tGeo(new THREE.SphereGeometry(hitR, 8, 8)), tMat(new THREE.MeshBasicMaterial({ visible: false })));
    hitMesh.position.y = style === 'bottle' ? 2.2 : 1.4;
    hitMesh.userData.monumentId = id;
    g.add(hitMesh);
    root.add(g);
    hitMeshes.push(hitMesh);

    items.push({
      id,
      group: g,
      hitMesh,
      worldPos: new THREE.Vector3(x, y + (style === 'bottle' ? 2.2 : 1.4), z),
      baseY: y,
      label,
      accent,
      payload,
      spinTarget,
      isFloatingBottle,
      phase: idx * 0.7,
    });
  };

  const rebuild = (data: PortfolioData, messengers: MessengerCreature[]) => {
    clear();
    let idx = 0;

    // 1. Profile — Giant Pearl Clam inside Gerbang Profil (-2, -28)
    addDiegeticItem(
      'profile-main',
      -2,
      seabedHeight(-2, -28) + 0.5,
      -28,
      '#38bdf8',
      data.profile.name,
      { kind: 'profile', data: data.profile },
      'clam',
      idx++
    );

    // 2. Projects (17 real GitHub repos!) arranged in a clean U-amphitheater flanking the Sunken Galleon (-62, -40)
    // Leaves SE approach sightline (-37, -22) -> (-62, -40) completely OPEN so hull & sail stay unobstructed!
    data.projects.forEach((p, i) => {
      const ring = i < 9 ? 0 : 1;
      const rIdx = ring === 0 ? i : i - 9;
      const rTot = ring === 0 ? Math.min(9, data.projects.length) : Math.max(1, data.projects.length - 9);
      const ang = 1.32 + (rIdx / Math.max(1, rTot - 1)) * (Math.PI * 1.48);
      const rad = ring === 0 ? 15.0 : 22.5;
      const x = -62 + Math.cos(ang) * rad;
      const z = -40 + Math.sin(ang) * rad;
      addDiegeticItem(
        `proj-${p.id}`,
        x,
        seabedHeight(x, z) + 0.3,
        z,
        p.color || '#2dd4bf',
        p.title,
        { kind: 'project', data: p },
        'crate',
        idx++
      );
    });

    // 3. Achievements (16 real awards!) as glowing crystal geodes inside Ceruk Kristal (58, -42)
    data.achievements.forEach((ac, i) => {
      const row = i < 8 ? 0 : 1;
      const rIdx = row === 0 ? i : i - 8;
      const rTot = row === 0 ? Math.min(8, data.achievements.length) : Math.max(1, data.achievements.length - 8);
      const t = rTot <= 1 ? 0 : (rIdx / (rTot - 1)) * 2 - 1;
      const x = 52 + row * 7.5 + Math.abs(t) * 3.5;
      const z = -42 + t * 18.0;
      addDiegeticItem(
        `ach-${ac.id}`,
        x,
        seabedHeight(x, z) + 0.25,
        z,
        i % 2 === 0 ? '#fbbf24' : '#38bdf8',
        ac.title,
        { kind: 'achievement', data: ac },
        'crystal',
        idx++
      );
    });

    // 4. Experiences (9 real roles!) + Dedicated 35-entry Committees Stone Tablet inside Hutan Kelp (-66, 30)
    data.experiences.forEach((ex, i) => {
      const col = i < 5 ? 0 : 1;
      const rIdx = col === 0 ? i : i - 5;
      const x = -64 - col * 9.0;
      const z = 14 + rIdx * 8.2;
      addDiegeticItem(
        `exp-${ex.id}`,
        x,
        seabedHeight(x, z) + 0.2,
        z,
        '#4ade80',
        `${ex.role} — ${ex.organization}`,
        { kind: 'experience', data: ex },
        'tablet',
        idx++
      );
    });
    if (data.committees && data.committees.length > 0) {
      addDiegeticItem(
        'committees-board',
        -56,
        seabedHeight(-56, 30) + 0.2,
        30,
        '#86efac',
        `Kepanitiaan (${data.committees.length} Kegiatan)`,
        { kind: 'committees', data: data.committees },
        'tablet',
        idx++
      );
    }

    // 5. Education (2 institutions) among marble ruins (72, 46) — well clear of island cliff!
    data.education.forEach((ed, i) => {
      const x = 67.5 + i * 9.5;
      const z = 46 + (i % 2 === 0 ? -3.0 : 3.0);
      addDiegeticItem(
        `edu-${ed.id}`,
        x,
        seabedHeight(x, z) + 0.25,
        z,
        '#a78bfa',
        `${ed.degree} — ${ed.institution}`,
        { kind: 'education', data: ed },
        'tablet',
        idx++
      );
    });

    // 6. Social sculpted 3D medallions on coral-stone pedestals in open crescent bay (-6, 68)
    // Tight 22m arc keeps ALL 5 (Instagram, LinkedIn, GitHub, WhatsApp, Email) clearly framed together!
    const activeSocials = data.socials.filter((s) => s.enabled);
    activeSocials.forEach((soc, i) => {
      const t = activeSocials.length <= 1 ? 0 : (i / (activeSocials.length - 1)) * 2 - 1;
      const x = -6 + t * 11.0;
      const z = 68 - Math.abs(t) * 3.8;
      addDiegeticItem(
        `soc-${soc.id}`,
        x,
        Math.min(-3.8, seabedHeight(x, z)) + 0.15,
        z,
        soc.color || '#f472b6',
        `${soc.label} (${soc.handle})`,
        { kind: 'social', data: soc },
        'bottle',
        idx++
      );
    });

    // 7. Skills inside deep Abyssal Trench (0, -104)
    data.skills.forEach((sk, i) => {
      const back = i >= 5;
      const rIdx = back ? i - 5 : i;
      const t = (rIdx / 4) * 2 - 1;
      const x = t * (back ? 16 : 13);
      const z = back ? -108 : -96;
      addDiegeticItem(
        `sk-${sk.id}`,
        x,
        seabedHeight(x, z) + 0.4,
        z,
        back ? '#c084fc' : '#22d3ee',
        sk.name,
        { kind: 'skill', data: sk },
        'ventCrystal',
        idx++
      );
    });

    // 8. Living Messenger Publications (Manta Rays & Deep-Sea Lanternfish — directly clickable in 3D!)
    messengers.forEach((m, i) => {
      const mHit = new THREE.Mesh(tGeo(new THREE.SphereGeometry(2.6, 8, 8)), tMat(new THREE.MeshBasicMaterial({ visible: false })));
      mHit.userData.monumentId = m.id;
      m.group.add(mHit);
      hitMeshes.push(mHit);
      items.push({
        id: m.id,
        hitMesh: mHit,
        worldPos: m.position,
        baseY: m.cy,
        label: `${m.publication.kind}: ${m.publication.title}`,
        accent: m.kind === 'lanternfish' ? '#22d3ee' : '#fde047',
        payload: { kind: 'publication', data: m.publication },
        messenger: m,
        phase: i * 0.9,
      });
    });

    // 9. Hidden Sea Cave Ancient Lore Stone (reward for reaching the cave via vortex OR tunnel!)
    addDiegeticItem(
      'cave-lore-secret',
      CAVE_CENTER.x + 3,
      CAVE_FLOOR_Y + 0.4,
      CAVE_CENTER.z - 8,
      '#f472b6',
      'Prasasti Goa Rahasia',
      {
        kind: 'caveLore',
        data: {
          title: 'Prasasti Goa Bawah Laut',
          subtitle: 'Kamu berhasil menembus pusaran badai!',
          body: 'Tidak semua jalan berakhir di batas samudra. Goa tersembunyi ini menyimpan harta koin evolusi (+35 XP per koin) dan pintu keluar langsung ke laguna utama. Terus jelajahi hingga kamu berevolusi menjadi Paus Biru!',
          accent: '#f472b6',
        },
      },
      'caveStone',
      idx++
    );
  };

  rebuild(initialData, initialMessengers);

  return {
    root,
    get items() {
      return items;
    },
    get hitMeshes() {
      return hitMeshes;
    },
    rebuild,
    update(time: number) {
      for (const m of items) {
        if (m.messenger) {
          m.worldPos = m.messenger.position;
          continue;
        }
        if (!m.group || !m.spinTarget) continue;
        if (m.isFloatingBottle) {
          const wy = waveHeightAt(m.group.position.x, m.group.position.z, time);
          m.group.position.y = wy - 0.12;
          m.spinTarget.rotation.y = time * 0.35 + m.phase;
          m.spinTarget.rotation.z = 0.24 + Math.sin(time * 1.6 + m.phase) * 0.1;
          m.worldPos.set(m.group.position.x, wy + 0.65, m.group.position.z);
        } else {
          const isSocialPedestal = m.payload.kind === 'social';
          m.spinTarget.rotation.y = isSocialPedestal ? Math.sin(time * 0.65 + m.phase) * 0.28 : time * 0.65 + m.phase;
          const hoverBase = isSocialPedestal ? 1.65 : 1.4;
          m.spinTarget.position.y = hoverBase + Math.sin(time * 1.5 + m.phase) * (isSocialPedestal ? 0.14 : 0.18);
          m.worldPos.set(m.group.position.x, m.baseY + hoverBase, m.group.position.z);
        }
      }
    },
    dispose() {
      clear();
    },
  };
}
