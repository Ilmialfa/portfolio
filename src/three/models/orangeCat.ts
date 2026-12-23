import * as THREE from 'three';
import type { ProceduralTexturePack } from '../textures';

export type CatAnimState = 'idle' | 'run' | 'stalk' | 'crouch' | 'lunge' | 'watch';

export interface OrangeCatController {
  root: THREE.Group;
  update: (time: number, state: CatAnimState, phase: number) => void;
  dispose: () => void;
}

/**
 * Stylized Kucing Oren (Orange Tabby Cat) facing local -Z.
 * Supports natural displacement-driven running gallop so feet never slide on the wooden planks!
 */
export function createOrangeCat(textures: ProceduralTexturePack): OrangeCatController {
  const root = new THREE.Group();
  root.name = 'OrangeCatOyen';

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const furMat = new THREE.MeshStandardMaterial({ map: textures.catFur, bumpMap:textures.catFur,bumpScale:.008,roughness:.92,metalness:0 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#fff7ed', roughness: 0.85 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.55 });
  const collarMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 });
  const bellMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.75, roughness: 0.25 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#dd964a', emissive: '#74280b', emissiveIntensity: 0.18, roughness: 0.1 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#231413', roughness: 0.08 });
  const whiskerMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });

  const torsoGeo = new THREE.CapsuleGeometry(0.32, 0.72, 10, 16);
  torsoGeo.rotateX(Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.position.set(0, 0.58, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), creamMat);
  chest.position.set(0, 0.56, -0.4);
  chest.scale.set(0.95, 1.05, 0.75);
  bodyPivot.add(chest);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.036, 8, 22), collarMat);
  collar.position.set(0, 0.72, -0.46);
  collar.rotation.x = Math.PI * 0.42;
  bodyPivot.add(collar);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), bellMat);
  bell.position.set(0, 0.62, -0.68);
  bodyPivot.add(bell);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.92, -0.58);
  bodyPivot.add(headGroup);

  const eyes:THREE.Mesh[]=[],ears:THREE.Mesh[]=[];
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 16), furMat);
  head.scale.set(1.2, 1.055, 1.02);
  head.castShadow = true;
  headGroup.add(head);

  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), creamMat);
    cheek.scale.set(1.05, 0.86, 0.82);
    cheek.position.set(side * 0.072, -0.075, -0.245);
    headGroup.add(cheek);
  }

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.06, 4), pinkMat);
  nose.rotation.x = -Math.PI / 2;
  nose.rotation.z = Math.PI / 4;
  nose.position.set(0, -0.02, -0.3);
  headGroup.add(nose);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.081, 18, 12), eyeMat);
    eye.position.set(side * 0.125, 0.06, -0.245);
    headGroup.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 12), pupilMat);
    pupil.scale.set(0.94, 1.15, 0.62);
    pupil.position.set(side * 0.125, 0.06, -0.298);
    const sparkle=new THREE.Mesh(new THREE.SphereGeometry(.017,8,6),whiskerMat)
    sparkle.position.set(side*.125-.016,.083,-.338);
    headGroup.add(pupil,sparkle);eyes.push(eye,pupil,sparkle);
  }

  const earGeo = new THREE.ConeGeometry(0.12, 0.24, 4);
  const innerEarGeo = new THREE.ConeGeometry(0.065, 0.14, 4);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, furMat);
    ear.position.set(side * 0.19, 0.26, -0.04);
    ear.rotation.z = -side * 0.26;
    ear.rotation.y = side * 0.3;
    ear.castShadow = true;
    headGroup.add(ear);

    const inner = new THREE.Mesh(innerEarGeo, pinkMat);
    inner.position.set(side * 0.185, 0.245, -0.078);
    inner.rotation.z = -side * 0.26;
    inner.rotation.y = side * 0.3;
    headGroup.add(inner);ears.push(ear,inner);
  }

  const whiskerGeo = new THREE.CylinderGeometry(0.006, 0.003, 0.24, 4);
  whiskerGeo.rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const w = new THREE.Mesh(whiskerGeo, whiskerMat);
      w.position.set(side * 0.22, -0.055 + i * 0.032, -0.25);
      w.rotation.z = side * i * 0.18;
      w.rotation.y = -side * 0.2;
      headGroup.add(w);
    }
  }

  const legPivots: THREE.Group[] = [];
  const legPositions: [number, number, number][] = [
    [-0.17, 0.42, -0.34],
    [0.17, 0.42, -0.34],
    [-0.17, 0.42, 0.34],
    [0.17, 0.42, 0.34],
  ];
  const legGeo = new THREE.CylinderGeometry(0.088, 0.072, 0.38, 10);
  const pawGeo = new THREE.SphereGeometry(0.09, 10, 8);
  pawGeo.scale(1, 0.72, 1.25);

  for (const [lx, ly, lz] of legPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(lx, ly, lz);
    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.set(0, -0.19, 0);
    leg.castShadow = true;
    pivot.add(leg);
    const paw = new THREE.Mesh(pawGeo, creamMat);
    paw.position.set(0, -0.38, -0.025);
    pivot.add(paw);
    bodyPivot.add(pivot);
    legPivots.push(pivot);
  }

  const tailBase = new THREE.Group();
  tailBase.position.set(0, 0.68, 0.48);
  bodyPivot.add(tailBase);
  const tailSeg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28, 6, 10), furMat);
  tailSeg1.position.set(0, 0.14, 0.12);
  tailSeg1.rotation.x = 0.68;
  tailBase.add(tailSeg1);

  const tailMid = new THREE.Group();
  tailMid.position.set(0, 0.26, 0.26);
  tailBase.add(tailMid);
  const tailSeg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.26, 6, 10), furMat);
  tailSeg2.position.set(0, 0.14, 0.04);
  tailSeg2.rotation.x = 0.25;
  tailMid.add(tailSeg2);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), creamMat);
  tailTip.position.set(0, 0.3, 0.07);
  tailMid.add(tailTip);

  return {
    root,
    update(time, state, phase) {
      const gaze=Math.max(0,Math.sin(time*1.4-.6))**4
      bell.rotation.z=.23*Math.sin(time*(state==='stalk'?11:3.1))
      bell.position.x=.04*Math.sin(bell.rotation.z)
      const blink=1-.94*Math.max(0,Math.cos(time*1.7-2.2))**112
      for(const eye of eyes)eye.scale.y=blink*(eye.material===pupilMat?1.15:1)
      ears.forEach((ear,i)=>ear.rotation.x=.065*Math.sin(time*2.7+i*.1)+.24*Math.max(0,Math.cos(time*2.17+Math.floor(i/2)))**18)
      headGroup.rotation.y=state==='idle'?-.27+.14*Math.sin(time*1.32):-.155*(1-Math.min(phase,1))
      if (state === 'idle') {
        bodyPivot.position.y = Math.sin(time * 2.2) * 0.015;
        bodyPivot.rotation.x = -0.12;
        bodyPivot.rotation.z = 0;
        headGroup.position.set(0, 0.92, -0.58);
        headGroup.rotation.x = -.09-.23*gaze + Math.sin(time * 1.4) * 0.035;
        headGroup.rotation.z = Math.sin(time * 0.9) * 0.08;
        legPivots[0].rotation.x = 0.06;
        legPivots[1].rotation.x = 0.06;
        legPivots[2].rotation.x = -0.25;
        legPivots[3].rotation.x = -0.25;
        tailBase.rotation.z = Math.sin(time * 2.4) * 0.28;
        tailMid.rotation.z = Math.sin(time * 2.4 - 0.6) * 0.36;
        tailBase.rotation.x = -.2+.18*gaze;
      } else if (state === 'run') {
        // Real lively feline gallop: phase driven by travel distance!
        const stride = phase * 2.45;
        const bounce = Math.abs(Math.sin(stride));
        bodyPivot.position.y = bounce * 0.18;
        bodyPivot.rotation.x = Math.cos(stride) * 0.18;
        bodyPivot.rotation.z = Math.sin(stride * 0.5) * 0.04;
        headGroup.position.set(0, 0.88 + bounce * 0.05, -0.62);
        headGroup.rotation.x = 0.16 - Math.cos(stride) * 0.08;
        headGroup.rotation.z = Math.sin(stride * 0.5) * 0.05;
        // Front pair reaches forward together, rear pair drives opposite!
        const frontSwing = Math.sin(stride) * 0.78;
        const backSwing = -Math.sin(stride - 0.35) * 0.84;
        legPivots[0].rotation.x = frontSwing + 0.08;
        legPivots[1].rotation.x = frontSwing - 0.08;
        legPivots[2].rotation.x = backSwing - 0.08;
        legPivots[3].rotation.x = backSwing + 0.08;
        tailBase.rotation.x = 0.38;
        tailBase.rotation.z = Math.sin(stride * 0.5) * 0.28;
        tailMid.rotation.z = Math.sin(stride * 0.5 - 0.7) * 0.38;
      } else if (state === 'stalk') {
        const walk = phase * Math.PI*2/.7;
        bodyPivot.position.y = Math.abs(Math.sin(walk)) * 0.04;
        bodyPivot.rotation.x = Math.sin(walk) * 0.03;
        headGroup.position.set(0, 0.92, -0.58);
        headGroup.rotation.x = -.24 + Math.sin(walk) * .04;
        headGroup.rotation.z = Math.sin(time * 2.2) * 0.05;
        legPivots[0].rotation.x = Math.sin(walk) * 0.42;
        legPivots[1].rotation.x = -Math.sin(walk) * 0.42;
        legPivots[2].rotation.x = -Math.sin(walk) * 0.42;
        legPivots[3].rotation.x = Math.sin(walk) * 0.42;
        tailBase.rotation.z = Math.sin(time * 4.2) * 0.32;
        tailMid.rotation.z = Math.sin(time * 4.2 - 0.8) * 0.42;
        tailBase.rotation.x = 0.2;
      } else if (state === 'crouch') {
        const t = THREE.MathUtils.clamp(phase, 0, 1);
        bodyPivot.position.y = -0.14 * t;
        bodyPivot.rotation.x = 0.08 * t;
        bodyPivot.rotation.z = Math.sin(time * 22) * 0.065 * t;
        headGroup.position.set(0, 0.82 - 0.1 * t, -0.62);
        headGroup.rotation.x = -.24-.14*t;
        legPivots[0].rotation.x = -0.45 * t;
        legPivots[1].rotation.x = -0.45 * t;
        legPivots[2].rotation.x = 0.38 * t;
        legPivots[3].rotation.x = 0.38 * t;
        tailBase.rotation.z = Math.sin(time * 13) * 0.52;
        tailMid.rotation.z = Math.sin(time * 13 - 0.6) * 0.62;
        tailBase.rotation.x = -.2+.18*gaze;
      } else if (state === 'lunge') {
        const lungeAmt=THREE.MathUtils.smoothstep(phase,0,.36)*(1-THREE.MathUtils.smoothstep(phase,.43,1));
        bodyPivot.position.y = -.08+.11*lungeAmt;
        bodyPivot.rotation.x = 0.12 * lungeAmt;
        headGroup.position.set(0, 0.94 + lungeAmt * 0.05, -0.58 - lungeAmt * 0.1);
        headGroup.rotation.x = -.32-.16*lungeAmt;
        headGroup.rotation.z = -0.06 * lungeAmt;
        legPivots[0].rotation.x = 1.38 * lungeAmt;
        legPivots[1].rotation.x = .36*lungeAmt;
        legPivots[2].rotation.x = 0.55 * lungeAmt;
        legPivots[3].rotation.x = 0.55 * lungeAmt;
        tailBase.rotation.z = Math.sin(time * 11) * 0.45;
        tailMid.rotation.z = Math.sin(time * 11 - 0.6) * 0.5;
        tailBase.rotation.x = 0.35;
      } else {
        bodyPivot.position.y = -0.06;
        bodyPivot.rotation.x = -0.18;
        bodyPivot.rotation.z = 0;
        headGroup.position.set(0, 0.92, -0.58);
        headGroup.rotation.x = -.52 + Math.sin(time * 1.8) * 0.05;
        headGroup.rotation.z = Math.sin(time * 1.1) * 0.12;
        legPivots[0].rotation.x = 0.18;
        legPivots[1].rotation.x = 0.18;
        legPivots[2].rotation.x = -0.75;
        legPivots[3].rotation.x = -0.75;
        tailBase.rotation.z = Math.sin(time * 2.2) * 0.25;
        tailMid.rotation.z = Math.sin(time * 2.2 - 0.7) * 0.35;
        tailBase.rotation.x = -0.35;
      }
      // Solve each weight-bearing paw against the deck after pitch and breathing.
      const pitch=bodyPivot.rotation.x, roll=bodyPivot.rotation.z
      legPivots.forEach((leg,i)=>{
        const [,restY,z]=legPositions[i]
        const angle=leg.rotation.x+pitch
        if(state==='run'||(state==='lunge'&&i===0)){
          leg.position.y=restY
          return
        }
        const lift=state==='stalk'? .065*Math.max(0,Math.cos(phase*Math.PI*2/.7)*(i===0||i===3?1:-1)):0
        const target=.074+lift-bodyPivot.position.y-Math.sin(roll)*leg.position.x+Math.sin(pitch)*z
        leg.position.y=(target+.38*Math.cos(angle)-.025*Math.sin(angle))/Math.cos(pitch)
      })
    },
    dispose() {
      const geos = new Set<THREE.BufferGeometry>();
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) geos.add(obj.geometry);
      });
      geos.forEach((g) => g.dispose());
      furMat.dispose();
      creamMat.dispose();
      pinkMat.dispose();
      collarMat.dispose();
      bellMat.dispose();
      eyeMat.dispose();
      pupilMat.dispose();
      whiskerMat.dispose();
    },
  };
}
