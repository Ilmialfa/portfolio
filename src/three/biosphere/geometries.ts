import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MarineArchetype } from '../../lib/types';

function prep(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

function finalize(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/**
 * 14 genuinely sculpted multi-part 3D marine body plans!
 * Convention: +Z is head/nose forward, -Z is tail backward (matches Three.js Object3D.lookAt!).
 */
export function buildArchetypeGeometry(arch: MarineArchetype): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  switch (arch) {
    case 'fusiform_fish': {
      // Streamlined pelagic torpedo body + dorsal + anal + forked tail + pectoral wings
      const body = new THREE.SphereGeometry(0.42, 14, 10);
      const bp = body.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < bp.count; i++) {
        const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
        const t = z / 0.42; // -1 tail -> +1 nose
        const taper = t < 0 ? 1 - Math.pow(-t, 1.4) * 0.68 : 1 - Math.pow(t, 1.8) * 0.56;
        bp.setXYZ(i, x * 0.58 * taper, y * 0.85 * taper, z * 2.15);
      }
      parts.push(prep(body)); body.dispose();

      const tail = new THREE.Shape();
      tail.moveTo(0, 0.1); tail.lineTo(-0.55, 0.48); tail.lineTo(-0.28, 0); tail.lineTo(-0.55, -0.48); tail.lineTo(0, -0.1);
      // Exact mapping: rotateY(-PI/2) sends +X -> +Z, -X -> -Z!
      const tFin = new THREE.ExtrudeGeometry(tail, { depth: 0.036, bevelEnabled: false });
      tFin.translate(0, 0, -0.018);
      tFin.rotateY(-Math.PI / 2);
      tFin.translate(0, 0, -0.82);
      parts.push(prep(tFin)); tFin.dispose();

      const dorsal = new THREE.ConeGeometry(0.18, 0.52, 4);
      dorsal.scale(0.24, 1, 1.35);
      dorsal.rotateX(-0.35);
      dorsal.translate(0, 0.42, 0.08);
      parts.push(prep(dorsal)); dorsal.dispose();

      for (const s of [-1, 1]) {
        const pec = new THREE.SphereGeometry(1,10,6).scale(.23,.02,.11);
        pec.rotateY(s * 0.42);
        pec.rotateZ(s * -0.18);
        pec.translate(s * 0.28, -0.08, 0.28);
        parts.push(prep(pec)); pec.dispose();
      }
      return finalize(parts);
    }

    case 'reef_disc_fish': {
      // Tall laterally-compressed coral disc body + sweeping banner dorsal + snout + tail
      const body = new THREE.SphereGeometry(0.56, 14, 12);
      body.scale(0.32, 1.18, 1.16);
      parts.push(prep(body)); body.dispose();

      const snout = new THREE.ConeGeometry(0.13, 0.34, 7);
      snout.rotateX(Math.PI / 2);
      snout.translate(0, -0.04, 0.72);
      parts.push(prep(snout)); snout.dispose();

      const banner = new THREE.Shape();
      banner.moveTo(0.18, 0.35); banner.quadraticCurveTo(-0.22, 1.05, -0.82, 0.78); banner.lineTo(-0.48, 0.14); banner.closePath();
      const dGeo = new THREE.ExtrudeGeometry(banner, { depth: 0.03, bevelEnabled: false });
      dGeo.translate(0, 0, -0.015); dGeo.rotateY(-Math.PI / 2);
      parts.push(prep(dGeo)); dGeo.dispose();

      const anal = new THREE.ConeGeometry(0.24, 0.54, 4);
      anal.scale(0.18, 1, 1.3);
      anal.rotateX(-2.6);
      anal.translate(0, -0.58, -0.16);
      parts.push(prep(anal)); anal.dispose();

      const tail = new THREE.ConeGeometry(0.32, 0.52, 4);
      tail.scale(0.16, 1, 1);
      tail.rotateX(Math.PI / 2);
      tail.translate(0, 0, -0.82);
      parts.push(prep(tail)); tail.dispose();
      return finalize(parts);
    }

    case 'elongated_eel': {
      // Sculpted organic serpentine body with subtle natural S-curve & smooth tapered tail (never a rigid ruler rod!)
      const tube = new THREE.CylinderGeometry(0.16, 0.065, 2.35, 10, 14);
      tube.rotateX(Math.PI / 2); // +Y -> +Z (head thicker at +Z!)
      const tp = tube.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < tp.count; i++) {
        const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i);
        const t = (z + 1.175) / 2.35; // 0 tail -> 1 head
        const curveX = Math.sin(t * Math.PI * 1.6) * 0.14;
        const bulge = 0.72 + Math.sin(t * Math.PI) * 0.42;
        tp.setXYZ(i, x * 0.85 * bulge + curveX, y * 1.05 * bulge, z);
      }
      parts.push(prep(tube)); tube.dispose();

      const head = new THREE.SphereGeometry(0.18, 10, 8);
      head.scale(0.84, 0.96, 1.28);
      head.translate(Math.sin(Math.PI * 1.6) * 0.14, 0.02, 1.24);
      parts.push(prep(head)); head.dispose();

      // Tapered undulating dorsal ribbon following the exact same S-curve as the body (zero flat plank sticking out!)
      const crest = new THREE.BoxGeometry(0.032, 0.22, 1.95, 1, 1, 12);
      const cp = crest.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < cp.count; i++) {
        const cx = cp.getX(i), cy = cp.getY(i), cz = cp.getZ(i);
        const t = (cz + 1.175) / 2.35;
        const curveX = Math.sin(t * Math.PI * 1.6) * 0.14;
        const taperH = 0.25 + Math.sin(Math.max(0, Math.min(1, (cz + 0.975) / 1.95)) * Math.PI) * 0.85;
        cp.setXYZ(i, cx + curveX, cy * taperH, cz);
      }
      crest.translate(0, 0.13, -0.08);
      parts.push(prep(crest)); crest.dispose();
      return finalize(parts);
    }

    case 'flatfish_ray': {
      // Smooth sculpted diamond/manta body tapering cleanly from fleshy spine to thin wingtips (ZERO boxy rim wall!)
      const disc = new THREE.SphereGeometry(1.0, 20, 12);
      const dp = disc.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dp.count; i++) {
        const ux = dp.getX(i), uy = dp.getY(i), uz = dp.getZ(i);
        const span = Math.abs(ux);
        // Sculpt winged manta/stingray silhouette tapering along Z and feathering Y sharply toward wingtips!
        const wingSweepZ = -Math.pow(span, 1.45) * 0.34;
        const wingTipTaper = 1.0 - Math.pow(span, 1.6) * 0.82;
        const chordZ = 0.78 * (1.0 - Math.pow(span, 1.55) * 0.56);
        const thickY = 0.20 * wingTipTaper * (0.45 + Math.max(0, 1.0 - Math.abs(uz) * 0.85) * 0.72);
        dp.setXYZ(i, ux * 1.58, uy * Math.max(0.018, thickY), uz * chordZ + wingSweepZ);
      }
      parts.push(prep(disc)); disc.dispose();

      // Solid tapered tail thick enough never to alias into broken dashed Morse-code pixels from afar!
      const tail = new THREE.CylinderGeometry(0.034, 0.095, 1.15, 7);
      tail.rotateX(Math.PI / 2);
      tail.translate(0, 0, -1.16);
      parts.push(prep(tail)); tail.dispose();

      for (const s of [-1, 1]) {
        const lobe = new THREE.BoxGeometry(0.09, 0.12, 0.30);
        lobe.translate(s * 0.26, -0.02, 0.78);
        parts.push(prep(lobe)); lobe.dispose();
      }
      return finalize(parts);
    }

    case 'shark_torpedo': {
      // Sleek shark body + tall falcate dorsal + heterocercal tail + wide pectoral hydrofoils
      const body = new THREE.SphereGeometry(0.48, 16, 12);
      const bp = body.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < bp.count; i++) {
        const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
        const t = z / 0.48;
        const taper = t < 0 ? 1 - Math.pow(-t, 1.3) * 0.7 : 1 - Math.pow(t, 1.8) * 0.58;
        bp.setXYZ(i, x * 0.72 * taper, y * 0.74 * taper, z * 2.55);
      }
      parts.push(prep(body)); body.dispose();

      const snout = new THREE.ConeGeometry(0.28, 0.65, 8);
      snout.rotateX(Math.PI / 2);
      snout.scale(1.0, 0.55, 1.0);
      snout.translate(0, 0.0, 1.15);
      parts.push(prep(snout)); snout.dispose();

      const dorsal = new THREE.Shape();
      dorsal.moveTo(0.28, 0); dorsal.lineTo(-0.18, 0.72); dorsal.quadraticCurveTo(-0.08, 0.28, -0.3, 0);
      const dGeo = new THREE.ExtrudeGeometry(dorsal, { depth: 0.05, bevelEnabled: false });
      dGeo.translate(0, 0, -0.025); dGeo.rotateY(-Math.PI / 2); dGeo.translate(0, 0.24, 0.05);
      parts.push(prep(dGeo)); dGeo.dispose();

      const tail = new THREE.Shape();
      tail.moveTo(0, 0.12); tail.lineTo(-0.68, 0.68); tail.lineTo(-0.28, 0); tail.lineTo(-0.52, -0.45); tail.lineTo(0, -0.12);
      const tGeo = new THREE.ExtrudeGeometry(tail, { depth: 0.045, bevelEnabled: false });
      tGeo.translate(0, 0, -0.022); tGeo.rotateY(-Math.PI / 2); tGeo.translate(0, 0.02, -1.1);
      parts.push(prep(tGeo)); tGeo.dispose();

      for (const s of [-1, 1]) {
        const pec = new THREE.BoxGeometry(0.76, 0.05, 0.34);
        pec.rotateY(s * 0.45); pec.rotateZ(s * -0.14);
        pec.translate(s * 0.48, -0.14, 0.24);
        parts.push(prep(pec)); pec.dispose();
      }
      return finalize(parts);
    }

    case 'cephalopod': {
      // Bulbous mantle forward (+Z) + 8 trailing tentacles (-Z) for jet propulsion wave!
      const mantle = new THREE.SphereGeometry(0.42, 14, 10);
      mantle.scale(0.84, 0.88, 1.42);
      mantle.translate(0, 0, 0.46);
      parts.push(prep(mantle)); mantle.dispose();

      const collar = new THREE.SphereGeometry(0.32, 10, 8);
      collar.scale(0.92, 0.78, 0.7);
      collar.translate(0, 0, -0.08);
      parts.push(prep(collar)); collar.dispose();

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const tent = new THREE.CylinderGeometry(0.065, 0.018, 1.38, 5, 5);
        tent.rotateX(Math.PI / 2);
        tent.translate(Math.cos(a) * 0.19, Math.sin(a) * 0.18, -0.78);
        parts.push(prep(tent)); tent.dispose();
      }
      return finalize(parts);
    }

    case 'jellyfish_medusa': {
      // Upright domed umbrella bell + scalloped rim + 8 trailing tentacles downward (-Y)!
      const bell = new THREE.SphereGeometry(0.68, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
      bell.translate(0, 0.35, 0);
      parts.push(prep(bell)); bell.dispose();

      const rim = new THREE.TorusGeometry(0.64, 0.08, 6, 16);
      rim.rotateX(Math.PI / 2);
      rim.translate(0, 0.18, 0);
      parts.push(prep(rim)); rim.dispose();

      const inner = new THREE.SphereGeometry(0.3, 10, 8);
      inner.scale(1, 0.68, 1);
      inner.translate(0, 0.36, 0);
      parts.push(prep(inner)); inner.dispose();

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const len = 1.65 + (i % 3) * 0.42;
        const tent = new THREE.CylinderGeometry(0.036, 0.012, len, 4, 6);
        tent.translate(Math.cos(a) * 0.32, 0.16 - len * 0.5, Math.sin(a) * 0.32);
        parts.push(prep(tent)); tent.dispose();
      }
      return finalize(parts);
    }

    case 'crustacean': {
      // Segmented carapace + fanned tail + 2 claws forward (+Z) + 6 walking legs!
      const body = new THREE.SphereGeometry(0.42, 12, 8);
      body.scale(0.95, 0.52, 1.32);
      parts.push(prep(body)); body.dispose();

      const tail = new THREE.BoxGeometry(0.42, 0.12, 0.46);
      tail.translate(0, -0.02, -0.62);
      parts.push(prep(tail)); tail.dispose();

      for (const s of [-1, 1]) {
        const claw = new THREE.BoxGeometry(0.18, 0.14, 0.46);
        claw.rotateY(s * -0.35);
        claw.translate(s * 0.36, -0.04, 0.62);
        parts.push(prep(claw)); claw.dispose();

        for (let l = 0; l < 3; l++) {
          const leg = new THREE.BoxGeometry(0.48, 0.06, 0.07);
          leg.rotateZ(s * -0.36);
          leg.translate(s * 0.52, -0.14, 0.22 - l * 0.26);
          parts.push(prep(leg)); leg.dispose();
        }
      }
      return finalize(parts);
    }

    case 'chelonian_turtle': {
      // Domed armored carapace + head + 4 sculpted paddle flippers!
      const shell = new THREE.DodecahedronGeometry(0.68, 1);
      shell.scale(0.92, 0.46, 1.18);
      parts.push(prep(shell)); shell.dispose();

      const rim = new THREE.TorusGeometry(0.62, 0.08, 6, 14);
      rim.rotateX(Math.PI / 2);
      rim.scale(0.96, 1.24, 1);
      rim.translate(0, -0.06, 0);
      parts.push(prep(rim)); rim.dispose();

      const head = new THREE.SphereGeometry(0.22, 10, 8);
      head.translate(0, -0.02, 0.88);
      parts.push(prep(head)); head.dispose();

      for (const s of [-1, 1]) {
        const front = new THREE.BoxGeometry(0.86, 0.07, 0.28);
        front.rotateY(s * 0.26);
        front.translate(s * 0.72, -0.08, 0.34);
        parts.push(prep(front)); front.dispose();

        const back = new THREE.BoxGeometry(0.42, 0.06, 0.2);
        back.rotateY(s * -0.35);
        back.translate(s * 0.38, -0.08, -0.68);
        parts.push(prep(back)); back.dispose();
      }
      return finalize(parts);
    }

    case 'cetacean_mammal': {
      // Streamlined whale/dolphin hull + horizontal notched fluke + dorsal + pectoral fins!
      const body = new THREE.SphereGeometry(0.55, 16, 12);
      const bp = body.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < bp.count; i++) {
        const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
        const t = z / 0.55;
        const w = t < 0 ? 1 - Math.pow(-t, 1.25) * 0.76 : 1 - Math.pow(t, 2.2) * 0.38;
        const h = t < 0 ? 1 - Math.pow(-t, 1.2) * 0.62 : 1 - Math.pow(t, 1.6) * 0.44;
        bp.setXYZ(i, x * 0.82 * w, y * 0.8 * h, z * 2.55);
      }
      parts.push(prep(body)); body.dispose();

      const fluke = new THREE.Shape();
      fluke.moveTo(0, 0.16);
      fluke.quadraticCurveTo(0.45, 0.06, 0.96, -0.38);
      fluke.lineTo(0.08, -0.14);
      fluke.lineTo(0, -0.06);
      fluke.lineTo(-0.08, -0.14);
      fluke.lineTo(-0.96, -0.38);
      fluke.quadraticCurveTo(-0.45, 0.06, 0, 0.16);
      const fGeo = new THREE.ExtrudeGeometry(fluke, { depth: 0.05, bevelEnabled: false });
      fGeo.rotateX(Math.PI / 2);
      fGeo.translate(0, 0, -1.32);
      parts.push(prep(fGeo)); fGeo.dispose();

      const dorsal = new THREE.ConeGeometry(0.18, 0.48, 4);
      dorsal.scale(0.24, 1, 1.1);
      dorsal.rotateX(-0.45);
      dorsal.translate(0, 0.48, -0.18);
      parts.push(prep(dorsal)); dorsal.dispose();

      for (const s of [-1, 1]) {
        const pec = new THREE.BoxGeometry(0.76, 0.06, 0.3);
        pec.rotateY(s * 0.45); pec.rotateZ(s * -0.16);
        pec.translate(s * 0.56, -0.16, 0.42);
        parts.push(prep(pec)); pec.dispose();
      }
      return finalize(parts);
    }

    case 'seahorse_pipe': {
      // Upright curved armored trunk + curled prehensile tail + horse-like snout!
      const torso = new THREE.SphereGeometry(0.24, 10, 8);
      torso.scale(0.68, 1.45, 0.85);
      torso.translate(0, 0.08, 0);
      parts.push(prep(torso)); torso.dispose();

      const head = new THREE.SphereGeometry(0.17, 9, 8);
      head.scale(0.75, 0.9, 1.15);
      head.translate(0, 0.48, 0.12);
      parts.push(prep(head)); head.dispose();

      const snout = new THREE.CylinderGeometry(0.036, 0.052, 0.3, 6);
      snout.rotateX(Math.PI / 2 + 0.25);
      snout.translate(0, 0.42, 0.34);
      parts.push(prep(snout)); snout.dispose();

      const tail = new THREE.TorusGeometry(0.18, 0.048, 6, 12, Math.PI * 1.45);
      tail.rotateY(Math.PI / 2);
      tail.translate(0, -0.36, -0.05);
      parts.push(prep(tail)); tail.dispose();

      const fin = new THREE.BoxGeometry(0.03, 0.24, 0.2);
      fin.translate(0, 0.1, -0.22);
      parts.push(prep(fin)); fin.dispose();
      return finalize(parts);
    }

    case 'echinoderm_star': {
      // 5-armed benthic starfish/urchin radial silhouette
      const core = new THREE.SphereGeometry(0.26, 8, 6);
      core.scale(1, 0.42, 1);
      parts.push(prep(core)); core.dispose();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const arm = new THREE.ConeGeometry(0.16, 0.82, 5);
        arm.scale(1, 1, 0.42);
        arm.rotateX(Math.PI / 2);
        arm.translate(0, 0.02, 0.48);
        arm.rotateY(a);
        parts.push(prep(arm)); arm.dispose();
      }
      return finalize(parts);
    }

    case 'deep_abyssal': {
      // Bulbous abyssal body + dorsal esca lure stalk projecting forward (+Z) + glowing tip + ragged tail!
      const body = new THREE.SphereGeometry(0.46, 14, 10);
      body.scale(0.84, 0.92, 1.28);
      parts.push(prep(body)); body.dispose();

      const stalk = new THREE.CylinderGeometry(0.024, 0.04, 0.72, 5);
      stalk.rotateX(0.68);
      stalk.translate(0, 0.56, 0.52);
      parts.push(prep(stalk)); stalk.dispose();

      const lure = new THREE.SphereGeometry(0.14, 8, 6);
      lure.translate(0, 0.72, 0.84);
      parts.push(prep(lure)); lure.dispose();

      const tail = new THREE.ConeGeometry(0.26, 0.52, 4);
      tail.scale(0.22, 1, 1);
      tail.rotateX(Math.PI / 2);
      tail.translate(0, 0, -0.78);
      parts.push(prep(tail)); tail.dispose();
      return finalize(parts);
    }

    case 'pelagic_specialist': {
      // Round puff-capable body with radiating dorsal/pectoral fan spines (pufferfish, lionfish, sunfish!)
      const body = new THREE.SphereGeometry(0.48, 14, 12);
      body.scale(0.92, 0.92, 1.18);
      parts.push(prep(body)); body.dispose();

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI - Math.PI * 0.5;
        const spine = new THREE.ConeGeometry(0.06, 0.58, 4);
        spine.rotateZ(a * 0.9);
        spine.translate(0, 0.54, -0.1 + i * 0.06);
        parts.push(prep(spine)); spine.dispose();
      }
      for (const s of [-1, 1]) {
        const fan = new THREE.BoxGeometry(0.62, 0.05, 0.42);
        fan.rotateZ(s * 0.25);
        fan.translate(s * 0.52, 0.02, 0.08);
        parts.push(prep(fan)); fan.dispose();
      }
      const tail = new THREE.ConeGeometry(0.24, 0.46, 4);
      tail.scale(0.18, 1, 1);
      tail.rotateX(Math.PI / 2);
      tail.translate(0, 0, -0.74);
      parts.push(prep(tail)); tail.dispose();
      return finalize(parts);
    }
  }
}

export const ARCHETYPE_INDEX: Record<MarineArchetype, number> = {
  fusiform_fish: 0,
  reef_disc_fish: 1,
  elongated_eel: 2,
  flatfish_ray: 3,
  shark_torpedo: 4,
  cephalopod: 5,
  jellyfish_medusa: 6,
  crustacean: 7,
  chelonian_turtle: 8,
  cetacean_mammal: 9,
  seahorse_pipe: 10,
  echinoderm_star: 11,
  deep_abyssal: 12,
  pelagic_specialist: 13,
};

/**
 * Custom GPU-animated ShaderMaterial giving every archetype real biological locomotion
 * AND every individual species its own 3-color skin pattern, puff inflation & bioluminescence!
 */
export function createBiosphereMaterial(arch: MarineArchetype): THREE.ShaderMaterial {
  const isJelly = arch === 'jellyfish_medusa';
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: isJelly,
    depthWrite: !isJelly,
    uniforms: {
      uTime: { value: 0 },
      uArchId: { value: ARCHETYPE_INDEX[arch] },
      uNight: { value: 0 },
      uLightning: { value: 0 },
      uCausticMul: { value: 1 },
      uSunDir: { value: new THREE.Vector3(-0.56, 0.44, -0.7).normalize() },
      uFogColor: { value: new THREE.Color('#0c5e7c') },
      uFogNear: { value: 26 },
      uFogFar: { value: 158 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor1;
      attribute vec3 aColor2;
      attribute vec3 aColor3;
      attribute vec4 aParams; // x=phase, y=freq, z=amp, w=pattern
      attribute vec4 aFx;     // x=biolum, y=puffAmt, z=flashAmt, w=speedNorm

      uniform float uTime;
      uniform float uArchId;

      varying vec3 vColor1;
      varying vec3 vColor2;
      varying vec3 vColor3;
      varying vec4 vParams;
      varying vec4 vFx;
      varying vec3 vLocalPos;
      varying vec3 vNormalW;
      varying float vDist;

      void main() {
        vColor1 = aColor1;
        vColor2 = aColor2;
        vColor3 = aColor3;
        vParams = aParams;
        vFx = aFx;

        vec3 p = position;
        vLocalPos = p;

        float ph = aParams.x;
        float fq = aParams.y * (0.7 + aFx.w * 0.9);
        float amp = aParams.z * (0.65 + aFx.w * 0.65);
        float t = uTime * fq + ph;
        int arch = int(uArchId + 0.5);

        // Pufferfish / defensive inflation defense!
        if (aFx.y > 0.01) {
          float puff = aFx.y * 0.68;
          float rBody = smoothstep(-0.6, 0.1, p.z);
          p.xy *= (1.0 + puff * rBody);
          p.z *= (1.0 + puff * 0.16);
        }

        if (arch == 0 || arch == 1 || arch == 4 || arch == 13) {
          // Carangiform lateral S-wave anchored at head (+Z), strongest toward tail (-Z)
          float tailFactor = clamp((0.55 - p.z) / 1.45, 0.0, 1.3);
          p.x += sin(t + p.z * 2.8) * amp * mix(tailFactor * tailFactor, smoothstep(0.36,1.0,tailFactor),arch==4?0.86:0.0);
        } else if (arch == 2) {
          // Anguilliform full-body graceful sinusoidal slither (unclamped against narrow eel aspect!)
          float rear = clamp((1.2 - p.z) / 2.4, 0.12, 1.15);
          p.x += sin(t + p.z * 4.75) * amp * (0.28+rear) * 1.16;
          p.y += cos(t * 0.5 - p.z * 1.6) * amp * rear * 0.28;
        } else if (arch == 3) {
          // Rajiform/Mobuliform traveling wing-flap wave!
          float span = abs(p.x);
          p.y += sin(t - span * 1.55 - p.z * 0.9) * amp * pow(clamp(span / 1.35, 0.0, 1.2), 1.35) * 1.3;
          p.y += sin(t - 1.2) * 0.05 * clamp(-p.z, 0.0, 1.5);
        } else if (arch == 5) {
          // Cephalopod mantle jet-propulsion pulse + waving tentacles!
          float mantleMask = smoothstep(-0.1, 0.45, p.z);
          float pulse = sin(t * 0.85);
          p.xy *= (1.0 + pulse * 0.13 * mantleMask);
          float tentMask = clamp((-p.z - 0.1) / 1.2, 0.0, 1.2);
          p.x += sin(t * 1.4 + p.z * 3.8 + p.y * 4.0) * amp * tentMask * 0.85;
          p.y += cos(t * 1.2 + p.z * 3.2 + p.x * 4.0) * amp * tentMask * 0.65;
        } else if (arch == 6) {
          // Jellyfish umbrella contraction pulse + swaying trailing tentacles!
          float bellMask = smoothstep(-0.1, 0.35, p.y);
          float pulse = sin(t);
          p.xz *= mix(1.0, 1.0 + pulse * 0.22, bellMask);
          p.y -= pulse * 0.08 * bellMask;
          float tentMask = clamp((0.15 - p.y) / 1.6, 0.0, 1.3);
          p.x += (sin(t * 0.85 + p.y * 2.4 + p.z * 3.0)+0.28*sin(t * 1.7 + p.y * 5.4)) * amp * tentMask * 1.1;
          p.z += cos(t * 0.72 + p.y * 2.2 + p.x * 3.0) * amp * tentMask * 0.95;
        } else if (arch == 7) {
          // Crustacean benthic scuttling legs!
          float legMask = smoothstep(0.28, 0.65, abs(p.x));
          p.y += sin(t * 2.2 + p.z * 14.0 + sign(p.x) * 3.14) * amp * legMask * 0.35;
          p.z += cos(t * 2.2 + p.z * 14.0) * amp * legMask * 0.22;
        } else if (arch == 8) {
          // Sea turtle figure-eight flipper strokes!
          float wing = smoothstep(0.35, 1.0, abs(p.x)) * smoothstep(-0.2, 0.25, p.z);
          p.y += sin(t) * amp * wing * 1.25;
          p.z += cos(2.0*t) * amp * wing * .54;
          p.z += cos(t) * amp * wing * 0.38;
        } else if (arch == 9) {
          // Cetacean vertical dorsoventral fluke beats!
          float rear = clamp((0.6 - p.z) / 2.0, 0.0, 1.35);
          p.y += sin(t + p.z * 1.8) * amp * rear * rear * 1.05;
        } else if (arch == 10) {
          // Seahorse upright hover + fluttering dorsal fin!
          float finMask = step(p.z, -0.1) * step(-0.2, p.y) * step(p.y, 0.35);
          p.x += sin(t * 2.2 + p.y * 12.0) * 0.08 * finMask;
          p.y += sin(uTime * 1.8 + ph) * 0.05;
        } else if (arch == 11) {
          // Echinoderm creeping arm flex
          float r = length(p.xz);
          p.y += sin(t + atan(p.z, p.x) * 3.0) * amp * clamp(r - 0.15, 0.0, 0.8) * 0.45;
        } else if (arch == 12) {
          // Deep abyssal pulsing jaw/tail + swaying bioluminescent esca lure!
          float lureMask = smoothstep(0.42, 0.72, p.y) * smoothstep(0.4, 0.75, p.z);
          p.x += sin(t * 1.3) * 0.14 * lureMask;
          float tailMask = clamp((0.15 - p.z) / 1.0, 0.0, 1.2);
          p.x += sin(t - p.z * 2.4) * amp * tailMask * 0.85;
        }

        vec4 worldPos = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vec3 rawNw = mat3(modelMatrix) * mat3(instanceMatrix) * normal;
        float nLen = length(rawNw);
        vNormalW = nLen > 0.0001 ? rawNw / nLen : vec3(0.0, 1.0, 0.0);
        vec4 mv = viewMatrix * worldPos;
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uArchId;
      uniform float uNight;
      uniform float uLightning;
      uniform float uCausticMul;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;

      varying vec3 vColor1;
      varying vec3 vColor2;
      varying vec3 vColor3;
      varying vec4 vParams;
      varying vec4 vFx;
      varying vec3 vLocalPos;
      varying vec3 vNormalW;
      varying float vDist;

      vec3 safeNormalize(vec3 v) {
        float l = length(v);
        return l > 0.0001 ? v / l : vec3(0.0, 1.0, 0.0);
      }

      void main() {
        vec3 n = safeNormalize(vNormalW);
        int archId = int(uArchId + 0.5);
        int pat = int(vParams.w + 0.5);
        vec3 col = vColor1;
        // Suppress high-frequency spots/photophores on thin ray tails so distant silhouettes never alias into dashed dots!
        float patMask = archId == 3 ? smoothstep(-0.88, -0.52, vLocalPos.z) : 1.0;

        if (pat == 0) {
          // Countershading (dark back, light belly, accent fin tips)
          float belly = smoothstep(0.18, -0.32, vLocalPos.y);
          float edge = smoothstep(0.45, 0.85, abs(vLocalPos.x) + max(0.0, -vLocalPos.z - 0.5));
          col = mix(vColor1, vColor2, belly * 0.85);
          col = mix(col, vColor3, edge * 0.5);
        } else if (pat == 1) {
          // Crisp vertical reef bars
          float b = smoothstep(0.35, 0.65, sin(vLocalPos.z * 11.5) * 0.5 + 0.5);
          col = mix(vColor1, vColor2, b * patMask);
          float tip = smoothstep(0.38, 0.82, abs(vLocalPos.y));
          col = mix(col, vColor3, tip * 0.45 * patMask);
        } else if (pat == 2) {
          // Horizontal stripes
          float st = smoothstep(0.35, 0.65, sin(vLocalPos.y * 16.0) * 0.5 + 0.5);
          col = mix(vColor1, vColor2, st * patMask);
          float rear = smoothstep(-0.35, -0.85, vLocalPos.z);
          col = mix(col, vColor3, rear * 0.52);
        } else if (pat == 3) {
          // Soft organic polka / leopard spots (never break thin tails/eels into dashed bars!)
          float spFreq = archId == 2 ? 7.5 : 10.5;
          float sp = sin(vLocalPos.x * spFreq) * cos(vLocalPos.y * spFreq) * sin(vLocalPos.z * (archId == 2 ? 6.5 : 10.0));
          float topMask = archId == 3 ? smoothstep(-0.02, 0.08, vLocalPos.y) : 1.0;
          col = mix(vColor1, vColor2, smoothstep(0.32, 0.58, abs(sp)) * patMask * topMask);
          col = mix(col, vColor3, smoothstep(0.62, 0.82, sp) * 0.42 * patMask * topMask);
        } else if (pat == 4) {
          // Iridescent smooth gradient
          float g = smoothstep(-0.7, 0.7, vLocalPos.z + vLocalPos.y * 0.45);
          col = mix(vColor2, vColor1, g);
          col = mix(col, vColor3, smoothstep(0.2, 0.9, abs(vLocalPos.x) + abs(vLocalPos.y) * 0.5) * 0.55);
        } else {
          // Smooth bioluminescent photophore wave!
          float bandFreq = archId == 2 ? 8.0 : 12.5;
          float band = smoothstep(0.58, 0.92, sin(vLocalPos.z * bandFreq - uTime * 3.0 + vParams.x));
          col = mix(vColor1, vColor2, band * 0.80 * patMask);
          col = mix(col, vColor3, smoothstep(0.45, 0.85, vLocalPos.y) * 0.58);
        }

        float ndl = max(dot(n, safeNormalize(uSunDir)), 0.0);
        float lightMix = mix(0.45, 1.15, clamp(ndl * 0.82 + 0.22, 0.0, 1.0));
        lightMix *= mix(1.0, 0.52, uNight * 0.75);
        lightMix += uLightning * 0.55 + uCausticMul * 0.08;

        vec3 lit = col * lightMix;
        // Subtle specular sheen for wet scales
        float specDot = max(dot(n, vec3(0.0, 1.0, 0.0)), 0.0);
        lit += vec3(0.42, 0.76, 0.92) * (specDot > 0.0001 ? pow(specDot, 4.0) : 0.0) * 0.16 * uCausticMul;

        // Bioluminescence + flash pulse (lure tip, firefly squid, night boost!)
        int arch = int(uArchId + 0.5);
        float lureGlow = (arch == 12 && vLocalPos.y > 0.58 && vLocalPos.z > 0.66) ? 1.8 : 0.0;
        float bio = (vFx.x * (0.65 + uNight * 1.15) + vFx.z * 1.45 + lureGlow) * (0.78 + 0.22 * sin(uTime * 4.0 + vParams.x));
        lit += mix(vColor2, vColor3, 0.5) * bio * 0.92;

        float fogAmt = smoothstep(uFogNear, uFogFar, vDist);
        vec3 finalCol = mix(lit, uFogColor, clamp(fogAmt, 0.0, 1.0));
        float alpha = arch == 6 ? (0.66 + vFx.x * 0.18) : 1.0;
        gl_FragColor = vec4(clamp(finalCol, 0.0, 6.0), clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}
