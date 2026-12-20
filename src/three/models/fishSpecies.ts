import * as THREE from 'three';
import type { FishPalette, FishSpeciesId } from '../../lib/types';
import { FISH_SPECIES } from '../../lib/portfolioStore';
import type { ProceduralTexturePack } from '../textures';

export type FishAnimMode = 'flop' | 'fall' | 'wake' | 'swim' | 'stun';

export interface HeroFishController {
  root: THREE.Group;
  eyeAnchor: THREE.Object3D;
  speciesId: FishSpeciesId;
  setPalette: (palette: FishPalette) => void;
  setSpecies: (id: FishSpeciesId) => void;
  update: (time: number, speed: number, turnRate: number, mode: FishAnimMode, blinkAmount?: number) => void;
  dispose: () => void;
}

const FIN_ACCENT: Record<FishPalette, string> = {
  orange: '#fb923c',
  coral: '#fb7185',
  gold: '#f59e0b',
  cyan: '#22d3ee',
};

interface SpeciesRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  eyeAnchor: THREE.Object3D;
  tailPivot?: THREE.Group;
  rearPivot?: THREE.Group;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  eyelids?: THREE.Mesh[];
  blowMist?: THREE.Mesh;
  materials: THREE.Material[];
  extraTextures?: THREE.Texture[];
}

function buildClownfishRig(textures: ProceduralTexturePack, palette: FishPalette): SpeciesRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const bodyMat = new THREE.MeshStandardMaterial({
    map: textures.fishScales[palette],
    emissive: FIN_ACCENT[palette],
    emissiveIntensity: 0.08,
    roughness: 0.36,
    metalness: 0.06,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: FIN_ACCENT[palette],
    map: textures.fishFin,
    emissive: FIN_ACCENT[palette],
    emissiveIntensity: 0.14,
    roughness: 0.34,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.12 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#0b1120', roughness: 0.06 });
  const lidMat = new THREE.MeshStandardMaterial({ color: FIN_ACCENT[palette], roughness: 0.4 });
  const lipMat = new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.4 });

  const torsoGeo = new THREE.SphereGeometry(0.46, 24, 18);
  const tp = torsoGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i);
    const tRear = THREE.MathUtils.clamp(z / 0.46, 0, 1);
    const taper = 1.0 - tRear * tRear * 0.58;
    tp.setXYZ(i, x * 0.68 * taper, y * 0.94 * (1.0 - tRear * 0.46), z * 1.66);
  }
  torsoGeo.computeVertexNormals();
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), bodyMat);
  snout.scale.set(0.86, 0.78, 1.05);
  snout.position.set(0, -0.02, -0.58);
  bodyPivot.add(snout);

  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.024, 6, 14, Math.PI), lipMat);
  lip.position.set(0, -0.1, -0.82);
  lip.rotation.x = Math.PI * 0.88;
  bodyPivot.add(lip);

  const eyelids: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(side * 0.22, 0.11, -0.5);
    eg.rotation.y = side * 0.38;
    eg.add(new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), eyeWhiteMat));
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), pupilMat);
    pupil.position.set(side * 0.015, 0, -0.072);
    eg.add(pupil);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.124, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), lidMat);
    lid.rotation.x = -Math.PI * 0.52;
    eg.add(lid);
    eyelids.push(lid);
    bodyPivot.add(eg);
  }

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.16, -0.82);
  bodyPivot.add(eyeAnchor);

  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.quadraticCurveTo(0.28, 0.38, 0.55, 0.3);
  dorsalShape.quadraticCurveTo(0.85, 0.34, 0.96, 0.08);
  dorsalShape.lineTo(0.92, -0.02);
  dorsalShape.lineTo(0, -0.02);
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.022, bevelEnabled: false });
  dorsalGeo.center();
  const dorsal = new THREE.Mesh(dorsalGeo, finMat);
  dorsal.rotation.y = -Math.PI / 2;
  dorsal.position.set(0, 0.44, 0.02);
  bodyPivot.add(dorsal);

  const rearPivot = new THREE.Group();
  rearPivot.position.set(0, 0, 0.52);
  bodyPivot.add(rearPivot);
  const rearMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), finMat);
  rearMesh.scale.set(0.54, 0.82, 1.15);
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
  const tailFin = new THREE.Mesh(new THREE.ExtrudeGeometry(tailShape, { depth: 0.016, bevelEnabled: false }), finMat);
  tailFin.rotation.y = -Math.PI / 2;
  tailPivot.add(tailFin);

  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(0.28, 0.22, 0.44, 0.05);
  pecShape.quadraticCurveTo(0.3, -0.22, 0, -0.12);
  pecShape.closePath();
  const pecGeo = new THREE.ExtrudeGeometry(pecShape, { depth: 0.016, bevelEnabled: false });

  const leftWing = new THREE.Group();
  leftWing.position.set(-0.27, -0.06, -0.18);
  const lp = new THREE.Mesh(pecGeo, finMat);
  lp.rotation.set(0.25, Math.PI - 0.5, 0);
  leftWing.add(lp);
  const rightWing = new THREE.Group();
  rightWing.position.set(0.27, -0.06, -0.18);
  const rp = new THREE.Mesh(pecGeo, finMat);
  rp.rotation.set(0.25, 0.5, 0);
  rightWing.add(rp);
  bodyPivot.add(leftWing, rightWing);

  return { group, bodyPivot, eyeAnchor, tailPivot, rearPivot, leftWing, rightWing, eyelids, materials: [bodyMat, finMat, eyeWhiteMat, pupilMat, lidMat, lipMat] };
}

function buildButterflyRig(textures: ProceduralTexturePack): SpeciesRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);
  const bodyMat = new THREE.MeshStandardMaterial({ map: textures.butterflyBody, roughness: 0.34, metalness: 0.06 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.42 });
  const finMat = new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#ca8a04', emissiveIntensity: 0.14, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.12 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.08 });

  // Sleek contoured diamond-oval butterflyfish body with UV-painted vertical stripes (zero blocky boxes!)
  const bodyGeo = new THREE.SphereGeometry(0.56, 24, 18);
  bodyGeo.rotateY(Math.PI / 2); // align stripe longitude vertically across flanks front-to-back!
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.scale.set(0.36, 1.15, 1.38);
  body.castShadow = true;
  bodyPivot.add(body);

  // Subtle curved pelvic fins underneath
  const pelvicShape = new THREE.Shape();
  pelvicShape.moveTo(0, 0);
  pelvicShape.quadraticCurveTo(0.28, -0.35, 0.42, -0.45);
  pelvicShape.quadraticCurveTo(0.18, -0.1, 0, -0.05);
  const pMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(pelvicShape, { depth: 0.02, bevelEnabled: false }), finMat);
  pMesh.rotation.y = -Math.PI / 2;
  pMesh.position.set(0.01, -0.48, -0.15);
  bodyPivot.add(pMesh);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 10), darkMat);
  snout.rotation.x = -Math.PI / 2;
  snout.position.set(0, -0.04, -0.82);
  bodyPivot.add(snout);

  for (const s of [-1, 1]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), eyeWhiteMat);
    ew.position.set(s * 0.18, 0.15, -0.46);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), eyeMat);
    pupil.position.set(s * 0.22, 0.15, -0.5);
    bodyPivot.add(ew, pupil);
  }

  // Long sweeping ribbon dorsal banner trailing gracefully BACKWARD (+Z)!
  const banner = new THREE.Shape();
  banner.moveTo(0, 0.36);
  banner.quadraticCurveTo(0.45, 1.32, 1.28, 0.92);
  banner.quadraticCurveTo(0.66, 0.62, 0.56, 0.08);
  banner.closePath();
  const bMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(banner, { depth: 0.022, bevelEnabled: false }), finMat);
  bMesh.rotation.y = -Math.PI / 2;
  bMesh.position.set(0.011, 0.14, -0.12);
  bodyPivot.add(bMesh);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, 0.68);
  const tShape = new THREE.Shape();
  tShape.moveTo(0, 0.13);
  tShape.quadraticCurveTo(0.32, 0.48, 0.62, 0.42);
  tShape.quadraticCurveTo(0.44, 0, 0.62, -0.42);
  tShape.quadraticCurveTo(0.32, -0.48, 0, -0.13);
  tShape.closePath();
  const tMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(tShape, { depth: 0.02, bevelEnabled: false }), finMat);
  tMesh.rotation.y = -Math.PI / 2;
  tailPivot.add(tMesh);
  bodyPivot.add(tailPivot);

  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(0.28, 0.18, 0.42, 0.02);
  pecShape.quadraticCurveTo(0.26, -0.18, 0, -0.1);
  pecShape.closePath();
  const pecGeo = new THREE.ExtrudeGeometry(pecShape, { depth: 0.015, bevelEnabled: false });
  const leftWing = new THREE.Group();
  leftWing.position.set(-0.18, -0.05, -0.15);
  const lw = new THREE.Mesh(pecGeo, finMat);
  lw.rotation.set(0.2, Math.PI - 0.45, 0);
  leftWing.add(lw);
  const rightWing = new THREE.Group();
  rightWing.position.set(0.18, -0.05, -0.15);
  const rw = new THREE.Mesh(pecGeo, finMat);
  rw.rotation.set(0.2, 0.45, 0);
  rightWing.add(rw);
  bodyPivot.add(leftWing, rightWing);

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.18, -0.92);
  bodyPivot.add(eyeAnchor);
  return { group, bodyPivot, eyeAnchor, tailPivot, leftWing, rightWing, materials: [bodyMat, darkMat, finMat, eyeWhiteMat, eyeMat] };
}

function buildMantaRig(): SpeciesRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);
  const topMat = new THREE.MeshStandardMaterial({ color: '#0f2942', roughness: 0.42, metalness: 0.12 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.4 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 12), topMat);
  body.scale.set(1.05, 0.28, 1.8);
  bodyPivot.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.66, 14, 10), bellyMat);
  belly.scale.set(1.0, 0.22, 1.72);
  belly.position.y = -0.08;
  bodyPivot.add(belly);

  // Subtle glowing dorsal chevrons
  const mark = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.04, 0.32), accentMat);
  mark.position.set(0, 0.18, -0.12);
  bodyPivot.add(mark);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -1.15);
  wingShape.quadraticCurveTo(1.75, -0.42, 2.75, 0.25);
  wingShape.quadraticCurveTo(1.5, 0.72, 0, 1.15);
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
  wingGeo.rotateX(Math.PI / 2);

  const leftWing = new THREE.Group();
  const lw = new THREE.Mesh(wingGeo, topMat);
  lw.scale.x = -1;
  leftWing.add(lw);
  const rightWing = new THREE.Group();
  rightWing.add(new THREE.Mesh(wingGeo, topMat));
  bodyPivot.add(leftWing, rightWing);

  for (const sx of [-0.36, 0.36]) {
    const horn = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.45, 4, 8), topMat);
    horn.rotation.x = Math.PI / 2;
    horn.position.set(sx, -0.02, -1.36);
    bodyPivot.add(horn);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, 1.15);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.06, 2.4, 6), topMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.z = 1.2;
  tailPivot.add(tail);
  bodyPivot.add(tailPivot);

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.2, -1.18);
  bodyPivot.add(eyeAnchor);
  return { group, bodyPivot, eyeAnchor, tailPivot, leftWing, rightWing, materials: [topMat, bellyMat, accentMat] };
}

function buildTurtleRig(): SpeciesRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);
  const shellMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.55, flatShading: true });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#84cc16', roughness: 0.65 });

  const shell = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), shellMat);
  shell.scale.set(0.88, 0.46, 1.16);
  shell.castShadow = true;
  bodyPivot.add(shell);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.1, 6, 18), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(0.96, 1.26, 1);
  rim.position.y = -0.09;
  bodyPivot.add(rim);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), skinMat);
  head.scale.set(0.88, 0.78, 1.25);
  head.position.set(0, -0.06, -1.18);
  bodyPivot.add(head);

  const flipShape = new THREE.Shape();
  flipShape.moveTo(0, 0.14);
  flipShape.quadraticCurveTo(0.75, 0.28, 1.26, -0.1);
  flipShape.quadraticCurveTo(0.6, -0.22, 0, -0.14);
  flipShape.closePath();
  const flipGeo = new THREE.ExtrudeGeometry(flipShape, { depth: 0.06, bevelEnabled: false });
  flipGeo.rotateX(Math.PI / 2);

  const leftWing = new THREE.Group();
  leftWing.position.set(-0.68, -0.06, -0.45);
  const fl = new THREE.Mesh(flipGeo, skinMat);
  fl.scale.x = -1;
  leftWing.add(fl);
  const rightWing = new THREE.Group();
  rightWing.position.set(0.68, -0.06, -0.45);
  rightWing.add(new THREE.Mesh(flipGeo, skinMat));
  bodyPivot.add(leftWing, rightWing);

  for (const sx of [-0.46, 0.46]) {
    const back = new THREE.Mesh(flipGeo, skinMat);
    back.scale.set(sx < 0 ? -0.48 : 0.48, 0.7, 0.5);
    back.position.set(sx, -0.12, 0.85);
    bodyPivot.add(back);
  }

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.12, -1.35);
  bodyPivot.add(eyeAnchor);
  return { group, bodyPivot, eyeAnchor, leftWing, rightWing, materials: [shellMat, rimMat, skinMat] };
}

function buildCetaceanRig(
  bodyColor: string,
  bellyColor: string,
  lenMul: number,
  heightMul: number,
  dorsalScale: number,
  isOrca = false,
  isWhale = false
): SpeciesRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.36, metalness: 0.08 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: bellyColor, roughness: 0.5 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.1 });

  const bodyGeo = new THREE.SphereGeometry(0.62, 22, 16);
  const bp = bodyGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const tRear = THREE.MathUtils.clamp(z / 0.62, 0, 1);
    const taper = 1 - tRear * tRear * 0.66;
    bp.setXYZ(i, x * 0.82 * taper, y * heightMul * (1 - tRear * 0.5), z * lenMul);
  }
  bodyGeo.computeVertexNormals();
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  bodyPivot.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), bellyMat);
  belly.scale.set(0.75, 0.34, lenMul * 0.82);
  belly.position.set(0, -0.26 * heightMul, -0.1 * lenMul);
  bodyPivot.add(belly);

  if (isOrca) {
    for (const s of [-1, 1]) {
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bellyMat);
      patch.scale.set(0.45, 0.62, 1.55);
      patch.position.set(s * 0.4, 0.12, -0.45 * lenMul);
      bodyPivot.add(patch);
    }
  }

  // Snout / rostrum
  const snout = new THREE.Mesh(new THREE.ConeGeometry(isWhale ? 0.48 : 0.24, isWhale ? 1.1 : 0.68, 12), bodyMat);
  snout.rotation.x = -Math.PI / 2;
  snout.scale.set(isWhale ? 1.0 : 0.85, 1.0, isWhale ? 0.52 : 0.72);
  snout.position.set(0, -0.06, -0.58 * lenMul - 0.18);
  bodyPivot.add(snout);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), eyeMat);
    eye.position.set(s * 0.38, 0.08, -0.48 * lenMul);
    bodyPivot.add(eye);
  }

  // Dorsal fin
  const dorsal = new THREE.Shape();
  dorsal.moveTo(-0.22, 0);
  dorsal.quadraticCurveTo(0.08, 0.82 * dorsalScale, 0.42, 0.92 * dorsalScale);
  dorsal.quadraticCurveTo(0.24, 0.42 * dorsalScale, 0.28, 0);
  dorsal.closePath();
  const dMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(dorsal, { depth: 0.07, bevelEnabled: false }), bodyMat);
  dMesh.rotation.y = -Math.PI / 2;
  dMesh.position.set(0.035, 0.48 * heightMul, -0.05);
  bodyPivot.add(dMesh);

  // Side flippers
  const flip = new THREE.Shape();
  flip.moveTo(0, 0.14);
  flip.quadraticCurveTo(0.55, 0.16, 1.05 * (isWhale ? 1.35 : 0.9), -0.32);
  flip.quadraticCurveTo(0.45, -0.25, 0, -0.14);
  flip.closePath();
  const flipGeo = new THREE.ExtrudeGeometry(flip, { depth: 0.05, bevelEnabled: false });
  flipGeo.rotateX(Math.PI / 2);
  const leftWing = new THREE.Group();
  leftWing.position.set(-0.42, -0.14, -0.26 * lenMul);
  const lf = new THREE.Mesh(flipGeo, bodyMat);
  lf.scale.x = -1;
  leftWing.add(lf);
  const rightWing = new THREE.Group();
  rightWing.position.set(0.42, -0.14, -0.26 * lenMul);
  rightWing.add(new THREE.Mesh(flipGeo, bodyMat));
  bodyPivot.add(leftWing, rightWing);

  // Horizontal fluke tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, 0.56 * lenMul);
  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0, 0.12);
  flukeShape.quadraticCurveTo(0.55, 0.42, 0.98 * (isWhale ? 1.25 : 0.92), 0.1);
  flukeShape.quadraticCurveTo(0.45, -0.04, 0, -0.18);
  flukeShape.quadraticCurveTo(-0.45, -0.04, -0.98 * (isWhale ? 1.25 : 0.92), 0.1);
  flukeShape.quadraticCurveTo(-0.55, 0.42, 0, 0.12);
  const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, { depth: 0.05, bevelEnabled: false });
  flukeGeo.rotateX(Math.PI / 2);
  const fluke = new THREE.Mesh(flukeGeo, bodyMat);
  fluke.rotation.y = Math.PI;
  fluke.position.z = 0.25;
  tailPivot.add(fluke);
  bodyPivot.add(tailPivot);

  let blowMist: THREE.Mesh | undefined;
  if (isWhale) {
    const mistMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.42, depthWrite: false });
    blowMist = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 10, 1, true), mistMat);
    blowMist.rotation.x = Math.PI;
    blowMist.position.set(0, 1.2, -0.45 * lenMul);
    blowMist.visible = false;
    bodyPivot.add(blowMist);
  }

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.2, -0.78 * lenMul);
  bodyPivot.add(eyeAnchor);
  return { group, bodyPivot, eyeAnchor, tailPivot, leftWing, rightWing, blowMist, materials: [bodyMat, bellyMat, eyeMat] };
}

function createBlueWhaleSkinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  // Sphere UV: v=0 (top of canvas) is dorsal (+Y), v=1 (bottom) is ventral (-Y)
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1b3a5c');
  grad.addColorStop(0.28, '#285680');
  grad.addColorStop(0.55, '#467ca3');
  grad.addColorStop(0.72, '#a3cbe2');
  grad.addColorStop(0.84, '#d8ebf5');
  grad.addColorStop(1.0, '#e6f2f8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Characteristic pale mottled patches along upper back and flanks of a Blue Whale
  for (let i = 0; i < 120; i++) {
    const x = (i * 73 + 19) % 512;
    const y = 26 + ((i * 53) % 240);
    const rx = 6 + (i % 14);
    const ry = 3 + (i % 7);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(186, 224, 245, 0.28)' : 'rgba(125, 178, 212, 0.20)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (i % 5) * 0.16 - 0.32, 0, Math.PI * 2);
    ctx.fill();
  }

  // Painted parallel ventral throat pleat grooves on lower hemisphere (clean, flush, zero jagged geometry!)
  ctx.strokeStyle = 'rgba(48, 86, 118, 0.55)';
  ctx.lineWidth = 3;
  for (let y = 365; y <= 502; y += 11) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(310, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Dedicated sculpted low-poly Blue Whale (Lv.8 flagship!):
 * ONE continuous organic vertex-sculpted body (broad flat U-shaped rostrum,
 * natural tapered peduncle, subtle integrated blowhole crown), flush painted
 * mottled slate-cerulean skin & grooved pale ventral throat pouch, crisp dark
 * mouth seam, small falcate dorsal fin ~70% back, long swept airfoil pectoral
 * fins, and wide deeply notched crescent horizontal tail fluke!
 */
function buildBlueWhaleRig(): SpeciesRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const skinTex = createBlueWhaleSkinTexture();
  const topMat = new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.62, metalness: 0.04 });
  const flankMat = new THREE.MeshStandardMaterial({ color: '#336692', roughness: 0.6, metalness: 0.04 });
  const pleatLightMat = new THREE.MeshStandardMaterial({ color: '#d4e8f3', roughness: 0.72 });
  const jawSeamMat = new THREE.MeshStandardMaterial({ color: '#13263d', roughness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0b1220', roughness: 0.12 });

  // Single seamless continuous hydrodynamic Blue Whale hull (rotateY(PI/2) aligns throat pleats front-to-back!)
  const bodyGeo = new THREE.SphereGeometry(0.72, 32, 22);
  bodyGeo.rotateY(Math.PI / 2);
  const bp = bodyGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const t = z / 0.72; // -1 snout tip -> +1 tail peduncle tip
    let width = 1.0;
    let height = 0.86;
    let yShift = 0;
    if (t < 0) {
      const tf = -t; // 0 mid -> 1 nose
      // Broad majestic U-shaped flat blue whale rostrum integrated seamlessly into torso!
      width = 1.02 - Math.pow(tf, 2.5) * 0.28;
      height = 0.86 - Math.pow(tf, 1.35) * 0.44;
      // Gently flatten top of rostrum & swell throat pouch slightly downward
      if (y > 0) {
        height *= 0.86 - tf * 0.14;
      } else {
        height *= 1.02 + Math.sin(tf * Math.PI) * 0.12;
      }
      // Subtle integrated blowhole hump ridge around t = -0.45
      if (y > 0.15) {
        const bh = Math.exp(-Math.pow((tf - 0.42) / 0.16, 2)) * (1 - Math.min(1, Math.abs(x) / 0.35));
        yShift += bh * 0.1;
      }
      yShift -= tf * 0.06;
    } else {
      // Smooth athletic tapering peduncle toward tail fluke
      width = Math.max(0.17, 1.02 * (1 - Math.pow(t, 1.28) * 0.84));
      height = Math.max(0.24, 0.86 * (1 - Math.pow(t, 1.18) * 0.68));
      yShift = t * 0.06;
      // Gentle dorsal ridge emerging along rear back
      if (y > 0.1 && Math.abs(x) < 0.22 && t > 0.28) {
        yShift += Math.sin(((t - 0.28) / 0.72) * Math.PI) * 0.055;
      }
    }
    bp.setXYZ(i, x * width, y * height + yShift, z * 3.78);
  }
  bodyGeo.computeVertexNormals();
  const body = new THREE.Mesh(bodyGeo, topMat);
  body.castShadow = true;
  bodyPivot.add(body);

  // Subtle recessed double blowholes nestled flush on the blowhole hump
  for (const s of [-0.065, 0.065]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), jawSeamMat);
    nostril.scale.set(0.8, 0.32, 1.85);
    nostril.position.set(s, 0.56, -1.14);
    bodyPivot.add(nostril);
  }

  // Smooth flush pale lower jaw rim hugging seamlessly beneath mouth seam
  const jawGeo = new THREE.SphereGeometry(0.62, 22, 14);
  const jp = jawGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < jp.count; i++) {
    const x = jp.getX(i), y = jp.getY(i), z = jp.getZ(i);
    const t = THREE.MathUtils.clamp((z / 0.62 + 1) * 0.5, 0, 1);
    const w = 0.94 - Math.pow(Math.max(0, t - 0.6) / 0.4, 1.6) * 0.46;
    jp.setXYZ(i, x * w, y * 0.36, z * 2.55);
  }
  jawGeo.computeVertexNormals();
  const jawPouch = new THREE.Mesh(jawGeo, pleatLightMat);
  jawPouch.position.set(0, -0.22, -0.96);
  bodyPivot.add(jawPouch);

  // Subtle dark mouth seam curving gently back to the eye corners
  for (const s of [-1, 1]) {
    const seamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, -2.72),
      new THREE.Vector3(s * 0.39, -0.05, -2.35),
      new THREE.Vector3(s * 0.58, -0.1, -1.68),
      new THREE.Vector3(s * 0.64, -0.14, -1.04),
    ]);
    bodyPivot.add(new THREE.Mesh(new THREE.TubeGeometry(seamCurve, 12, 0.022, 5, false), jawSeamMat));
  }

  // Gentle wide-set dark eyes nestled flush near mouth corners
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
    eye.position.set(s * 0.66, -0.03, -1.2);
    bodyPivot.add(eye);
  }

  // Small iconic swept-back falcate dorsal fin (~70% back, integrated cleanly into spine!)
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(-0.34, -0.08);
  dorsalShape.quadraticCurveTo(0.02, 0.24, 0.3, 0.38);
  dorsalShape.quadraticCurveTo(0.18, 0.12, 0.28, -0.08);
  dorsalShape.closePath();
  const dMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 1 }),
    flankMat
  );
  dMesh.rotation.y = -Math.PI / 2;
  dMesh.position.set(0.03, 0.34, 1.18);
  bodyPivot.add(dMesh);

  // Long gracefully swept airfoil pectoral fins
  const flip = new THREE.Shape();
  flip.moveTo(0, -0.2);
  flip.quadraticCurveTo(0.76, -0.28, 1.92, 0.56);
  flip.quadraticCurveTo(1.24, 0.6, 0.62, 0.36);
  flip.quadraticCurveTo(0.28, 0.24, 0, 0.22);
  flip.closePath();
  const flipGeo = new THREE.ExtrudeGeometry(flip, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.014, bevelSegments: 1 });
  flipGeo.rotateX(Math.PI / 2);

  const leftWing = new THREE.Group();
  leftWing.position.set(-0.56, -0.15, -0.6);
  const lf = new THREE.Mesh(flipGeo, flankMat);
  lf.scale.x = -1;
  lf.rotation.z = 0.2;
  leftWing.add(lf);

  const rightWing = new THREE.Group();
  rightWing.position.set(0.56, -0.15, -0.6);
  const rf = new THREE.Mesh(flipGeo, flankMat);
  rf.rotation.z = -0.2;
  rightWing.add(rf);
  bodyPivot.add(leftWing, rightWing);

  // Sculpted tapering tail peduncle + wide, deeply notched crescent horizontal tail fluke!
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.05, 2.08);
  const peduncle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 0.8, 10), flankMat);
  peduncle.rotation.x = Math.PI / 2;
  peduncle.scale.set(0.75, 1.0, 1.12);
  peduncle.position.z = 0.28;
  tailPivot.add(peduncle);

  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0, 0.0);
  flukeShape.quadraticCurveTo(0.95, 0.14, 1.98, 1.08);
  flukeShape.quadraticCurveTo(1.22, 0.86, 0.56, 0.76);
  flukeShape.quadraticCurveTo(0.18, 0.7, 0.0, 0.44);
  flukeShape.quadraticCurveTo(-0.18, 0.7, -0.56, 0.76);
  flukeShape.quadraticCurveTo(-1.22, 0.86, -1.98, 1.08);
  flukeShape.quadraticCurveTo(-0.95, 0.14, 0, 0.0);
  flukeShape.closePath();
  const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.014, bevelSegments: 1 });
  flukeGeo.rotateX(Math.PI / 2);
  const fluke = new THREE.Mesh(flukeGeo, flankMat);
  fluke.position.z = 0.5;
  tailPivot.add(fluke);
  bodyPivot.add(tailPivot);

  // Mist spout plume near double blowhole
  const mistMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.42, depthWrite: false });
  const blowMist = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.0, 10, 1, true), mistMat);
  blowMist.rotation.x = Math.PI;
  blowMist.position.set(0, 1.5, -1.16);
  blowMist.visible = false;
  bodyPivot.add(blowMist);

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.25, -2.8);
  bodyPivot.add(eyeAnchor);

  return {
    group,
    bodyPivot,
    eyeAnchor,
    tailPivot,
    leftWing,
    rightWing,
    blowMist,
    materials: [topMat, flankMat, pleatLightMat, jawSeamMat, eyeMat],
    extraTextures: [skinTex],
  };
}

function buildSharkRig(): SpeciesRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);
  const topMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.42, metalness: 0.15 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.55 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0b1120', roughness: 0.08 });

  const bodyGeo = new THREE.SphereGeometry(0.56, 20, 14);
  const bp = bodyGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const tRear = THREE.MathUtils.clamp(z / 0.56, 0, 1);
    bp.setXYZ(i, x * 0.78 * (1 - tRear * 0.62), y * 0.78 * (1 - tRear * 0.5), z * 2.55);
  }
  bodyGeo.computeVertexNormals();
  bodyPivot.add(new THREE.Mesh(bodyGeo, topMat));

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 10), bellyMat);
  belly.scale.set(0.72, 0.34, 2.0);
  belly.position.set(0, -0.18, -0.2);
  bodyPivot.add(belly);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 10), topMat);
  snout.rotation.x = -Math.PI / 2;
  snout.scale.set(0.85, 1.0, 0.55);
  snout.position.set(0, 0, -1.45);
  bodyPivot.add(snout);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
    eye.position.set(s * 0.28, 0.08, -1.05);
    bodyPivot.add(eye);
  }

  const dorsal = new THREE.Shape();
  dorsal.moveTo(-0.28, 0);
  dorsal.lineTo(0.24, 0.85);
  dorsal.quadraticCurveTo(0.14, 0.3, 0.36, 0);
  dorsal.closePath();
  const dMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(dorsal, { depth: 0.05, bevelEnabled: false }), topMat);
  dMesh.rotation.y = -Math.PI / 2;
  dMesh.position.set(0.025, 0.36, -0.1);
  bodyPivot.add(dMesh);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, 1.32);
  const tShape = new THREE.Shape();
  tShape.moveTo(0, 0.14);
  tShape.lineTo(0.82, 0.78);
  tShape.lineTo(0.36, 0);
  tShape.lineTo(0.7, -0.52);
  tShape.lineTo(0, -0.14);
  tShape.closePath();
  const tMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(tShape, { depth: 0.05, bevelEnabled: false }), topMat);
  tMesh.rotation.y = -Math.PI / 2;
  tailPivot.add(tMesh);
  bodyPivot.add(tailPivot);

  const pecGeo = new THREE.BoxGeometry(0.92, 0.05, 0.36);
  const leftWing = new THREE.Mesh(pecGeo, topMat);
  leftWing.position.set(-0.66, -0.14, -0.35);
  leftWing.rotation.set(0, 0.42, 0.18);
  const rightWing = new THREE.Mesh(pecGeo, topMat);
  rightWing.position.set(0.66, -0.14, -0.35);
  rightWing.rotation.set(0, -0.42, -0.18);
  bodyPivot.add(leftWing, rightWing);

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.16, -1.65);
  bodyPivot.add(eyeAnchor);
  return { group, bodyPivot, eyeAnchor, tailPivot, leftWing, rightWing, materials: [topMat, bellyMat, eyeMat] };
}

export function createHeroFish(textures: ProceduralTexturePack, initialPalette: FishPalette): HeroFishController {
  const root = new THREE.Group();
  root.name = 'HeroFish';

  let palette = initialPalette;
  let currentId: FishSpeciesId = 'clownfish';
  let rig: SpeciesRig = buildClownfishRig(textures, palette);
  root.add(rig.group);

  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: '#fde68a',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glowSprite.scale.set(2.2, 1.8, 1);
  root.add(glowSprite);

  const disposeRig = (target: SpeciesRig) => {
    const geos = new Set<THREE.BufferGeometry>();
    target.group.traverse((o) => {
      if (o instanceof THREE.Mesh) geos.add(o.geometry);
    });
    geos.forEach((g) => g.dispose());
    target.materials.forEach((m) => m.dispose());
    target.extraTextures?.forEach((t) => t.dispose());
    if (target.blowMist) {
      (target.blowMist.material as THREE.Material).dispose();
    }
    root.remove(target.group);
  };

  const buildForId = (id: FishSpeciesId): SpeciesRig => {
    switch (id) {
      case 'clownfish':
        return buildClownfishRig(textures, palette);
      case 'butterfly':
        return buildButterflyRig(textures);
      case 'manta':
        return buildMantaRig();
      case 'turtle':
        return buildTurtleRig();
      case 'dolphin':
        return buildCetaceanRig('#38bdf8', '#e0f2fe', 2.25, 0.85, 0.72, false, false);
      case 'shark':
        return buildSharkRig();
      case 'orca':
        return buildCetaceanRig('#0f172a', '#f8fafc', 2.55, 0.96, 1.15, true, false);
      case 'whale':
        return buildBlueWhaleRig();
    }
  };

  const setSpecies = (id: FishSpeciesId) => {
    if (id === currentId) return;
    currentId = id;
    disposeRig(rig);
    rig = buildForId(id);
    const spec = FISH_SPECIES.find((s) => s.id === id) || FISH_SPECIES[0];
    rig.group.scale.setScalar(spec.scale);
    glowSprite.scale.setScalar(2.1 * spec.scale);
    root.add(rig.group);
  };

  return {
    root,
    get eyeAnchor() {
      return rig.eyeAnchor;
    },
    get speciesId() {
      return currentId;
    },
    setPalette(next: FishPalette) {
      palette = next;
      if (currentId === 'clownfish') {
        disposeRig(rig);
        rig = buildClownfishRig(textures, palette);
        root.add(rig.group);
      }
    },
    setSpecies,
    update(time, speed, turnRate, mode, blinkAmount = 0) {
      const speedNorm = Math.min(1, speed / 18);
      const bp = rig.bodyPivot;
      const isFlatGlider = currentId === 'manta' || currentId === 'turtle';
      const isVerticalFluke = currentId === 'dolphin' || currentId === 'orca' || currentId === 'whale';

      if (mode === 'flop') {
        const hopPhase = Math.max(0, Math.sin(time * 2.8));
        const hop = Math.pow(hopPhase, 5);
        bp.rotation.z = isFlatGlider ? Math.sin(time * 10) * hop * 0.14 : Math.PI * 0.44 + Math.sin(time * 14) * hop * 0.14;
        bp.rotation.x = Math.sin(time * 3.1) * 0.04 + hop * 0.1;
        bp.rotation.y = Math.sin(time * 2.2) * 0.08;
        bp.position.y = 0.09 + hop * 0.22;
        if (rig.tailPivot) rig.tailPivot.rotation.y = Math.sin(time * 15 - 0.8) * (0.28 + hop * 0.35);
        glowSprite.material.opacity = 0.04;
      } else if (mode === 'fall') {
        bp.position.y = 0;
        bp.rotation.z = Math.PI * 0.16 + Math.sin(time * 4.2) * 0.14;
        bp.rotation.x = -0.3 + Math.sin(time * 6.5) * 0.08;
        bp.rotation.y = Math.sin(time * 5.0) * 0.12;
        if (rig.tailPivot) rig.tailPivot.rotation.y = Math.sin(time * 22) * 0.42;
        glowSprite.material.opacity = 0.12;
      } else if (mode === 'wake') {
        bp.position.y = Math.sin(time * 1.4) * 0.08;
        bp.rotation.z = THREE.MathUtils.lerp(bp.rotation.z, 0, 0.08);
        bp.rotation.x = Math.sin(time * 1.8) * 0.06;
        bp.rotation.y = Math.sin(time * 1.1) * 0.09;
        if (rig.tailPivot) rig.tailPivot.rotation.y = Math.sin(time * 4.4) * 0.22;
        glowSprite.material.opacity = 0.18;
      } else if (mode === 'stun') {
        bp.rotation.z = Math.sin(time * 24) * 0.55;
        bp.rotation.x = Math.cos(time * 19) * 0.28;
        glowSprite.material.opacity = 0.32;
      } else {
        const freq = (currentId === 'whale' ? 2.4 : currentId === 'orca' ? 3.8 : 5.2) + speedNorm * (currentId === 'whale' ? 3.2 : 9.2);
        const amp = 0.14 + speedNorm * 0.26;
        bp.position.y = Math.sin(time * freq * 0.5) * 0.035;
        const targetBank = THREE.MathUtils.clamp(turnRate * 0.42, -0.52, 0.52);
        bp.rotation.z = THREE.MathUtils.lerp(bp.rotation.z, targetBank, 0.14);
        bp.rotation.x = THREE.MathUtils.lerp(bp.rotation.x, 0, 0.12);

        if (isFlatGlider) {
          const flap = Math.sin(time * (2.6 + speedNorm * 3.0)) * (0.24 + speedNorm * 0.16);
          if (rig.leftWing) rig.leftWing.rotation.z = flap;
          if (rig.rightWing) rig.rightWing.rotation.z = -flap;
          if (currentId === 'turtle') {
            if (rig.leftWing) rig.leftWing.rotation.x = flap * 1.25;
            if (rig.rightWing) rig.rightWing.rotation.x = flap * 1.25;
          }
          if (rig.tailPivot) rig.tailPivot.rotation.x = Math.sin(time * 3.0) * 0.08;
        } else if (isVerticalFluke) {
          bp.rotation.y = 0;
          if (rig.tailPivot) rig.tailPivot.rotation.x = Math.sin(time * freq) * amp * 1.35;
          bp.rotation.x = Math.sin(time * freq - 0.6) * 0.04;
          if (rig.leftWing) rig.leftWing.rotation.z = Math.sin(time * freq * 0.5) * 0.12;
          if (rig.rightWing) rig.rightWing.rotation.z = -Math.sin(time * freq * 0.5) * 0.12;
        } else {
          bp.rotation.y = Math.sin(time * freq) * 0.04;
          if (rig.rearPivot) rig.rearPivot.rotation.y = Math.sin(time * freq - 0.65) * amp + turnRate * 0.08;
          if (rig.tailPivot) rig.tailPivot.rotation.y = Math.sin(time * freq - 1.3) * (amp * 1.4) + turnRate * 0.12;
          if (rig.leftWing) rig.leftWing.rotation.y = -0.15 + Math.sin(time * (freq * 0.8)) * 0.28;
          if (rig.rightWing) rig.rightWing.rotation.y = 0.15 - Math.sin(time * (freq * 0.8)) * 0.28;
        }
        glowSprite.material.opacity = 0.1 + speedNorm * 0.12;
      }

      if (rig.blowMist) {
        const showBlow = root.position.y > -2.5 && Math.sin(time * 0.65) > 0.72;
        rig.blowMist.visible = showBlow;
        if (showBlow) {
          rig.blowMist.scale.setScalar(0.85 + Math.sin(time * 4.0) * 0.25);
        }
      }

      if (rig.eyelids) {
        const periodicBlink = mode === 'swim' && Math.sin(time * 0.9) > 0.985 ? 0.9 : 0;
        const lidClose = Math.max(blinkAmount, periodicBlink);
        for (const lid of rig.eyelids) {
          lid.rotation.x = -Math.PI * 0.52 + lidClose * Math.PI * 0.48;
        }
      }
    },
    dispose() {
      disposeRig(rig);
      glowSprite.material.dispose();
    },
  };
}
