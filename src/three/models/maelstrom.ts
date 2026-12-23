import * as THREE from 'three';
import { VORTEX_CAPTURE_RADIUS, VORTEX_START_RADIUS } from '../noise';
import { createVortexWallMaterial } from '../shaders';
import type { ProceduralTexturePack } from '../textures';

export interface MaelstromController {
  root: THREE.Group;
  updateAtmosphere: (fogColor: THREE.Color, fogNear: number, fogFar: number, underwater: boolean) => void;
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Outer Storm Maelstrom ("Badai Pusaran Air") framing the ocean boundary!
 * Swirling foam ribbons + storm mist curtains visually warn players and pull
 * them smoothly into the hidden Sea Cave when entering the edge current.
 */
export function createMaelstrom(textures: ProceduralTexturePack): MaelstromController {
  const root = new THREE.Group();
  root.name = 'OuterMaelstromStorm';

  const wallMat = createVortexWallMaterial();
  const outerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(VORTEX_CAPTURE_RADIUS + 18, VORTEX_START_RADIUS + 10, 56, 64, 4, true),
    wallMat
  );
  outerWall.position.y = 8;
  outerWall.renderOrder = 2;
  root.add(outerWall);

  // Inner foaming underwater current funnel (cleanly outside Sea Cave!)
  const underWall = new THREE.Mesh(
    new THREE.CylinderGeometry(VORTEX_CAPTURE_RADIUS + 2, VORTEX_CAPTURE_RADIUS + 16, 52, 64, 4, true),
    wallMat
  );
  underWall.position.y = -22;
  underWall.renderOrder = 2;
  root.add(underWall);

  const chips=new THREE.InstancedMesh(new THREE.BoxGeometry(.28,.15,2.25),new THREE.MeshStandardMaterial({color:'#985a35'}),900)
  const piece=new THREE.Object3D()
  for(let i=0;i<chips.count;i++){
    const angle=i*2.39996,r=VORTEX_START_RADIUS+Math.sin(i)*12+3
    piece.position.set(Math.sin(angle)*r,Math.sin(i*.318)*5-2,Math.cos(angle)*r)
    piece.rotation.set(i*.3,angle+1.55,i*.6);piece.updateMatrix();chips.setMatrixAt(i,piece.matrix)
  }
  chips.computeBoundingSphere();root.add(chips)
  // Swirling storm spray mist particles ringing the horizon
  const count = 1600;
  const pos = new Float32Array(count * 3);
  const angles = new Float32Array(count);
  const radii = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.25;
    const r = VORTEX_START_RADIUS + 8 + Math.random() * 28;
    angles[i] = a;
    radii[i] = r;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = -6 + Math.random() * 24;
    pos[i * 3 + 2] = Math.sin(a) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pMat = new THREE.PointsMaterial({
    map: textures.softPuffSprite,
    color: '#cbd5e1',
    size: 4.5,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const mist = new THREE.Points(geo, pMat);
  mist.frustumCulled = false;
  root.add(mist);

  return {
    root,
    updateAtmosphere(fogColor: THREE.Color, fogNear: number, fogFar: number, underwater: boolean) {
      wallMat.uniforms.uFogColor.value.copy(fogColor);
      wallMat.uniforms.uFogNear.value = fogNear;
      wallMat.uniforms.uFogFar.value = fogFar;
      wallMat.uniforms.uUnderwater.value = underwater ? 1.0 : 0.0;
    },
    update(time: number, dt: number) {
      wallMat.uniforms.uTime.value = time;
      chips.rotation.y-=dt*.021
      chips.position.y=Math.sin(time*2)*1.2
      outerWall.rotation.y += dt * 0.014;
      underWall.rotation.y += dt * 0.018;
      mist.rotation.y -= dt * 0.03;
    },
    dispose() {
      chips.dispose();chips.geometry.dispose();chips.material.dispose();outerWall.geometry.dispose();
      underWall.geometry.dispose();
      wallMat.dispose();
      geo.dispose();
      pMat.dispose();
    },
  };
}
