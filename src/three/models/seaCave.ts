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

import { rooms, seabedHeight, isInsideCave, isInsideCaveTunnel } from '../noise';
import { assembly } from './coast';
export function createSeaCave(textures: ProceduralTexturePack, colliders: ColliderRegistry): SeaCaveController {
  const root = new THREE.Group(),
    rock = assembly(),
    rand = mulberry32(47),
    blue = '#59fff2';
  const exitBeaconPos = new THREE.Vector3(109, -18, -92);
  const glow = new THREE.MeshBasicMaterial({ color: blue });
  const plankton = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), glow, 800);
  const dummy = new THREE.Object3D();
  let count = 0;
  function polyp(x: number, y: number, z: number, r: number) {
    dummy.position.set(x, y, z);
    dummy.scale.set(r, r * 0.71, r);
    dummy.updateMatrix();
    plankton.setMatrixAt(count++, dummy.matrix);
  }
  for (const [cx, cz, r] of rooms) {
    for (let i = 0; i < 72; i++) {
      const a = (i * Math.PI) / 36,
        dx = Math.cos(a),
        dz = Math.sin(a),
        x = cx + r * dx,
        z = cz + r * dz;
      if (isInsideCave(x + dx * 2, z + dz * 2) || isInsideCaveTunnel(x, z)) continue;
      const b = 3 + rand() * 2;
      colliders.addCylinder('limestone' + cx + '-' + cz + '-' + i, x, z, -32, 10, b - 0.4);
      rock.add(new THREE.DodecahedronGeometry(1, 1).scale(b, 24 + rand() * 5, b), '#345060', x, -12, z);
      if (i % 2 === 0)
        for (let j = 0; j < 4; j++)
          polyp(x - dx * (b + 0.2 + rand()), -23 + rand() * 5, z - dz * (b + 0.2 + rand()), 0.14 + rand() * 0.42);
    }
    const section=rooms.findIndex(([x,z])=>x===cx&&z===cz)
    const mineral=['#4cbbad','#6ca6df','#df9952','#ad81e5'][section]
    const peaks=[3,5,7,2][section]
    for(let j=0;j<peaks;j++){
      const offset=(j-(peaks-1)/2)*(section===3?8:1.8)
      const height=section===3?14:6+3*Math.cos(j*2+.5)
      const x=cx+offset,z=cz-10-Math.abs(offset)*.4
      const floor=seabedHeight(x,z)-.54
      rock.add(new THREE.CylinderGeometry(.24,1.16,height,6),mineral,x,floor+height/2,z)
      rock.add(new THREE.ConeGeometry(.45,1.61,6),mineral,x,floor+.78+height,z)
      colliders.addCylinder('spire-'+section+'-'+j,x,z,floor,floor+1.5+height,.91)
    }
    rock.add(new THREE.RingGeometry(6, r + 3, 56).rotateX(Math.PI / 2), '#1c344a', cx, 6, cz);
    for (let k = 0; k < 16; k++) {
      const a = k * 0.39;
      rock.orb(cx + Math.sin(a) * (r * 0.55), 5.8, cz + Math.cos(a) * (r * 0.55), r * 0.42, 1 + rand() * 4, r * 0.42, '#354454');
    }
    for (let j = 0; j < 36; j++) polyp(cx + Math.cos(j * 0.15) * 3, -4 - j * 0.45, cz + Math.sin(j * 0.15) * 3, 0.43 - j * 0.008);
  }
  for (let i = 0; i < 19; i++) {
    const a = (i / 18) * Math.PI;
    polyp(107 + Math.cos(a) * 5, -26 + Math.sin(a) * 15, -92 + Math.cos(a) * 8, 0.42);
  }
  plankton.count = count;
  plankton.computeBoundingSphere();
  const waterfall = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 2.5, 23, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: '#87edfc', opacity: 0.3, transparent: true, depthWrite: false })
  );
  waterfall.position.set(186, -5, -116);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(4, 10, 31, 32, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#51e2ef',
      transparent: true,
      opacity: 0.065,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  shaft.position.set(132, -10, -108);
  const jets = new THREE.Points(
    new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 520 }, () => new THREE.Vector3(rand() * 5 - 2.5, rand() * 23 - 11, rand() * 4 - 2))
    ),
    new THREE.PointsMaterial({
      size: 0.23,
      color: '#aaffff',
      transparent: true,
      opacity: 0.6,
      map: textures.softPuffSprite,
      depthWrite: false,
    })
  );
  jets.position.copy(waterfall.position);
  // Pale cave fish with a translucent dorsal ridge and no external eyes.
  const relic = assembly();
  relic.orb(0, 0, 0, 0.13, 0.23, 0.54, '#eab7b0');
  relic.orb(0, 0.17, -0.08, 0.028, 0.13, 0.24, '#f7e7dd');
  relic.orb(0, 0, -0.51, 0.043, 0.19, 0.17, '#eb949b');
  const mold = relic.bake();
  const school = new THREE.InstancedMesh(mold.geometry, mold.material, 43);
  school.material.emissive.set('#75292f');
  root.add(school);
  const stone = rock.bake();
  root.add(stone, waterfall, jets, plankton, shaft);
  return {
    root,
    exitBeaconPos,
    update(t) {
      for (let i = 0; i < school.count; i++) {
        const [x, z] = rooms[i % 4],
          angle = i * 2.37 + t * 0.23,
          rad = 7 + Math.sin(i * 3.65) * 4;
        dummy.position.set(x + Math.cos(angle) * rad, -9 + Math.sin(0.72 * t + i) * 1.45 - (i % 11), z + Math.sin(angle) * rad);
        dummy.rotation.set(Math.sin(t + i) * 0.15, -angle + 0.14 * Math.sin(6 * t + i), 0.1);
        dummy.scale.setScalar(0.83 + Math.sin(i) * 0.25);
        dummy.updateMatrix();
        school.setMatrixAt(i, dummy.matrix);
      }
      school.instanceMatrix.needsUpdate = true;
      school.computeBoundingSphere();
      const a = jets.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) a.setY(i, 11 - ((i * 0.763 + t * 8) % 22));
      a.needsUpdate = true;
      glow.color.setHSL(0.49, 0.9, 0.52 + 0.12 * Math.sin(t * 2));
    },
    dispose() {
      for (const m of [stone, waterfall, jets, plankton, shaft]) {
        m.geometry.dispose();
        m.material.dispose();
      }
      plankton.dispose();
      school.geometry.dispose();
      school.material.dispose();
      school.dispose();
    },
  };
}
