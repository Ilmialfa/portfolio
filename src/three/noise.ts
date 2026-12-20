export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

export function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fz = smoothstep(z - iz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

export function fbm2D(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += amp * (valueNoise2D(x * freq, z * freq) * 2 - 1);
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return value / norm;
}

function gauss(x: number, z: number, cx: number, cz: number, radius: number): number {
  const dx = x - cx;
  const dz = z - cz;
  return Math.exp(-(dx * dx + dz * dz) / (2 * radius * radius));
}

export const WORLD_RADIUS = 112;
export const TERRAIN_SIZE = 280;

/**
 * Deterministic seabed heightmap shared by terrain mesh, prop placement,
 * monument anchoring, and fish floor collision. Surface water sits at y = 0.
 */
export function seabedHeight(x: number, z: number): number {
  // Base gentle undulating lagoon seabed
  let h = -14.5 + fbm2D(x * 0.022, z * 0.022, 4) * 4.2 + fbm2D(x * 0.075, z * 0.075, 2) * 0.9;

  // Shallow sandy shelf near the pier drop zone so sunlight hits strongly
  h += gauss(x, z, -2, -2, 18) * 5.2;

  // Coral Welcome Arch terrace (profile)
  h += gauss(x, z, 0, -24, 15) * 2.2;

  // Sunken Shipyard amphitheater bowl (projects)
  h += gauss(x, z, -44, -34, 17) * -1.8;

  // Crystal Trophy Cavern shelf (achievements)
  h += gauss(x, z, 44, -30, 16) * -1.2;

  // Giant Kelp Sanctuary valley (experiences)
  h += gauss(x, z, -50, 22, 18) * -2.2;

  // Ancient Marble Library plateau (education)
  const eduFlat = gauss(x, z, 48, 26, 15);
  h = h * (1 - eduFlat * 0.65) + -18.5 * (eduFlat * 0.65);

  // Sunlit Social Cove shallow shelf (socials)
  h += gauss(x, z, -2, 52, 18) * 4.4;

  // Abyssal Bioluminescent Trench plunging deeply (skills)
  h -= gauss(x, z, 0, -78, 20) * 19.5;
  h -= gauss(x, z, 0, -60, 14) * 6.5;

  // Lighthouse rocky islet supporting the eastern end of the wooden bridge
  const island = gauss(x, z, 23, 2, 7.6);
  const islandPeak = Math.pow(island, 1.55) * 18.2;
  h += islandPeak;

  // Secondary distant coastal volcanic ridges framing the horizon
  const ridgeA = gauss(x, z, 68, 62, 16) * 24;
  const ridgeB = gauss(x, z, -74, 72, 19) * 22;
  const ridgeC = gauss(x, z, 86, -64, 17) * 20;
  h += ridgeA + ridgeB + ridgeC;

  // Gentle outer reef wall framing world boundary
  const dist = Math.hypot(x, z);
  if (dist > 96) {
    const t = Math.min(1, (dist - 96) / 36);
    h += t * t * 14.5;
  }

  return Math.max(-38.5, Math.min(13, h));
}
