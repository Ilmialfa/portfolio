import * as THREE from 'three';
import type { WeatherId } from '../lib/types';
import { isInsideCave, seabedHeight, waveHeightAt, type WeatherWaveParams } from './noise';

export interface WeatherPreset {
  id: WeatherId;
  label: string;
  icon: string;
  description: string;
  waveAmp: number;
  waveSpeed: number;
  chop: number;
  foamBoost: number;
  windStrength: number; // pushes surface swimmers & waves
  windAngle: number;    // radians
  rain: number;         // 0..1
  cloudCover: number;   // 0..1
  cloudSpeed: number;
  fogNearAbove: number;
  fogFarAbove: number;
  fogAbove: string;
  skyZenith: string;
  skyMid: string;
  skyHorizon: string;
  cloudColor: string;
  sunColor: string;
  sunIntensity: number;
  hemiIntensity: number;
  sunElev: number;      // radians-ish y component
  sunAzim: number;
  shallowCol: string;
  deepCol: string;
  skyReflCol: string;
  causticMul: number;
  godRayMul: number;
  nightAmt: number;
  stormAmt: number;
  lightningRate: number; // avg flashes per minute
}

export const WEATHER_PRESETS: WeatherPreset[] = [
  {
    id: 'sunny',
    label: 'Cerah',
    icon: '☀',
    description: 'Langit biru jernih, ombak tenang, kaustik tajam.',
    waveAmp: 0.85,
    waveSpeed: 0.92,
    chop: 0.06,
    foamBoost: 0.0,
    windStrength: 0.6,
    windAngle: 0.55,
    rain: 0.0,
    cloudCover: 0.24,
    cloudSpeed: 0.008,
    fogNearAbove: 86,
    fogFarAbove: 390,
    fogAbove: '#c9e0ee',
    skyZenith: '#164b9e',
    skyMid: '#4690d4',
    skyHorizon: '#ffd6ad',
    cloudColor: '#fff6ef',
    sunColor: '#fff1d1',
    sunIntensity: 2.55,
    hemiIntensity: 1.32,
    sunElev: 0.56,
    sunAzim: -2.25,
    shallowCol: '#12b8c9',
    deepCol: '#09387f',
    skyReflCol: '#599be6',
    causticMul: 1.15,
    godRayMul: 1.15,
    nightAmt: 0.0,
    stormAmt: 0.0,
    lightningRate: 0.0,
  },
  {
    id: 'partly_cloudy',
    label: 'Berawan',
    icon: '⛅',
    description: 'Awan tipis bergerak, cahaya hangat bergantian.',
    waveAmp: 1.05,
    waveSpeed: 1.04,
    chop: 0.16,
    foamBoost: 0.12,
    windStrength: 1.2,
    windAngle: 0.65,
    rain: 0.0,
    cloudCover: 0.52,
    cloudSpeed: 0.015,
    fogNearAbove: 72,
    fogFarAbove: 340,
    fogAbove: '#b8ccda',
    skyZenith: '#244e8c',
    skyMid: '#5c8ab5',
    skyHorizon: '#ecd2be',
    cloudColor: '#e8eaef',
    sunColor: '#ffe3bd',
    sunIntensity: 1.95,
    hemiIntensity: 1.18,
    sunElev: 0.48,
    sunAzim: -2.18,
    shallowCol: '#149cb0',
    deepCol: '#0a3369',
    skyReflCol: '#6991bd',
    causticMul: 0.82,
    godRayMul: 0.82,
    nightAmt: 0.0,
    stormAmt: 0.06,
    lightningRate: 0.0,
  },
  {
    id: 'golden_hour',
    label: 'Senja Emas',
    icon: '🌅',
    description: 'Matahari rendah keemasan, kilau jingga di permukaan air.',
    waveAmp: 0.92,
    waveSpeed: 0.86,
    chop: 0.10,
    foamBoost: 0.06,
    windStrength: 0.9,
    windAngle: 0.42,
    rain: 0.0,
    cloudCover: 0.44,
    cloudSpeed: 0.01,
    fogNearAbove: 68,
    fogFarAbove: 320,
    fogAbove: '#dba488',
    skyZenith: '#24255c',
    skyMid: '#7d4d70',
    skyHorizon: '#ff9662',
    cloudColor: '#ffc6a1',
    sunColor: '#ffaa6b',
    sunIntensity: 2.35,
    hemiIntensity: 1.02,
    sunElev: 0.24,
    sunAzim: -2.42,
    shallowCol: '#1c7f99',
    deepCol: '#0f254f',
    skyReflCol: '#b36b78',
    causticMul: 0.72,
    godRayMul: 0.78,
    nightAmt: 0.16,
    stormAmt: 0.0,
    lightningRate: 0.0,
  },
  {
    id: 'overcast',
    label: 'Mendung',
    icon: '☁',
    description: 'Awan tebal kelabu, kaustik redup, ombak agak bergelombang.',
    waveAmp: 1.38,
    waveSpeed: 1.24,
    chop: 0.34,
    foamBoost: 0.26,
    windStrength: 2.2,
    windAngle: 0.8,
    rain: 0.0,
    cloudCover: 0.84,
    cloudSpeed: 0.024,
    fogNearAbove: 46,
    fogFarAbove: 225,
    fogAbove: '#7b8a99',
    skyZenith: '#334155',
    skyMid: '#4f6073',
    skyHorizon: '#8796a5',
    cloudColor: '#697788',
    sunColor: '#cbd5e1',
    sunIntensity: 0.82,
    hemiIntensity: 1.05,
    sunElev: 0.44,
    sunAzim: -2.15,
    shallowCol: '#1c5f73',
    deepCol: '#0c243d',
    skyReflCol: '#5f7285',
    causticMul: 0.24,
    godRayMul: 0.22,
    nightAmt: 0.0,
    stormAmt: 0.28,
    lightningRate: 0.0,
  },
  {
    id: 'fog',
    label: 'Kabut',
    icon: '🌫',
    description: 'Kabut laut pekat, permukaan tenang, sorot mercusuar tajam.',
    waveAmp: 0.52,
    waveSpeed: 0.62,
    chop: 0.02,
    foamBoost: 0.0,
    windStrength: 0.35,
    windAngle: 0.2,
    rain: 0.0,
    cloudCover: 0.78,
    cloudSpeed: 0.006,
    fogNearAbove: 18,
    fogFarAbove: 98,
    fogAbove: '#b3c2cc',
    skyZenith: '#647787',
    skyMid: '#8a9ba8',
    skyHorizon: '#bcc9d4',
    cloudColor: '#c2cfd9',
    sunColor: '#e2e8f0',
    sunIntensity: 0.65,
    hemiIntensity: 1.12,
    sunElev: 0.36,
    sunAzim: -2.0,
    shallowCol: '#2c6878',
    deepCol: '#163547',
    skyReflCol: '#9eb0be',
    causticMul: 0.18,
    godRayMul: 0.16,
    nightAmt: 0.05,
    stormAmt: 0.12,
    lightningRate: 0.0,
  },
  {
    id: 'drizzle',
    label: 'Gerimis',
    icon: '🌦',
    description: 'Rintik hujan ringan dan riak halus di atas laguna.',
    waveAmp: 1.18,
    waveSpeed: 1.16,
    chop: 0.24,
    foamBoost: 0.18,
    windStrength: 1.6,
    windAngle: 0.9,
    rain: 0.35,
    cloudCover: 0.78,
    cloudSpeed: 0.026,
    fogNearAbove: 42,
    fogFarAbove: 215,
    fogAbove: '#6e8396',
    skyZenith: '#2a3d54',
    skyMid: '#486078',
    skyHorizon: '#7c92a6',
    cloudColor: '#677a8e',
    sunColor: '#b9cde0',
    sunIntensity: 0.75,
    hemiIntensity: 0.95,
    sunElev: 0.42,
    sunAzim: -2.1,
    shallowCol: '#155c73',
    deepCol: '#09223b',
    skyReflCol: '#566f87',
    causticMul: 0.2,
    godRayMul: 0.18,
    nightAmt: 0.05,
    stormAmt: 0.32,
    lightningRate: 0.0,
  },
  {
    id: 'rain',
    label: 'Hujan',
    icon: '🌧',
    description: 'Hujan deras menciptakan ribuan riak & suara teredam di bawah air.',
    waveAmp: 1.72,
    waveSpeed: 1.48,
    chop: 0.56,
    foamBoost: 0.46,
    windStrength: 3.4,
    windAngle: 1.05,
    rain: 0.78,
    cloudCover: 0.92,
    cloudSpeed: 0.036,
    fogNearAbove: 30,
    fogFarAbove: 165,
    fogAbove: '#4b5f73',
    skyZenith: '#1e2c3d',
    skyMid: '#314459',
    skyHorizon: '#566b80',
    cloudColor: '#3f5063',
    sunColor: '#9fb4c7',
    sunIntensity: 0.52,
    hemiIntensity: 0.85,
    sunElev: 0.46,
    sunAzim: -2.1,
    shallowCol: '#104961',
    deepCol: '#061a2e',
    skyReflCol: '#3f5469',
    causticMul: 0.1,
    godRayMul: 0.1,
    nightAmt: 0.1,
    stormAmt: 0.58,
    lightningRate: 0.0,
  },
  {
    id: 'squall',
    label: 'Angin Kencang',
    icon: '💨',
    description: 'Hembusan angin kuat mendorong arus permukaan & buih putih!',
    waveAmp: 2.35,
    waveSpeed: 1.85,
    chop: 0.88,
    foamBoost: 0.78,
    windStrength: 6.2,
    windAngle: 0.48,
    rain: 0.18,
    cloudCover: 0.76,
    cloudSpeed: 0.068,
    fogNearAbove: 42,
    fogFarAbove: 215,
    fogAbove: '#5f768a',
    skyZenith: '#1a2f4a',
    skyMid: '#355473',
    skyHorizon: '#708fa8',
    cloudColor: '#586f85',
    sunColor: '#d0e2f2',
    sunIntensity: 1.15,
    hemiIntensity: 0.94,
    sunElev: 0.45,
    sunAzim: -2.2,
    shallowCol: '#115d78',
    deepCol: '#07223d',
    skyReflCol: '#4c6d8a',
    causticMul: 0.34,
    godRayMul: 0.28,
    nightAmt: 0.05,
    stormAmt: 0.52,
    lightningRate: 0.0,
  },
  {
    id: 'thunderstorm',
    label: 'Badai Petir',
    icon: '⛈',
    description: 'Ombak tinggi, hujan badai, kilat menyambar & guntur bergema!',
    waveAmp: 2.75,
    waveSpeed: 2.05,
    chop: 1.0,
    foamBoost: 0.92,
    windStrength: 6.8,
    windAngle: 1.18,
    rain: 1.0,
    cloudCover: 0.98,
    cloudSpeed: 0.062,
    fogNearAbove: 24,
    fogFarAbove: 145,
    fogAbove: '#233142',
    skyZenith: '#0a1220',
    skyMid: '#152236',
    skyHorizon: '#2a3c52',
    cloudColor: '#36465c',
    sunColor: '#7a94b0',
    sunIntensity: 0.36,
    hemiIntensity: 0.62,
    sunElev: 0.42,
    sunAzim: -2.1,
    shallowCol: '#0a3347',
    deepCol: '#030d1c',
    skyReflCol: '#24364a',
    causticMul: 0.06,
    godRayMul: 0.08,
    nightAmt: 0.38,
    stormAmt: 0.95,
    lightningRate: 11.0,
  },
  {
    id: 'night_biolum',
    label: 'Malam Bio',
    icon: '🌌',
    description: 'Bintang, aurora & plankton bercahaya di seluruh lautan!',
    waveAmp: 0.78,
    waveSpeed: 0.78,
    chop: 0.08,
    foamBoost: 0.08,
    windStrength: 0.65,
    windAngle: 0.35,
    rain: 0.0,
    cloudCover: 0.28,
    cloudSpeed: 0.008,
    fogNearAbove: 54,
    fogFarAbove: 260,
    fogAbove: '#0b1830',
    skyZenith: '#030714',
    skyMid: '#0a1733',
    skyHorizon: '#142a4d',
    cloudColor: '#182b47',
    sunColor: '#b7d7ff',
    sunIntensity: 0.68,
    hemiIntensity: 0.56,
    sunElev: 0.52,
    sunAzim: -1.85,
    shallowCol: '#073b59',
    deepCol: '#020d21',
    skyReflCol: '#173259',
    causticMul: 0.08,
    godRayMul: 0.14,
    nightAmt: 1.0,
    stormAmt: 0.0,
    lightningRate: 0.0,
  },
];

const PRESET_MAP = new Map<WeatherId, WeatherPreset>(WEATHER_PRESETS.map((p) => [p.id, p]));

export interface WeatherLiveState {
  id: WeatherId;
  label: string;
  waveParams: WeatherWaveParams;
  windX: number;
  windZ: number;
  windStrength: number;
  foamBoost: number;
  rain: number;
  cloudCover: number;
  cloudSpeed: number;
  fogNearAbove: number;
  fogFarAbove: number;
  fogAbove: THREE.Color;
  skyZenith: THREE.Color;
  skyMid: THREE.Color;
  skyHorizon: THREE.Color;
  cloudColor: THREE.Color;
  sunColor: THREE.Color;
  sunDir: THREE.Vector3;
  sunIntensity: number;
  hemiIntensity: number;
  shallowCol: THREE.Color;
  deepCol: THREE.Color;
  skyReflCol: THREE.Color;
  causticMul: number;
  godRayMul: number;
  nightAmt: number;
  stormAmt: number;
  lightningFlash: number;
  autoCycle: boolean;
}

export class WeatherSystem {
  public readonly root = new THREE.Group();
  public readonly state: WeatherLiveState;

  private targetId: WeatherId = 'sunny';
  private curWaveSpeed = WEATHER_PRESETS[0].waveSpeed;
  private autoCycle = true;
  private cycleTimer = 0;
  private readonly cycleDuration = 58;
  private readonly cycleOrder: WeatherId[] = [
    'sunny',
    'partly_cloudy',
    'golden_hour',
    'night_biolum',
    'fog',
    'overcast',
    'drizzle',
    'rain',
    'squall',
    'thunderstorm',
  ];

  // 3D Rain streaks surrounding camera (strictly above wave surface & outside cave!)
  private rainLines: THREE.LineSegments;
  private rainPos: Float32Array;
  private rainSeeds: Float32Array;
  private rainCount: number;
  private rainMat: THREE.LineBasicMaterial;

  // Sea-spray wind mist during squall/storm
  private sprayPoints: THREE.Points;
  private sprayPos: Float32Array;
  private sprayCount = 120;
  private sprayMat: THREE.PointsMaterial;

  // Soft volumetric layered cloud puffs drifting across sky (zero flat charcoal polygon cutouts!)
  private cloudGroup = new THREE.Group();
  private cloudTex: THREE.CanvasTexture;
  private cloudTopMat: THREE.SpriteMaterial;
  private cloudBaseMat: THREE.SpriteMaterial;
  private clouds: { mesh: THREE.Group; speed: number; baseX: number; baseZ: number }[] = [];

  // 3D branching ribbon lightning bolt with smooth Gaussian cross-section glow (zero flat frosted tape edges!)
  private boltGroup = new THREE.Group();
  private boltCoreMat: THREE.ShaderMaterial;
  private boltGlowMat: THREE.ShaderMaterial;
  private boltTimer = 0;
  private nextLightningIn = 4.5;
  private onThunder: (distMeters: number, intensity: number) => void;

  private tmpColor = new THREE.Color();
  private tmpBaseCol = new THREE.Color();

  private createVolumetricCloudTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 160);
    const lobes: [number, number, number, number, number][] = [
      [128, 86, 62, 42, 0.72],
      [82, 92, 50, 34, 0.62],
      [174, 92, 52, 34, 0.62],
      [104, 66, 46, 36, 0.58],
      [154, 68, 44, 34, 0.56],
      [54, 102, 36, 24, 0.44],
      [204, 102, 36, 24, 0.44],
    ];
    for (const [lx, ly, rx, ry, a] of lobes) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, -rx * 0.16, rx * 0.08, 0, 0, rx);
      grad.addColorStop(0.0, `rgba(255, 255, 255, ${a})`);
      grad.addColorStop(0.45, `rgba(232, 240, 248, ${a * 0.68})`);
      grad.addColorStop(0.78, `rgba(200, 214, 228, ${a * 0.22})`);
      grad.addColorStop(1.0, 'rgba(190, 206, 222, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  constructor(quality: 'high' | 'medium' | 'low', spraySprite: THREE.Texture, onThunder: (distMeters: number, intensity: number) => void) {
    this.root.name = 'DynamicWeatherSystem';
    this.onThunder = onThunder;

    const p0 = WEATHER_PRESETS[0];
    this.state = {
      id: p0.id,
      label: p0.label,
      waveParams: {
        waveAmp: p0.waveAmp,
        wavePhase: 0,
        chop: p0.chop,
        windX: Math.cos(p0.windAngle),
        windZ: Math.sin(p0.windAngle),
      },
      windX: Math.cos(p0.windAngle),
      windZ: Math.sin(p0.windAngle),
      windStrength: p0.windStrength,
      foamBoost: p0.foamBoost,
      rain: p0.rain,
      cloudCover: p0.cloudCover,
      cloudSpeed: p0.cloudSpeed,
      fogNearAbove: p0.fogNearAbove,
      fogFarAbove: p0.fogFarAbove,
      fogAbove: new THREE.Color(p0.fogAbove),
      skyZenith: new THREE.Color(p0.skyZenith),
      skyMid: new THREE.Color(p0.skyMid),
      skyHorizon: new THREE.Color(p0.skyHorizon),
      cloudColor: new THREE.Color(p0.cloudColor),
      sunColor: new THREE.Color(p0.sunColor),
      sunDir: new THREE.Vector3(-0.56, 0.44, -0.7).normalize(),
      sunIntensity: p0.sunIntensity,
      hemiIntensity: p0.hemiIntensity,
      shallowCol: new THREE.Color(p0.shallowCol),
      deepCol: new THREE.Color(p0.deepCol),
      skyReflCol: new THREE.Color(p0.skyReflCol),
      causticMul: p0.causticMul,
      godRayMul: p0.godRayMul,
      nightAmt: p0.nightAmt,
      stormAmt: p0.stormAmt,
      lightningFlash: 0,
      autoCycle: true,
    };

    // 1. 3D angled rain streak pool (kept crisp & cheap via LineSegments)
    this.rainCount = quality === 'low' ? 320 : quality === 'medium' ? 620 : 960;
    this.rainPos = new Float32Array(this.rainCount * 6);
    this.rainSeeds = new Float32Array(this.rainCount * 3); // ox, oy, oz
    for (let i = 0; i < this.rainCount; i++) {
      this.rainSeeds[i * 3] = (Math.random() - 0.5) * 90;
      this.rainSeeds[i * 3 + 1] = Math.random() * 44;
      this.rainSeeds[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.root.add(this.rainLines);

    // 2. Blowing sea-spray mist for squall / storm
    this.sprayPos = new Float32Array(this.sprayCount * 3);
    for (let i = 0; i < this.sprayCount; i++) {
      this.sprayPos[i * 3] = (Math.random() - 0.5) * 120;
      this.sprayPos[i * 3 + 1] = 0.6 + Math.random() * 3.8;
      this.sprayPos[i * 3 + 2] = (Math.random() - 0.5) * 120;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(this.sprayPos, 3));
    this.sprayMat = new THREE.PointsMaterial({
      map: spraySprite,
      color: '#e2e8f0',
      size: 2.8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.sprayPoints = new THREE.Points(sGeo, this.sprayMat);
    this.sprayPoints.frustumCulled = false;
    this.root.add(this.sprayPoints);

    // 3. Soft volumetric billowing cloud clusters matching sky dome atmosphere (top-lit, soft slate undersides!)
    this.cloudTex = this.createVolumetricCloudTexture();
    this.cloudTopMat = new THREE.SpriteMaterial({
      map: this.cloudTex,
      color: '#fff6ef',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      fog: true,
    });
    this.cloudBaseMat = new THREE.SpriteMaterial({
      map: this.cloudTex,
      color: '#9db4c9',
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      fog: true,
    });
    const cloudTotal = quality === 'low' ? 14 : 24;
    for (let i = 0; i < cloudTotal; i++) {
      const g = new THREE.Group();
      const spreadX = 24 + (i % 3) * 8;
      const basePuff = new THREE.Sprite(this.cloudBaseMat);
      basePuff.position.set(0, -3.5, 0);
      basePuff.scale.set(spreadX * 2.2, spreadX * 0.76, 1);
      const topMain = new THREE.Sprite(this.cloudTopMat);
      topMain.position.set(0, 1.5, 0);
      topMain.scale.set(spreadX * 1.95, spreadX * 0.88, 1);
      const sideA = new THREE.Sprite(this.cloudTopMat);
      sideA.position.set(-spreadX * 0.55, -0.8, 2);
      sideA.scale.set(spreadX * 1.35, spreadX * 0.66, 1);
      const sideB = new THREE.Sprite(this.cloudTopMat);
      sideB.position.set(spreadX * 0.55, -0.6, -2);
      sideB.scale.set(spreadX * 1.35, spreadX * 0.66, 1);
      g.add(basePuff, topMain, sideA, sideB);
      const bx = (Math.random() - 0.5) * 440;
      const bz = (Math.random() - 0.5) * 440;
      const by = 68 + (i % 5) * 10.5;
      g.position.set(bx, by, bz);
      this.cloudGroup.add(g);
      this.clouds.push({ mesh: g, speed: 0.7 + (i % 4) * 0.28, baseX: bx, baseZ: bz });
    }
    this.root.add(this.cloudGroup);

    // 4. 3D branching ribbon lightning bolt with Gaussian cross-section feathering (electric core + soft aura!)
    const makeBoltShader = (hex: string, sharpness: number) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uOpacity: { value: 0 },
          uColor: { value: new THREE.Color(hex) },
          uSharpness: { value: sharpness },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uOpacity;
          uniform vec3 uColor;
          uniform float uSharpness;
          varying vec2 vUv;
          void main() {
            float d = abs(vUv.x - 0.5) * 2.0;
            float falloff = exp(-d * d * uSharpness);
            float a = falloff * uOpacity;
            if (a < 0.008) discard;
            gl_FragColor = vec4(uColor * (0.85 + falloff * 0.45), a);
          }
        `,
      });
    this.boltCoreMat = makeBoltShader('#f8fbff', 5.2);
    this.boltGlowMat = makeBoltShader('#60a5fa', 3.4);
    this.boltGroup.renderOrder = 15;
    this.root.add(this.boltGroup);
  }

  public setWeather(id: WeatherId, instant = false): void {
    const p = PRESET_MAP.get(id);
    if (!p) return;
    this.targetId = id;
    this.state.id = id;
    this.state.label = p.label;
    this.cycleTimer = 0;
    if (instant) {
      this.applyTarget(1.0);
    }
  }

  public setAutoCycle(auto: boolean): void {
    this.autoCycle = auto;
    this.state.autoCycle = auto;
  }

  public isAutoCycle(): boolean {
    return this.autoCycle;
  }

  public triggerLightningNow(camPos: THREE.Vector3, preferredDir?: THREE.Vector3): void {
    const baseAngle =
      preferredDir && Math.hypot(preferredDir.x, preferredDir.z) > 0.05
        ? Math.atan2(preferredDir.z, preferredDir.x) + (Math.random() - 0.5) * 0.48
        : Math.random() * Math.PI * 2;
    const dist = preferredDir ? 94 + Math.random() * 48 : 82 + Math.random() * 110;
    const lx = camPos.x + Math.cos(baseAngle) * dist;
    const lz = camPos.z + Math.sin(baseAngle) * dist;
    this.spawnBolt(lx, lz, camPos);
    this.state.lightningFlash = 0.85;
    this.boltTimer = 0.42;
    this.onThunder(dist, 0.8 + Math.random() * 0.35);
  }

  private pushRibbonQuad(
    outPos: number[],
    outUv: number[],
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    sx: number,
    sz: number,
    hw: number
  ): void {
    const ox = sx * hw;
    const oz = sz * hw;
    outPos.push(
      ax - ox, ay, az - oz,
      ax + ox, ay, az + oz,
      bx + ox, by, bz + oz,
      ax - ox, ay, az - oz,
      bx + ox, by, bz + oz,
      bx - ox, by, bz - oz
    );
    outUv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }

  private spawnBolt(lx: number, lz: number, camPos: THREE.Vector3): void {
    while (this.boltGroup.children.length > 0) {
      const ch = this.boltGroup.children[0] as THREE.Mesh;
      ch.geometry.dispose();
      this.boltGroup.remove(ch);
    }
    const dxCam = camPos.x - lx;
    const dzCam = camPos.z - lz;
    const dLen = Math.hypot(dxCam, dzCam) || 1;
    // Ribbon side vector perpendicular to camera sightline so bolt always reads thick & crisp!
    const sx = -dzCam / dLen;
    const sz = dxCam / dLen;

    const coreTris: number[] = [];
    const coreUvs: number[] = [];
    const glowTris: number[] = [];
    const glowUvs: number[] = [];
    let x = lx, y = 112, z = lz;
    const segs = 18;
    for (let i = 0; i < segs; i++) {
      const nx = x + (Math.random() - 0.5) * 9.5;
      const ny = y - 112 / segs;
      const nz = z + (Math.random() - 0.5) * 9.5;
      const taper = 1.0 - (i / segs) * 0.48;
      this.pushRibbonQuad(coreTris, coreUvs, x, y, z, nx, ny, nz, sx, sz, 0.52 * taper);
      this.pushRibbonQuad(glowTris, glowUvs, x, y, z, nx, ny, nz, sx, sz, 3.1 * taper);
      if (i > 1 && i < segs - 3 && Math.random() < 0.52) {
        let bx = nx, by = ny, bz = nz;
        const bDir = Math.random() < 0.5 ? -1 : 1;
        for (let b = 0; b < 4; b++) {
          const nbx = bx + bDir * (4.2 + Math.random() * 5.2) + (Math.random() - 0.5) * 2.8;
          const nby = by - (5.8 + Math.random() * 5.2);
          const nbz = bz + (Math.random() - 0.5) * 4.5;
          const bt = 0.58 - b * 0.12;
          this.pushRibbonQuad(coreTris, coreUvs, bx, by, bz, nbx, nby, nbz, sx, sz, 0.30 * bt);
          this.pushRibbonQuad(glowTris, glowUvs, bx, by, bz, nbx, nby, nbz, sx, sz, 1.85 * bt);
          bx = nbx; by = nby; bz = nbz;
        }
      }
      x = nx; y = ny; z = nz;
    }
    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.Float32BufferAttribute(glowTris, 3));
    gGeo.setAttribute('uv', new THREE.Float32BufferAttribute(glowUvs, 2));
    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute('position', new THREE.Float32BufferAttribute(coreTris, 3));
    cGeo.setAttribute('uv', new THREE.Float32BufferAttribute(coreUvs, 2));
    this.boltGroup.add(new THREE.Mesh(gGeo, this.boltGlowMat), new THREE.Mesh(cGeo, this.boltCoreMat));
  }

  private applyTarget(alpha: number): void {
    const p = PRESET_MAP.get(this.targetId) || WEATHER_PRESETS[0];
    const s = this.state;
    const L = (a: number, b: number) => THREE.MathUtils.lerp(a, b, alpha);
    s.waveParams.waveAmp = L(s.waveParams.waveAmp, p.waveAmp);
    s.waveParams.chop = L(s.waveParams.chop, p.chop);
    s.windX = L(s.windX, Math.cos(p.windAngle));
    s.windZ = L(s.windZ, Math.sin(p.windAngle));
    const wn = Math.hypot(s.windX, s.windZ) || 1;
    s.windX /= wn;
    s.windZ /= wn;
    s.waveParams.windX = s.windX;
    s.waveParams.windZ = s.windZ;
    s.windStrength = L(s.windStrength, p.windStrength);
    s.foamBoost = L(s.foamBoost, p.foamBoost);
    s.rain = L(s.rain, p.rain);
    s.cloudCover = L(s.cloudCover, p.cloudCover);
    s.cloudSpeed = L(s.cloudSpeed, p.cloudSpeed);
    s.fogNearAbove = L(s.fogNearAbove, p.fogNearAbove);
    s.fogFarAbove = L(s.fogFarAbove, p.fogFarAbove);
    s.fogAbove.lerp(this.tmpColor.set(p.fogAbove), alpha);
    s.skyZenith.lerp(this.tmpColor.set(p.skyZenith), alpha);
    s.skyMid.lerp(this.tmpColor.set(p.skyMid), alpha);
    s.skyHorizon.lerp(this.tmpColor.set(p.skyHorizon), alpha);
    s.cloudColor.lerp(this.tmpColor.set(p.cloudColor), alpha);
    s.sunColor.lerp(this.tmpColor.set(p.sunColor), alpha);
    s.shallowCol.lerp(this.tmpColor.set(p.shallowCol), alpha);
    s.deepCol.lerp(this.tmpColor.set(p.deepCol), alpha);
    s.skyReflCol.lerp(this.tmpColor.set(p.skyReflCol), alpha);
    s.sunIntensity = L(s.sunIntensity, p.sunIntensity);
    s.hemiIntensity = L(s.hemiIntensity, p.hemiIntensity);
    s.causticMul = L(s.causticMul, p.causticMul);
    s.godRayMul = L(s.godRayMul, p.godRayMul);
    s.nightAmt = L(s.nightAmt, p.nightAmt);
    s.stormAmt = L(s.stormAmt, p.stormAmt);

    const cosE = Math.cos(p.sunElev);
    const tx = Math.cos(p.sunAzim) * cosE;
    const ty = Math.sin(p.sunElev);
    const tz = Math.sin(p.sunAzim) * cosE;
    s.sunDir.lerp(new THREE.Vector3(tx, ty, tz), alpha).normalize();
  }

  public update(time: number, dt: number, camPos: THREE.Vector3, camUnderwater: boolean, inCave: boolean): void {
    const safeDt = Math.min(dt, 0.05);

    if (this.autoCycle) {
      this.cycleTimer += safeDt;
      if (this.cycleTimer >= this.cycleDuration) {
        const curIdx = this.cycleOrder.indexOf(this.targetId);
        const nextId = this.cycleOrder[(curIdx + 1) % this.cycleOrder.length];
        this.setWeather(nextId, false);
      }
    }

    const p = PRESET_MAP.get(this.targetId) || WEATHER_PRESETS[0];
    const alpha = 1 - Math.exp(-1.15 * safeDt);
    this.applyTarget(alpha);
    this.curWaveSpeed = THREE.MathUtils.lerp(this.curWaveSpeed, p.waveSpeed, alpha);
    this.state.waveParams.wavePhase += safeDt * this.curWaveSpeed;

    // Soft volumetric clouds drift with wind speed & blend cleanly with horizon/storm sky dome luminance!
    const cloudFill = Math.max(0, Math.min(1.0, (this.state.cloudCover - 0.08) * 1.18));
    this.cloudGroup.position.set(camPos.x,0,camPos.z)
    this.cloudGroup.visible = !camUnderwater && !inCave && cloudFill > 0.04;
    // Top puff matches brightened atmospheric cloud tint; underside blends smoothly with mid/horizon sky (no harsh charcoal!)
    this.tmpColor.copy(this.state.cloudColor).lerp(this.state.skyHorizon, 0.32 + this.state.stormAmt * 0.25);
    this.tmpBaseCol.copy(this.state.cloudColor).lerp(this.state.skyMid, 0.42);
    if (this.state.lightningFlash > 0.05) {
      this.tmpColor.lerp(new THREE.Color('#dbeafe'), this.state.lightningFlash * 0.72);
      this.tmpBaseCol.lerp(new THREE.Color('#93c5fd'), this.state.lightningFlash * 0.65);
    }
    this.cloudTopMat.color.copy(this.tmpColor);
    this.cloudBaseMat.color.copy(this.tmpBaseCol);
    this.cloudTopMat.opacity = THREE.MathUtils.clamp(0.28 + cloudFill * 0.48, 0, 0.76);
    this.cloudBaseMat.opacity = THREE.MathUtils.clamp(0.18 + cloudFill * 0.42, 0, 0.62);
    const cloudScale = 0.88 + cloudFill * 0.52;
    const cloudDrift = Math.max(1.2, this.state.windStrength * 3.8);
    for (const c of this.clouds) {
      c.mesh.scale.setScalar(cloudScale);
      c.mesh.position.x += this.state.windX * cloudDrift * c.speed * safeDt;
      c.mesh.position.z += this.state.windZ * cloudDrift * c.speed * safeDt;
      if (c.mesh.position.x > 220) c.mesh.position.x -= 440;
      if (c.mesh.position.x < -220) c.mesh.position.x += 440;
      if (c.mesh.position.z > 220) c.mesh.position.z -= 440;
      if (c.mesh.position.z < -220) c.mesh.position.z += 440;
    }

    // Rain streaks ONLY visible above surface, outside Sea Cave, and with realistic 10–23° storm slant!
    const showRain = !camUnderwater && !inCave && this.state.rain > 0.04;
    this.rainLines.visible = showRain;
    if (showRain) {
      this.rainMat.opacity = Math.min(0.46, this.state.rain * 0.44);
      const activeCount = Math.floor(this.rainCount * Math.min(1, this.state.rain * 1.1));
      const dropSpeed = 30 + this.state.windStrength * 2.4;
      const tiltMag = Math.min(0.42, this.state.windStrength * 0.062);
      const dxWind = this.state.windX * tiltMag;
      const dzWind = this.state.windZ * tiltMag;
      const streakLen = 1.45 + this.state.rain * 1.25;

      for (let i = 0; i < this.rainCount; i++) {
        if (i >= activeCount) {
          this.rainPos[i * 6 + 1] = -999;
          this.rainPos[i * 6 + 4] = -999;
          continue;
        }
        let oy = this.rainSeeds[i * 3 + 1] - dropSpeed * safeDt;
        const wx = camPos.x + this.rainSeeds[i * 3];
        const wz = camPos.z + this.rainSeeds[i * 3 + 2];
        const surfY = Math.max(waveHeightAt(wx, wz, time, this.state.waveParams), seabedHeight(wx, wz));
        if (oy < surfY) {
          oy = 36 + Math.random() * 14;
          this.rainSeeds[i * 3] = (Math.random() - 0.5) * 90;
          this.rainSeeds[i * 3 + 2] = (Math.random() - 0.5) * 90;
        }
        this.rainSeeds[i * 3 + 1] = oy;
        const px = camPos.x + this.rainSeeds[i * 3];
        const pz = camPos.z + this.rainSeeds[i * 3 + 2];
        if (isInsideCave(px, pz)) {
          this.rainPos[i * 6 + 1] = -999;
          this.rainPos[i * 6 + 4] = -999;
          continue;
        }
        this.rainPos[i * 6] = px;
        this.rainPos[i * 6 + 1] = oy;
        this.rainPos[i * 6 + 2] = pz;
        this.rainPos[i * 6 + 3] = px - dxWind * streakLen;
        this.rainPos[i * 6 + 4] = oy + streakLen;
        this.rainPos[i * 6 + 5] = pz - dzWind * streakLen;
      }
      (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Wind-blown sea spray mist over whitecaps in squall/storm
    const showSpray = !camUnderwater && !inCave && this.state.windStrength > 2.8;
    this.sprayPoints.visible = showSpray;
    if (showSpray) {
      this.sprayMat.opacity = Math.min(0.22, (this.state.windStrength - 2.8) * 0.055);
      for (let i = 0; i < this.sprayCount; i++) {
        let sx = this.sprayPos[i * 3] + this.state.windX * this.state.windStrength * 3.8 * safeDt;
        let sz = this.sprayPos[i * 3 + 2] + this.state.windZ * this.state.windStrength * 3.8 * safeDt;
        if (sx - camPos.x > 60) sx -= 120;
        if (sx - camPos.x < -60) sx += 120;
        if (sz - camPos.z > 60) sz -= 120;
        if (sz - camPos.z < -60) sz += 120;
        const wy = waveHeightAt(sx, sz, time, this.state.waveParams);
        this.sprayPos[i * 3] = sx;
        this.sprayPos[i * 3 + 1] = wy + 0.55 + (i % 7) * 0.45;
        this.sprayPos[i * 3 + 2] = sz;
      }
      (this.sprayPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Lightning bolts during thunderstorm
    if (p.lightningRate > 0.1 && !inCave) {
      this.nextLightningIn -= safeDt;
      if (this.nextLightningIn <= 0) {
        this.nextLightningIn = (60 / p.lightningRate) * (0.45 + Math.random() * 1.15);
        this.triggerLightningNow(camPos);
      }
    }
    if (this.boltTimer > 0) {
      this.boltTimer -= safeDt;
      const bVis = !camUnderwater ? Math.max(0, this.boltTimer / 0.42) : 0;
      const flicker = this.boltTimer > 0.28 ? 1.0 : Math.max(0.35, 0.62 + 0.38 * Math.sin(this.boltTimer * 65));
      this.boltCoreMat.uniforms.uOpacity.value = Math.max(0, bVis * flicker);
      this.boltGlowMat.uniforms.uOpacity.value = Math.max(0, bVis * flicker * 0.78);
    } else {
      this.boltCoreMat.uniforms.uOpacity.value = 0;
      this.boltGlowMat.uniforms.uOpacity.value = 0;
    }
    if (this.state.lightningFlash > 0) {
      this.state.lightningFlash = Math.max(0, this.state.lightningFlash - safeDt * 3.0);
    }
  }

  public dispose(): void {
    this.rainLines.geometry.dispose();
    this.rainMat.dispose();
    this.sprayPoints.geometry.dispose();
    this.sprayMat.dispose();
    this.cloudTex.dispose();
    this.cloudTopMat.dispose();
    this.cloudBaseMat.dispose();
    while (this.boltGroup.children.length > 0) {
      const ch = this.boltGroup.children[0] as THREE.Mesh;
      ch.geometry.dispose();
      this.boltGroup.remove(ch);
    }
    this.boltCoreMat.dispose();
    this.boltGlowMat.dispose();
  }
}
