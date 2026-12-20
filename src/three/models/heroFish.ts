import * as THREE from 'three';
import type { FishPalette } from '../../lib/types';
import type { ProceduralTexturePack } from '../textures';

export type FishAnimMode = 'flop' | 'fall' | 'wake' | 'swim';

export interface HeroFishController {
  root: THREE.Group;
  eyeAnchor: THREE.Object3D;
  setPalette: (palette: FishPalette) => void;
  update: (time: number, speed: number, turnRate: number, mode: FishAnimMode, blinkAmount?: number) => void;
  dispose: () => void;
}

const FIN_ACCENT: Record<FishPalette, string> = {
  orange: '#fb923c',
  coral: '#fb7185',
  gold: '#f59e0b',
  cyan: '#22d3ee',
};

export function createHeroFish(textures: ProceduralTexturePack, initialPalette: FishPalette): HeroFishController {
  const root = new THREE.Group();
  root.name = 'HeroFish';

  // Body pivot lets us flop/roll freely relative to heading root
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const bodyMat = new THREE.MeshStandardMaterial({
    map: textures.fishScales[initialPalette],
    emissive: FIN_ACCENT[initialPalette],
    emissiveIntensity: 0.08,
    roughness: 0.34,
    metalness: 0.06,
  });

  const finMat = new THREE.MeshStandardMaterial({
    color: FIN_ACCENT[initialPalette],
    map: textures.fishFin,
    emissive: FIN_ACCENT[initialPalette],
    emissiveIntensity: 0.14,
    roughness: 0.34,
    metalness: 0.05,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Smooth streamlined single-piece sculpted fish torso (nose at -Z, seamless caudal taper — zero balloon seam!)
  const torsoGeo = new THREE.SphereGeometry(0.46, 30, 22);
  {
    const tp = torsoGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i);
      const y = tp.getY(i);
      const z = tp.getZ(i);
      const tRear = THREE.MathUtils.clamp(z / 0.46, 0, 1); // 0 mid -> 1 tail root
      const taper = 1.0 - tRear * tRear * 0.58;
      tp.setXYZ(i, x * 0.68 * taper, y * 0.94 * (1.0 - tRear * 0.46), z * 1.66);
    }
    torsoGeo.computeVertexNormals();
  }
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Cute softly puffed cheeks / snout
  const snoutGeo = new THREE.SphereGeometry(0.28, 18, 14);
  snoutGeo.scale(0.86, 0.78, 1.05);
  const snout = new THREE.Mesh(snoutGeo, bodyMat);
  snout.position.set(0, -0.02, -0.58);
  bodyPivot.add(snout);

  // Little smiling mouth arc
  const lipGeo = new THREE.TorusGeometry(0.085, 0.024, 8, 16, Math.PI);
  const lipMat = new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.4 });
  const lip = new THREE.Mesh(lipGeo, lipMat);
  lip.position.set(0, -0.1, -0.82);
  lip.rotation.x = Math.PI * 0.88;
  bodyPivot.add(lip);

  // Expressive big glossy eyes with eyelids for "waking up" animation
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.12 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#0b1120', roughness: 0.06, metalness: 0.35 });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const eyelids: THREE.Mesh[] = [];
  const lidMat = new THREE.MeshStandardMaterial({ color: FIN_ACCENT[initialPalette], roughness: 0.4 });

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.22, 0.11, -0.5);
    eyeGroup.rotation.y = side * 0.38;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), eyeWhiteMat);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), pupilMat);
    pupil.position.set(side * 0.015, 0, -0.072);
    eyeGroup.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), catchlightMat);
    catchlight.position.set(side * 0.032, 0.032, -0.115);
    eyeGroup.add(catchlight);

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.124, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      lidMat
    );
    lid.rotation.x = -Math.PI * 0.52;
    lid.scale.set(1, 1, 1);
    eyeGroup.add(lid);
    eyelids.push(lid);

    bodyPivot.add(eyeGroup);
  }

  // First-person camera anchor right between/ahead of the eyes
  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.14, -0.78);
  bodyPivot.add(eyeAnchor);

  // Scalloped dorsal fin along the back
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.quadraticCurveTo(0.28, 0.38, 0.55, 0.3);
  dorsalShape.quadraticCurveTo(0.85, 0.34, 0.96, 0.08);
  dorsalShape.lineTo(0.92, -0.02);
  dorsalShape.lineTo(0, -0.02);
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
  {
    const dp = dorsalGeo.attributes.position as THREE.BufferAttribute;
    const duv = dorsalGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < dp.count; i++) {
      duv.setXY(i, THREE.MathUtils.clamp((dp.getY(i) + 0.02) / 0.4, 0, 1), THREE.MathUtils.clamp(dp.getX(i) / 0.96, 0, 1));
    }
    duv.needsUpdate = true;
  }
  dorsalGeo.center();
  const dorsal = new THREE.Mesh(dorsalGeo, finMat);
  dorsal.rotation.y = Math.PI / 2;
  dorsal.position.set(0, 0.44, 0.02);
  bodyPivot.add(dorsal);

  // Articulated rear spine pivot + caudal tail fin (seated seamlessly inside tapered peduncle!)
  const rearPivot = new THREE.Group();
  rearPivot.position.set(0, 0, 0.52);
  bodyPivot.add(rearPivot);

  const rearGeo = new THREE.SphereGeometry(0.24, 16, 12);
  rearGeo.scale(0.54, 0.82, 1.15);
  const rearMesh = new THREE.Mesh(rearGeo, finMat);
  rearMesh.position.set(0, 0, 0.08);
  rearPivot.add(rearMesh);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, 0.16);
  rearPivot.add(tailPivot);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.13);
  tailShape.quadraticCurveTo(0.32, 0.48, 0.66, 0.45);
  tailShape.quadraticCurveTo(0.50, 0.0, 0.66, -0.45);
  tailShape.quadraticCurveTo(0.32, -0.48, 0, -0.13);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  {
    const tp = tailGeo.attributes.position as THREE.BufferAttribute;
    const tuv = tailGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < tp.count; i++) {
      tuv.setXY(i, THREE.MathUtils.clamp(tp.getX(i) / 0.66, 0, 1), THREE.MathUtils.clamp((tp.getY(i) + 0.48) / 0.96, 0, 1));
    }
    tuv.needsUpdate = true;
  }
  const tailFin = new THREE.Mesh(tailGeo, finMat);
  tailFin.rotation.y = -Math.PI / 2;
  tailFin.position.set(0.008, 0, 0);
  tailFin.castShadow = true;
  tailPivot.add(tailFin);

  // Tail edge accent is now painted delicately in textures.fishFin (no detached dark tube line!)

  // Pectoral side fins (flutter rhythmically)
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(0.28, 0.22, 0.44, 0.05);
  pecShape.quadraticCurveTo(0.3, -0.22, 0, -0.12);
  pecShape.closePath();
  const pecGeo = new THREE.ExtrudeGeometry(pecShape, { depth: 0.018, bevelEnabled: false });
  {
    const pp = pecGeo.attributes.position as THREE.BufferAttribute;
    const puv = pecGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) {
      puv.setXY(i, THREE.MathUtils.clamp(pp.getX(i) / 0.44, 0, 1), THREE.MathUtils.clamp((pp.getY(i) + 0.22) / 0.44, 0, 1));
    }
    puv.needsUpdate = true;
  }

  const leftPecPivot = new THREE.Group();
  leftPecPivot.position.set(-0.27, -0.06, -0.18);
  const leftPec = new THREE.Mesh(pecGeo, finMat);
  leftPec.rotation.y = Math.PI - 0.5;
  leftPec.rotation.x = 0.25;
  leftPecPivot.add(leftPec);
  bodyPivot.add(leftPecPivot);

  const rightPecPivot = new THREE.Group();
  rightPecPivot.position.set(0.27, -0.06, -0.18);
  const rightPec = new THREE.Mesh(pecGeo, finMat);
  rightPec.rotation.y = 0.5;
  rightPec.rotation.x = 0.25;
  rightPecPivot.add(rightPec);
  bodyPivot.add(rightPecPivot);

  // Small ventral belly fins
  const ventralGeo = new THREE.ConeGeometry(0.11, 0.24, 6);
  ventralGeo.scale(0.35, 1, 1);
  for (const side of [-1, 1]) {
    const vf = new THREE.Mesh(ventralGeo, finMat);
    vf.position.set(side * 0.1, -0.39, -0.06);
    vf.rotation.x = -2.4;
    vf.rotation.z = side * 0.25;
    bodyPivot.add(vf);
  }

  // Subtle glowing aura pearl on forehead for underwater readability
  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: '#fde68a',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glowSprite.scale.set(2.2, 1.8, 1);
  bodyPivot.add(glowSprite);

  return {
    root,
    eyeAnchor,
    setPalette(palette: FishPalette) {
      bodyMat.map = textures.fishScales[palette];
      bodyMat.emissive.set(FIN_ACCENT[palette]);
      bodyMat.needsUpdate = true;
      finMat.color.set(FIN_ACCENT[palette]);
      finMat.emissive.set(FIN_ACCENT[palette]);
      lidMat.color.set(FIN_ACCENT[palette]);
    },
    update(time, speed, turnRate, mode, blinkAmount = 0) {
      const speedNorm = Math.min(1, speed / 18);

      if (mode === 'flop') {
        // Lying naturally flat on its side ON TOP of the sunlit wooden bridge planks (no eye/fin clipping!)
        const hopPhase = Math.max(0, Math.sin(time * 2.8));
        const hop = Math.pow(hopPhase, 5);
        bodyPivot.rotation.z = Math.PI * 0.44 + Math.sin(time * 14) * hop * 0.14;
        bodyPivot.rotation.x = Math.sin(time * 3.1) * 0.04 + hop * 0.1;
        bodyPivot.rotation.y = Math.sin(time * 2.2) * 0.08;
        bodyPivot.position.y = 0.09 + hop * 0.22;
        rearPivot.rotation.y = Math.sin(time * 12) * (0.18 + hop * 0.3);
        tailPivot.rotation.y = Math.sin(time * 15 - 0.8) * (0.28 + hop * 0.38);
        leftPecPivot.rotation.y = -0.28 + Math.sin(time * 8) * 0.28;
        rightPecPivot.rotation.y = 0.28 - Math.sin(time * 8) * 0.28;
        glowSprite.material.opacity = 0.04;
      } else if (mode === 'fall') {
        // Graceful nose-down diving arc off the bridge into the foaming splash crown!
        bodyPivot.position.y = 0;
        bodyPivot.rotation.z = Math.PI * 0.18 + Math.sin(time * 4.2) * 0.16;
        bodyPivot.rotation.x = -0.32 + Math.sin(time * 6.5) * 0.1;
        bodyPivot.rotation.y = Math.sin(time * 5.0) * 0.14;
        rearPivot.rotation.y = Math.sin(time * 20) * 0.38;
        tailPivot.rotation.y = Math.sin(time * 24 - 0.7) * 0.46;
        glowSprite.material.opacity = 0.12;
      } else if (mode === 'wake') {
        // Slowly righting itself in a sunbeam shaft underwater, fluttering awake
        bodyPivot.position.y = Math.sin(time * 1.4) * 0.08;
        bodyPivot.rotation.z = THREE.MathUtils.lerp(bodyPivot.rotation.z, 0, 0.08);
        bodyPivot.rotation.x = Math.sin(time * 1.8) * 0.06;
        bodyPivot.rotation.y = Math.sin(time * 1.1) * 0.09;
        rearPivot.rotation.y = Math.sin(time * 4.2) * 0.18;
        tailPivot.rotation.y = Math.sin(time * 4.6 - 0.6) * 0.28;
        leftPecPivot.rotation.y = Math.sin(time * 3.8) * 0.28;
        rightPecPivot.rotation.y = -Math.sin(time * 3.8) * 0.28;
        glowSprite.material.opacity = 0.18;
      } else {
        // Smooth lively S-curve swim + natural banking into turns!
        const swimFreq = 5.2 + speedNorm * 10.5;
        const amp = 0.12 + speedNorm * 0.28;
        bodyPivot.position.y = Math.sin(time * swimFreq * 0.5) * 0.035;
        bodyPivot.rotation.y = Math.sin(time * swimFreq) * 0.045;
        const targetBank = THREE.MathUtils.clamp(turnRate * 0.42, -0.55, 0.55);
        bodyPivot.rotation.z = THREE.MathUtils.lerp(bodyPivot.rotation.z, targetBank, 0.14);
        bodyPivot.rotation.x = THREE.MathUtils.lerp(bodyPivot.rotation.x, 0, 0.12);

        rearPivot.rotation.y = Math.sin(time * swimFreq - 0.65) * amp + turnRate * 0.08;
        tailPivot.rotation.y = Math.sin(time * swimFreq - 1.35) * (amp * 1.45) + turnRate * 0.12;

        const pecFreq = 4.5 + speedNorm * 7;
        leftPecPivot.rotation.y = -0.15 + Math.sin(time * pecFreq) * 0.32;
        rightPecPivot.rotation.y = 0.15 - Math.sin(time * pecFreq) * 0.32;
        glowSprite.material.opacity = 0.14 + speedNorm * 0.16;
      }

      // Eyelid blinking (closed when blinkAmount=1, wide open when 0)
      const periodicBlink = mode === 'swim' && Math.sin(time * 0.9) > 0.985 ? 0.9 : 0;
      const lidClose = Math.max(blinkAmount, periodicBlink);
      for (const lid of eyelids) {
        lid.rotation.x = -Math.PI * 0.52 + lidClose * Math.PI * 0.48;
      }
    },
    dispose() {
      const geos = new Set<THREE.BufferGeometry>();
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          geos.add(obj.geometry);
        }
      });
      geos.forEach((g) => g.dispose());
      bodyMat.dispose();
      finMat.dispose();
      eyeWhiteMat.dispose();
      pupilMat.dispose();
      catchlightMat.dispose();
      lidMat.dispose();
      lipMat.dispose();
      glowSprite.material.dispose();
    },
  };
}
