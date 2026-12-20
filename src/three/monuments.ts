import * as THREE from 'three';
import type { MonumentPayload, PortfolioData, SocialPlatform } from '../lib/types';
import { seabedHeight } from './noise';
import { createBadgeTexture, type ProceduralTexturePack } from './textures';

export interface InteractiveMonument {
  id: string;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  badge: THREE.Sprite;
  baseBadgeScale: THREE.Vector2;
  worldPos: THREE.Vector3;
  baseY: number;
  label: string;
  payload: MonumentPayload;
  spinTarget: THREE.Object3D;
  phase: number;
}

export interface MonumentSystem {
  root: THREE.Group;
  items: InteractiveMonument[];
  hitMeshes: THREE.Mesh[];
  badgeSprites: THREE.Sprite[];
  setAboveWater: (aboveWater: boolean) => void;
  rebuild: (data: PortfolioData) => void;
  update: (time: number, cameraPos?: THREE.Vector3, cameraAspect?: number) => void;
  dispose: () => void;
}

export function createMonumentSystem(textures: ProceduralTexturePack, initialData: PortfolioData): MonumentSystem {
  const root = new THREE.Group();
  root.name = 'PortfolioMonuments';

  let items: InteractiveMonument[] = [];
  let hitMeshes: THREE.Mesh[] = [];
  const badgeSprites: THREE.Sprite[] = [];
  let isAboveWater = true;
  const disposableMats: THREE.Material[] = [];
  const disposableTex: THREE.Texture[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];

  const clearCurrent = () => {
    while (root.children.length > 0) {
      root.remove(root.children[0]);
    }
    disposableGeos.forEach((g) => g.dispose());
    disposableMats.forEach((m) => m.dispose());
    disposableTex.forEach((t) => t.dispose());
    disposableGeos.length = 0;
    disposableMats.length = 0;
    disposableTex.length = 0;
    items = [];
    hitMeshes = [];
    badgeSprites.length = 0;
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTex.push(t);
    return t;
  };

  const addBadge = (
    parent: THREE.Group,
    id: string,
    label: string,
    accent: string,
    sublabel: string,
    yOffset: number,
    scale = 1,
    platform?: SocialPlatform
  ): { sprite: THREE.Sprite; baseScale: THREE.Vector2 } => {
    const tex = trackTex(createBadgeTexture(label, accent, sublabel, platform));
    const mat = trackMat(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, opacity: 1 }));
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(0, yOffset, 0);
    const sx = 6.2 * scale;
    const sy = 1.99 * scale;
    sprite.scale.set(sx, sy, 1);
    sprite.renderOrder = 6; // render cleanly above water, passing fish & bowsprit (distance-faded when far)
    sprite.userData.monumentId = id;
    sprite.visible = !isAboveWater;
    parent.add(sprite);
    badgeSprites.push(sprite);
    return { sprite, baseScale: new THREE.Vector2(sx, sy) };
  };

  const buildMonument = (
    id: string,
    x: number,
    y: number,
    z: number,
    accent: string,
    label: string,
    sublabel: string,
    payload: MonumentPayload,
    style: 'orb' | 'crystal' | 'skill' | 'lantern' | 'tablet' | 'buoy' | 'arch',
    idx: number
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: 0.62,
        roughness: 0.2,
        metalness: 0.3,
      })
    );
    const pedestalMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.68, metalness: 0.25 }));
    const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#d4a027', roughness: 0.3, metalness: 0.72 }));
    const marbleMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.marble, roughness: 0.68 }));
    const shellMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.4, metalness: 0.1 }));

    const spinTarget = new THREE.Group();
    spinTarget.position.y = 2.0;
    g.add(spinTarget);

    // Sculpted base plinth resting on seabed for non-buoy monuments
    if (style !== 'buoy') {
      const floorOffset = seabedHeight(x, z) - y;
      const colH = Math.max(1.2, Math.abs(floorOffset) + 1.0);
      const col = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.42, 0.68, colH, 12)),
        style === 'tablet' ? marbleMat : pedestalMat
      );
      col.position.y = -colH / 2 + 0.7;
      g.add(col);
      const capRing = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.76, 0.56, 0.28, 12)),
        style === 'skill' ? pedestalMat : brassMat
      );
      capRing.position.y = 0.68;
      g.add(capRing);
    }

    let hitGeo: THREE.BufferGeometry;

    if (style === 'arch') {
      // Giant Open Iridescent Clam & Pearl Shrine (Profile)
      const lowerShell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.65, 16, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)), shellMat);
      lowerShell.scale.set(1.15, 0.45, 0.92);
      lowerShell.position.y = 0.92;
      const upperShell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.58, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45)), shellMat);
      upperShell.scale.set(1.12, 0.52, 0.85);
      upperShell.position.set(0, 1.55, -0.95);
      upperShell.rotation.x = -0.95;
      g.add(lowerShell, upperShell);

      const pearl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.02, 22, 18)), accentMat);
      const compass1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.56, 0.08, 8, 32)), brassMat);
      const compass2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.86, 0.06, 8, 32)), accentMat);
      compass2.rotation.y = Math.PI / 2;
      spinTarget.add(pearl, compass1, compass2);
      hitGeo = trackGeo(new THREE.SphereGeometry(2.8, 12, 12));
    } else if (style === 'orb') {
      // Brass Porthole / Astrolabe Diving-Bell Frame (Projects)
      const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.76, 18, 14)), accentMat);
      const outerFrame = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.18, 0.14, 10, 28)), brassMat);
      const innerRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.98, 0.055, 8, 24)), accentMat);
      innerRing.rotation.x = Math.PI * 0.35;
      for (let b = 0; b < 8; b++) {
        const ba = (b / 8) * Math.PI * 2;
        const rivet = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 6, 6)), brassMat);
        rivet.position.set(Math.cos(ba) * 1.18, Math.sin(ba) * 1.18, 0.11);
        outerFrame.add(rivet);
      }
      spinTarget.add(core, outerFrame, innerRing);
      hitGeo = trackGeo(new THREE.SphereGeometry(2.2, 10, 10));
    } else if (style === 'crystal') {
      // Gilded Trophy Pedestal & Faceted Crown Prism (Achievements)
      const trophy = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.94, 0)), accentMat);
      trophy.scale.set(0.82, 1.38, 0.82);
      const crownRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.12, 0.075, 8, 24)), brassMat);
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.y = -0.35;
      for (let s = 0; s < 3; s++) {
        const sa = (s / 3) * Math.PI * 2;
        const shard = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.92, 5)), brassMat);
        shard.position.set(Math.cos(sa) * 0.95, -0.3, Math.sin(sa) * 0.95);
        shard.rotation.z = -Math.cos(sa) * 0.35;
        shard.rotation.x = Math.sin(sa) * 0.35;
        spinTarget.add(shard);
      }
      spinTarget.add(trophy, crownRing);
      hitGeo = trackGeo(new THREE.SphereGeometry(2.2, 10, 10));
    } else if (style === 'skill') {
      // Hydrothermal Crystal Spire Cluster (Skills)
      const ventBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.86, 0.85, 8)), pedestalMat);
      ventBase.position.y = 0.85;
      g.add(ventBase);
      const mainSpire = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.76, 0)), accentMat);
      mainSpire.scale.set(0.72, 1.48, 0.72);
      const sideA = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 1.25, 5)), accentMat);
      sideA.position.set(0.42, -0.25, 0.15);
      sideA.rotation.z = -0.38;
      const sideB = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 1.05, 5)), accentMat);
      sideB.position.set(-0.38, -0.3, -0.18);
      sideB.rotation.z = 0.42;
      const dataRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.16, 0.05, 6, 24)), accentMat);
      dataRing.rotation.x = Math.PI / 2;
      spinTarget.add(mainSpire, sideA, sideB, dataRing);
      hitGeo = trackGeo(new THREE.SphereGeometry(2.1, 10, 10));
    } else if (style === 'lantern') {
      // Carved Maritime Ship-Lantern Post (Experiences)
      const bracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.18, 1.05)), brassMat);
      bracket.position.set(0, 1.15, 0);
      g.add(bracket);
      const glassCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.46, 1.28, 6)), accentMat);
      const cageCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.88, 0.56, 6)), brassMat);
      cageCap.position.y = 0.9;
      const cageBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.72, 0.24, 6)), brassMat);
      cageBase.position.y = -0.72;
      for (let m = 0; m < 6; m++) {
        const ma = (m / 6) * Math.PI * 2;
        const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 1.32, 5)), brassMat);
        bar.position.set(Math.cos(ma) * 0.58, 0, Math.sin(ma) * 0.58);
        spinTarget.add(bar);
      }
      spinTarget.add(glassCore, cageCap, cageBase);
      hitGeo = trackGeo(new THREE.SphereGeometry(2.2, 10, 10));
    } else if (style === 'tablet') {
      // Fluted Ruin Shrine & Glowing Scroll Tablet (Education)
      const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 2.05, 0.24)), marbleMat);
      const glowInset = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 1.62, 0.29)), accentMat);
      for (const sx of [-0.95, 0.95]) {
        const miniCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 2.15, 10)), marbleMat);
        miniCol.position.set(sx, 0, 0);
        spinTarget.add(miniCol);
      }
      const scrollTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 2.25, 10)), brassMat);
      scrollTop.rotation.z = Math.PI / 2;
      scrollTop.position.y = 1.08;
      spinTarget.add(slab, glowInset, scrollTop);
      hitGeo = trackGeo(new THREE.SphereGeometry(2.4, 10, 10));
    } else {
      // Nautical Lantern Buoy moored to seabed (Socials)
      const chainLen = Math.max(1, y - seabedHeight(x, z));
      const tether = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.045, 0.045, chainLen, 5)),
        trackMat(new THREE.MeshBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.45 }))
      );
      tether.position.y = -chainLen / 2 + 1.0;
      g.add(tether);

      const floatCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.12, 0.24, 10, 24)), pedestalMat);
      floatCollar.rotation.x = Math.PI / 2;
      floatCollar.position.y = -0.35;
      const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.54, 0.98, 1.05, 10)), accentMat);
      const cage = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.42, 0.72, 6)), brassMat);
      cage.position.y = 0.78;
      const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 12, 10)), accentMat);
      beacon.position.y = 0.85;
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.56, 0.36, 6)), pedestalMat);
      cap.position.y = 1.32;
      spinTarget.add(floatCollar, body, cage, beacon, cap);
      hitGeo = trackGeo(new THREE.SphereGeometry(2.2, 10, 10));
    }

    // Soft additive halo sprite
    const glow = new THREE.Sprite(
      trackMat(
        new THREE.SpriteMaterial({
          map: textures.glowSprite,
          color: accent,
          transparent: true,
          opacity: 0.46,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    glow.position.y = 2.0;
    glow.scale.set(5.0, 5.0, 1);
    glow.renderOrder = 3;
    g.add(glow);

    const badgeInfo = addBadge(
      g,
      id,
      label,
      accent,
      sublabel,
      style === 'arch' ? 4.95 : style === 'buoy' ? 4.1 : style === 'skill' ? 3.55 : 4.15,
      style === 'buoy' ? 0.96 : style === 'skill' ? 0.92 : 1.0,
      payload.kind === 'social' ? payload.data.platform : undefined
    );

    const hitMesh = new THREE.Mesh(hitGeo, trackMat(new THREE.MeshBasicMaterial({ visible: false })));
    hitMesh.position.y = 2.0;
    hitMesh.userData.monumentId = id;
    g.add(hitMesh);

    root.add(g);
    items.push({
      id,
      group: g,
      hitMesh,
      badge: badgeInfo.sprite,
      baseBadgeScale: badgeInfo.baseScale,
      worldPos: new THREE.Vector3(x, y + 2.0, z),
      baseY: y,
      label,
      payload,
      spinTarget,
      phase: idx * 0.85,
    });
    hitMeshes.push(hitMesh);
  };

  const rebuild = (data: PortfolioData) => {
    clearCurrent();
    let idx = 0;

    // 1. Profile Giant Clam & Pearl Shrine inside Gerbang Profil (0, -24)
    buildMonument(
      'profile-main',
      0,
      seabedHeight(0, -24) + 1.2,
      -24,
      '#38bdf8',
      data.profile.nickname || data.profile.name,
      data.profile.role,
      { kind: 'profile', data: data.profile },
      'arch',
      idx++
    );

    // 2. Projects astrolabe orbs framing the Sunken Galleon in an unobstructed amphitheater facing East!
    // (Shipwreck sits tucked back at (-53, -36), leaving all 5 project badges 100% clear of the mast & sail!)
    const projSlots: [number, number, number][] = [
      [-37, 2.2, -49.5],  // outer left-north
      [-36.5, 4.4, -40.5], // mid-left flank in front of bow
      [-43.5, 1.9, -29.0], // center-right foreground clear of mast
      [-33.5, 4.1, -24.5], // mid-right flank
      [-29.0, 2.2, -18.5], // outer right-south
    ];
    data.projects.forEach((p, i) => {
      let x: number;
      let z: number;
      let yLift: number;
      if (i < projSlots.length && data.projects.length <= 5) {
        [x, yLift, z] = projSlots[i];
      } else {
        const a = -Math.PI * 0.45 + (i / Math.max(1, data.projects.length - 1)) * Math.PI * 0.9;
        x = -46 + Math.cos(a) * 16.5;
        z = -34 + Math.sin(a) * 17.5;
        yLift = i % 2 === 0 ? 1.8 : 4.2;
      }
      buildMonument(
        `proj-${p.id}`,
        x,
        seabedHeight(x, z) + yLift,
        z,
        p.color || '#2dd4bf',
        p.title,
        `${p.category} • ${p.year}`,
        { kind: 'project', data: p },
        'orb',
        idx++
      );
    });

    // 3. Achievements gilded crystal trophies staged cleanly IN FRONT of the Crystal Cavern backdrop!
    const achCount = Math.max(1, data.achievements.length);
    data.achievements.forEach((aItem, i) => {
      // Open arc facing West toward camera stop (22, -10.5, -30) — zero overlap with rear East crystal spires!
      const t = achCount === 1 ? 0 : (i / (achCount - 1)) * 2 - 1;
      const x = 40.5 + Math.abs(t) * 4.5 + (i % 2 === 0 ? -1.4 : 2.2);
      const z = -30 + t * Math.min(13.5, achCount * 3.1);
      const yLift = i % 2 === 0 ? 1.7 : 3.9;
      buildMonument(
        `ach-${aItem.id}`,
        x,
        seabedHeight(x, z) + yLift,
        z,
        i % 2 === 0 ? '#fbbf24' : '#38bdf8',
        aItem.title,
        `${aItem.level} • ${aItem.year}`,
        { kind: 'achievement', data: aItem },
        'crystal',
        idx++
      );
    });

    // 4. Experiences carved ship-lantern posts spaced wide inside Hutan Pengalaman clearing (-50, 22)
    data.experiences.forEach((exp, i) => {
      const offset = (i - (data.experiences.length - 1) / 2) * 10.6;
      const x = -49.5 - (i % 2) * 4.2;
      const z = 22 + offset;
      buildMonument(
        `exp-${exp.id}`,
        x,
        seabedHeight(x, z) + 2.0,
        z,
        '#4ade80',
        exp.role,
        `${exp.organization} • ${exp.period}`,
        { kind: 'experience', data: exp },
        'lantern',
        idx++
      );
    });

    // 5. Education fluted scroll shrines framed cleanly in front of the Ancient Library marble colonnade (48, 26)
    const eduCount = Math.max(1, data.education.length);
    data.education.forEach((edu, i) => {
      const t = eduCount === 1 ? 0 : (i / (eduCount - 1)) * 2 - 1;
      const x = 45.5 + t * 5.2;
      const z = 26.5 - t * 3.2;
      buildMonument(
        `edu-${edu.id}`,
        x,
        seabedHeight(x, z) + 1.8,
        z,
        '#a78bfa',
        edu.degree,
        `${edu.institution} • ${edu.period}`,
        { kind: 'education', data: edu },
        'tablet',
        idx++
      );
    });

    // 6. Social nautical buoys in crisp closer crescent at Teluk Sosial (-2, 52)
    const activeSocials = data.socials.filter((s) => s.enabled);
    const socCount = Math.max(1, activeSocials.length);
    activeSocials.forEach((soc, i) => {
      const t = socCount === 1 ? 0 : (i / (socCount - 1)) * 2 - 1; // -1 .. +1
      const x = -2 + t * Math.min(18.5, socCount * 3.25);
      const z = 51.5 + (1 - Math.abs(t)) * 4.0;
      const yBuoy = i % 2 === 0 ? -6.4 : -8.2;
      buildMonument(
        `soc-${soc.id}`,
        x,
        yBuoy,
        z,
        soc.color || '#f472b6',
        soc.label,
        soc.handle,
        { kind: 'social', data: soc },
        'buoy',
        idx++
      );
    });

    // 7. Skill hydrothermal crystal spires — crisp two-tier amphitheater facing South (+Z) so EVERY badge is legible!
    const skillCount = Math.max(1, data.skills.length);
    data.skills.forEach((sk, i) => {
      const backRow = i >= Math.ceil(skillCount / 2);
      const rowIdx = backRow ? i - Math.ceil(skillCount / 2) : i;
      const rowTotal = backRow ? Math.floor(skillCount / 2) : Math.ceil(skillCount / 2);
      const t = rowTotal <= 1 ? 0 : (rowIdx / (rowTotal - 1)) * 2 - 1;
      const x = t * (backRow ? 14.2 : 12.2);
      const z = backRow ? -79.5 : -72.0;
      const y = backRow ? -25.4 : -29.8;
      const col =
        sk.category === '3D & Creative'
          ? '#22d3ee'
          : sk.category === 'Frontend'
            ? '#38bdf8'
            : sk.category === 'Backend'
              ? '#c084fc'
              : '#4ade80';
      buildMonument(
        `sk-${sk.id}`,
        x,
        y,
        z,
        col,
        sk.name,
        `${sk.category} • ${sk.level}%`,
        { kind: 'skill', data: sk },
        'skill',
        idx++
      );
    });
  };

  rebuild(initialData);

  return {
    root,
    get items() {
      return items;
    },
    get hitMeshes() {
      return hitMeshes;
    },
    get badgeSprites() {
      return badgeSprites;
    },
    setAboveWater(aboveWater: boolean) {
      if (isAboveWater === aboveWater) return;
      isAboveWater = aboveWater;
      for (const sp of badgeSprites) {
        sp.visible = !aboveWater;
      }
    },
    rebuild,
    update(time, cameraPos, cameraAspect = 1.6) {
      // Narrow portrait phones gently scale multi-badge zones so labels never clip off screen edges,
      // while letting the solo profile shrine badge stay larger and crisp on mobile!
      const multiAspectClamp = cameraAspect < 0.9 ? THREE.MathUtils.clamp(cameraAspect * 1.15, 0.56, 1.0) : 1.0;
      const soloAspectClamp = cameraAspect < 0.9 ? THREE.MathUtils.clamp(cameraAspect * 1.85, 0.85, 1.0) : 1.0;
      for (const m of items) {
        m.spinTarget.rotation.y = time * 0.52 + m.phase;
        m.group.position.y = m.baseY + Math.sin(time * 1.45 + m.phase) * 0.28;
        m.worldPos.set(m.group.position.x, m.group.position.y + 2.0, m.group.position.z);

        // Distance-based fade & subtle clamping so distant zone badges never ghost through terrain/monuments!
        if (isAboveWater) {
          m.badge.visible = false;
        } else if (cameraPos) {
          const dist = cameraPos.distanceTo(m.worldPos);
          const alpha = THREE.MathUtils.clamp(1.0 - (dist - 36.0) / 14.0, 0, 1);
          m.badge.visible = alpha > 0.04;
          (m.badge.material as THREE.SpriteMaterial).opacity = alpha;
          // Gentle distance scale prevents close badges from overflowing and keeps distant postcards readable!
          const distMul = dist < 14
            ? THREE.MathUtils.lerp(0.74, 1.0, Math.max(0, (dist - 6) / 8))
            : dist > 22
              ? THREE.MathUtils.clamp(1.0 + (dist - 22) * 0.015, 1.0, 1.24)
              : 1.0;
          const aspectClamp = m.id === 'profile-main' ? soloAspectClamp : multiAspectClamp;
          const scaleMul = distMul * aspectClamp;
          m.badge.scale.set(m.baseBadgeScale.x * scaleMul, m.baseBadgeScale.y * scaleMul, 1);
        } else {
          m.badge.visible = true;
          (m.badge.material as THREE.SpriteMaterial).opacity = 1;
        }
      }
    },
    dispose() {
      clearCurrent();
    },
  };
}
