import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';
import type {
  FishSpeciesSpec,
  MonumentPayload,
  MusicMood,
  NearbyMarkerScreen,
  OceanZone,
  PortfolioData,
  VisitorFishSave,
  WeatherId,
  WorldHudState,
  ZoneId,
} from '../lib/types';
import {coast} from './models/coast'
import {Current,clock} from './current'
import type {Livery} from './models/fishSpecies'
import { FISH_SPECIES, earnedFish, OCEAN_ZONES } from '../lib/portfolioStore';
import { OceanAudio } from '../lib/audio';
import { ColliderRegistry } from './colliders';
import {
  CAVE_CEILING_Y,
  CAVE_CENTER,
  CAVE_ENTRANCE,
  CAVE_FLOOR_Y,
  CAVE_MOUTH_OUTER,
  isInsideCave,
  isInsideCaveTunnel,
  seabedHeight,
  VORTEX_CAPTURE_RADIUS,
  VORTEX_START_RADIUS,
  waveHeightAt,
} from './noise';
import { createProceduralTextures, type ProceduralTexturePack } from './textures';
import { createOceanSurfaceMaterial, createSkyDome, SUN_DIRECTION } from './shaders';
import { createHeroFish, type FishAnimMode, type HeroFishController } from './models/fishSpecies';
import { createOrangeCat, type CatAnimState, type OrangeCatController } from './models/orangeCat';
import { createHarborPierAndBeach, type PierController } from './models/pierAndBeach';
import { createMarineWildlife, type WildlifeController } from './models/wildlife';
import { createReefWorld, type ReefWorldController } from './models/reefWorld';
import { createSeaCave, type SeaCaveController } from './models/seaCave';
import { createMaelstrom, type MaelstromController } from './models/maelstrom';
import { createOctopusShowcase, type OctopusShowcaseController } from './models/octopusShowcase';
import { createMonumentSystem, type MonumentSystem } from './monuments';
import { WeatherSystem } from './weatherSystem';
import { BiosphereSystem } from './biosphere/BiosphereSystem';
import { MARINE_SPECIES_COUNT } from './biosphere/catalog';

export interface OceanWorldCallbacks {
  onProgress: (pct: number, status: string) => void;
  onHudUpdate: (state: WorldHudState) => void;
  onUnlock: (fish: FishSpeciesSpec) => void;
  onOpenMonument: (payload: MonumentPayload) => void;
  onCue: (message: string, accent?: string) => void;
  onWakeBlur: (blurPx: number, darkOverlay: number, bubbleVeil: number) => void;
  onIntroComplete: () => void;
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export class OceanWorld {
  private coast!: ReturnType<typeof coast>;
  private sky!: THREE.Mesh;
  private water!: THREE.Mesh;
  private running = false;
  private observationSubject=''
  private observationPoint=new THREE.Vector3(0,1000,0)
  private slowUntil = 0;
  private boomReady = 0;
  private race = new Current();
  private missions = new Set<string>();
  private earnedCount = 1;
  public style: Livery | null = null;
  public paint(style: Livery | null) {
    this.style = style;
    this.heroFish.paint(style);
    this.persist();
  }
  public get achievements() {
    return Array.from(this.missions);
  }
  public get unlocked() {
    return earnedFish(this.xp,this.coins,this.missions.size);
  }
  public choose(index: number) {
    const s = this.unlocked[index];
    if (!s || this.race.start) return;
    if (this.currentSpecies === s) return;
    this.currentSpecies = s;
    this.heroFish.setSpecies(s.id);
    this.persist();
  }
  public complete(id: string) {
    if (!this.missions.has(id)) {
      this.missions.add(id);
      this.addXpAndCoins(130);
      this.callbacks.onCue('Misi selesai · +130 XP', '#f4d392');
      this.persist();
    }
  }
  public profile() {
    return {
      xp: this.xp,
      coins: this.coins,
      style: this.style,
      missions: this.achievements,
      species: this.currentSpecies.id,
      zones: [...this.visitedZones],
    };
  }
  private persist() {
    try {
      localStorage.setItem('reef.v10', JSON.stringify(this.profile()));
    } catch {}
  }
  public validProgress(input: unknown): input is ReturnType<OceanWorld['profile']> {
    if(!input || typeof input!=='object')return false
    const data=input as ReturnType<OceanWorld['profile']>
    const known=['reef','article','cave','project','race','bio25','bio50','bio100']
    const validList=(a:unknown,allowed:string[])=>Array.isArray(a)&&a.length<=allowed.length&&new Set(a).size===a.length&&a.every(id=>allowed.includes(id))
    if(![data.xp,data.coins].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=100000000))return false
    if(!validList(data.missions,known)||!validList(data.zones,OCEAN_ZONES.map(z=>z.id)))return false
    if(!FISH_SPECIES.some(sp=>sp.id===data.species))return false
    const s=data.style
    return s===null||(!!s && typeof s==='object' && [s.primary,s.secondary,s.accent].every(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c))
      && typeof s.glow==='boolean' && typeof s.charm==='boolean' && ['bars','dots','plain'].includes(s.pattern))
  }
  public restore(data: ReturnType<OceanWorld['profile']>) {
    if(!this.validProgress(data))throw Error('Format progres tidak dikenali.')
    this.missions = new Set(data.missions);
    this.xp = data.xp;
    this.coins = data.coins;
    this.visitedZones = new Set(data.zones);
    this.style = data.style;
    this.heroFish.paint(data.style);
    this.syncSpecies(false, data.species);
    this.persist();
  }
  public travel(id: string) {
    this.race.stop();
    this.autopilotGoal = null;
    this.strandedOn = 'none';
    this.airborne = false;
    this.turnRate = 0;
    this.fishPitch = 0;
    this.running = false;
    this.fishVel.setScalar(0);
    const points: Record<string, number[]> = {
      pier: [-6,-1.65,2,-Math.PI/2],
      villa: [19, 2, 25, -Math.PI / 2],
      kelp:[-66,-9.94,32,0],
      shark:[-24.48,seabedHeight(-24,-48)+1.38,-45.5,0],
      pelagic: [-315, -6, 52, 0],
      trench: [-6, seabedHeight(0, -650) + 6, -642, -0.32],
      storm: [0, 1.2, -1010, 0],
      lagoon: [184, -3, -101, -0.12],
      barrel: [-36, -10, -19, 0],
      cave: [132, -18, -91, 0],
      cascade: [182,-15,-102,-.25],
      amber: [182,-15,-149,0],
      choir: [239,-15,-92,0],
      exit: [119, -17, -101, 2.16],
      reef: [-2, -8, -19, 0],
      race: [-38, -10, -86, 1.02],
    };

    if(id==='kelp')this.wildlife.observeKelp(this.simTime)
    if(id==='shark')this.wildlife.observeShark(this.simTime)
    if (id === 'storm') this.weather.setWeather('thunderstorm', true);
    if (id === 'pelagic') {
      // Approach broadside so the 25 metre animal reads clearly during its pass.
      const a = (this.simTime+2) * 0.083;
      const angle=Math.atan2(36*Math.sin(a),46*Math.cos(a))
      const range=this.camera.aspect<.8?35:21
      points.pelagic = [-315+Math.sin(a)*46+range*Math.sin(angle),-10.85,-2+Math.cos(a)*36+range*Math.cos(angle),angle];
    }
    const [x, y, z, yaw] = points[id];
    this.orbitPitch = id === 'storm' ? 0.6 : id === 'trench' ? 0.42 : id === 'pelagic' ? -0.048 : 0.2;
    this.getQaBridge().placeFish(x, y, z, yaw, true);
    this.running = id === 'villa';
    this.observationSubject=id
    if(['shark','trench','pelagic','reef','lagoon','cave','kelp'].includes(id))this.observationPoint.set(x,y,z)
    else this.observationPoint.y=1000
    if (id === 'storm') {
      this.weather.triggerLightningNow(this.camera.position);
      this.fishVel.z = -7;
    }
    if (id === 'race') {
      this.race.begin();
      this.stingTimer=0;this.slowUntil=0;this.surveyYaw=0;this.cameraMode='third'
      this.callbacks.onCue('Hijau mempercepat, hindari merah', '#5effdc');
    }
  }
  public get racing() {
    return !!this.race.start;
  }
  public get timing() {
    return this.racing ? this.race.status : '';
  }
  public stopRace() {
    this.race.stop();
  }
  // A fixed light count keeps culling from changing program variants at zone boundaries.
  private fixtures: THREE.PointLight[] = [];
  private pool: THREE.PointLight[] = [];
  private collectLights() {
    for (const g of [this.pier.root, this.reefWorld.root]) {
      g.updateMatrixWorld(true);
      g.traverse(o => {
        if (o instanceof THREE.PointLight) this.fixtures.push(o);
      });
    }
    for (const light of this.fixtures) {
      light.getWorldPosition(this.tmpVecA);
      light.removeFromParent();
      light.position.copy(this.tmpVecA);
    }
    for (let i = 0; i < 3; i++) {
      const lamp = new THREE.PointLight(0xffffff, 0);
      this.pool.push(lamp);
      this.scene.add(lamp);
    }
  }
  private cull() {
    const p = this.camera.position;
    this.fixtures.sort((a,b)=>p.distanceToSquared(a.position)-p.distanceToSquared(b.position));
    this.pool.forEach((light,i)=>{
      const source=this.fixtures[i];
      if (!source) return;
      light.color.copy(source.color);
      light.distance=source.distance;
      light.decay=source.decay;
      light.position.copy(source.position);
      light.intensity=source.intensity;
    });
    this.sky.position.copy(p);
    const step = 660 / (this.water.geometry as THREE.PlaneGeometry).parameters.widthSegments;
    this.water.position.set(Math.round(p.x / step) * step, 0, Math.round(p.z / step) * step);
    this.orangeCat.root.visible = p.distanceToSquared(this.orangeCat.root.position) < 28 ** 2;
    this.pier.root.visible = p.length() < 125 && p.y > -7;
    const above = p.y > 1.8;
    this.biosphere.root.visible = !above;
    this.wildlife.root.visible = !above;
    this.water.visible = p.y > -90;
    if (this.phase === 'loading' || this.phase === 'intro') {
      this.coast.root.visible = false;
      this.monuments.root.visible = false;
      this.wildlife.root.visible = false;
      this.biosphere.root.visible = false;
    } else {
      this.coast.root.visible = p.y > -5 || p.lengthSq()>125*125 || this.running;
      this.monuments.root.visible = true;
    }
    this.maelstrom.root.visible = p.length() > 830;
    this.seaCave.root.visible = !above && Math.hypot(p.x - 180, p.z + 118) < 189;
    for (const m of this.monuments.items)
      if (m.group) m.group.visible = (!above || m.worldPos.y > 0) && p.distanceToSquared(m.worldPos) < 32 ** 2;
    for (const m of this.reefWorld.root.children) {
      if (m===this.reefWorld.garden.root)continue;
      if (m.userData.tile) m.visible = (p.x - m.position.x) ** 2 + (p.z - m.position.z) ** 2 < (p.y > 0 ? 242 : this.data.settings.quality==='low'?114:190) ** 2;
      else if (m.name === 'Marine snow') {
        m.visible = !above;
        m.position.set(p.x, Math.min(0, p.y + 15), p.z);
      } else if (m instanceof THREE.Group) m.visible = !above && p.distanceToSquared(m.position) < 95 ** 2;
      else if (m instanceof THREE.InstancedMesh) m.visible = !above && p.length() < 250;
      else if (m instanceof THREE.Mesh && m.material === this.reefWorld.godRayMat)
        m.visible = !above && p.distanceToSquared(m.position) < 58 ** 2;
    }
    this.reefWorld.garden.update(this.camera,this.data.settings.quality);
    for (const c of this.reefWorld.coins) c.mesh.visible = !above && !c.collected && p.distanceToSquared(c.position) < 30 ** 2;
    for (const m of this.wildlife.root.children)
      if (m instanceof THREE.Group) m.visible = p.distanceToSquared(m.position) < 52 ** 2;
    this.race.root.visible = this.phase === 'explore' && p.y < 1.5 && (this.racing||Math.hypot(p.x+24,p.z+26)<12||p.distanceToSquared(this.race.barrel)<12**2);
    this.race.flow.opacity = THREE.MathUtils.smoothstep(this.racing ? 50 : Math.hypot(p.x, p.z), 26, 49);

  }
  private container: HTMLElement;
  private callbacks: OceanWorldCallbacks;
  private data: PortfolioData;
  private audio = new OceanAudio();
  private colliders = new ColliderRegistry();

  private renderer!: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene!: THREE.Scene;
  private octoScene!: THREE.Scene;
  private octoCamera!: THREE.PerspectiveCamera;
  private pmremTarget: THREE.WebGLRenderTarget | null = null;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTexturePack;
  private skyMat!: THREE.ShaderMaterial;
  private oceanMat!: THREE.ShaderMaterial;
  private fog!: THREE.Fog;
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private fishHeadlamp!: THREE.PointLight;

  private pier!: PierController;
  private heroFish!: HeroFishController;
  private orangeCat!: OrangeCatController;
  private reefWorld!: ReefWorldController;
  private seaCave!: SeaCaveController;
  private maelstrom!: MaelstromController;
  private wildlife!: WildlifeController;
  private octopus!: OctopusShowcaseController;
  private monuments!: MonumentSystem;
  private weather!: WeatherSystem;
  private biosphere!: BiosphereSystem;
  private biotaCueShownCount = 0;

  // Particle pools
  private burstPoints!: THREE.Points;
  private burstPos!: Float32Array;
  private burstVel!: Float32Array;
  private burstLife!: Float32Array;
  private burstCount = 96;
  private burstCursor = 0;

  private dropletPoints!: THREE.Points;
  private dropletPos!: Float32Array;
  private dropletVel!: Float32Array;
  private dropletLife!: Float32Array;
  private dropletCount = 72;
  private dropletCursor = 0;

  private splashCrownGroup!: THREE.Group;
  private splashCrownMesh!: THREE.Mesh;
  private splashRingA!: THREE.Mesh;
  private splashRingB!: THREE.Mesh;
  private splashAnimAge = 99;

  // Core simulation state
  private rafId = 0;
  private lastTs = 0;
  private simTime = 0;
  private hudEmitAcc = 0;
  private fpsFrames = 0;
  private fpsAcc = 0;
  private currentFps = 60;
  private lastShadow=0
  private surveyYaw=0
  private limitedFrames=0
  private autoQuality=true
  private disposed = false;

  private phase: WorldHudState['phase'] = 'loading';
  private introProgress = 0;
  private autoPlayTween: gsap.core.Tween | null = null;
  private bumpTriggered = false;
  private splashTriggered = false;
  private wakeNotified = false;
  private lastCatStep = 0;
  private camShake = 0;

  // Camera & fish explore physics
  private cameraMode: 'third' | 'first' = 'third';
  private firstPersonBlend = 0;
  private fishPos = new THREE.Vector3(-0.78, 2.95, 0);
  private fishVel = new THREE.Vector3();
  private fishYaw = 0; // 0 faces -Z
  private fishPitch = 0;
  private turnRate = 0;
  private turnAroundTargetYaw: number | null = null;
  private orbitYawOffset = 0;
  private orbitPitch = 0.24;
  private camDist = 8.4;
  private zoomTarget = 8.4;
  private camPosSmooth = new THREE.Vector3(-6.4, 4.8, 5.6);
  private camLookSmooth = new THREE.Vector3(4.5, 3.0, 0);
  private airborne = false;
  private leapReadyAt = 0;
  private strandedOn: WorldHudState['strandedOn'] = 'none';
  private liftoffSkipHullId: string | undefined;
  private liftoffSkipTimer = 0;

  // Evolution & Ecosystem Gameplay State
  private coins = 0;
  private xp = 0;
  private currentSpecies: FishSpeciesSpec = FISH_SPECIES[0];
  private stingTimer = 0;
  private stingCooldown = 0;
  private chasedByPredator = false;
  private predatorAlertCooldown = 0;
  private inVortex = false;
  private vortexStrength = 0;
  private vortexCaptureTimer = 0;
  private inCave = false;

  // Navigation & interaction
  private visitedZones = new Set<ZoneId>(['pier']);
  private activeZone: OceanZone | null = OCEAN_ZONES[0];
  private nearbyMonument: MonumentPayload | null = null;
  private nearbyPrompt: string | null = null;
  private autopilotGoal: OceanZone | null = null;
  private autopilotAvoidSign = 0;
  private boundaryWarn = false;
  private lastDashSound = 0;
  private inputBlocked = false;

  // Input state
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchRise = 0;
  private touchDash = false;
  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownDist = 0;
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  // Temp colors / vectors (zero per-frame GC!)
  private tmpColorA = new THREE.Color();
  private tmpColorB = new THREE.Color();
  private aboveFogColor = new THREE.Color('#d8b9a4');
  private shallowFogColor = new THREE.Color('#056a9a');
  private midFogColor = new THREE.Color('#003665');
  private abyssFogColor = new THREE.Color('#020e24');
  private caveFogColor = new THREE.Color('#082a42');
  private stormFogColor = new THREE.Color('#0d1d30');
  private biomeTintSmoothed = new THREE.Color('#0c5e7c');
  private tmpVecA = new THREE.Vector3();
  private tmpVecB = new THREE.Vector3();
  private tmpVecC = new THREE.Vector3();
  private tmpVecD = new THREE.Vector3();
  private tmpProj = new THREE.Vector3();

  private deckShade!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private fishShade!: THREE.Mesh;
  private introFishStart = new THREE.Vector3(-0.78, 2.95, 0.0);
  private introFishWater = new THREE.Vector3(-2.6, -9.89, -13.5);
  private readonly zoneStops: Record<ZoneId, { x: number; y: number; z: number; lookX: number; lookY: number; lookZ: number }> = {
    pier: { x: -4.2, y: -3.2, z: 2.0, lookX: 4, lookY: 2.5, lookZ: 0 },
    beach: { x: 14, y: -1.6, z: 16, lookX: 34, lookY: 2.8, lookZ: 10 },
    profile: { x: -2, y: -8.8, z: -19.5, lookX: -2, lookY: -9.8, lookZ: -28 },
    projects: { x: -37, y: -11.0, z: -22, lookX: -62, lookY: -12.8, lookZ: -40 },
    achievements: { x: 34, y: -12.0, z: -40, lookX: 58, lookY: -13.0, lookZ: -42 },
    experiences: { x: -42, y: -11.2, z: 30, lookX: -66, lookY: -13.2, lookZ: 30 },
    education: { x: 64, y: -12.6, z: 66, lookX: 72, lookY: -13.6, lookZ: 46 },
    socials: { x: -1.8, y: -5.4, z: 46.5, lookX: -6, lookY: -3.6, lookZ: 67.2 },
    publications: { x: 0, y: -10.5, z: -48, lookX: 0, lookY: -12.0, lookZ: -64 },
    skills: { x: 0, y: -28.0, z: -78, lookX: 0, lookY: -31.0, lookZ: -104 },
    cave: { x: CAVE_CENTER.x - 1, y: CAVE_FLOOR_Y + 8.5, z: CAVE_CENTER.z + 3, lookX: CAVE_CENTER.x + 3, lookY: CAVE_FLOOR_Y + 3.0, lookZ: CAVE_CENTER.z - 8 },
  };

  constructor(container: HTMLElement, data: PortfolioData, callbacks: OceanWorldCallbacks) {
    this.container = container;
    this.data = data;
    this.callbacks = callbacks;
    this.cameraMode = data.settings.defaultCamera;
    this.firstPersonBlend = this.cameraMode === 'first' ? 1 : 0;
  }

  public async init(): Promise<void> {
    this.callbacks.onProgress(10, 'Menyiapkan mesin WebGL & pencahayaan diorama...');
    await nextFrame();
    if (this.disposed) return;

    const quality = this.data.settings.quality;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: quality !== 'low',
      powerPreference: 'high-performance',
      alpha: false,
      preserveDrawingBuffer: false,
    });
    this.renderer.setPixelRatio(this.renderRatio(quality,width,height))
    this.renderer.setSize(width, height);
    this.renderer.setClearColor('#0c1428', 1);
    this.renderer.shadowMap.enabled = quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.fog = new THREE.Fog('#d8b9a4', 72, 340);
    this.scene.fog = this.fog;

    // Lightweight procedural PMREM environment map so gold coins, brass & ocean metals gleam richly!
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#205a84');
    const envTop = new THREE.Mesh(
      new THREE.SphereGeometry(20, 12, 8),
      new THREE.MeshBasicMaterial({ color: '#fde68a', side: THREE.BackSide })
    );
    envTop.scale.set(1, 0.55, 1);
    envTop.position.y = 10;
    const envBot = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshBasicMaterial({ color: '#0c4a6e', side: THREE.DoubleSide })
    );
    envBot.rotation.x = -Math.PI / 2;
    envBot.position.y = -4;
    envScene.add(envTop, envBot);
    this.pmremTarget = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = this.pmremTarget.texture;
    this.scene.environmentIntensity = 0.36;
    envTop.geometry.dispose();
    (envTop.material as THREE.Material).dispose();
    envBot.geometry.dispose();
    (envBot.material as THREE.Material).dispose();
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.15, 760);
    this.camera.position.copy(this.camPosSmooth);
    this.camera.lookAt(this.camLookSmooth);

    // Dedicated overlay scene for Octopus Wooden Showcase so it NEVER clips into terrain/cave walls!
    this.octoScene = new THREE.Scene();
    this.octoCamera = new THREE.PerspectiveCamera(52, width / height, 0.1, 40);
    this.octoCamera.position.set(0, 0, 0);
    this.octoCamera.lookAt(0, 0, -5);
    this.octoScene.add(new THREE.HemisphereLight('#fde68a', '#0c4a6e', 1.4));
    const octoKey = new THREE.DirectionalLight('#fff7ed', 2.2);
    octoKey.position.set(3, 4, 5);
    this.octoScene.add(octoKey);
    const octoRim = new THREE.DirectionalLight('#38bdf8', 0.9);
    octoRim.position.set(-4, 2, -2);
    this.octoScene.add(octoRim);

    // Rich Bruno Simon warm-key / cool-fill stylized coastal lighting rig
    this.hemiLight = new THREE.HemisphereLight('#a5c8ff', '#2a5a68', 1.25);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#ffd8a8', 2.45);
    this.sunLight.position.set(-55, 58, -62);
    {
      this.sunLight.castShadow = quality!=='low';
      const smSize = quality === 'high' ? 2048 : 1024;
      this.sunLight.shadow.mapSize.set(smSize, smSize);
      this.sunLight.shadow.camera.left = -45;
      this.sunLight.shadow.camera.right = 55;
      this.sunLight.shadow.camera.top = 38;
      this.sunLight.shadow.camera.bottom = -38;
      this.sunLight.shadow.camera.near = 12;
      this.sunLight.shadow.camera.far = 175;
      this.sunLight.shadow.bias = -0.0004;
    }
    this.scene.add(this.sunLight,this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight('#60a5fa', 0.92);
    this.fillLight.position.set(42, -22, 48);
    this.scene.add(this.fillLight);

    // Fish headlamp glow (intensifies in deep Abyssal Trench & Sea Cave!)
    this.fishHeadlamp = new THREE.PointLight('#67e8f9', 0, 32, 1.4);
    this.scene.add(this.fishHeadlamp);

    this.setupComposer(quality, width, height);

    this.callbacks.onProgress(24, 'Melukis tekstur kayu, pantai, sisik & bulu si Oyen...');
    await nextFrame();
    if (this.disposed) return;
    this.textures = createProceduralTextures();

    this.skyMat = createSkyDome();
    this.sky=new THREE.Mesh(new THREE.SphereGeometry(560,28,18),this.skyMat);this.scene.add(this.sky);

    this.oceanMat = createOceanSurfaceMaterial();
    const waterSegs = quality === 'low' ? 112 : quality === 'medium' ? 148 : 192;
    const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(660, 660, waterSegs, waterSegs), this.oceanMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.renderOrder = 1;
    this.water=waterMesh;this.scene.add(waterMesh);

    this.callbacks.onProgress(42, 'Membangun pantai berombak, dermaga, mercusuar & perahu...');
    await nextFrame();
    if (this.disposed) return;

    this.colliders.clear();
    this.pier = createHarborPierAndBeach(this.textures, this.colliders, this.data.profile.name, this.data.profile.role);
    this.reefWorld = createReefWorld(this.textures, this.colliders, quality);
    this.coast=coast(this.textures,this.reefWorld.seabedMat)
    this.scene.add(this.pier.root,this.coast.root,this.race.root);

    this.heroFish = createHeroFish(this.textures, this.data.profile.fishPalette,this.reefWorld.seabedMat);
    this.heroFish.root.position.set(this.introFishStart.x, this.pier.deckY + 0.34, this.introFishStart.z);
    this.scene.add(this.heroFish.root);

    this.orangeCat = createOrangeCat(this.textures);
    this.orangeCat.root.position.set(17.5, this.pier.deckY, 0);
    this.orangeCat.root.rotation.y = Math.PI / 2; // faces -X toward stranded fish
    this.scene.add(this.orangeCat.root);
    const shadeCanvas=document.createElement('canvas')
    shadeCanvas.width=shadeCanvas.height=96
    const pen=shadeCanvas.getContext('2d')!
    const shade=pen.createRadialGradient(48,48,0,48,48,48)
    shade.addColorStop(0,'rgba(44,17,4,.66)')
    shade.addColorStop(.5,'rgba(44,17,4,.32)')
    shade.addColorStop(1,'rgba(44,17,4,0)')
    pen.fillStyle=shade;pen.fillRect(0,0,96,96)
    this.deckShade=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
      map:new THREE.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false
    }))
    this.deckShade.rotation.x=-Math.PI/2
    this.deckShade.scale.set(2.15,1,1)
    this.fishShade=this.deckShade.clone()
    this.fishShade.scale.set(.68,1.52,1)
    this.fishShade.rotation.order='YXZ';this.fishShade.rotation.y=.98
    this.scene.add(this.deckShade,this.fishShade)

    this.callbacks.onProgress(60, 'Membentuk terumbu alami, kapal karam & goa rahasia...');
    await nextFrame();
    if (this.disposed) return;

    this.scene.add(this.reefWorld.root);

    this.seaCave = createSeaCave(this.textures, this.colliders);
    this.scene.add(this.seaCave.root);

    this.maelstrom = createMaelstrom(this.textures);
    this.scene.add(this.maelstrom.root);

    this.callbacks.onProgress(78, `Menghidupkan ${MARINE_SPECIES_COUNT} spesies biota laut, musik & cuaca dinamis...`);
    await nextFrame();
    if (this.disposed) return;

    this.weather = new WeatherSystem(quality, this.textures.softPuffSprite, (distMeters, intensity) => {
      this.audio.playThunderDelayed(distMeters, intensity);
      this.camShake = Math.max(this.camShake, Math.min(0.45, 18 / Math.max(45, distMeters)));
    });
    this.scene.add(this.weather.root);

    this.wildlife = createMarineWildlife(this.data.publications || [],this.textures,this.reefWorld.seabedMat);
    this.scene.add(this.wildlife.root);

    this.biosphere = new BiosphereSystem(this.textures.softPuffSprite, this.textures.glowSprite, quality);
    this.biosphere.range=quality==='low'?49:quality==='medium'?61:78;
    this.scene.add(this.biosphere.root);

    this.monuments = createMonumentSystem(this.textures, this.data, this.wildlife.messengers);
    this.scene.add(this.monuments.root);

    this.octopus = createOctopusShowcase(this.textures);
    this.octoScene.add(this.octopus.root);

    this.initBurstParticles();

    this.callbacks.onProgress(94, 'Mengompilasi shader & bloom...');
    await nextFrame();
    if (this.disposed) return;

    this.collectLights();
    this.scene.traverse(m=>{if(m instanceof THREE.InstancedMesh)m.computeBoundingSphere()})
    this.cull()
    this.renderer.domElement.addEventListener('webglcontextrestored',()=>this.onResize())
    this.renderer.info.autoReset=false
    await this.renderer.compileAsync(this.scene, this.camera);
    if(this.disposed)return;
    this.renderFrame();

    this.bindEvents();
    this.callbacks.onProgress(100, 'Siap!');
    this.lastTs = performance.now();
    this.tick(this.lastTs);
  }

  private setupComposer(quality: 'high' | 'medium' | 'low', w: number, h: number): void {
    this.composer?.passes.forEach(p=>p.dispose());this.composer?.dispose();
    this.composer = null;
    this.bloomPass = null;
    if (quality === 'low') {
      return;
    }
    const composer = new EffectComposer(this.renderer);
    composer.setPixelRatio(this.renderer.getPixelRatio());
    composer.setSize(w, h);
    composer.addPass(new RenderPass(this.scene, this.camera));
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      quality === 'high' ? 0.16 : 0.12,
      0.38,
      0.97
    );
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    this.composer = composer;
    this.bloomPass = bloom;
  }

  private renderFrame(): void {
    if (this.renderer.getContext().isContextLost()) return;
    this.renderer.info.reset();if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    // Render Octopus wooden showcase board cleanly on top of depth buffer so coral/walls never clip through!
    if (this.octopus && this.octopus.root.visible) {
      const prevAuto = this.renderer.autoClear;
      try {
        this.renderer.autoClear = false;
        this.renderer.clearDepth();
        this.renderer.render(this.octoScene, this.octoCamera);
      } finally {
        this.renderer.autoClear = prevAuto;
      }
    }
  }

  private initBurstParticles(): void {
    this.burstPos = new Float32Array(this.burstCount * 3);
    this.burstVel = new Float32Array(this.burstCount * 3);
    this.burstLife = new Float32Array(this.burstCount);
    for (let i = 0; i < this.burstCount; i++) this.burstPos[i * 3 + 1] = -999;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.burstPos, 3));
    this.burstPoints = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ map: this.textures.bubbleSprite, size: 0.32, transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    this.burstPoints.frustumCulled = false;
    this.scene.add(this.burstPoints);

    this.dropletPos = new Float32Array(this.dropletCount * 3);
    this.dropletVel = new Float32Array(this.dropletCount * 3);
    this.dropletLife = new Float32Array(this.dropletCount);
    for (let i = 0; i < this.dropletCount; i++) this.dropletPos[i * 3 + 1] = -999;
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(this.dropletPos, 3));
    this.dropletPoints = new THREE.Points(
      dGeo,
      new THREE.PointsMaterial({ map: this.textures.dropletSprite, color: '#f8fafc', size: 0.13, transparent: true, opacity: 0.9, depthWrite: false })
    );
    this.dropletPoints.frustumCulled = false;
    this.scene.add(this.dropletPoints);

    this.splashCrownGroup = new THREE.Group();
    this.splashCrownGroup.visible = false;
    const crownGeo = new THREE.CylinderGeometry(0.95, 0.36, 0.72, 28, 3, true);
    const cp = crownGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) {
      const vx = cp.getX(i), vy = cp.getY(i), vz = cp.getZ(i);
      const tTop = THREE.MathUtils.clamp((vy + 0.36) / 0.72, 0, 1);
      const ang = Math.atan2(vz, vx);
      const scallop = 1.0 + Math.sin(ang * 9) * 0.18 * tTop + Math.cos(ang * 5) * 0.08 * tTop;
      const flare = 1.0 + tTop * tTop * 0.28;
      cp.setXYZ(i, vx * flare * scallop, vy + 0.36 + Math.sin(ang * 9) * 0.12 * tTop, vz * flare * scallop);
    }
    crownGeo.computeVertexNormals();
    this.splashCrownMesh = new THREE.Mesh(
      crownGeo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { uOpacity: { value: 0.55 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uOpacity;
          varying vec2 vUv;
          void main() {
            float rim = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.28, vUv.y);
            float wisps = 0.55 + 0.45 * sin(vUv.x * 56.548);
            float a = rim * wisps * uOpacity;
            if (a < 0.01) discard;
            gl_FragColor = vec4(mix(vec3(0.72, 0.90, 0.98), vec3(0.96, 0.99, 1.0), vUv.y), a);
          }
        `,
      })
    );
    this.splashRingA = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.64, 28),
      new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false })
    );
    this.splashRingA.rotation.x = -Math.PI / 2;
    this.splashRingA.position.y = 0.06;
    this.splashRingB = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 0.94, 28),
      new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
    );
    this.splashRingB.rotation.x = -Math.PI / 2;
    this.splashRingB.position.y = 0.05;
    this.splashCrownGroup.add(this.splashCrownMesh, this.splashRingA, this.splashRingB);
    this.scene.add(this.splashCrownGroup);
  }

  private triggerSplashCrown(x: number, z: number): void {
    this.splashCrownGroup.position.set(x, waveHeightAt(x, z, this.simTime, this.weather.state.waveParams) + 0.05, z);
    this.splashCrownGroup.visible = true;
    this.splashAnimAge = 0;
    for (let k = 0; k < 56; k++) {
      const i = (this.dropletCursor + k) % this.dropletCount;
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.3 + Math.random() * 0.8;
      this.dropletPos[i * 3] = x + Math.cos(ang) * rad;
      this.dropletPos[i * 3 + 1] = 0.25 + Math.random() * 0.35;
      this.dropletPos[i * 3 + 2] = z + Math.sin(ang) * rad;
      const spd = 1.4 + Math.random() * 3.0;
      this.dropletVel[i * 3] = Math.cos(ang) * spd;
      this.dropletVel[i * 3 + 1] = 3.5 + Math.random() * 4.2;
      this.dropletVel[i * 3 + 2] = Math.sin(ang) * spd;
      this.dropletLife[i] = 0.65 + Math.random() * 0.5;
    }
    this.dropletCursor = (this.dropletCursor + 56) % this.dropletCount;
    (this.dropletPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  private spawnBurst(origin: THREE.Vector3, count: number, spread: number, upBias: number): void {
    for (let k = 0; k < count; k++) {
      const i = (this.burstCursor + k) % this.burstCount;
      this.burstPos[i * 3] = origin.x + (Math.random() - 0.5) * 0.55;
      this.burstPos[i * 3 + 1] = Math.min(-0.2, origin.y + (Math.random() - 0.5) * 0.25);
      this.burstPos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.55;
      this.burstVel[i * 3] = (Math.random() - 0.5) * spread;
      this.burstVel[i * 3 + 1] = upBias + Math.random() * spread * 0.6;
      this.burstVel[i * 3 + 2] = (Math.random() - 0.5) * spread;
      this.burstLife[i] = 0.55 + Math.random() * 0.65;
    }
    this.burstCursor = (this.burstCursor + count) % this.burstCount;
    (this.burstPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  // ── Public API ──
  public startAutoIntro(): void {
    this.audio.unlock();
    this.autoPlayTween?.kill();
    this.phase = 'intro';
    this.introProgress = 0;
    this.bumpTriggered = false;
    this.splashTriggered = false;
    this.wakeNotified = false;
    this.lastCatStep = 0;
    this.camPosSmooth.copy(this.camera.position)
    this.camera.getWorldDirection(this.camLookSmooth).multiplyScalar(5).add(this.camera.position)
    const proxy = { p: 0 };
    this.autoPlayTween = gsap.to(proxy, {
      p: 1,
      duration: 5.8,
      ease: 'none',
      onUpdate: () => {
        this.introProgress = proxy.p;
      },
      onComplete: () => {
        this.enterExploreMode();
      },
    });
  }

  public skipIntro(): void {
    this.audio.unlock();
    this.autoPlayTween?.kill();
    this.introProgress = 1;
    this.fishPos.copy(this.introFishWater);
    this.fishYaw = -0.05;
    this.fishPitch = -0.05;
    this.fishVel.set(0, 0, -4.0);
    this.enterExploreMode();
  }

  public replayIntro(): void {
    this.stopRace();this.running=false;this.heroFish.setSpecies("clownfish");this.coast.player.root.visible=false
    this.autoPlayTween?.kill();
    this.autopilotGoal = null;
    this.octopus.hide();
    this.inVortex = false;
    this.vortexCaptureTimer = 0;
    this.phase = 'intro';
    this.introProgress = 0;
    this.startAutoIntro();
  }

  public respawnToLagoon(): void {
    this.stopRace();this.running=false;
    this.autopilotGoal = null;
    this.inVortex = false;
    this.vortexCaptureTimer = 0;
    this.fishPos.copy(this.introFishWater);
    this.fishVel.set(0, 0, -2.5);
    this.fishYaw = 0;
    this.fishPitch = 0;
    this.strandedOn = 'none';
    this.callbacks.onCue('Kembali ke laguna dekat dermaga!', '#38bdf8');
  }

  public setOctopusShowcaseOpen(open: boolean,duo=false): void {
    if (open) {
      this.octopus.show(duo);
      this.audio.playOctopusReveal(true);
    } else if (this.octopus.isShowing()) {
      this.octopus.hide();
      this.audio.playOctopusReveal(false);
    }
  }

  public exportPhoto(){
    const r=this.renderer,gl=r.getContext()
    if(gl.isContextLost()||this.racing)return null
    const size=r.getSize(new THREE.Vector2()),ratio=r.getPixelRatio()
    const aspect=this.camera.aspect
    const max=this.data.settings.quality==='low'?1920:3840
    const width=Math.floor(Math.min(max,max*aspect,r.capabilities.maxTextureSize,Math.sqrt(max*max*9/16*aspect)))
    const height=Math.floor(width/aspect)
    if(width<1||height<1||height>r.capabilities.maxTextureSize)return null
    try{
      // Render the actual scene once, skipping the bloom chain and its extra framebuffers.
      r.setDrawingBufferSize(width,height,1)
      r.render(this.scene,this.camera)
      const src=r.domElement.toDataURL('image/jpeg',.94)
      return src.startsWith('data:image/jpeg')?{src,width,height}:null
    }catch{return null}
    finally{
      r.setDrawingBufferSize(size.x,size.y,ratio)
      if(!gl.isContextLost())this.renderFrame()
    }
  }

  public captureSnapshotDataUrl(): string {
    try {
      this.renderFrame();
      return this.renderer.domElement.toDataURL('image/jpeg', 0.72);
    } catch {
      return '';
    }
  }

  public getProgressSave(): { xp: number; coins: number; species: FishSpeciesSpec; discoveredZones: ZoneId[] } {
    return {
      xp: this.xp,
      coins: this.coins,
      species: this.currentSpecies,
      discoveredZones: Array.from(this.visitedZones),
    };
  }

  public applyVisitorSave(save: VisitorFishSave): void {
    this.xp = Math.max(0, save.xp);
    this.coins = Math.max(0, save.coins);
    save.discoveredZones.forEach((z) => this.visitedZones.add(z));
    this.syncSpecies(false, save.speciesId);
    this.emitHud(true);
  }

  private syncSpecies(announce:boolean,selected?:string): void {
    const available=this.unlocked
    if(!announce){
      // Old saves may reference a fish that was auto-equipped under the old rules.
      const active=available.find(sp=>sp.id===selected)??FISH_SPECIES[0]
      this.currentSpecies=active
      this.heroFish.setSpecies(active.id)
    }else if(available.length>this.earnedCount){
      this.audio.playLevelUp()
      this.callbacks.onUnlock(available[available.length-1])
    }
    this.earnedCount=available.length
  }

  private addXpAndCoins(xpDelta: number, coinDelta = 0): void {
    this.xp += xpDelta;
    this.coins += coinDelta;
    this.syncSpecies(true);this.persist();
  }

  private enterExploreMode(): void {
    if (this.phase === 'explore') return;
    this.heroFish.setSpecies(this.currentSpecies.id);this.autoPlayTween?.kill();
    this.phase = 'explore';
    this.introProgress = 1;
    this.fishPos.copy(this.introFishWater);
    this.fishVel.set(0, 0, -4.5);
    this.fishYaw = -0.04;
    this.fishPitch = -0.04;
    this.orbitYawOffset = 0;
    this.orbitPitch = 0.324;
    this.callbacks.onWakeBlur(0, 0, 0);
    this.callbacks.onIntroComplete();
    this.callbacks.onCue('Berenang bebas · buka peta', '#38bdf8');
    this.emitHud(true);
  }

  public toggleCameraMode(): 'third' | 'first' {
    this.cameraMode = this.cameraMode === 'third' ? 'first' : 'third';
    this.callbacks.onCue(this.cameraMode === 'first' ? 'Kamera: POV Ikan (1P)' : 'Kamera: Tampak Ikan (3P)', '#38bdf8');
    this.emitHud(true);
    return this.cameraMode;
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const m = this.audio.toggleMute();
    this.emitHud(true);
    return m;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.audio.unlock();
    this.audio.setMusicEnabled(enabled);
    this.emitHud(true);
  }

  public setMusicVolume(vol: number): void {
    this.audio.unlock();
    this.audio.setMusicVolume(vol);
    this.emitHud(true);
  }

  public setMusicMood(mood: MusicMood): void {
    this.audio.unlock();
    this.audio.setMusicMood(mood);
    this.emitHud(true);
  }

  public setWeather(id: WeatherId, instant = false): void {
    this.audio.unlock();
    this.weather.setWeather(id, instant);
    this.callbacks.onCue(`Cuaca: ${this.weather.state.label}`, '#38bdf8');
    this.emitHud(true);
  }

  public setWeatherAuto(auto: boolean): void {
    this.weather.setAutoCycle(auto);
    this.emitHud(true);
  }

  public triggerLightningDemo(): void {
    this.audio.unlock();
    this.camera.getWorldDirection(this.tmpVecD);
    this.weather.triggerLightningNow(this.camera.position, this.tmpVecD);
  }

  /**
   * Read-only telemetry & positioning helper exposed strictly when URL contains `?qa=1`.
   * Leaves normal gameplay completely untouched and never runs for real visitors.
   */
  public getQaBridge() {
    const projectToScreen = (x: number, y: number, z: number) => {
      this.tmpProj.set(x, y, z).project(this.camera);
      const rect = this.renderer.domElement.getBoundingClientRect();
      return {
        x: rect.left + (this.tmpProj.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-this.tmpProj.y * 0.5 + 0.5) * rect.height,
        ndcZ: this.tmpProj.z,
      };
    };
    return {
      travel:(id:string)=>this.travel(id),
      skip:()=>this.skipIntro(),
      open:(kind:'project'|'publication')=>this.callbacks.onOpenMonument(kind==='project'?{kind,data:this.data.projects[0]}:{kind,data:this.data.publications[0]}),
      stats:()=>this.profile(),
      setQuality:(quality:'high'|'medium'|'low')=>this.setQuality(quality),
      getState: () => ({
        fps:this.currentFps,calls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,quality:this.data.settings.quality,land:this.running,slow:this.slowUntil>performance.now(),race:this.race.progress,lap:this.race.lap,gate:this.race.gate,lane:this.race.lane,clears:this.race.clears,hits:this.race.hits,
        phase: this.phase,
        weather: this.weather.state.id,
        stormAmt: this.weather.state.stormAmt,
        lightningFlash: this.weather.state.lightningFlash,
        inCave: this.inCave,
        inVortex: this.inVortex,
        vortexStrength: this.vortexStrength,
        stung: this.stingTimer > 0,
        stingTimer: this.stingTimer,
        chased: this.chasedByPredator,
        cameraMode: this.cameraMode,
        fishPos: { x: this.fishPos.x, y: this.fishPos.y, z: this.fishPos.z },
        fishVel: { x: this.fishVel.x, y: this.fishVel.y, z: this.fishVel.z },
        cameraPos: { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z },
        autopilot: this.autopilotGoal?.id ?? null,
        nearbyMonument: this.nearbyMonument?.kind ?? null,
        speciesCount: MARINE_SPECIES_COUNT,
        biotaDiscovered: this.biosphere.getDiscoveredCount(),
        waterSegments: this.data.settings.quality === 'low' ? 112 : this.data.settings.quality === 'medium' ? 148 : 192,
        rain: this.weather.state.rain,
        windStrength: this.weather.state.windStrength,
        waveAmp: this.weather.state.waveParams.waveAmp,
        rainVisible: !this.isCameraUnderwater(this.simTime) && !this.inCave && this.weather.state.rain > 0.04,
        camUnderwater: this.isCameraUnderwater(this.simTime),
        splashVisible: this.splashCrownGroup.visible,
        musicEnabled: this.audio.isMusicEnabled(),
        muted: this.audio.isMuted(),
      }),
      getEntities: () => ({
        jellies: this.wildlife.getJellyInfos(),
        bioHazards: this.biosphere.getHazardInfos(),
        predators: this.wildlife.getPredatorInfos(),
        messengers: this.wildlife.messengers.map((m) => ({
          id: m.id,
          kind: m.kind,
          title: m.publication.title,
          x: m.position.x,
          y: m.position.y,
          z: m.position.z,
          screen: projectToScreen(m.position.x, m.position.y, m.position.z),
        })),
        socials: this.monuments.items
          .filter((m) => m.payload.kind === 'social')
          .map((m) => ({ id: m.id, label: m.label, x: m.worldPos.x, y: m.worldPos.y, z: m.worldPos.z, screen: projectToScreen(m.worldPos.x, m.worldPos.y, m.worldPos.z) })),
      }),
      placeFish: (x: number, y: number, z: number, yaw?: number, snapCam = false) => {
        this.autopilotGoal = null;
        this.fishPos.set(x, y, z);
        this.fishVel.set(0, 0, 0);
        if (typeof yaw === 'number') this.fishYaw = yaw;
        this.orbitYawOffset = 0;
        if (snapCam) {
          const totalYaw = this.fishYaw + this.orbitYawOffset;
          const dist = this.camDist * (0.88 + this.currentSpecies.scale * 0.25);
          this.camPosSmooth.set(
            x + Math.sin(totalYaw) * Math.cos(this.orbitPitch) * dist,
            Math.max(seabedHeight(x, z) + 1.2, y + Math.sin(this.orbitPitch) * dist),
            z + Math.cos(totalYaw) * Math.cos(this.orbitPitch) * dist
          );
          this.camLookSmooth.set(x - Math.sin(this.fishYaw) * 2.0, y + 0.35, z - Math.cos(this.fishYaw) * 2.0);
          this.camera.position.copy(this.camPosSmooth);
          this.camera.lookAt(this.camLookSmooth);
        }
      },
      setCameraPitchYaw: (pitch: number, yawOffset = 0) => {
        this.orbitPitch = pitch;
        this.orbitYawOffset = yawOffset;
      },
      triggerLightning: () => this.triggerLightningDemo(),
      clearStingCooldown: () => { this.stingCooldown = 0; this.stingTimer = 0; },
      setFishVelocity: (vx: number, vy: number, vz: number) => { this.fishVel.set(vx, vy, vz); },
      setWeatherInstant: (id: WeatherId) => this.weather.setWeather(id, true),
    };
  }

  public getDiscoveredBiotaIds(): Set<string> {
    return this.biosphere.getDiscoveredIds();
  }

  public getBiotaCounts(): { discovered: number; total: number; liveOrganisms: number } {
    return {
      discovered: this.biosphere.getDiscoveredCount(),
      total: this.biosphere.getTotalSpeciesCount(),
      liveOrganisms: this.biosphere.getLiveOrganismCount(),
    };
  }

  // Keep post-processing targets within a pixel budget, including when rotating a phone.
  private renderRatio(q:'low'|'medium'|'high',width:number,height:number){
    const budget=q==='low'?920000:q==='medium'?2150000:this.autoQuality?4147200:8294400
    return Math.min(window.devicePixelRatio||1,q==='low'?.84:q==='medium'?1.25:2,Math.sqrt(budget/Math.max(1,width*height)),this.renderer.capabilities.maxTextureSize/Math.max(width,height))
  }

  public get diagnostics(){
    const {width,height}=this.renderer.domElement
    return {auto:this.autoQuality,fps:this.currentFps,width,height,quality:this.data.settings.quality}
  }

  public enableAdaptiveQuality(){
    this.autoQuality=true
    this.limitedFrames=0
    this.onResize()
  }

  public setQuality(q: 'high' | 'medium' | 'low', adaptive=false): void {
    this.autoQuality=adaptive
    this.data.settings.quality = q;
    const n=q==='high'?192:q==='medium'?148:112
    this.water.geometry.dispose();this.water.geometry=new THREE.PlaneGeometry(660,660,n,n)
    if(!adaptive)this.sunLight.castShadow=q!=='low'
    this.biosphere.range=q==='low'?49:q==='medium'?61:78
    for(const m of this.reefWorld.root.children)if(m instanceof THREE.InstancedMesh){
      m.userData.capacity??=m.count;m.count=Math.floor(m.userData.capacity*(q==='low'?.38:q==='medium'?.7:1))
    }
    this.renderer.setPixelRatio(this.renderRatio(q,this.container.clientWidth||innerWidth,this.container.clientHeight||innerHeight))
    if(adaptive){
      // Keep the same render target and lighting defines during play. Changing
      // shadow support or output color space recompiles every visible material.
      this.composer?.setPixelRatio(this.renderer.getPixelRatio())
      if(this.bloomPass)this.bloomPass.enabled=q!=='low'
      return
    }
    this.renderer.shadowMap.enabled = q !== 'low';
    this.sunLight.shadow.mapSize.setScalar(q==='high'?2048:1024);
    this.renderer.shadowMap.needsUpdate=q!=='low';
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.setupComposer(q, w, h);
  }

  public updatePortfolioData(data: PortfolioData): void {
    this.data = data;
    this.heroFish.setPalette(data.profile.fishPalette);
    this.pier.setSignName(data.profile.name, data.profile.role);
    this.setQuality(data.settings.quality);
    this.monuments.rebuild(data, this.wildlife.messengers);
  }

  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
    if (blocked) {
      this.keys.clear();
      this.dragging = false;
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchRise = 0;
      this.touchDash = false;
    }
  }

  public swimToZone(zoneId: ZoneId): void {
    const zone = OCEAN_ZONES.find((z) => z.id === zoneId);
    if (!zone) return;
    this.audio.unlock();
    this.stopRace()
    if(this.running){this.respawnToLagoon()}
    if (this.phase !== 'explore') this.skipIntro();
    if(this.inCave&&zoneId!=='cave'&&this.fishPos.x>157)this.travel('exit')
    this.autopilotGoal = zone;
    this.autopilotAvoidSign = 0;
    this.callbacks.onCue(`Berenang ke ${zone.label}...`, zone.color);
    this.emitHud(true);
  }

  public setTouchInput(moveX: number, moveY: number, rise: number, dash: boolean): void {
    this.touchMoveX = moveX;
    this.touchMoveY = moveY;
    this.touchRise = rise;
    this.touchDash = dash;
    if (Math.abs(moveX) > 0.1 || Math.abs(moveY) > 0.1) this.autopilotGoal = null;
  }

  public interactNearest(): void {
    if (this.nearbyMonument&&!this.racing) {
      this.audio.playBubble(0.16);
      this.callbacks.onOpenMonument(this.nearbyMonument);
    }
  }

  public openMonumentById(id: string): void {
    const found = this.monuments.items.find((m) => m.id === id);
    if (found) {
      this.audio.playBubble(0.16);
      this.callbacks.onOpenMonument(found.payload);
    }
  }

  public resetCoins(): void {
    this.coins = 0;
    this.missions.clear();this.xp = 0;
    this.syncSpecies(false);
    this.persist();
    this.reefWorld.resetCoins();
    this.emitHud(true);
  }

  private applyIntroState(p: number, time: number, dt: number): void {
    const deckY = this.pier.deckY;
    let fishMode: FishAnimMode = 'flop';
    let catState: CatAnimState = 'run';
    let catPhase = 0;
    let blink = 0;

    // 1. Oyen runs naturally from beach end of pier (x=17.5 -> 0.48), crouches briefly, nudges fish!
    const catRunStart = 2.12;
    const catStopX = .72;
    let catX = catRunStart;
    if (p < 0.36) {
      const t = p / 0.36;
      catX = THREE.MathUtils.lerp(catRunStart, catStopX, t * t * (3 - 2 * t));
      catState = 'stalk';
      catPhase = catRunStart - catX; // displacement drives real gallop cycle (ZERO sliding!)
      if (catPhase - this.lastCatStep > .39) {
        this.lastCatStep = catPhase;
        this.audio.playCatStep();
      }
    } else if (p < 0.45) {
      catX = THREE.MathUtils.lerp(catStopX,.62,THREE.MathUtils.smoothstep(p,.36,.45));
      catState = 'crouch';
      catPhase = (p - 0.36) / 0.09;
    } else if (p < 0.56) {
      const t = (p - 0.45) / 0.11;
      catX=.62-.59*THREE.MathUtils.smoothstep(t,0,.4)-.35*THREE.MathUtils.smoothstep(t,.4,1);
      catState = 'lunge';
      catPhase = t;
    } else {
      catX = -.32;
      catState = 'watch';
      catPhase = 1;
    }
    this.orangeCat.root.position.set(catX, deckY, 0);
    this.orangeCat.root.rotation.y = Math.PI / 2;

    // 2. Stranded fish -> bumped off edge -> dive into rolling waves -> wake underwater!
    if (p < 0.49) {
      this.fishPos.set(this.introFishStart.x, deckY + 0.27, 0);
      this.fishYaw = .98+Math.sin(time*1.4)*.036;
      this.fishPitch = 0;
      fishMode = 'flop';
      this.phase = 'intro';
    } else if (p < 0.77) {
      const t = (p - 0.49) / 0.28;
      const x = THREE.MathUtils.lerp(this.introFishStart.x, -5.0, t);
      const z = THREE.MathUtils.lerp(0.0, -2.2, t);
      const arcY = (1 - t) * (1 - t) * (deckY + 0.27) + 2 * (1 - t) * t * 4.38 + t * t * -0.4;
      this.fishPos.set(x, arcY, z);
      this.fishYaw = THREE.MathUtils.lerp(.98,1.37,t);
      this.fishPitch = THREE.MathUtils.lerp(0.32, -0.92, t);
      fishMode = 'fall';
      this.phase = 'intro';
    } else if (p < 0.89) {
      const t = (p - 0.77) / 0.12;
      const e = 1 - Math.pow(1 - t, 3);
      this.fishPos.set(
        THREE.MathUtils.lerp(-5.0, this.introFishWater.x, e),
        THREE.MathUtils.lerp(-0.4, this.introFishWater.y, e),
        THREE.MathUtils.lerp(-2.2, this.introFishWater.z, e)
      );
      this.fishYaw = -0.1;
      this.fishPitch = THREE.MathUtils.lerp(-0.8, -0.05, e);
      fishMode = 'wake';
      blink = 0.92;
      this.phase = 'intro';
    } else {
      const t = (p - 0.89) / 0.11;
      this.fishPos.copy(this.introFishWater);
      this.fishYaw = -0.08 + Math.sin(time * 0.9) * 0.04;
      this.fishPitch = -0.04;
      fishMode = 'wake';
      blink = Math.max(0, 1 - t * 1.4);
      this.phase = 'waking';
    }

    if (p >= 0.49 && !this.bumpTriggered) {
      this.bumpTriggered = true;
      this.camShake = 0.105;
      this.audio.playCatBump();

    }
    if (p >= 0.755 && !this.splashTriggered) {
      this.splashTriggered = true;
      this.camShake = 0.145;
      this.audio.playSplash(1.1);
      this.triggerSplashCrown(-5.0, -2.2);
      this.spawnBurst(new THREE.Vector3(-5.0, -0.65, -2.2), 28, 3.8, 0.6);

    }
    if (p >= 0.895 && !this.wakeNotified) {
      this.wakeNotified = true;

    }

    this.heroFish.root.visible = true;this.heroFish.root.scale.setScalar(2.6-1.6*THREE.MathUtils.smoothstep(p,.63,.82));
    this.heroFish.root.position.copy(this.fishPos);
    this.heroFish.root.rotation.order = 'YXZ';
    this.heroFish.root.rotation.set(this.fishPitch,this.fishYaw,0);
    this.heroFish.update(time, p > 0.49 ? 10 : 1, 0, fishMode, blink);
    this.orangeCat.update(time, catState, catPhase);

    if (p < 0.49) {
      const t = p / 0.49;
      const tall=this.camera.aspect<.85,s=THREE.MathUtils.smoothstep(t,0,1)
      this.tmpVecA.set(THREE.MathUtils.lerp(tall?-4.7:-2.34,-1.67,s),deckY+1.46-.54*s,THREE.MathUtils.lerp(tall?4.58:3.6,tall?3.7:2.42,s))
      this.tmpVecB.set(THREE.MathUtils.lerp(tall?.02:-.78,-.31,s),deckY+THREE.MathUtils.lerp(tall?1.27:.64,.5,s),THREE.MathUtils.lerp(tall?0:-.78,0,s));
    } else if (p < 0.77) {
      const t = (p - 0.49) / 0.28;
      this.tmpVecA.set(THREE.MathUtils.lerp(-1.67, -7.2, t), THREE.MathUtils.lerp(deckY+.92, 2.0, t), THREE.MathUtils.lerp(this.camera.aspect<.85?3.7:2.42, 3.4, t));
      this.tmpVecB.copy(this.fishPos);
    } else {
      const t = (p - 0.77) / 0.23;
      const e = 1 - Math.pow(1 - t, 3);
      this.tmpVecA.set(
        THREE.MathUtils.lerp(-7.2, this.introFishWater.x -.06, e),
        THREE.MathUtils.lerp(2.0, this.introFishWater.y + .64, e),
        THREE.MathUtils.lerp(3.4, this.introFishWater.z + (this.camera.aspect<.85?2.3:1.73), e)
      );
      this.tmpVecB.copy(this.fishPos).add(this.tmpVecD.set(0, 0.15, -3.5 * e));
    }

    const posA = 1 - Math.exp(-7.5 * Math.max(dt, 0.001));
    this.camPosSmooth.lerp(this.tmpVecA, posA);
    this.camLookSmooth.lerp(this.tmpVecB, 1 - Math.exp(-9.0 * Math.max(dt, 0.001)));
    const sx = this.camShake > 0.01 ? (Math.random() - 0.5) * this.camShake * 0.45 : 0;
    this.camera.position.set(this.camPosSmooth.x + sx, this.camPosSmooth.y + sx * 0.6, this.camPosSmooth.z);
    this.camera.lookAt(this.camLookSmooth);

    if (p < 0.79) this.callbacks.onWakeBlur(0, 0, 0);
    else if (p < 0.88) {
      const u = (p - 0.79) / 0.09;
      this.callbacks.onWakeBlur(u * 11, u * 0.45, u * 0.9);
    } else {
      const u = (p - 0.88) / 0.12;
      this.callbacks.onWakeBlur((1 - u) * 11, (1 - u) * 0.45, (1 - u) * 0.9);
    }
  }

  private updateExplore(dt: number, time: number): void {
    this.orangeCat.root.position.set(-0.62, this.pier.deckY, 0);
    this.orangeCat.update(time, 'watch', 1);

    if (this.stingTimer > 0) this.stingTimer = Math.max(0, this.stingTimer - dt);
    if (this.stingCooldown > 0) this.stingCooldown = Math.max(0, this.stingCooldown - dt);
    if (this.predatorAlertCooldown > 0) this.predatorAlertCooldown = Math.max(0, this.predatorAlertCooldown - dt);
    if (this.liftoffSkipTimer > 0) {
      this.liftoffSkipTimer = Math.max(0, this.liftoffSkipTimer - dt);
      if (this.liftoffSkipTimer <= 0) this.liftoffSkipHullId = undefined;
    }

    const sp = this.currentSpecies;
    const rawIn = {
      fwd: this.touchMoveY,
      turn: this.touchMoveX,
      vert: this.touchRise,
    };
    const dash = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchDash || Boolean(this.autopilotGoal);
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) rawIn.fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) rawIn.fwd -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) rawIn.turn -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) rawIn.turn += 1;
    if (this.keys.has('Space')) rawIn.vert += 1;
    if (this.keys.has('KeyQ') || this.keys.has('ControlLeft') || this.keys.has('KeyX')) rawIn.vert -= 1;

    rawIn.fwd = THREE.MathUtils.clamp(rawIn.fwd, -1, 1);
    rawIn.turn = THREE.MathUtils.clamp(rawIn.turn, -1, 1);
    rawIn.vert = THREE.MathUtils.clamp(rawIn.vert, -1, 1);

    const manualInput = Math.abs(rawIn.fwd) > 0.08 || Math.abs(rawIn.turn) > 0.08 || Math.abs(rawIn.vert) > 0.08;
    if (manualInput && !this.octopus.isShowing()) {
      this.autopilotGoal = null;
    }

    let swimFwd = 0;
    let vertical = rawIn.vert;

    // ── REAL FISH STEERING: pressing S turns head-first toward the camera (NEVER swims backward tail-first!) ──
    if (this.autopilotGoal) {
      const finalVp = this.zoneStops[this.autopilotGoal.id];
      let navX = finalVp.x;
      let navY = finalVp.y;
      let navZ = finalVp.z;

      // Multi-waypoint routing into / out of the hidden Sea Cave tunnel!
      if (!this.inCave && this.autopilotGoal.id === 'cave') {
        if (!isInsideCaveTunnel(this.fishPos.x, this.fishPos.z)) {
          const dMouth = Math.hypot(this.fishPos.x - CAVE_MOUTH_OUTER.x, this.fishPos.z - CAVE_MOUTH_OUTER.z);
          if (dMouth > 12) {
            navX = CAVE_MOUTH_OUTER.x;
            navY = CAVE_MOUTH_OUTER.y;
            navZ = CAVE_MOUTH_OUTER.z;
          } else {
            navX = CAVE_ENTRANCE.x;
            navY = CAVE_ENTRANCE.y;
            navZ = CAVE_ENTRANCE.z;
          }
        }
      } else if (this.inCave && this.autopilotGoal.id !== 'cave') {
        navX = CAVE_MOUTH_OUTER.x;
        navY = CAVE_MOUTH_OUTER.y;
        navZ = CAVE_MOUTH_OUTER.z;
      } else if (
        this.autopilotGoal.id === 'beach' &&
        this.fishPos.z < 5 &&
        this.fishPos.x > -3.5 &&
        Math.hypot(this.fishPos.x - finalVp.x, this.fishPos.z - finalVp.z) > 12
      ) {
        // Bypass wooden pier pilings cleanly around open western end!
        navX = -9.5;
        navY = -3.8;
        navZ = 10.5;
      } else if (this.autopilotGoal.id !== 'beach') {
        // Route gracefully around the dry lighthouse beach island (38, 12) when direct segment clips it!
        const ix = 38, iz = 12, islandR = 30.0;
        const sx = finalVp.x - this.fishPos.x;
        const sz = finalVp.z - this.fishPos.z;
        const segLenSq = sx * sx + sz * sz;
        if (segLenSq > 4) {
          const tProj = THREE.MathUtils.clamp(((ix - this.fishPos.x) * sx + (iz - this.fishPos.z) * sz) / segLenSq, 0, 1);
          const px = this.fishPos.x + sx * tProj;
          const pz = this.fishPos.z + sz * tProj;
          const distToIsland = Math.hypot(px - ix, pz - iz);
          if (distToIsland < islandR && Math.hypot(this.fishPos.x - ix, this.fishPos.z - iz) > 14) {
            // Choose open southern or northern channel depending on side
            const goSouth = (this.fishPos.z + finalVp.z) * 0.5 >= iz - 2;
            const wpX = 36;
            const wpZ = goSouth ? 46 : -26;
            if (Math.hypot(this.fishPos.x - wpX, this.fishPos.z - wpZ) > 10) {
              navX = wpX;
              navY = -8.5;
              navZ = wpZ;
            }
          }
        }
      }

      const finalDist = Math.hypot(finalVp.x - this.fishPos.x, finalVp.y - this.fishPos.y, finalVp.z - this.fishPos.z);
      const dx = navX - this.fishPos.x;
      const dy = navY - this.fishPos.y;
      const dz = navZ - this.fishPos.z;
      if (finalDist < 5.5) {
        const arrived = this.autopilotGoal;
        this.autopilotGoal = null;
        this.autopilotAvoidSign = 0;
        this.fishYaw = Math.atan2(-(finalVp.lookX - this.fishPos.x), -(finalVp.lookZ - this.fishPos.z));
        this.orbitYawOffset = 0;
        this.fishVel.multiplyScalar(0.18);
        this.callbacks.onCue(`Tiba di ${arrived.label}!`, arrived.color);
      } else {
        const hDist = Math.max(0.001, Math.hypot(dx, dz));
        const baseX = dx / hDist;
        const baseZ = dz / hDist;
        let steerX = baseX;
        let steerZ = baseZ;
        const isStepBlocked = (dirX: number, dirZ: number, probeDist: number) => {
          const tx = this.fishPos.x + dirX * probeDist;
          const tz = this.fishPos.z + dirZ * probeDist;
          const inC = isInsideCaveTunnel(tx, tz) || isInsideCave(tx, tz);
          if (!inC && seabedHeight(tx, tz) > -1.9) return true;
          return this.colliders.isPointBlocked(tx, this.fishPos.y, tz, sp.radius + 1.4);
        };
        // Multi-angle fan avoidance so autopilot curves cleanly around islands, piers & boulders without beaching!
        if (isStepBlocked(baseX, baseZ, 8.5) || isStepBlocked(baseX, baseZ, 4.5)) {
          if (this.autopilotAvoidSign === 0) {
            this.autopilotAvoidSign = this.fishPos.z >= 12 ? 1 : -1;
          }
          const angles = [0.55, 1.05, 1.55, -0.55, -1.05, -1.55, 2.2, -2.2];
          for (const rawAng of angles) {
            const ang = rawAng * this.autopilotAvoidSign;
            const ca = Math.cos(ang), sa = Math.sin(ang);
            const rx = baseX * ca - baseZ * sa;
            const rz = baseX * sa + baseZ * ca;
            if (!isStepBlocked(rx, rz, 7.5)) {
              steerX = rx;
              steerZ = rz;
              break;
            }
          }
        } else if (!isStepBlocked(baseX, baseZ, 12.5)) {
          this.autopilotAvoidSign = 0;
        }
        const targetYaw = Math.atan2(-steerX, -steerZ);
        let diff = targetYaw - this.fishYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.fishYaw += diff * (1-Math.exp(-dt*4.8));
        this.turnRate = THREE.MathUtils.clamp(diff, -1.5, 1.5);
        swimFwd = finalDist < 10 ? 0.65 : 1.0;
        vertical = THREE.MathUtils.clamp(dy / 5.5, -0.95, 0.95);
      }
    } else if (manualInput) {
      if (this.cameraMode === 'first') {
        // 1P mode: S pivots cleanly 180° head-first (never moonwalks backward & never spins endlessly!)
        this.fishYaw += -rawIn.turn * 2.2 * sp.turnMul * dt;
        if (rawIn.fwd < -0.1) {
          if (this.turnAroundTargetYaw === null) {
            this.turnAroundTargetYaw = this.fishYaw + Math.PI * (rawIn.turn >= 0 ? -1 : 1);
          }
          let diff = this.turnAroundTargetYaw - this.fishYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const step = Math.sign(diff) * Math.min(Math.abs(diff), 4.6 * sp.turnMul * dt);
          this.fishYaw += step;
          swimFwd = Math.abs(diff) < 0.75 ? 0.85 : 0.45;
          this.turnRate = THREE.MathUtils.lerp(this.turnRate, THREE.MathUtils.clamp(diff * 1.4, -1.5, 1.5), dt * 7);
        } else {
          this.turnAroundTargetYaw = null;
          swimFwd = Math.max(0, rawIn.fwd);
          this.turnRate = THREE.MathUtils.lerp(this.turnRate, -rawIn.turn, 1-Math.exp(-dt*7));
        }
      } else {
        this.turnAroundTargetYaw = null;
        // Camera-relative head-first steering! Pressing S smoothly turns the fish to swim toward the camera!
        const camYaw = this.fishYaw + this.orbitYawOffset;
        const fwdX = -Math.sin(camYaw);
        const fwdZ = -Math.cos(camYaw);
        const rightX = Math.cos(camYaw);
        const rightZ = -Math.sin(camYaw);
        let tx = fwdX * rawIn.fwd + rightX * rawIn.turn;
        let tz = fwdZ * rawIn.fwd + rightZ * rawIn.turn;
        if (Math.hypot(tx, tz) > 0.08) {
          const targetYaw = Math.atan2(-tx, -tz);
          let diff = targetYaw - this.fishYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          // Preserve camera angle while fish gracefully pivots around head-first!
          const turnStep = Math.sign(diff) * Math.min(Math.abs(diff), 5.8 * sp.turnMul * dt);
          this.fishYaw += turnStep;
          this.orbitYawOffset -= turnStep;
          this.turnRate = THREE.MathUtils.lerp(this.turnRate, THREE.MathUtils.clamp(diff * 1.4, -1.6, 1.6), dt * 9);
          swimFwd = Math.min(1, Math.hypot(rawIn.fwd, rawIn.turn));
        }
      }
    } else {
      this.turnAroundTargetYaw = null;
      this.turnRate = THREE.MathUtils.lerp(this.turnRate, 0, 1-Math.exp(-dt*6));
    }

    // ── Check if stranded on wooden pier, rocking boat deck, shipwreck deck, or dry sandy beach! ──
    const wParams = this.weather.state.waveParams;
    const surfaceHit = this.colliders.findStrandSurface(this.fishPos.x, this.fishPos.y, this.fishPos.z, time, sp.scale, this.fishVel.y);
    const localWaveY = waveHeightAt(this.fishPos.x, this.fishPos.z, time, wParams);
    const floorNow = seabedHeight(this.fishPos.x, this.fishPos.z);

    const p=this.fishPos
    const ladder=Math.abs(p.x+2.5)<2&&Math.abs(p.z)<1.6&&p.y>-.95
    if(!this.running&&!this.racing&&!this.autopilotGoal&&((ladder&&vertical>.1)||floorNow>-.38||surfaceHit?.kind==='pier')){
      this.running=true;this.callbacks.onCue('Berjalan · lompat ke laut','#ffcf83')
      if(ladder){p.x=-.55;p.y=2.65}
    }
    if(this.running){
      const deck=p.x>=-1.9&&p.x<25&&Math.abs(p.z)<2.22
      const porch=(p.x>=25.55?Math.abs(p.z-25)<9:Math.abs(p.z-25)<3.88)&&p.x>19.65&&p.x<38
      p.y=deck?Math.max(2.65,floorNow):porch?Math.max(floorNow,Math.min(4.45,.52+(p.x-20)*.71)):floorNow
      this.fishVel.set(-Math.sin(this.fishYaw),0,-Math.cos(this.fishYaw)).multiplyScalar(swimFwd*(dash?7:4))
      if(p.y<-.38||this.autopilotGoal||(vertical>.1&&!ladder&&deck&&p.x<1.5)){
        this.running=false
        if(deck){p.set(-4,1.6,0);this.fishVel.set(-5,2,0)}
        else {p.y=Math.max(-.65,p.y);this.fishVel.y=-2}
        this.audio.playSplash(.8)
      }
    }else if (surfaceHit && this.fishVel.y <= 0.35) {
      this.strandedOn = surfaceHit.kind;
      this.fishPos.y = surfaceHit.topY + 0.42 * sp.scale;
      this.fishVel.y = 0;
      this.fishVel.x *= Math.pow(0.08, dt);
      this.fishVel.z *= Math.pow(0.08, dt);
      if (manualInput || vertical > 0.2 || Boolean(this.autopilotGoal)) {
        // Wiggle hop off boat/pier/shipwreck cleanly without instant hull snap!
        this.liftoffSkipHullId =
          surfaceHit.kind === 'shipwreck'
            ? 'shipwreck-hull'
            : surfaceHit.kind === 'boat'
              ? 'moored-boat-hull'
              : surfaceHit.kind === 'pier'
                ? 'pier-deck-underside'
                : undefined;
        this.liftoffSkipTimer = 0.55;
        this.fishVel.x += -Math.sin(this.fishYaw) * 9.5;
        this.fishVel.z += -Math.cos(this.fishYaw) * 9.5;
        this.fishVel.y = 5.2;
        this.strandedOn = 'none';
      }
    } else if (floorNow > localWaveY + 0.15 && this.fishPos.y <= floorNow + 0.65) {
      // Stranded on sloped sandy beach! Storm waves wash stranded fish harder back toward the sea!
      this.strandedOn = 'beach';
      this.fishPos.y = floorNow + 0.32 * sp.scale;
      this.fishVel.y = 0;
      const toSeaX = -this.fishPos.x + 12;
      const toSeaZ = -this.fishPos.z + 2;
      const norm = Math.hypot(toSeaX, toSeaZ) || 1;
      const swash = Math.max(0, Math.sin(wParams.wavePhase * 2.2)) * (2.6 * wParams.waveAmp);
      this.fishVel.x += (toSeaX / norm) * swash * dt;
      this.fishVel.z += (toSeaZ / norm) * swash * dt;
      if (manualInput || vertical > 0.2 || (this.autopilotGoal && this.autopilotGoal.id !== 'beach')) {
        // Autopilot pushes straight toward deeper sea instead of deeper up the beach!
        const pushX = this.autopilotGoal ? toSeaX / norm : -Math.sin(this.fishYaw);
        const pushZ = this.autopilotGoal ? toSeaZ / norm : -Math.cos(this.fishYaw);
        this.fishVel.x += pushX * 10.5;
        this.fishVel.z += pushZ * 10.5;
        this.fishVel.y = 5.4;
        this.strandedOn = 'none';
      }
    } else {
      this.strandedOn = 'none';
    }

    // ── Depth-tuned Underwater Physics (deeper water = heavier pressure drag + gentle negative buoyancy!) ──
    const depth = Math.max(0, -this.fishPos.y);
    const pressure=THREE.MathUtils.smoothstep(depth,16,32)
    const pressureMul=1-.12*pressure
    const maxSpeed = (dash ? 22.5 : 13.0) * sp.speedMul * pressureMul * (this.stingTimer > 0 ? 0.52 : 1.0);
    const cruising=!dash&&!this.autopilotGoal&&!this.running&&sp.level<=2;
    const accel = (dash ? 34 : cruising?10.5:21) * sp.speedMul;
    const forwardX = -Math.sin(this.fishYaw);
    const forwardZ = -Math.cos(this.fishYaw);

    if (!this.running && this.strandedOn === 'none') {
      if (this.fishPos.y > localWaveY + 0.22) {
        this.airborne = true;
        this.fishVel.y -= 16.5 * dt;
      } else {
        if (this.airborne) {
          this.airborne = false;
          this.audio.playSplash(0.85);
          this.triggerSplashCrown(this.fishPos.x, this.fishPos.z);
          this.spawnBurst(new THREE.Vector3(this.fishPos.x, -0.5, this.fishPos.z), 20, 3.8, 0.5);
        }
        // Solve acceleration and linear drag together to keep thrust stable at low FPS.
        const wind=this.inCave?0:this.weather.state.windStrength*.72*Math.exp(-depth/3.8)
        const k=-Math.log(.15-.04*pressure)
        const impulse=(1-Math.exp(-k*dt))/k
        const up=-Math.log(.13)
        this.fishVel.x+=(forwardX*swimFwd*accel+this.weather.state.windX*wind-k*this.fishVel.x)*impulse
        this.fishVel.z+=(forwardZ*swimFwd*accel+this.weather.state.windZ*wind-k*this.fishVel.z)*impulse
        this.fishVel.y+=(vertical*(dash?18:13.5)-up*this.fishVel.y)*(1-Math.exp(-up*dt))/up

        // Breach leap above waves!
        if (time>=this.leapReadyAt && this.fishVel.y>0 && this.fishPos.y > localWaveY - 0.42 && vertical > 0.45 && Math.hypot(this.fishVel.x, this.fishVel.z) > 7.5) {
          this.leapReadyAt=time+1.42
          this.fishVel.y = 8.6 * sp.jumpMul;
          this.audio.playSplash(0.76);
          this.triggerSplashCrown(this.fishPos.x, this.fishPos.z);
        }

        const curH = Math.hypot(this.fishVel.x, this.fishVel.z);
        if (curH > maxSpeed) {
          this.fishVel.x *= maxSpeed / curH;
          this.fishVel.z *= maxSpeed / curH;
        }
      }
    }

    // Dash bubbles & sound
    if (dash && swimFwd > 0.15 && this.fishPos.y < 0 && this.stingTimer <= 0) {
      if (time - this.lastDashSound > 0.72) {
        this.lastDashSound = time;
        this.audio.playDash();
      }
      if (Math.random() < 1-Math.exp(-39*dt)) this.spawnBurst(this.fishPos, 1, 1.4, 0.8);
    }

    // ── Outer Storm Maelstrom Vortex Pull -> Transports straight into Hidden Sea Cave! ──
    const radialDist = Math.hypot(this.fishPos.x, this.fishPos.z);
    this.inCave = isInsideCave(this.fishPos.x, this.fishPos.z);
    const inTunnel = isInsideCaveTunnel(this.fishPos.x, this.fishPos.z);

    if (!this.inCave && !inTunnel && radialDist > VORTEX_START_RADIUS - 14) {
      this.boundaryWarn = true;
      const tStorm = THREE.MathUtils.clamp((radialDist - (VORTEX_START_RADIUS - 14)) / 36, 0, 1);
      this.vortexStrength = tStorm;
      if (radialDist > VORTEX_START_RADIUS) {
        this.inVortex = true;
        // Tangential whirlpool swirl + slight pull toward abyss!
        const ang = Math.atan2(this.fishPos.z, this.fishPos.x);
        this.fishVel.x += (Math.cos(ang)*30-Math.sin(ang)*28)*tStorm*dt
        this.fishVel.z += Math.sin(ang)*30*tStorm*dt
        this.fishVel.z += Math.cos(ang) * 28 * tStorm * dt;
        this.fishVel.y -= 4.5 * tStorm * dt;
        this.camShake = Math.max(this.camShake, tStorm * 0.25);

        if (radialDist > VORTEX_CAPTURE_RADIUS) {
          this.vortexCaptureTimer += dt;
          if (this.vortexCaptureTimer > 0.48) {
            this.vortexCaptureTimer = 0;
            this.inVortex = false;
            this.vortexStrength = 0;
            this.audio.playVortexWhoosh();
            this.fishPos.set(CAVE_CENTER.x - 1, CAVE_FLOOR_Y + 8.5, CAVE_CENTER.z + 3);
            this.camPosSmooth.copy(this.fishPos).add(new THREE.Vector3(0,2,6))
            this.camLookSmooth.copy(this.fishPos)
            this.fishVel.set(2, 0, -4);
            this.fishYaw = Math.atan2(-4, 11);
            this.visitedZones.add('cave');
            this.callbacks.onCue('Goa rahasia · ikuti cahaya biru', '#f472b6');
          }
        }
      } else {
        this.inVortex = false;
      }
    } else {
      this.boundaryWarn = false;
      this.inVortex = false;
      this.vortexStrength = 0;
      this.vortexCaptureTimer = 0;
    }

    // Integrate position
    if(this.racing){
      this.fishYaw=this.race.step(dt,rawIn.turn,rawIn.fwd,dash,p,this.inputBlocked||document.hidden)
      this.turnRate=THREE.MathUtils.damp(this.turnRate,-rawIn.turn,8,dt)
      if(this.race.event==='blast'){
        const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
        this.race.sparks.visible=!reduced
        this.race.shock.position.copy(p)
        this.race.shock.lookAt(this.camera.position)
        this.race.shock.material.color.set('#ffb361')
        this.slowUntil=performance.now()+(reduced?220:640)
        if(!reduced)this.camShake=.32
        this.spawnBurst(p,reduced?12:64,9,4)
        this.audio.playThunderDelayed(6,.58)
      }else if(this.race.event==='boost'){
        this.spawnBurst(p,18,4,2);this.audio.playCoinChime()
      }else if(this.race.event==='lap')this.audio.playLevelUp()
      this.fishVel.setScalar(0);this.orbitYawOffset=0
      if(this.race.progress>=1){
        const ms=Math.round(this.race.elapsed),species=sp.id
        const {lapTimes,clears,hits,qualified,bestCombo}=this.race
        this.stopRace()
        if(qualified)this.complete('race')
        window.dispatchEvent(new CustomEvent('ocean-finish',{detail:{ms,species,lapTimes,clears,hits,qualified,bestCombo}}))
      }
    }else if(this.running){
      const oldX=p.x,oldZ=p.z
      p.addScaledVector(this.fishVel,dt)
      // Slide along the two stair rails and the desks. Entry stays open from the beach.
      if(oldX>19.7 && oldX<37.9 && Math.abs(oldZ-25)<(oldX<25.7?3.65:9)){
        if(p.x>=19.7){
          if(p.x<25.7 && Math.abs(oldZ-25)>3.46)p.x=Math.max(25.7,oldX)
          const half=p.x<25.7?3.45:8.68
          p.z=THREE.MathUtils.clamp(p.z,25-half,25+half)
          p.x=Math.min(36.72,p.x)
          for(const [x,z,w,d] of [[33,19.75,.87,2.08],[33,30.25,.87,2.08],[29.2,18,.62,.84],[29.2,20.36,.62,.84],[29.2,22.72,.62,.84],[29.2,28.3,.62,.84],[34.9,23.65,.62,.84],[34.9,26.35,.62,.84]])if(Math.abs(p.z-z)<d&&Math.abs(p.x-x)<w){
            if(Math.abs(oldX-x)>=w)p.x=oldX
            else p.z=oldZ
          }
        }
      }
    }else this.fishPos.addScaledVector(this.fishVel, dt);
    if(dash&&!this.running&&!this.racing&&this.fishVel.length()>9&&performance.now()>this.boomReady&&p.distanceTo(this.race.barrel)<2.8){
      this.slowUntil=performance.now()+1490;this.boomReady=this.slowUntil+5500
      this.race.sparks.visible=!matchMedia('(prefers-reduced-motion:reduce)').matches
      this.race.shock.material.color.set('#a7fff9')
      this.race.shock.position.copy(this.race.barrel);this.race.shock.lookAt(this.camera.position)
      this.fishVel.subVectors(p,this.race.barrel).setY(0).normalize().multiplyScalar(12);this.fishVel.y=8;this.camShake=1.3;this.audio.playThunderDelayed(4,1)
      this.spawnBurst(p,80,14,6)
    }

    // ── Real Solid Obstacle Collision (ZERO pass-through!) ──
    // When resting ON TOP of a pier/boat/shipwreck deck, skip that deck's own underside hull OBB so large species (whale) sit naturally on wood without hovering!
    const skipHullId =
      this.strandedOn === 'shipwreck'
        ? 'shipwreck-hull'
        : this.strandedOn === 'boat'
          ? 'moored-boat-hull'
          : this.strandedOn === 'pier'
            ? 'pier-deck-underside'
            : this.liftoffSkipHullId;
    const colRes = this.running||this.racing?{collided:false}:this.colliders.resolve(this.fishPos, this.fishVel, sp.radius, skipHullId);
    if (colRes.collided && this.fishVel.length() > 3) {
      this.camShake = Math.max(this.camShake, 0.14);
    }

    // Floor & Cave Ceiling bounds
    const floorAfter = seabedHeight(this.fishPos.x, this.fishPos.z);
    const minY = this.strandedOn === 'none' ? floorAfter + Math.max(0.85, sp.radius * 0.9) : floorAfter + 0.32;
    if (!this.running&&!this.racing&&this.fishPos.y < minY) {
      this.fishPos.y = minY;
      this.fishVel.y = Math.max(0, this.fishVel.y);
    }
    if (this.inCave && this.fishPos.y > CAVE_CEILING_Y - sp.radius) {
      this.fishPos.y = CAVE_CEILING_Y - sp.radius;
      this.fishVel.y = Math.min(0, this.fishVel.y);
    }

    // Pitch follows vertical swim
    const targetPitch = this.racing?this.race.pitch:THREE.MathUtils.clamp(this.fishVel.y * 0.048, -0.58, 0.58);
    this.fishPitch = THREE.MathUtils.damp(this.fishPitch, targetPitch, 8,dt);

    const speed = this.racing?this.race.speed:this.fishVel.length();
    if(this.boundaryWarn&&this.fishPos.y> -6)this.orbitPitch=Math.max(this.orbitPitch,.55)
    const animMode: FishAnimMode = this.stingTimer > 0 ? 'stun' : this.strandedOn !== 'none' ? 'flop' : 'swim';
    this.heroFish.root.position.copy(this.fishPos);
    this.heroFish.root.rotation.order = 'YXZ';
    const spin=Math.max(0,Math.min(1,(this.slowUntil-performance.now())/1400))
    const pause=1-THREE.MathUtils.smoothstep(speed,.15,2.6)
    const inspect=this.cameraMode==='third'&&!this.racing&&sp.level<=2&&this.strandedOn==='none'
    this.surveyYaw=THREE.MathUtils.lerp(this.surveyYaw,inspect?-pause*(1.20+Math.sin(time*.68)*.115):0,1-Math.exp(-dt*(speed>.8?6:2.4)))
    this.heroFish.root.rotation.set(this.fishPitch, this.fishYaw+this.surveyYaw, spin*2*Math.PI);
    this.coast.player.root.visible=this.running&&this.firstPersonBlend<.86
    this.coast.player.root.position.copy(p);this.coast.player.root.rotation.y=this.fishYaw
    this.coast.player.move(time,Math.min(1,speed/4))
    this.heroFish.root.scale.setScalar(this.racing?[1,1,.59,.94,.68,.75,.31,.10][sp.level-1]:1);this.heroFish.update(time, speed, this.turnRate, animMode, 0);

    // Fish headlamp light turns on automatically in dark deep trench & secret cave (softened inside cave so gold coins stay crisp!)
    this.fishHeadlamp.position.copy(this.fishPos).addScaledVector(this.tmpVecD.set(forwardX, 0.4, forwardZ), 2.0);
    this.fishHeadlamp.intensity = this.inCave ? 10 : depth > 18 ? Math.min(16, (depth - 18) * 3.2) : 0;

    // Update Wildlife ecosystem interactions (Jellyfish sting, Predators chase/flee, Edible baitfish!)
    const eco = this.wildlife.update(time, dt, this.fishPos, sp.predatorImmune, this.weather.state.nightAmt, this.weather.state.stormAmt);
    const bioRes = this.biosphere.update(
      time,
      dt,
      this.fishPos,
      sp.scale,
      sp.predatorImmune,
      this.weather.state,
      this.fog.color,
      this.fog.near,
      this.fog.far,
      this.camera.position
    );
    if (eco.preyEaten > 0) {
      this.addXpAndCoins(eco.preyEaten * 5, 0);
      this.audio.playBubble(0.14);
    }
    const stingDir = eco.stungByJelly || bioRes.stungByBio;
    if (!this.racing && stingDir && this.stingCooldown <= 0) {
      const dmg = 1 - sp.stingResist;
      if (dmg > 0.08) {
        this.stingTimer = 1.25 * dmg;
        this.stingCooldown = 2.6;
        this.fishVel.addScaledVector(stingDir, 13 * dmg);
        this.camShake = 0.42 * dmg;
        this.audio.playStingZap();
        const name = bioRes.stungSpeciesName || 'ubur-ubur';
        this.callbacks.onCue(`Tersengat ${name}! Penyu dan Paus lebih tahan.`, '#e879f9');
      }
    }
    if (bioRes.newlyDiscovered) {
      this.biotaCueShownCount++;
      const total = this.biosphere.getTotalSpeciesCount();
      const disc = this.biosphere.getDiscoveredCount();
      if (this.biotaCueShownCount <= 5 || disc % 10 === 0 || disc === total) {
        this.callbacks.onCue(`Biota Baru: ${bioRes.newlyDiscovered.nameId} (${disc}/${total})`, '#2dd4bf');
      }
    }
    if(eco.chasedByPredator&&!this.chasedByPredator){this.callbacks.onCue('Hiu mendekat · segera mengelak','#ff9866');this.audio.playWhaleSong()}
    this.chasedByPredator=eco.chasedByPredator
    if(eco.predatorPush&&!this.racing){this.fishVel.addScaledVector(eco.predatorPush,13);this.camShake=.5;this.spawnBurst(p,24,4,2)}
    if(this.activeZone?.id==='profile'&&p.z< -22)this.complete('reef')
    if(this.inCave)this.complete('cave')
    for(const n of [25,50,100])if(this.biosphere.getDiscoveredCount()>=n)this.complete('bio'+n)

    // Collect spinning Golden Ocean Coins!
    const pickupR = 2.4 + sp.radius * 0.85;
    for (let i = 0; i < this.reefWorld.coins.length; i++) {
      const c = this.reefWorld.coins[i];
      if (c.collected) continue;
      if (this.fishPos.distanceTo(c.position) < pickupR) {
        c.collected = true;
        c.mesh.visible = false;
        this.addXpAndCoins(c.value, 1);
        this.audio.playCoinChime();
        this.spawnBurst(c.position, 14, 4.0, 1.8);
      }
    }

    // Smooth camera switch: 3P <-> 1P
    const targetBlend = this.cameraMode === 'first' ? 1 : 0;
    this.firstPersonBlend = THREE.MathUtils.damp(this.firstPersonBlend, targetBlend, 7.5,dt);
    this.heroFish.root.visible = !this.running&&this.firstPersonBlend < 0.86;

    const follow=inspect&&this.camera.aspect>.82?-.38*(1-pause):0
    const totalYaw = this.fishYaw + this.orbitYawOffset+Math.sin(spin*Math.PI)*1.55+follow;
    this.camDist=THREE.MathUtils.damp(this.camDist,this.zoomTarget,10,dt)
    const veranda=this.running&&Math.abs(p.z-25)<10?THREE.MathUtils.smoothstep(p.x,19.7,25.55):0
    const framing=sp.level<=2&&!this.running ? 1-THREE.MathUtils.smoothstep(p.distanceToSquared(this.observationPoint),6,60):0
    const distScaled = this.racing?(sp.level<=2?2.64:5.25)*(this.camera.aspect<.8?1.28:1):framing*1.32+(this.running?THREE.MathUtils.lerp(this.camDist*1.17*(this.camera.aspect<.8?1.52:1),3.72,veranda):this.camDist * (sp.id==='whale'?3.4:sp.id==='orca'?1.75:sp.level<=2?(sp.level===1?.143:.170)+.031*(1-pause):.89) * (this.camera.aspect < 0.8 ? 1.52 : 1.0));
    const horizDist = Math.cos(this.orbitPitch) * distScaled;
    const vertDist = Math.sin(this.orbitPitch) * distScaled;
    const desiredCamX = this.fishPos.x + Math.sin(totalYaw) * horizDist;
    const desiredCamZ = this.fishPos.z + Math.cos(totalYaw) * horizDist;
    let camX = desiredCamX;
    let camZ = desiredCamZ;
    let camY = Math.max(seabedHeight(desiredCamX, desiredCamZ) + 1.2, this.fishPos.y + vertDist+(this.running?2.85:0));
    if(veranda>0){
      camY=THREE.MathUtils.lerp(camY,Math.min(6.41,p.y+1.85+Math.sin(this.orbitPitch)*.6),veranda)
      camX=Math.min(camX,37.1)
    }
    if(radialDist>980&&p.y>-7)camY=Math.max(camY,6)
    // Pull 3P camera inward smoothly if shipwreck hull, cave walls, or boulders block the line of sight!
    if (this.firstPersonBlend < 0.85&&!this.running) {
      const steps = 6;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const rx = THREE.MathUtils.lerp(this.fishPos.x, desiredCamX, t);
        const ry = THREE.MathUtils.lerp(this.fishPos.y + 0.5, camY, t);
        const rz = THREE.MathUtils.lerp(this.fishPos.z, desiredCamZ, t);
        if (this.colliders.isPointBlocked(rx, ry, rz, 0.85)) {
          const safeT = Math.max(0.28, (s - 1) / steps);
          camX = THREE.MathUtils.lerp(this.fishPos.x, desiredCamX, safeT);
          camY = Math.max(seabedHeight(camX, THREE.MathUtils.lerp(this.fishPos.z, desiredCamZ, safeT)) + 1.1, THREE.MathUtils.lerp(this.fishPos.y + 0.6, camY, safeT));
          camZ = THREE.MathUtils.lerp(this.fishPos.z, desiredCamZ, safeT);
          break;
        }
      }
    }
    this.tmpVecA.set(camX, camY, camZ);
    this.tmpVecB.set(this.fishPos.x - Math.sin(this.fishYaw) * 2.0, this.fishPos.y + (this.running?1.92-.78*veranda:.12), this.fishPos.z - Math.cos(this.fishYaw) * 2.0);

    if(!this.running&&sp.level<=2){
      const lead=distScaled*.3,side=(this.camera.aspect<.8?.016:.19)+framing*(this.camera.aspect<.8?.105:.145)
      this.tmpVecB.set(p.x-Math.sin(totalYaw)*lead+Math.cos(totalYaw)*side*distScaled,p.y+distScaled*(.095+.149*framing),p.z-Math.cos(totalYaw)*lead-Math.sin(totalYaw)*side*distScaled)
    }
    if(this.racing){
      this.race.path.getPointAt((this.race.progress*this.race.laps+.022)%1,this.tmpVecB)
      this.tmpVecB.y+=.78
    }
    this.heroFish.root.updateMatrixWorld(true);
    if(framing>0 && (this.observationSubject==='shark'||this.observationSubject==='kelp'||this.observationSubject==='pelagic')){
      const mobile=this.camera.aspect<.8
      const whale=this.observationSubject==='pelagic'
      const distance=(mobile?4.5:3.42)*THREE.MathUtils.clamp(this.camDist/8.4,.7,1.45)
      const side=mobile?.56:1.36
      const yaw=this.fishYaw+this.orbitYawOffset
      const sn=Math.sin(yaw),cs=Math.cos(yaw)
      const dy=THREE.MathUtils.clamp(this.orbitPitch-.2,-.6,.6)*distance
      this.tmpVecD.set(p.x+cs*side+sn*distance,p.y+(whale?.28:.75)+dy,p.z-sn*side+cs*distance)
      this.tmpVecA.lerp(this.tmpVecD,framing)
      this.tmpVecD.set(p.x+cs*.42-sn*2.6,p.y+(whale?1.1:.95),p.z-sn*.42-cs*2.6)
      this.tmpVecB.lerp(this.tmpVecD,framing)
    }
    this.heroFish.eyeAnchor.getWorldPosition(this.tmpVecC);if(this.running)this.tmpVecC.copy(p).add(new THREE.Vector3(0,1.6,0))
    const lx = -Math.sin(this.fishYaw) * Math.cos(this.fishPitch);
    const ly = Math.sin(this.fishPitch + (this.orbitPitch - 0.22) * -0.5);
    const lz = -Math.cos(this.fishYaw) * Math.cos(this.fishPitch);
    this.tmpVecA.lerp(this.tmpVecC, this.firstPersonBlend);
    this.tmpVecD.set(this.tmpVecC.x + lx * 10, this.tmpVecC.y + ly * 10, this.tmpVecC.z + lz * 10);
    this.tmpVecB.lerp(this.tmpVecD, this.firstPersonBlend);

    this.camPosSmooth.lerp(this.tmpVecA, 1 - Math.exp(-(this.firstPersonBlend > 0.7 ? 24 : sp.level<=2?14:7.5) * dt));
    this.camLookSmooth.lerp(this.tmpVecB, 1 - Math.exp(-(this.firstPersonBlend > 0.7 ? 26 : sp.level<=2?16:9.5) * dt));
    const sx = this.camShake > 0.01 ? (Math.random() - 0.5) * this.camShake * 0.4 : 0;
    this.camera.position.set(this.camPosSmooth.x + sx, this.camPosSmooth.y + sx * 0.6, this.camPosSmooth.z);
    this.camera.lookAt(this.camLookSmooth);

    // Active zone check
    if(radialDist>980&&p.y> -7&&this.firstPersonBlend<.5){
      this.camera.position.set(p.x+Math.sin(totalYaw)*14,5,p.z+Math.cos(totalYaw)*14)
      this.camera.lookAt(p.x-Math.sin(this.fishYaw)*12,1,p.z-Math.cos(this.fishYaw)*12)
    }
    let foundZone: OceanZone | null = null;
    let bestD = Infinity;
    for (const z of OCEAN_ZONES) {
      const d = Math.hypot(this.fishPos.x - z.x, this.fishPos.z - z.z);
      if (d < z.radius && d < bestD) {
        bestD = d;
        foundZone = z;
      }
    }
    if (foundZone && foundZone.id !== this.activeZone?.id) {
      this.activeZone = foundZone;
      if (!this.visitedZones.has(foundZone.id)) {
        this.visitedZones.add(foundZone.id);
        this.audio.playZoneDiscover();
        this.callbacks.onCue(`Zona Baru: ${foundZone.label}`, foundZone.color);
      }
    } else if (!foundZone) {
      this.activeZone = null;
    }

    // Keep the interaction target identical to the marker last presented by emitHud().
  }

  private computeNearbyScreenMarkers(): NearbyMarkerScreen[] {
    this.nearbyMonument=null
    this.nearbyPrompt=null
    if (this.phase !== 'explore' || this.octopus.isShowing()||this.racing) return [];
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const list: (NearbyMarkerScreen & { rawD: number })[] = [];
    for (const m of this.monuments.items) {
      const dist = this.fishPos.distanceTo(m.worldPos);
      if (dist > 26) continue;
      this.tmpProj.copy(m.worldPos);
      this.tmpProj.y += m.id.startsWith('villa-')||m.id==='books'?.64:1.4;
      this.tmpProj.project(this.camera);
      if (this.tmpProj.z > 1 || this.tmpProj.z < -1) continue;
      const sx = (this.tmpProj.x * 0.5 + 0.5) * w;
      const sy = (-this.tmpProj.y * 0.5 + 0.5) * h;
      if (sx < 0 || sx > w || sy < 0 || sy > h) continue;
      list.push({
        id: m.id,
        label: m.label,
        x: sx,
        y: sy,
        distance: dist,
        isPrimary: false,
        accent: m.accent,
        rawD: dist,
      });
    }
    list.sort((a, b) => a.rawD - b.rawD);
    // Only show title + Enter badge on the SINGLE closest object when genuinely approached!
    if (list.length > 0 && list[0].rawD < 10.5 + this.currentSpecies.radius) {
      list[0].isPrimary = true;
      const item=this.monuments.items.find(m=>m.id===list[0].id);
      if(item){this.nearbyMonument=item.payload;this.nearbyPrompt=item.label}
    }
    return list.filter(m=>m.isPrimary).map(({ rawD: _r, ...rest }) => rest);
  }

  private isCameraUnderwater(time: number): boolean {
    if (this.inCave) return this.camera.position.y<0;
    const wy = waveHeightAt(this.camera.position.x, this.camera.position.z, time, this.weather.state.waveParams);
    return this.camera.position.y < wy - 0.04;
  }

  private updateAtmosphere(time: number): void {
    const camUnderwater = this.isCameraUnderwater(time);
    const ws = this.weather.state;
    const underwaterShadow=camUnderwater&&!this.inCave&&this.camera.position.y>-37
    this.renderer.shadowMap.autoUpdate = !camUnderwater&&this.camera.position.length()<100&&this.phase!=='loading'&&!this.running
    const shadowHz=this.data.settings.quality==='low'?8:24
    if(underwaterShadow && Math.floor(time*shadowHz)!==this.lastShadow){
      this.lastShadow=Math.floor(time*shadowHz)
      this.renderer.shadowMap.needsUpdate=true
    }
    if(this.running&&Math.floor(time*20)!==this.lastShadow){this.lastShadow=Math.floor(time*20);this.renderer.shadowMap.needsUpdate=true}
    if(this.phase==='loading'&&time<.2)this.renderer.shadowMap.needsUpdate=true
    const vortexStorm = this.inCave
      ? 0
      : THREE.MathUtils.clamp((Math.hypot(this.camera.position.x, this.camera.position.z) - (VORTEX_START_RADIUS - 32)) / 52, 0, 1);
    const totalStorm = Math.max(ws.stormAmt, vortexStorm);
    const depth = Math.max(0, -this.camera.position.y);

    // Drive sky dome uniforms from live weather!
    const sk = this.skyMat.uniforms;
    sk.uStorm.value = totalStorm;
    sk.uSunDir.value.copy(ws.sunDir);
    sk.uSunColor.value.copy(ws.sunColor);
    sk.uZenithCol.value.copy(ws.skyZenith);
    sk.uMidSkyCol.value.copy(ws.skyMid);
    sk.uHorizonCol.value.copy(ws.skyHorizon);
    sk.uCloudColor.value.copy(ws.cloudColor);
    sk.uCloudCover.value = ws.cloudCover;
    sk.uCloudSpeed.value = ws.cloudSpeed;
    sk.uNight.value = ws.nightAmt;
    sk.uLightning.value = ws.lightningFlash;

    // Position primary directional sun/moon light matching sky disc
    const target=this.sunLight.target.position
    const shadowCamera=this.sunLight.shadow.camera
    const span=underwaterShadow?20:52
    if(shadowCamera.right!==span){
      shadowCamera.left=-span;shadowCamera.right=span
      shadowCamera.bottom=-span;shadowCamera.top=span
      shadowCamera.updateProjectionMatrix()
      this.renderer.shadowMap.needsUpdate=true
    }
    if(underwaterShadow){
      target.set(Math.round(this.camera.position.x/4)*4,-12,Math.round(this.camera.position.z/4)*4)
      this.sunLight.position.set(-.30,.858,-.415).multiplyScalar(92).add(target)
    }else{
      target.set(0,0,0)
      this.sunLight.position.copy(ws.sunDir).multiplyScalar(92)
    }

    if (!camUnderwater) {
      this.tmpColorA.copy(ws.fogAbove).lerp(this.stormFogColor, vortexStorm * 0.72);
      if (ws.lightningFlash > 0.05) {
        this.tmpColorA.lerp(this.tmpColorB.set('#93c5fd'), ws.lightningFlash * 0.35);
      }
      this.fog.color.copy(this.tmpColorA);
      this.fog.near = THREE.MathUtils.lerp(ws.fogNearAbove, 28, vortexStorm);
      this.fog.far = THREE.MathUtils.lerp(ws.fogFarAbove, 175, vortexStorm);
      this.scene.background = this.fog.color;
      this.hemiLight.intensity = ws.hemiIntensity * (1 - vortexStorm * 0.35) + ws.lightningFlash * 1.4;
      this.sunLight.intensity = ws.sunIntensity * (1 - vortexStorm * 0.65) + ws.lightningFlash * 3.2;
      this.sunLight.color.copy(ws.sunColor);
      this.audio.setEnvironmentAudio(0, time, ws.id, ws.rain, ws.windStrength / 7, this.inCave, 0,Math.hypot(this.camera.position.x-12,this.camera.position.z-8));
    } else {
      const tMid = THREE.MathUtils.clamp((depth - 4) / 14, 0, 1);
      const tDeep = THREE.MathUtils.clamp((depth - 18) / 24, 0, 1);
      this.tmpColorA.copy(this.shallowFogColor).lerp(this.midFogColor, tMid);
      this.tmpColorB.copy(this.tmpColorA).lerp(this.abyssFogColor, tDeep);
      // Darken underwater tint naturally during night/overcast/rain/storm!
      this.tmpColorB.lerp(this.abyssFogColor, Math.max(ws.nightAmt * 0.65, ws.stormAmt * 0.38));
      if (this.inCave) this.tmpColorB.lerp(this.caveFogColor, 0.78);
      if (vortexStorm > 0) this.tmpColorB.lerp(this.stormFogColor, vortexStorm * 0.5);
      if (ws.lightningFlash > 0.05 && depth < 24 && !this.inCave) {
        this.tmpColorB.lerp(this.shallowFogColor, ws.lightningFlash * 0.42);
      }
      this.biomeTintSmoothed.lerp(this.tmpColorB, 0.06);
      this.fog.color.copy(this.biomeTintSmoothed);
      this.fog.near = THREE.MathUtils.lerp(2.4, 7.5, Math.max(tDeep, this.inCave ? 0.45 : 0, ws.nightAmt * 0.28));
      this.fog.far = THREE.MathUtils.lerp(45, 67, tDeep);
      this.scene.background = this.biomeTintSmoothed;
      this.hemiLight.intensity = THREE.MathUtils.lerp(1.4, 0.65, tDeep) * (1 - ws.nightAmt * 0.42) + ws.lightningFlash * 0.85;
      this.sunLight.intensity = this.inCave
        ? 0.35
        : THREE.MathUtils.lerp(1.9, 0.48, tDeep) * Math.max(0.28, ws.causticMul) + ws.lightningFlash * 1.4;
      this.sunLight.color.set('#7dd3fc').lerp(ws.sunColor, 0.22);
      this.audio.setEnvironmentAudio(1, time, ws.id, ws.rain, ws.windStrength / 7, this.inCave, depth,Math.hypot(this.camera.position.x-12,this.camera.position.z-8));
    }

    sk.uTime.value = time;
    sk.uUnderwater.value = camUnderwater ? 1.0 : 0.0;
    sk.uWaterFog.value.copy(this.fog.color);

    const om = this.oceanMat.uniforms;
    om.uTime.value = time;
    om.uWavePhase.value = ws.waveParams.wavePhase;
    om.uWaveAmp.value = ws.waveParams.waveAmp;
    om.uChop.value = ws.waveParams.chop;
    om.uWindDir.value.set(ws.windX, ws.windZ);
    om.uFoamBoost.value = ws.foamBoost;
    om.uRain.value = ws.rain;
    om.uNight.value = ws.nightAmt;
    om.uCloudCover.value = ws.cloudCover;
    om.uLightning.value = ws.lightningFlash;
    om.uSunDir.value.copy(ws.sunDir);
    om.uSunColor.value.copy(ws.sunColor);
    om.uSkyReflCol.value.copy(ws.skyReflCol);
    om.uShallowCol.value.copy(ws.shallowCol);
    om.uDeepCol.value.copy(ws.deepCol);
    om.uCameraPos.value.copy(this.camera.position);
    om.uCamUnderwater.value = camUnderwater ? 1.0 : 0.0;
    this.oceanMat.side = camUnderwater ? THREE.BackSide : THREE.FrontSide;
    om.uFogColor.value.copy(this.fog.color);
    om.uFogNear.value = this.fog.near;
    om.uFogFar.value = this.fog.far;
    this.maelstrom.updateAtmosphere(this.fog.color, this.fog.near, this.fog.far, camUnderwater);
  }

  private updateBurstParticles(dt: number): void {
    const bubbles=this.burstPoints.material as THREE.PointsMaterial
    bubbles.size=this.racing?.074:.25
    bubbles.opacity=this.racing?.47:.67
    let anyB = false;
    for (let i = 0; i < this.burstCount; i++) {
      if (this.burstLife[i] <= 0) continue;
      anyB = true;
      this.burstLife[i] -= dt;
      const b=i*3,c=this.camera.position
      if(this.burstLife[i]<=0||(this.burstPos[b]-c.x)**2+(this.burstPos[b+1]-c.y)**2+(this.burstPos[b+2]-c.z)**2<.68){
        this.burstLife[i]=0
      }
      if (this.burstLife[i] <= 0) this.burstPos[i * 3 + 1] = -999;
      else {
        this.burstPos[i * 3] += this.burstVel[i * 3] * dt;
        this.burstPos[i * 3 + 1] = Math.min(-0.15, this.burstPos[i * 3 + 1] + this.burstVel[i * 3 + 1] * dt);
        this.burstPos[i * 3 + 2] += this.burstVel[i * 3 + 2] * dt;
        this.burstVel[i * 3 + 1] += 1.6 * dt;
      }
    }
    if (anyB) (this.burstPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    let anyD = false;
    for (let i = 0; i < this.dropletCount; i++) {
      if (this.dropletLife[i] <= 0) continue;
      anyD = true;
      this.dropletLife[i] -= dt;
      if (this.dropletLife[i] <= 0 || this.dropletPos[i * 3 + 1] < -0.1) {
        this.dropletLife[i] = 0;
        this.dropletPos[i * 3 + 1] = -999;
      } else {
        this.dropletPos[i * 3] += this.dropletVel[i * 3] * dt;
        this.dropletPos[i * 3 + 1] += this.dropletVel[i * 3 + 1] * dt;
        this.dropletPos[i * 3 + 2] += this.dropletVel[i * 3 + 2] * dt;
        this.dropletVel[i * 3 + 1] -= 13.5 * dt;
      }
    }
    if (anyD) (this.dropletPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    if (this.splashCrownGroup.visible) {
      this.splashAnimAge += dt;
      const t = this.splashAnimAge / 0.68;
      if (t >= 1) this.splashCrownGroup.visible = false;
      else {
        const rise = Math.sin(Math.min(1, t * 1.45) * Math.PI);
        this.splashCrownMesh.scale.set(0.65 + t * 0.68, Math.max(0.05, rise * 0.9), 0.65 + t * 0.68);
        (this.splashCrownMesh.material as THREE.ShaderMaterial).uniforms.uOpacity.value = Math.max(0, (1 - t) * 0.56);
        this.splashRingA.scale.setScalar(0.9 + t * 2.1);
        (this.splashRingA.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * 0.62);
        this.splashRingB.scale.setScalar(0.75 + t * 2.8);
        (this.splashRingB.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * 0.44);
      }
    }
  }

  private tick = (ts: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.tick);
    const elapsed=Math.max((ts-this.lastTs)/1000,.001)
    const real=Math.min(elapsed,.065)
    const remaining=this.slowUntil-ts
    const dt=this.racing?real:real*(remaining>1400?0:remaining>0?.25:1)
    this.race.shock.visible=remaining>0
    if(remaining>0){
      const a=Math.max(0,1-remaining/(this.racing?640:1500))
      this.race.sparks.material.opacity=(1-a)*.96
      this.race.shock.scale.setScalar(.22+a*(this.racing?4:8));this.race.shock.material.opacity=1-a
    }
    this.race.flow.map!.offset.x=-this.simTime*(matchMedia('(prefers-reduced-motion:reduce)').matches?.24:.76)
    this.lastTs = ts;
    this.simTime += dt;

    this.fpsFrames++;
    this.fpsAcc += elapsed;
    if (this.fpsAcc >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAcc);
      if(this.autoQuality&&this.phase==='explore'&&this.data.settings.quality!=='low'){
        this.limitedFrames=this.currentFps<54?this.limitedFrames+1:Math.max(0,this.limitedFrames-1)
        if(this.limitedFrames>=4){
          this.setQuality(this.data.settings.quality==='high'?'medium':'low',true)
          this.autoQuality=true;this.limitedFrames=0
        }
      }
      this.fpsFrames = 0;
      this.fpsAcc = 0;
    }
    if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 1.5);

    if (this.phase === 'loading') {
      this.heroFish.root.scale.setScalar(2.6);this.orangeCat.root.position.set(2.12, this.pier.deckY, 0);this.heroFish.root.rotation.set(0,.98,0);
      this.orangeCat.update(this.simTime, 'idle', 0);
      this.heroFish.root.position.set(this.introFishStart.x, this.pier.deckY + 0.27, 0);
      this.heroFish.update(this.simTime, 0, 0, 'flop', 0);
      const tall=this.camera.aspect<.85
      this.camera.position.set(tall?-4.7:-2.34,this.pier.deckY+1.46+Math.sin(this.simTime*.55)*.031,tall?4.58:3.6)
      this.camera.lookAt(tall?.02:-.78,this.pier.deckY+(tall?1.27:.64),tall?0:-.78);
    } else if (this.phase === 'intro' || this.phase === 'waking') {
      this.applyIntroState(this.introProgress, this.simTime, dt);
    } else {
      this.updateExplore(dt, this.simTime);
    }

    this.deckShade.position.set(this.orangeCat.root.position.x-.06,this.pier.deckY+.018,0)
    this.deckShade.visible=this.orangeCat.root.visible
    this.fishShade.visible=this.phase==='loading'||(this.phase==='intro'&&this.introProgress<.515)
    if(this.fishShade.visible)this.fishShade.position.set(this.heroFish.root.position.x,this.pier.deckY+.019,this.heroFish.root.position.z)
    const camUW = this.isCameraUnderwater(this.simTime);
    this.weather.update(this.simTime, dt, this.camera.position, camUW, this.inCave);
    const ws = this.weather.state;
    this.updateAtmosphere(this.simTime);
    this.pier.update(this.simTime, ws.waveParams, ws.nightAmt, ws.windX, ws.windZ);
    this.reefWorld.update(this.simTime, dt, this.fog.color, this.fog.near, this.fog.far, ws.causticMul, ws.godRayMul, ws.nightAmt, ws.lightningFlash, ws.sunColor);
    if(this.seaCave.root.visible)this.seaCave.update(this.simTime);
    if(this.maelstrom.root.visible)this.maelstrom.update(this.simTime, dt);
    if (this.phase !== 'explore') {
      this.wildlife.update(this.simTime, dt, this.fishPos, true, ws.nightAmt, ws.stormAmt);
      this.biosphere.update(this.simTime, dt, this.fishPos, 1.0, true, ws, this.fog.color, this.fog.near, this.fog.far);
    }
    this.coast.update(this.simTime,ws.waveParams,this.fishPos)
    this.cull()
    this.monuments.update(this.simTime);
    this.octopus.update(this.simTime, elapsed, this.octoCamera);
    this.updateBurstParticles(dt);

    this.renderFrame();

    this.hudEmitAcc += dt;
    if (this.hudEmitAcc >= 0.065) {
      this.hudEmitAcc = 0;
      this.emitHud(false);
    }
  };

  private emitHud(_force: boolean): void {
    const depth = Math.max(0, -this.fishPos.y);
    const depthZoneName = this.inCave
      ? 'Goa Rahasia'
      : depth < 3.6
        ? 'Pesisir Dangkal'
        : depth < 18
          ? 'Laguna Karang'
          : 'Palung Dalam';
    const deg = (((-this.fishYaw * 180) / Math.PI) % 360 + 360) % 360;
    const markers=this.computeNearbyScreenMarkers()
    this.callbacks.onHudUpdate({
      phase: this.phase,
      introProgress: this.introProgress,
      cameraMode: this.cameraMode,
      depth,
      depthZoneName,
      speed: this.fishVel.length(),
      headingDeg: deg,
      playerX: this.fishPos.x,
      playerY: this.fishPos.y,
      playerZ: this.fishPos.z,
      coins: this.coins,
      coinsTotal: this.reefWorld.coins.length,
      xp: this.xp,
      species: this.currentSpecies,
      nextSpecies: FISH_SPECIES[this.earnedCount]??null,
      stung: this.stingTimer > 0,
      chased: this.chasedByPredator,
      strandedOn: this.strandedOn,
      inCave: this.inCave,
      inVortex: this.inVortex,
      vortexStrength: this.vortexStrength,
      activeZone: this.activeZone,
      nearbyPrompt: this.nearbyPrompt,
      nearbyItem: this.nearbyMonument,
      markers,
      muted: this.audio.isMuted(),
      musicEnabled: this.audio.isMusicEnabled(),
      musicVolume: this.audio.getMusicVolume(),
      musicMood: this.audio.getMusicMood(),
      weather: this.weather.state.id,
      weatherLabel: this.weather.state.label,
      weatherAuto: this.weather.isAutoCycle(),
      biotaDiscovered: this.biosphere.getDiscoveredCount(),
      biotaTotal: this.biosphere.getTotalSpeciesCount(),
      autopilotTarget: this.autopilotGoal ? this.autopilotGoal.label : null,
      boundaryWarn: this.boundaryWarn,
      fps: this.currentFps,
    });
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.inputBlocked || e.defaultPrevented || e.isComposing) return;
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement)return
    if(e.target instanceof HTMLButtonElement||e.target instanceof HTMLAnchorElement){
      if(this.phase!=='explore'||!['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyX','ShiftLeft','ShiftRight'].includes(e.code))return
      e.target.blur()
    }
    this.keys.add(e.code);
    if (this.phase === 'explore') {
      if(e.code==='Home'){
        this.orbitYawOffset=0;this.orbitPitch=.2;this.zoomTarget=8.4
        e.preventDefault()
      }
      if (e.code === 'KeyC') this.toggleCameraMode();
      else if (!e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.code==='KeyE'||e.key==='Enter'||e.code==='NumpadEnter')) {
        e.preventDefault()
        this.interactNearest()
      }
      else if (e.code === 'KeyM') this.toggleMute();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.inputBlocked || e.target !== this.renderer.domElement) return;
    this.dragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDownDist = 0;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.dragging || this.phase !== 'explore') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.pointerDownDist += Math.hypot(dx, dy);
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    if (this.cameraMode === 'first') {
      this.fishYaw -= dx * 0.0045;
      this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * 0.0035, -0.35, 0.72);
    } else {
      this.orbitYawOffset -= dx * 0.0055;
      this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * 0.0045, -0.22, 0.85);
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.dragging) return;
    this.dragging = false;
    if (!this.racing&&this.pointerDownDist < 6 && this.phase === 'explore' && e.target === this.renderer.domElement) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.ndc, this.camera);
      const hits = this.raycaster.intersectObjects(this.monuments.hitMeshes, false);
      if (hits.length > 0) {
        const found = this.monuments.items.find((m) => m.id === hits[0].object.userData.monumentId);
        if (found) {
          this.audio.playBubble(0.16);
          this.callbacks.onOpenMonument(found.payload);
        }
      }
    }
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.inputBlocked || this.phase !== 'explore' || e.target !== this.renderer.domElement) return;
    if(e.ctrlKey||e.metaKey)return
    const delta=THREE.MathUtils.clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?360:1),-160,160)
    this.zoomTarget=THREE.MathUtils.clamp(this.zoomTarget*Math.exp(delta*.0011),4.8,17.5)
  };

  private onResize = (): void => {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.octoCamera.aspect = w / h;
    this.octoCamera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.renderRatio(this.data.settings.quality,w,h))
    this.renderer.setSize(w, h);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.composer?.setSize(w, h);
    // Composer resizes all active passes at the effective pixel ratio.
  };

  private onVisibilityChange = (): void => {
    if (!document.hidden) this.race.previous=this.lastTs=performance.now();
    else this.keys.clear()
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.autoPlayTween?.kill();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    for(const group of [this.coast?.root,this.race.root,this.sky,this.water])group?.traverse(m=>{
      if(m instanceof THREE.Mesh){
        m.geometry.dispose()
        if(!Array.isArray(m.material))m.material.dispose()
      }
    })
    this.race.flow.map?.dispose()
    this.pier?.dispose();
    this.heroFish?.dispose();
    this.orangeCat?.dispose();
    this.deckShade?.geometry.dispose()
    this.deckShade?.material.map?.dispose()
    this.deckShade?.material.dispose()
    this.reefWorld?.dispose();
    this.seaCave?.dispose();
    this.maelstrom?.dispose();
    this.wildlife?.dispose();
    this.biosphere?.dispose();
    this.weather?.dispose();
    this.octopus?.dispose();
    this.monuments?.dispose();
    this.skyMat?.dispose();
    this.oceanMat?.dispose();
    this.textures?.dispose();
    this.audio.dispose();
    this.pmremTarget?.dispose();
    this.composer?.dispose();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}

export { SUN_DIRECTION };
