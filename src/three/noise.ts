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

function smax(a: number, b: number, k = 2.6): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

function gauss(x: number, z: number, cx: number, cz: number, radius: number): number {
  const dx = x - cx;
  const dz = z - cz;
  return Math.exp(-(dx * dx + dz * dz) / (2 * radius * radius));
}

function gaussEllipse(x: number, z: number, cx: number, cz: number, rx: number, rz: number): number {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  return Math.exp(-(dx * dx + dz * dz) * 0.5);
}

// Vast open ocean & hidden Sea Cave coordinates (cave sits cleanly INSIDE calm sea, 13m+ clear of storm wall!)
export const WORLD_RADIUS = 1100;
export const VORTEX_START_RADIUS = 1040;
export const VORTEX_CAPTURE_RADIUS = 1064;
export const TERRAIN_SIZE = 2304;

export const CAVE_CENTER = { x: 132, y: -18, z: -108 };
export const CAVE_RADIUS = 28;
export const CAVE_ENTRANCE = { x: 108, y: -20.0, z: -92 }; // centered cleanly through rock tunnel arches!
export const CAVE_MOUTH_OUTER = { x: 96, y: -19.5, z: -84 }; // open lagoon waypoint aligned with tunnel center
export const CAVE_FLOOR_Y = -28;
export const CAVE_CEILING_Y = 6;

export interface WeatherWaveParams {
  waveAmp: number;
  wavePhase: number;
  chop: number;
  windX: number;
  windZ: number;
}

export const DEFAULT_WAVE_PARAMS: WeatherWaveParams = {
  waveAmp: 1.0,
  wavePhase: 0.0,
  chop: 0.0,
  windX: 0.82,
  windZ: 0.57,
};

/**
 * Shared JS wave elevation matching the GLSL ocean surface shader so boats,
 * stranded fish, beach swash, rain ripples, and splash particles lock tightly
 * to actual weather-driven waves (using accumulated wavePhase for zero jumps!).
 */
export function waveHeightAt(x: number, z: number, time: number, weather?: WeatherWaveParams): number {
  const amp = weather ? weather.waveAmp : 1.0;
  const p = weather ? weather.wavePhase : time;
  const chop = weather ? weather.chop : 0.0;
  const wx = weather ? weather.windX : 0.82;
  const wz = weather ? weather.windZ : 0.57;

  const windProj = x * wx + z * wz;
  const crossProj = -x * wz + z * wx;

  const w1 = Math.sin(x * 0.11 + p * 1.15) * Math.cos(z * 0.095 + p * 0.92) * 0.3 * amp;
  const w2 = Math.sin(windProj * 0.16 - p * 1.65 + crossProj * 0.06) * (0.14 + chop * 0.16) * amp;
  const w3 = Math.cos(x * 0.24 + z * 0.21 - p * 1.95) * (0.04 + chop * 0.06) * amp;
  const r = Math.hypot(x, z);
  const stormBoost = 3.65 * smoothstep(Math.min(1, Math.max(0, (r - 988) / 70)));
  const stormWave = stormBoost > 0 ? Math.sin(r * 0.14 - p * 3.0 + Math.atan2(z, x) * 3) * stormBoost : 0;
  // Slightly sharpen crests when chop is high while keeping rolling wave slopes smooth!
  const raw = w1 + w2 + w3;
  const crestSharpen = chop > 0.01 && raw > 0 ? Math.pow(raw, 1.4) * chop * 0.04 : 0;
  return raw + crestSharpen + stormWave;
}

export const rooms = [
  [132, -108, 30],
  [182, -108, 34],
  [182, -165, 38],
  [239, -108, 37],
];
export function isInsideCave(x: number, z: number): boolean {
  return rooms.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);
}

export function isInsideCaveTunnel(x: number, z: number): boolean {
  // Smooth corridor from lagoon mouth (94, -83) -> cave center (132, -108)
  const ax = 94,
    az = -83;
  const bx = CAVE_CENTER.x,
    bz = CAVE_CENTER.z;
  const abx = bx - ax,
    abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  const t = Math.max(0, Math.min(1, ((x - ax) * abx + (z - az) * abz) / lenSq));
  const px = ax + abx * t;
  const pz = az + abz * t;
  return Math.hypot(x - px, z - pz) < 10.5;
}

/**
 * Deterministic seabed & coastal beach heightmap shared by terrain mesh,
 * ecosystem depth zoning (zero coral in shallows!), colliders, and fish physics.
 * Surface water sits around y = 0.
 */
export function seabedHeight(x: number, z: number): number {
  const radius = Math.hypot(x, z);
  if (radius > 150) {
    const shelf = smoothstep(Math.min(1, (radius - 150) / 135));
    const trench = smoothstep(Math.max(0, Math.min(1, (radius - 355) / 285)));
    const vortex = smoothstep(Math.min(1, Math.max(0, (radius - VORTEX_START_RADIUS + 12) / 52)));
    const outer = -17 - shelf * 47 - trench * 116 + fbm2D(x * 0.009, z * 0.009, 3) * (5 + trench * 29) - 24 * vortex;
    // A sandy trough keeps the 24 m skeleton supported across tile boundaries.
    if (radius > 326) {
      const basin=Math.hypot(x*.95,(z+660)*.65)
      if(basin>=24)return outer
      const amount=1-smoothstep(Math.min(1,Math.max(0,(basin-12)/12)))
      return outer+amount*(-187+.12*Math.sin(z*.44)*Math.cos(x*.68)-outer)
    }
    const fromCave = Math.min(...rooms.map(([cx, cz, r]) => Math.hypot(x - cx, z - cz) - r));
    const blend = smoothstep(Math.min(1, (radius - 150) / 45)) * smoothstep(Math.min(1, Math.max(0, fromCave / 27)));
    if (blend === 1) return outer;
    return lagoonFloor(x, z) * (1 - blend) + outer * blend;
  }
  return lagoonFloor(x, z);
}
function lagoonFloor(x: number, z: number) {
  // Base gentle undulating lagoon seabed
  let h = -14.8 + fbm2D(x * 0.015, z * 0.015, 4) * 5.2 + fbm2D(x * 0.055, z * 0.055, 2) * 1.1;

  // ── 1. Sloped Sandy Beach & Lighthouse Island (east of wooden pier, organically sculpted!) ──
  const coastNoise = fbm2D(x * 0.065, z * 0.065, 3) * 3.2;
  const beachShelf = gaussEllipse(x + coastNoise, z - coastNoise * 0.7, 32, 10, 25, 27);
  h += beachShelf * 14.5;
  const mainIsland = gaussEllipse(x + coastNoise * 0.6, z, 38, 12, 16.5, 19.5);
  h = h * (1 - mainIsland * 0.72) + 5.8 * (mainIsland * 0.72);
  const lhHill = gauss(x, z, 42, 6, 8.2);
  h += Math.pow(lhHill, 1.45) * 3.8;

  // Shallow sandy apron gently sloping off western end of pier (smooth-max removes C0 ridge crease across bay!)
  const pierApron = gaussEllipse(x, z, 11, 2, 16, 13);
  h = smax(h, -11.5 + pierApron * 7.2 + gauss(x, z, 18, 3, 8.5) * 3.8, 3.0);

  // Carve smooth sandy drop channel right ahead of pier into lagoon
  const dropClear = gauss(x, z, -3.5, 0, 10.5);
  h -= dropClear * 2.2;

  h = smax(h, 4.1 - 0.007 * (x - 44) ** 2 - 0.0047 * (z - 24) ** 2 + coastNoise * 0.2, 1.8);
  // ── 2. Biome Basins ──
  // Profile coral arch terrace (-2, -28): submerged nicely around y=-12.5 so full arch stays underwater!
  const profFlat = gauss(x, z, -2, -28, 15);
  h = h * (1 - profFlat * 0.6) + -12.6 * (profFlat * 0.6);

  // Sunken Galleon Shipyard amphitheater (-58, -38)
  h += gauss(x, z, -58, -38, 22) * -3.2;

  // Astrolabe (58, -42)
  h += gauss(x, z, 58, -42, 20) * -2.2;

  // Giant Kelp Sanctuary valley (-66, 30)
  h += gauss(x, z, -66, 30, 24) * -3.4;

  // Ancient Marble Library flat plateau (72, 46) — well clear of the lighthouse island cliff!
  const eduFlat = gauss(x, z, 72, 46, 20);
  h = h * (1 - eduFlat * 0.72) + -16.8 * (eduFlat * 0.72);

  // Sunlit Social Cove sandy bay (-6, 68) — gently sloped ~-6.3..-7.4m so all 5 sculptures frame cleanly underwater!
  h += gauss(x, z, -6, 68, 24) * 5.2;

  // Deep Abyssal Trench plunging down toward -48m (z < -70)
  h -= gaussEllipse(x, z, 0, -104, 38, 30) * 31.5;
  h -= gaussEllipse(x, z, 0, -72, 26, 20) * 9.5;

  // ── 3. Secondary Coastal Sea-Stacks framing the wide horizon (craggy ridges, NOT smooth gumdrop domes!) ──
  const stackN = fbm2D(x * 0.045 + 7.2, z * 0.045 - 3.1, 3) * 8.5;
  const crag = 0.72 + Math.max(0, fbm2D(x * 0.095 - 2.3, z * 0.095 + 5.1, 3) * 0.65 + 0.25);
  h += gaussEllipse(x + stackN, z - stackN * 0.6, -112, 92, 22, 14) * 26 * crag;
  h += gaussEllipse(x - stackN * 0.8, z + stackN * 0.5, 118, 96, 15, 21) * 24 * crag;
  h += gaussEllipse(x + stackN * 0.7, z + stackN * 0.7, -124, -95, 24, 15) * 28 * crag;

  // ── 4. Hidden Underwater Sea Cave Floor (132, -108) & approach tunnel ──
  if (isInsideCave(x, z) || isInsideCaveTunnel(x, z)) {
    h = CAVE_FLOOR_Y + fbm2D(x * 0.08, z * 0.08, 2) * 1.2;
  } else {
    // Sea-cliff rock island rising dramatically around the hidden cave exterior
    const cliffRing = Math.abs(Math.hypot(x - CAVE_CENTER.x, z - CAVE_CENTER.z) - 34);
    if (cliffRing < 18) {
      const k = 1 - cliffRing / 18;
      h += k * k * 14.0;
    }
  }

  const clearing=Math.hypot(x+24,z+50)
  if(clearing<15){
    const weight=1-smoothstep(Math.max(0,(clearing-6)/9))
    h+=weight*(-10.8+.12*Math.cos(.84*z)+.09*Math.sin(x*.9)-h)
  }

  // Soft ceiling lets coastal sea-stacks keep natural craggy peaks instead of flat mesa tops!
  return Math.max(-52, Math.min(27.5, h));
}
