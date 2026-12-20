import * as THREE from 'three';

export interface CylinderCollider {
  id: string;
  kind: 'cylinder';
  x: number;
  z: number;
  yMin: number;
  yMax: number;
  radius: number;
  tag?: string;
}

export interface SphereCollider {
  id: string;
  kind: 'sphere';
  x: number;
  y: number;
  z: number;
  radius: number;
  tag?: string;
}

export interface OBBCollider {
  id: string;
  kind: 'obb';
  x: number;
  y: number;
  z: number;
  halfW: number; // local X
  halfH: number; // local Y
  halfD: number; // local Z
  rotY: number;  // radians
  cos: number;
  sin: number;
  tag?: string;
}

export interface StrandSurface {
  id: string;
  kind: 'boat' | 'shipwreck' | 'pier';
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotY: number;
  getSurfaceY: (time: number) => number;
}

export type SolidCollider = CylinderCollider | SphereCollider | OBBCollider;

export interface CollisionResult {
  collided: boolean;
  hitCount: number;
  normalX: number;
  normalY: number;
  normalZ: number;
  tag: string;
}

/**
 * Spatial solid collider registry so the player fish NEVER clips through
 * pier pilings, lighthouse island boulders, shipwreck hull, marble columns,
 * coral arches, reef rocks, or cave walls.
 */
export class ColliderRegistry {
  public colliders: SolidCollider[] = [];
  public surfaces: StrandSurface[] = [];

  public clear(): void {
    this.colliders.length = 0;
    this.surfaces.length = 0;
  }

  public addCylinder(id: string, x: number, z: number, yMin: number, yMax: number, radius: number, tag = 'obstacle'): void {
    this.colliders.push({ id, kind: 'cylinder', x, z, yMin, yMax, radius, tag });
  }

  public addSphere(id: string, x: number, y: number, z: number, radius: number, tag = 'rock'): void {
    this.colliders.push({ id, kind: 'sphere', x, y, z, radius, tag });
  }

  public addOBB(
    id: string,
    x: number,
    y: number,
    z: number,
    halfW: number,
    halfH: number,
    halfD: number,
    rotY = 0,
    tag = 'structure'
  ): void {
    this.colliders.push({
      id,
      kind: 'obb',
      x,
      y,
      z,
      halfW,
      halfH,
      halfD,
      rotY,
      // Store cos(rotY), sin(rotY) matching Three.js right-handed rotation.y:
      // local -> world: (lx*cos + lz*sin, -lx*sin + lz*cos)
      // world -> local: (wx*cos - wz*sin,  wx*sin + wz*cos)
      cos: Math.cos(rotY),
      sin: Math.sin(rotY),
      tag,
    });
  }

  public addSurface(surface: StrandSurface): void {
    this.surfaces.push(surface);
  }

  /**
   * Resolves sphere (player fish) vs all solid colliders iteratively (2 passes)
   * so corners and stacked objects slide smoothly with zero tunneling.
   */
  public resolve(pos: THREE.Vector3, vel: THREE.Vector3, radius: number, skipColliderId?: string): CollisionResult {
    let collided = false;
    let hitCount = 0;
    let outNx = 0;
    let outNy = 0;
    let outNz = 0;
    let lastTag = '';

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.colliders.length; i++) {
        const c = this.colliders[i];
        if (skipColliderId && c.id === skipColliderId) continue;
        if (c.kind === 'cylinder') {
          if (pos.y + radius < c.yMin || pos.y - radius > c.yMax) continue;
          const dx = pos.x - c.x;
          const dz = pos.z - c.z;
          const minDist = c.radius + radius;
          const dSq = dx * dx + dz * dz;
          if (dSq >= minDist * minDist) continue;
          const d = Math.sqrt(dSq);
          let nx = 1;
          let nz = 0;
          if (d > 0.0001) {
            nx = dx / d;
            nz = dz / d;
          }
          const push = minDist - d;
          pos.x += nx * push;
          pos.z += nz * push;
          const vn = vel.x * nx + vel.z * nz;
          if (vn < 0) {
            vel.x -= 1.28 * vn * nx;
            vel.z -= 1.28 * vn * nz;
          }
          collided = true;
          hitCount++;
          outNx = nx;
          outNy = 0;
          outNz = nz;
          lastTag = c.tag || 'cylinder';
        } else if (c.kind === 'sphere') {
          const dx = pos.x - c.x;
          const dy = pos.y - c.y;
          const dz = pos.z - c.z;
          const minDist = c.radius + radius;
          const dSq = dx * dx + dy * dy + dz * dz;
          if (dSq >= minDist * minDist) continue;
          const d = Math.sqrt(dSq) || 0.0001;
          const nx = dx / d;
          const ny = dy / d;
          const nz = dz / d;
          const push = minDist - d;
          pos.x += nx * push;
          pos.y += ny * push;
          pos.z += nz * push;
          const vn = vel.x * nx + vel.y * ny + vel.z * nz;
          if (vn < 0) {
            vel.x -= 1.25 * vn * nx;
            vel.y -= 1.25 * vn * ny;
            vel.z -= 1.25 * vn * nz;
          }
          collided = true;
          hitCount++;
          outNx = nx;
          outNy = ny;
          outNz = nz;
          lastTag = c.tag || 'sphere';
        } else {
          // OBB (Oriented Bounding Box around Y axis)
          const rx = pos.x - c.x;
          const ry = pos.y - c.y;
          const rz = pos.z - c.z;
          // Quick bounding reject
          const maxR = Math.max(c.halfW, c.halfH, c.halfD) + radius + 1.2;
          if (Math.abs(rx) > maxR || Math.abs(ry) > maxR || Math.abs(rz) > maxR) continue;
          const lx = rx * c.cos - rz * c.sin;
          const lz = rx * c.sin + rz * c.cos;
          const cx = Math.max(-c.halfW, Math.min(c.halfW, lx));
          const cy = Math.max(-c.halfH, Math.min(c.halfH, ry));
          const cz = Math.max(-c.halfD, Math.min(c.halfD, lz));
          const dx = lx - cx;
          const dy = ry - cy;
          const dz = lz - cz;
          const dSq = dx * dx + dy * dy + dz * dz;
          if (dSq >= radius * radius) continue;

          let nLx = 0;
          let nLy = 0;
          let nLz = 0;
          let push = 0;
          if (dSq > 0.00001) {
            const d = Math.sqrt(dSq);
            nLx = dx / d;
            nLy = dy / d;
            nLz = dz / d;
            push = radius - d;
          } else {
            // Center strictly inside OBB -> eject via nearest face
            const px = c.halfW - Math.abs(lx);
            const py = c.halfH - Math.abs(ry);
            const pz = c.halfD - Math.abs(lz);
            if (py <= px && py <= pz) {
              nLy = ry >= 0 ? 1 : -1;
              push = py + radius;
            } else if (px <= pz) {
              nLx = lx >= 0 ? 1 : -1;
              push = px + radius;
            } else {
              nLz = lz >= 0 ? 1 : -1;
              push = pz + radius;
            }
          }
          // Rotate local normal back to world space (+rotY, matching Three.js rotation.y)
          const nx = nLx * c.cos + nLz * c.sin;
          const ny = nLy;
          const nz = -nLx * c.sin + nLz * c.cos;

          pos.x += nx * push;
          pos.y += ny * push;
          pos.z += nz * push;
          const vn = vel.x * nx + vel.y * ny + vel.z * nz;
          if (vn < 0) {
            vel.x -= 1.22 * vn * nx;
            vel.y -= 1.22 * vn * ny;
            vel.z -= 1.22 * vn * nz;
          }
          collided = true;
          hitCount++;
          outNx = nx;
          outNy = ny;
          outNz = nz;
          lastTag = c.tag || 'obb';
        }
      }
    }

    return { collided, hitCount, normalX: outNx, normalY: outNy, normalZ: outNz, tag: lastTag };
  }

  /**
   * Checks whether the fish is landing/stranding on top of a floating boat deck,
   * wooden pier deck, or sunken ship deck.
   */
  public findStrandSurface(
    x: number,
    y: number,
    z: number,
    time: number,
    fishScale: number,
    velY = 0
  ): { id: string; kind: StrandSurface['kind']; topY: number } | null {
    if (velY > 0.35) return null;
    for (let i = 0; i < this.surfaces.length; i++) {
      const s = this.surfaces[i];
      const rx = x - s.x;
      const rz = z - s.z;
      const c = Math.cos(s.rotY);
      const sn = Math.sin(s.rotY);
      const lx = rx * c - rz * sn;
      const lz = rx * sn + rz * c;
      if (Math.abs(lx) <= s.halfW && Math.abs(lz) <= s.halfD) {
        const topY = s.getSurfaceY(time);
        const maxLandingY = topY + 0.42 * fishScale + 0.82;
        if (y >= topY - 0.55 && y <= maxLandingY) {
          return { id: s.id, kind: s.kind, topY };
        }
      }
    }
    return null;
  }

  /**
   * Quick check if a point is blocked (for smooth autopilot obstacle avoidance).
   */
  public isPointBlocked(x: number, y: number, z: number, pad = 1.6): boolean {
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (c.kind === 'cylinder') {
        if (y < c.yMin - pad || y > c.yMax + pad) continue;
        if (Math.hypot(x - c.x, z - c.z) < c.radius + pad) return true;
      } else if (c.kind === 'sphere') {
        if (Math.hypot(x - c.x, y - c.y, z - c.z) < c.radius + pad) return true;
      } else {
        const rx = x - c.x;
        const ry = y - c.y;
        const rz = z - c.z;
        const lx = rx * c.cos - rz * c.sin;
        const lz = rx * c.sin + rz * c.cos;
        if (Math.abs(lx) < c.halfW + pad && Math.abs(ry) < c.halfH + pad && Math.abs(lz) < c.halfD + pad) {
          return true;
        }
      }
    }
    return false;
  }
}
