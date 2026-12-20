import * as THREE from 'three';
import type { ProceduralTexturePack } from '../textures';

export interface OctopusShowcaseController {
  root: THREE.Group;
  show: () => void;
  hide: () => void;
  isShowing: () => boolean;
  update: (time: number, dt: number, camera: THREE.PerspectiveCamera) => void;
  dispose: () => void;
}

/**
 * 3D Articulated Octopus ("Gurita Pembawa Papan Kayu")!
 * When a visitor clicks any monument or creature, this stylized octopus swims up
 * holding a carved driftwood showcase board with 8 curling swaying tentacles.
 * On close, it tucks away and jets back into the deep blue!
 */
export function createOctopusShowcase(textures: ProceduralTexturePack): OctopusShowcaseController {
  const root = new THREE.Group();
  root.name = 'OctopusShowcaseRig';
  root.visible = false;

  const boardGroup = new THREE.Group();
  root.add(boardGroup);

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.driftwoodBoard,
    roughness: 0.85,
    metalness: 0.04,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#3b2414', roughness: 0.9 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a027', metalness: 0.72, roughness: 0.3 });
  const octoMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.48, emissive: '#881337', emissiveIntensity: 0.22 });
  const octoSpotMat = new THREE.MeshStandardMaterial({ color: '#fda4af', roughness: 0.6 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.15 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.08 });

  // Carved driftwood board backing sized larger than HTML card so dark wood frame & 4 brass rivets hug cleanly!
  const boardW = 4.35;
  const boardH = 3.22;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, 0.14), woodMat);
  boardGroup.add(slab);

  // Wooden border frames + brass rivets
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.24, 0.18, 0.22), frameMat);
  topBar.position.y = boardH / 2 + 0.06;
  const botBar = topBar.clone();
  botBar.position.y = -boardH / 2 - 0.06;
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, boardH + 0.28, 0.22), frameMat);
  leftBar.position.x = -boardW / 2 - 0.06;
  const rightBar = leftBar.clone();
  rightBar.position.x = boardW / 2 + 0.06;
  boardGroup.add(topBar, botBar, leftBar, rightBar);

  for (const [rx, ry] of [
    [-boardW / 2 - 0.04, boardH / 2 + 0.04],
    [boardW / 2 + 0.04, boardH / 2 + 0.04],
    [-boardW / 2 - 0.04, -boardH / 2 - 0.04],
    [boardW / 2 + 0.04, -boardH / 2 - 0.04],
  ]) {
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), brassMat);
    rivet.position.set(rx, ry, 0.12);
    boardGroup.add(rivet);
  }

  // Stylized Octopus peeking cleanly outside the top-right corner gripping the wooden frame!
  const octo = new THREE.Group();
  octo.position.set(boardW * 0.55, boardH * 0.46, 0.36);
  octo.rotation.z = -0.26;
  octo.scale.setScalar(1.06);
  boardGroup.add(octo);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), octoMat);
  head.scale.set(0.95, 1.12, 0.88);
  head.position.y = 0.25;
  octo.add(head);

  // Cute glowing eyes peering curiously at reader
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), eyeMat);
    eye.position.set(s * 0.22, -0.02, 0.45);
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.045, 0.06), pupilMat);
    pupil.position.set(s * 0.22, -0.02, 0.55);
    octo.add(eye, pupil);
  }

  // 8 animated curling tentacles tucked neatly underneath the head (rounded tip caps, ZERO open cut ends!)
  const tentacles: { pivot: THREE.Group; baseRotZ: number }[] = [];
  const tConfigs: [number, number, number, number][] = [
    [-0.36, -0.14, 0.02, 0.96],
    [-0.48, -0.16, 0.04, 1.32],
    [-0.18, -0.18, 0.05, 0.36],
    [0.14, -0.2, 0.04, -0.16],
    [0.36, -0.18, 0.0, -0.62],
    [0.44, -0.24, -0.06, -1.06],
    [-0.52, -0.1, -0.02, 1.48],
    [0.28, -0.28, -0.02, -0.34],
  ];
  tConfigs.forEach(([tx, ty, tz, rz], idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(tx * 0.65, ty, tz);
    pivot.rotation.z = rz;
    const len = 0.65 + (idx % 3) * 0.22;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.08, -len * 0.45, 0.1),
      new THREE.Vector3(-0.06, -len * 0.85, 0.04),
      new THREE.Vector3(0.1, -len * 1.15, 0.16),
    ]);
    const mat = idx % 2 === 0 ? octoMat : octoSpotMat;
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.085, 7, false), mat);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), mat);
    tip.position.set(0.1, -len * 1.15, 0.16);
    pivot.add(mesh, tip);
    octo.add(pivot);
    tentacles.push({ pivot, baseRotZ: rz });
  });

  // Ink / bubble puff when exiting
  const puffGeo = new THREE.BufferGeometry();
  const puffCount = 16;
  const puffPos = new Float32Array(puffCount * 3);
  puffGeo.setAttribute('position', new THREE.BufferAttribute(puffPos, 3));
  const puffMat = new THREE.PointsMaterial({ color: '#1e1b4b', size: 0.48, transparent: true, opacity: 0, depthWrite: false });
  const puff = new THREE.Points(puffGeo, puffMat);
  boardGroup.add(puff);

  let targetOpen = 0;
  let openBlend = 0;
  let exitPuff = 0;
  const tmpFwd = new THREE.Vector3();

  return {
    root,
    show() {
      targetOpen = 1;
      root.visible = true;
      exitPuff = 0;
    },
    hide() {
      targetOpen = 0;
      exitPuff = 1;
      for (let i = 0; i < puffCount; i++) {
        puffPos[i * 3] = (Math.random() - 0.5) * 3.0;
        puffPos[i * 3 + 1] = (Math.random() - 0.5) * 2.0;
        puffPos[i * 3 + 2] = 0.25;
      }
      (puffGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    },
    isShowing() {
      return targetOpen > 0.5;
    },
    update(time, dt, camera) {
      if (!root.visible && targetOpen === 0) return;
      const safeDt = Math.min(dt, 0.05);
      openBlend = THREE.MathUtils.lerp(openBlend, targetOpen, 1 - Math.exp(-7.8 * safeDt));

      if (targetOpen === 0 && openBlend < 0.025) {
        root.visible = false;
        return;
      }

      // Position smoothly directly ahead of active camera (pulled further on narrow portrait screens so wooden board + octopus BOTH fit!)
      camera.getWorldDirection(tmpFwd);
      const isPortrait = camera.aspect < 0.8;
      const dist = isPortrait ? 10.8 : Math.max(5.5, 5.5 / Math.min(1, camera.aspect * 1.15));
      root.position.copy(camera.position).addScaledVector(tmpFwd, dist);
      root.quaternion.copy(camera.quaternion);
      if (isPortrait) {
        // Tuck octopus cleanly above the upper-LEFT corner on portrait mobile so top-right X & corner buttons stay 100% clear!
        octo.position.set(-boardW * 0.34, boardH * 0.62, 0.32);
        octo.rotation.z = 0.22;
        octo.scale.setScalar(0.84);
      } else {
        octo.position.set(boardW * 0.55, boardH * 0.46, 0.36);
        octo.rotation.z = -0.26;
        octo.scale.setScalar(1.06);
      }

      const ease = openBlend * openBlend * (3 - 2 * openBlend);
      const offY = (1 - ease) * (targetOpen === 1 ? -3.8 : 3.2) + Math.sin(time * 1.8) * 0.02;
      const offX = (1 - ease) * (targetOpen === 1 ? 0.8 : -2.6);
      boardGroup.position.set(offX, offY, -(1 - ease) * 3.2);
      boardGroup.scale.setScalar(0.35 + ease * 0.68);
      boardGroup.rotation.z = (1 - ease) * 0.3 + Math.sin(time * 1.2) * 0.004;

      // Sway tentacles organically gripping the board (bounded around baseRotZ — ZERO drift!)
      for (let i = 0; i < tentacles.length; i++) {
        tentacles[i].pivot.rotation.x = Math.sin(time * 2.8 + i * 0.9) * 0.14;
        tentacles[i].pivot.rotation.z = tentacles[i].baseRotZ + Math.cos(time * 2.1 + i * 0.7) * 0.08;
      }

      if (exitPuff > 0) {
        exitPuff = Math.max(0, exitPuff - safeDt * 1.8);
        puffMat.opacity = exitPuff * 0.55;
      } else {
        puffMat.opacity = 0;
      }
    },
    dispose() {
      const geos = new Set<THREE.BufferGeometry>([puffGeo]);
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) geos.add(o.geometry);
      });
      geos.forEach((g) => g.dispose());
      for (const m of [woodMat, frameMat, brassMat, octoMat, octoSpotMat, eyeMat, pupilMat, puffMat]) {
        m.dispose();
      }
    },
  };
}
