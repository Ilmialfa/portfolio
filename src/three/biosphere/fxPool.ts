import * as THREE from 'three';

type FxChannel = 'ink' | 'sand' | 'spark' | 'spout';

interface PoolSlot {
  points: THREE.Points;
  pos: Float32Array;
  vel: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  alphaAttr: THREE.BufferAttribute;
  sizeAttr: THREE.BufferAttribute;
  mat: THREE.ShaderMaterial;
  cursor: number;
  count: number;
  baseSize: number;
  baseOpacity: number;
}

/**
 * Lightweight GPU-friendly marine biological FX pool with per-particle smooth fade-out & expansion:
 * - Ink clouds (squid / octopus / cuttlefish defense — soft billowing dark ink, NOT soap bubbles!)
 * - Sand puffs (stingrays / flounders / crabs / parrotfish!)
 * - Bioluminescent & electric sparks (comb jellies / electric ray / mantis shrimp / lanternfish!)
 * - Blowhole surface mist spouts (whales / dolphins / manta breaches!)
 */
export class MarineFxPool {
  public readonly root = new THREE.Group();
  private channels: Record<FxChannel, PoolSlot>;

  constructor(softPuffSprite: THREE.Texture, glowSprite: THREE.Texture) {
    this.root.name = 'MarineBioFxPool';
    this.channels = {
      ink: this.makePool(96, '#14122e', 2.4, 0.78, softPuffSprite, false),
      sand: this.makePool(96, '#cbb895', 1.8, 0.56, softPuffSprite, false),
      spark: this.makePool(120, '#38bdf8', 1.25, 0.92, glowSprite, true),
      spout: this.makePool(84, '#e0f2fe', 2.1, 0.62, softPuffSprite, false),
    };
  }

  private makePool(
    count: number,
    color: string,
    size: number,
    opacity: number,
    map: THREE.Texture,
    additive: boolean
  ): PoolSlot {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const life = new Float32Array(count);
    const maxLife = new Float32Array(count);
    const alphas = new Float32Array(count);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] = -999;
      maxLife[i] = 1;
      sizes[i] = size;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const alphaAttr = new THREE.BufferAttribute(alphas, 1);
    const sizeAttr = new THREE.BufferAttribute(sizes, 1);
    geo.setAttribute('aAlpha', alphaAttr);
    geo.setAttribute('aSize', sizeAttr);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uMap: { value: map },
        uColor: { value: new THREE.Color(color) },
        uBaseOpacity: { value: opacity },
      },
      vertexShader: /* glsl */ `
        attribute float aAlpha;
        attribute float aSize;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * (280.0 / max(-mv.z, 1.0)), 1.0, 128.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uColor;
        uniform float uBaseOpacity;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.005) discard;
          vec4 tex = texture2D(uMap, gl_PointCoord);
          float a = tex.a * vAlpha * uBaseOpacity;
          if (a <= 0.005) discard;
          gl_FragColor = vec4(uColor * tex.rgb, a);
        }
      `,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    this.root.add(points);
    return { points, pos, vel, life, maxLife, alphaAttr, sizeAttr, mat, cursor: 0, count, baseSize: size, baseOpacity: opacity };
  }

  public emit(channel: FxChannel, origin: THREE.Vector3, count: number, spread = 2.6, upBias = 0.6): void {
    const slot = this.channels[channel];
    for (let k = 0; k < count; k++) {
      const i = (slot.cursor + k) % slot.count;
      slot.pos[i * 3] = origin.x + (Math.random() - 0.5) * 0.6;
      slot.pos[i * 3 + 1] = origin.y + (Math.random() - 0.5) * 0.4;
      slot.pos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.6;
      slot.vel[i * 3] = (Math.random() - 0.5) * spread;
      slot.vel[i * 3 + 1] = upBias + (Math.random() - 0.35) * spread * 0.6;
      slot.vel[i * 3 + 2] = (Math.random() - 0.5) * spread;
      const ttl = channel === 'ink' ? 1.9 + Math.random() * 1.1 : channel === 'spout' ? 0.9 + Math.random() * 0.6 : 0.75 + Math.random() * 0.6;
      slot.life[i] = ttl;
      slot.maxLife[i] = ttl;
      (slot.alphaAttr.array as Float32Array)[i] = 1.0;
      (slot.sizeAttr.array as Float32Array)[i] = slot.baseSize * (0.65 + Math.random() * 0.35);
    }
    slot.cursor = (slot.cursor + count) % slot.count;
    (slot.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    slot.alphaAttr.needsUpdate = true;
    slot.sizeAttr.needsUpdate = true;
  }

  public update(dt: number): void {
    const safeDt = Math.min(dt, 0.05);
    (Object.keys(this.channels) as FxChannel[]).forEach((key) => {
      const slot = this.channels[key];
      const alphas = slot.alphaAttr.array as Float32Array;
      const sizes = slot.sizeAttr.array as Float32Array;
      let dirty = false;
      for (let i = 0; i < slot.count; i++) {
        if (slot.life[i] <= 0) continue;
        dirty = true;
        slot.life[i] -= safeDt;
        if (slot.life[i] <= 0) {
          slot.pos[i * 3 + 1] = -999;
          alphas[i] = 0;
          continue;
        }
        const frac = slot.life[i] / Math.max(0.01, slot.maxLife[i]);
        const age = 1 - frac;
        alphas[i] = Math.sin(Math.min(1, age * 5.0) * Math.PI * 0.5) * Math.pow(frac, 1.35);
        sizes[i] = slot.baseSize * (key === 'ink' || key === 'sand' ? 0.75 + age * 1.65 : key === 'spout' ? 0.8 + age * 1.25 : 0.9 + age * 0.45);

        slot.pos[i * 3] += slot.vel[i * 3] * safeDt;
        slot.pos[i * 3 + 1] += slot.vel[i * 3 + 1] * safeDt;
        slot.pos[i * 3 + 2] += slot.vel[i * 3 + 2] * safeDt;
        const drag = Math.pow(key === 'ink' ? 0.25 : 0.35, safeDt);
        slot.vel[i * 3] *= drag;
        slot.vel[i * 3 + 2] *= drag;
        if (key === 'spout') {
          slot.vel[i * 3 + 1] -= 5.4 * safeDt;
        } else if (key === 'sand') {
          slot.vel[i * 3 + 1] -= 1.2 * safeDt;
        }
      }
      if (dirty) {
        (slot.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        slot.alphaAttr.needsUpdate = true;
        slot.sizeAttr.needsUpdate = true;
      }
    });
  }

  public dispose(): void {
    (Object.values(this.channels) as PoolSlot[]).forEach((s) => {
      s.points.geometry.dispose();
      s.mat.dispose();
    });
  }
}
