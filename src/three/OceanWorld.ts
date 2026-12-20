import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { MonumentPayload, OceanZone, PortfolioData, WorldHudState, ZoneId } from '../lib/types';
import { OCEAN_ZONES } from '../lib/portfolioStore';
import { OceanAudio } from '../lib/audio';
import { seabedHeight, WORLD_RADIUS } from './noise';
import { createProceduralTextures, type ProceduralTexturePack } from './textures';
import { createOceanSurfaceMaterial, createSkyDome, SUN_DIRECTION } from './shaders';
import { createHeroFish, type FishAnimMode, type HeroFishController } from './models/heroFish';
import { createOrangeCat, type CatAnimState, type OrangeCatController } from './models/orangeCat';
import { createHarborPier, type PierController } from './models/pier';
import { createMarineWildlife, type WildlifeController } from './models/wildlife';
import { createReefWorld, type ReefWorldController } from './models/reefWorld';
import { createMonumentSystem, type MonumentSystem } from './monuments';

gsap.registerPlugin(ScrollTrigger);

export interface OceanWorldCallbacks {
  onProgress: (pct: number, status: string) => void;
  onHudUpdate: (state: WorldHudState) => void;
  onOpenMonument: (payload: MonumentPayload) => void;
  onCue: (message: string, accent?: string) => void;
  onWakeBlur: (blurPx: number, darkOverlay: number, bubbleVeil: number) => void;
  onIntroComplete: () => void;
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export class OceanWorld {
  private container: HTMLElement;
  private scrollTriggerEl: HTMLElement;
  private callbacks: OceanWorldCallbacks;
  private data: PortfolioData;
  private audio = new OceanAudio();

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTexturePack;
  private skyMat!: THREE.ShaderMaterial;
  private oceanMat!: THREE.ShaderMaterial;
  private fog!: THREE.Fog;
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;

  private pier!: PierController;
  private heroFish!: HeroFishController;
  private orangeCat!: OrangeCatController;
  private reefWorld!: ReefWorldController;
  private wildlife!: WildlifeController;
  private monuments!: MonumentSystem;

  // Underwater bubble pool (strictly y < -0.1) + crisp above-water splash droplet pool + 3D splash crown!
  private burstPoints!: THREE.Points;
  private burstPos!: Float32Array;
  private burstVel!: Float32Array;
  private burstLife!: Float32Array;
  private burstCount = 90;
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
  private disposed = false;

  private phase: WorldHudState['phase'] = 'loading';
  private introProgress = 0;
  private introScrollTrigger: ScrollTrigger | null = null;
  private autoPlayTween: gsap.core.Tween | null = null;
  private bumpTriggered = false;
  private splashTriggered = false;
  private wakeNotified = false;
  private camShake = 0;

  // Camera & fish explore physics
  private cameraMode: 'third' | 'first' = 'third';
  private firstPersonBlend = 0; // 0 = 3P, 1 = 1P
  private fishPos = new THREE.Vector3(-0.75, 2.99, 0);
  private fishVel = new THREE.Vector3();
  private fishYaw = 0; // 0 faces -Z
  private fishPitch = 0;
  private turnRate = 0;
  private orbitYawOffset = 0;
  private orbitPitch = 0.24;
  private camDist = 7.8;
  private camPosSmooth = new THREE.Vector3(-5.6, 4.4, 4.8);
  private camLookSmooth = new THREE.Vector3(2.4, 3.0, 0);
  private airborne = false;

  // Interactive discovery state
  private pearlsCollected = 0;
  private visitedZones = new Set<ZoneId>(['pier']);
  private activeZone: OceanZone | null = OCEAN_ZONES[0];
  private nearbyMonument: MonumentPayload | null = null;
  private nearbyPrompt: string | null = null;
  private autopilotGoal: OceanZone | null = null;
  private boundaryWarn = false;
  private lastDashSound = 0;
  private inputBlocked = false;
  private autopilotAvoidSign = 0;

  // Input state
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchRise = 0;
  private touchDash = false;
  private dragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownDist = 0;
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  // Temp colors/vectors (zero per-frame GC allocation!)
  private tmpColorA = new THREE.Color();
  private tmpColorB = new THREE.Color();
  private aboveFogColor = new THREE.Color('#ddd2c1');
  private shallowFogColor = new THREE.Color('#0c7b96');
  private midFogColor = new THREE.Color('#055170');
  private abyssFogColor = new THREE.Color('#021327');
  private biomeFogColor = new THREE.Color('#0c7b96');
  private biomeTintSmoothed = new THREE.Color('#0c7b96');
  private tmpVecA = new THREE.Vector3();
  private tmpVecB = new THREE.Vector3();
  private tmpVecC = new THREE.Vector3();
  private tmpVecD = new THREE.Vector3();
  private introFishStart = new THREE.Vector3(-0.78, 2.89, 0.0);
  private introFishWater = new THREE.Vector3(-1.4, -5.8, -11.4);
  private zoneArrivalHeading = 0;
  private readonly zoneStops: Record<ZoneId, { x: number; y: number; z: number; lookX: number; lookY: number; lookZ: number }> = {
    pier: { x: -3.5, y: -5.2, z: -8.0, lookX: 0, lookY: -5.8, lookZ: -24 },
    profile: { x: 0, y: -7.4, z: -15.5, lookX: 0, lookY: -8.2, lookZ: -24 },
    projects: { x: -19, y: -9.5, z: -34, lookX: -46, lookY: -12.0, lookZ: -34 },
    achievements: { x: 24, y: -10.5, z: -30, lookX: 43, lookY: -12.6, lookZ: -30 },
    experiences: { x: -30, y: -11.0, z: 22, lookX: -52, lookY: -13.2, lookZ: 22 },
    education: { x: 31, y: -12.2, z: 22, lookX: 46, lookY: -12.0, lookZ: 26 },
    socials: { x: -2, y: -6.0, z: 34, lookX: -2, lookY: -6.8, lookZ: 53 },
    skills: { x: 0, y: -25.0, z: -55, lookX: 0, lookY: -27.5, lookZ: -77 },
  };

  constructor(
    container: HTMLElement,
    scrollTriggerEl: HTMLElement,
    data: PortfolioData,
    callbacks: OceanWorldCallbacks
  ) {
    this.container = container;
    this.scrollTriggerEl = scrollTriggerEl;
    this.data = data;
    this.callbacks = callbacks;
    this.cameraMode = data.settings.defaultCamera;
    this.firstPersonBlend = this.cameraMode === 'first' ? 1 : 0;
  }

  public async init(): Promise<void> {
    this.callbacks.onProgress(8, 'Menyiapkan mesin WebGL & tata cahaya...');
    await nextFrame();
    if (this.disposed) return;

    const quality = this.data.settings.quality;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: quality !== 'low',
      powerPreference: 'high-performance',
      alpha: false,
    });
    const maxDpr = quality === 'low' ? 1.15 : quality === 'medium' ? 1.45 : 1.75;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.fog = new THREE.Fog('#ddd2c1', 50, 225);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.15, 420);
    this.camera.position.copy(this.camPosSmooth);
    this.camera.lookAt(this.camLookSmooth);

    // Coastal golden-hour lighting rig (warm sunlit key vs cool cerulean fill + crisp grounded shadows!)
    this.hemiLight = new THREE.HemisphereLight('#bfe9ff', '#286c7a', 1.25);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#ffe4b5', 2.45);
    this.sunLight.position.set(-48, 52, -46);
    if (quality !== 'low') {
      this.sunLight.castShadow = true;
      const smSize = quality === 'high' ? 2048 : 1024;
      this.sunLight.shadow.mapSize.set(smSize, smSize);
      this.sunLight.shadow.camera.left = -24;
      this.sunLight.shadow.camera.right = 28;
      this.sunLight.shadow.camera.top = 20;
      this.sunLight.shadow.camera.bottom = -20;
      this.sunLight.shadow.camera.near = 12;
      this.sunLight.shadow.camera.far = 135;
      this.sunLight.shadow.bias = -0.0004;
    }
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight('#5ec4f0', 0.96);
    this.fillLight.position.set(35, -18, 42);
    this.scene.add(this.fillLight);

    this.callbacks.onProgress(22, 'Melukis tekstur kayu dermaga, sisik ikan & bulu si Oyen...');
    await nextFrame();
    if (this.disposed) return;
    this.textures = createProceduralTextures();

    // Sky dome + Animated dual-sided Ocean Surface
    this.skyMat = createSkyDome();
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(280, 28, 18), this.skyMat);
    this.scene.add(skyDome);

    this.oceanMat = createOceanSurfaceMaterial();
    const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(360, 360, 72, 72), this.oceanMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.renderOrder = 1; // keep below underwater monument glows (3) & badges (4)
    this.scene.add(waterMesh);

    this.callbacks.onProgress(42, 'Membangun jembatan kayu, mercusuar, perahu & karakter...');
    await nextFrame();
    if (this.disposed) return;

    this.pier = createHarborPier(this.textures, this.data.profile.name, this.data.profile.role);
    this.scene.add(this.pier.root);

    this.heroFish = createHeroFish(this.textures, this.data.profile.fishPalette);
    this.heroFish.root.position.set(this.introFishStart.x, this.pier.deckY + 0.38, this.introFishStart.z);
    this.scene.add(this.heroFish.root);

    this.orangeCat = createOrangeCat(this.textures);
    this.orangeCat.root.position.set(8.4, this.pier.deckY, 0.0);
    this.orangeCat.root.rotation.y = Math.PI / 2; // face -X along bridge toward fish
    this.scene.add(this.orangeCat.root);

    this.callbacks.onProgress(64, 'Membentuk dasar laut, terumbu karang & hutan kelp...');
    await nextFrame();
    if (this.disposed) return;

    this.reefWorld = createReefWorld(this.textures, quality);
    this.scene.add(this.reefWorld.root);

    this.callbacks.onProgress(80, 'Menghidupkan kawanan ikan, pari manta, penyu & ubur-ubur...');
    await nextFrame();
    if (this.disposed) return;

    this.wildlife = createMarineWildlife();
    this.scene.add(this.wildlife.root);

    this.callbacks.onProgress(90, 'Memasang monumen proyek, prestasi, pengalaman & sosial...');
    await nextFrame();
    if (this.disposed) return;

    this.monuments = createMonumentSystem(this.textures, this.data);
    this.scene.add(this.monuments.root);

    this.initBurstParticles();

    // Precompile all shaders so zero stutter after clicking Start!
    this.callbacks.onProgress(96, 'Mengompilasi shader GPU agar eksplorasi tanpa loading...');
    await nextFrame();
    if (this.disposed) return;

    this.renderer.compile(this.scene, this.camera);
    this.applyIntroState(0, 0, 0.016);
    this.renderer.render(this.scene, this.camera);

    this.bindEvents();
    this.setupIntroScrollTrigger();

    this.callbacks.onProgress(100, 'Siap berenang!');
    this.lastTs = performance.now();
    this.tick(this.lastTs);
  }

  private initBurstParticles(): void {
    // 1. Underwater bubble burst pool (strictly subtle translucent bubbles below y = -0.1)
    this.burstPos = new Float32Array(this.burstCount * 3);
    this.burstVel = new Float32Array(this.burstCount * 3);
    this.burstLife = new Float32Array(this.burstCount);
    for (let i = 0; i < this.burstCount; i++) {
      this.burstPos[i * 3 + 1] = -999;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.burstPos, 3));
    const mat = new THREE.PointsMaterial({
      map: this.textures.bubbleSprite,
      size: 0.30,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.burstPoints = new THREE.Points(geo, mat);
    this.burstPoints.frustumCulled = false;
    this.scene.add(this.burstPoints);

    // 2. Crisp above-water splash droplet pool (tiny cool-white water droplets with real gravity — zero giant blurry bokeh!)
    this.dropletPos = new Float32Array(this.dropletCount * 3);
    this.dropletVel = new Float32Array(this.dropletCount * 3);
    this.dropletLife = new Float32Array(this.dropletCount);
    for (let i = 0; i < this.dropletCount; i++) {
      this.dropletPos[i * 3 + 1] = -999;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(this.dropletPos, 3));
    const dMat = new THREE.PointsMaterial({
      map: this.textures.dropletSprite,
      color: '#f8fafc',
      size: 0.115,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.dropletPoints = new THREE.Points(dGeo, dMat);
    this.dropletPoints.frustumCulled = false;
    this.dropletPoints.renderOrder = 3;
    this.scene.add(this.dropletPoints);

    // 3. Soft Organic Foaming Splash Skirt & Expanding Surface Rings (no rigid lampshade cone!)
    this.splashCrownGroup = new THREE.Group();
    this.splashCrownGroup.visible = false;
    const crownGeo = new THREE.CylinderGeometry(1.48, 0.72, 1.05, 32, 6, true);
    crownGeo.translate(0, 0.525, 0);
    {
      const cp = crownGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < cp.count; i++) {
        const x = cp.getX(i);
        const y = cp.getY(i);
        const z = cp.getZ(i);
        const t = THREE.MathUtils.clamp(y / 1.05, 0, 1);
        const ang = Math.atan2(z, x);
        // Organic curved flare with choppy foaming peaks
        const flare = 1.0 + t * t * 0.56 + Math.sin(ang * 8.0) * 0.16 * t;
        cp.setX(i, x * flare);
        cp.setZ(i, z * flare);
        cp.setY(i, y * (0.78 + Math.sin(ang * 11.0 + 0.4) * 0.32 * t));
      }
      crownGeo.computeVertexNormals();
    }
    const crownMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uOpacity: { value: 0.68 },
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
        varying vec2 vUv;
        void main() {
          float ang = vUv.x * 6.2831853;
          float jets = pow(max(0.0, sin(ang * 7.0) * 0.5 + 0.5), 1.9) * 0.55
                     + pow(max(0.0, cos(ang * 13.0 + 1.1) * 0.5 + 0.5), 2.4) * 0.45;
          float crest = 0.25 + jets * 0.65;
          float vFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(crest, crest * 0.35, vUv.y);
          float alpha = vFade * (0.28 + jets * 0.72) * uOpacity;
          vec3 col = mix(vec3(0.76, 0.94, 1.0), vec3(0.98, 1.0, 1.0), smoothstep(0.14, 0.62, vUv.y));
          if (alpha < 0.03) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.splashCrownMesh = new THREE.Mesh(crownGeo, crownMat);
    this.splashCrownMesh.renderOrder = 2;

    const rMatA = new THREE.MeshBasicMaterial({ color: '#f0f9ff', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
    const rMatB = new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false });
    this.splashRingA = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.08, 32), rMatA);
    this.splashRingA.rotation.x = -Math.PI / 2;
    this.splashRingA.position.y = 0.08;
    this.splashRingB = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.52, 32), rMatB);
    this.splashRingB.rotation.x = -Math.PI / 2;
    this.splashRingB.position.y = 0.07;

    this.splashCrownGroup.add(this.splashCrownMesh, this.splashRingA, this.splashRingB);
    this.scene.add(this.splashCrownGroup);
  }

  private triggerSplashCrown(x: number, z: number): void {
    this.splashCrownGroup.position.set(x, 0.04, z);
    this.splashCrownGroup.visible = true;
    this.splashAnimAge = 0;

    // Spawn 64 crisp parabolic spray droplets fanning radially from entry ring
    for (let k = 0; k < 64; k++) {
      const i = (this.dropletCursor + k) % this.dropletCount;
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.35 + Math.random() * 0.85;
      this.dropletPos[i * 3] = x + Math.cos(ang) * rad;
      this.dropletPos[i * 3 + 1] = 0.2 + Math.random() * 0.4;
      this.dropletPos[i * 3 + 2] = z + Math.sin(ang) * rad;
      const outSpd = 1.4 + Math.random() * 3.0;
      this.dropletVel[i * 3] = Math.cos(ang) * outSpd;
      this.dropletVel[i * 3 + 1] = 3.6 + Math.random() * 4.4;
      this.dropletVel[i * 3 + 2] = Math.sin(ang) * outSpd;
      this.dropletLife[i] = 0.65 + Math.random() * 0.55;
    }
    this.dropletCursor = (this.dropletCursor + 64) % this.dropletCount;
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

  private setupIntroScrollTrigger(): void {
    this.introScrollTrigger?.kill();
    this.introScrollTrigger = ScrollTrigger.create({
      trigger: this.scrollTriggerEl,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.55,
      onUpdate: (self) => {
        if (this.autoPlayTween?.isActive()) return;
        if (this.phase === 'intro' || this.phase === 'waking') {
          this.introProgress = self.progress;
          if (self.progress >= 0.992) {
            this.enterExploreMode();
          }
        }
      },
    });
  }

  public startFromPreloader(): void {
    this.audio.unlock();
    this.phase = 'intro';
    this.introProgress = 0;
    this.bumpTriggered = false;
    this.splashTriggered = false;
    this.wakeNotified = false;
    this.callbacks.onCue(`Scroll perlahan untuk mendekatkan si ${this.data.profile.catName || 'Oyen'}...`, '#fb923c');
    this.emitHud(true);
  }

  public playIntroAuto(): void {
    this.audio.unlock();
    if (this.phase !== 'intro' && this.phase !== 'waking') {
      this.replayIntro();
    }
    this.autoPlayTween?.kill();
    const maxScroll = Math.max(1, this.scrollTriggerEl.offsetHeight - window.innerHeight);
    const proxy = { p: this.introProgress };
    this.autoPlayTween = gsap.to(proxy, {
      p: 1,
      duration: Math.max(1.8, (1 - this.introProgress) * 6.4),
      ease: 'power1.inOut',
      onUpdate: () => {
        this.introProgress = proxy.p;
        window.scrollTo(0, proxy.p * maxScroll);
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
    this.fishYaw = -0.18;
    this.fishPitch = -0.05;
    this.fishVel.set(0, 0, -3.5);
    this.enterExploreMode();
  }

  public replayIntro(): void {
    this.autoPlayTween?.kill();
    this.autopilotGoal = null;
    this.phase = 'intro';
    this.introProgress = 0;
    this.bumpTriggered = false;
    this.splashTriggered = false;
    this.wakeNotified = false;
    this.airborne = false;
    this.heroFish.root.visible = true;
    this.scrollTriggerEl.style.display = 'block';
    this.setupIntroScrollTrigger();
    ScrollTrigger.refresh();
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    this.camPosSmooth.set(-7.8, 4.95, 8.2);
    this.camLookSmooth.set(4.8, this.pier.deckY + 1.05, -0.35);
    this.callbacks.onWakeBlur(0, 0, 0);
    this.callbacks.onCue(`Kamu terlempar di jembatan kayu! Scroll atau tekan "Putar Intro"...`, '#fb923c');
    this.emitHud(true);
  }

  private enterExploreMode(): void {
    if (this.phase === 'explore') return;
    this.autoPlayTween?.kill();
    this.phase = 'explore';
    this.introProgress = 1;
    this.fishPos.copy(this.introFishWater);
    this.fishVel.set(0, 0, -4.5);
    this.fishYaw = -0.12;
    this.fishPitch = -0.06;
    this.orbitYawOffset = 0;
    this.orbitPitch = 0.22;
    this.callbacks.onWakeBlur(0, 0, 0);
    this.scrollTriggerEl.style.display = 'none';
    this.introScrollTrigger?.kill();
    this.introScrollTrigger = null;
    window.scrollTo(0, 0);
    this.callbacks.onIntroComplete();
    this.callbacks.onCue('Kamu sadar di lautan! Berenanglah dengan WASD / Panah • C ganti kamera', '#38bdf8');
    this.emitHud(true);
  }

  public toggleCameraMode(): 'third' | 'first' {
    this.cameraMode = this.cameraMode === 'third' ? 'first' : 'third';
    this.callbacks.onCue(
      this.cameraMode === 'first' ? 'Mode Kamera: POV Ikan (1P)' : 'Mode Kamera: Tampak Ikan (3P)',
      '#38bdf8'
    );
    this.emitHud(true);
    return this.cameraMode;
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const m = this.audio.toggleMute();
    this.emitHud(true);
    return m;
  }

  public setQuality(q: 'high' | 'medium' | 'low'): void {
    this.data.settings.quality = q;
    const maxDpr = q === 'low' ? 1.15 : q === 'medium' ? 1.45 : 1.75;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    const enableShadows = q !== 'low';
    this.renderer.shadowMap.enabled = enableShadows;
    if (enableShadows && !this.sunLight.castShadow) {
      this.sunLight.castShadow = true;
      const smSize = q === 'high' ? 2048 : 1024;
      this.sunLight.shadow.mapSize.set(smSize, smSize);
      this.sunLight.shadow.camera.left = -24;
      this.sunLight.shadow.camera.right = 28;
      this.sunLight.shadow.camera.top = 20;
      this.sunLight.shadow.camera.bottom = -20;
      this.sunLight.shadow.camera.near = 12;
      this.sunLight.shadow.camera.far = 135;
      this.sunLight.shadow.bias = -0.0004;
    }
    this.renderer.shadowMap.needsUpdate = enableShadows;
  }

  public updatePortfolioData(data: PortfolioData): void {
    this.data = data;
    this.heroFish.setPalette(data.profile.fishPalette);
    this.pier.setSignName(data.profile.name, data.profile.role);
    this.setQuality(data.settings.quality);
    this.nearbyMonument = null;
    this.nearbyPrompt = null;
    this.monuments.rebuild(data);
  }

  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
    if (blocked) {
      this.keys.clear();
      this.dragging = false;
    }
  }

  public swimToZone(zoneId: ZoneId): void {
    const zone = OCEAN_ZONES.find((z) => z.id === zoneId);
    if (!zone) return;
    this.audio.unlock();
    if (this.phase !== 'explore') {
      this.skipIntro();
    }
    this.autopilotGoal = zone;
    this.autopilotAvoidSign = 0;
    this.callbacks.onCue(`Berenang menuju ${zone.label}...`, zone.color);
    this.emitHud(true);
  }

  public setTouchInput(moveX: number, moveY: number, rise: number, dash: boolean): void {
    this.touchMoveX = moveX;
    this.touchMoveY = moveY;
    this.touchRise = rise;
    this.touchDash = dash;
    if (Math.abs(moveX) > 0.1 || Math.abs(moveY) > 0.1) {
      this.autopilotGoal = null;
    }
  }

  public interactNearest(): void {
    if (this.nearbyMonument) {
      this.audio.playBubble(0.16);
      this.callbacks.onOpenMonument(this.nearbyMonument);
    }
  }

  public resetPearls(): void {
    this.pearlsCollected = 0;
    this.reefWorld.resetPearls();
    this.emitHud(true);
  }

  public getZones(): OceanZone[] {
    return OCEAN_ZONES;
  }

  public getMonumentPositions(): { x: number; z: number; color: string }[] {
    return this.monuments.items.map((m) => ({
      x: m.worldPos.x,
      z: m.worldPos.z,
      color: m.payload.kind === 'project' ? m.payload.data.color : '#38bdf8',
    }));
  }

  private applyIntroState(p: number, time: number, dt: number): void {
    const deckY = this.pier.deckY;
    let fishMode: FishAnimMode = 'flop';
    let catState: CatAnimState = 'stalk';
    let catPhase = 0;
    let blink = 0;

    // Reset one-shot cues if user scrubs backward during intro
    if (p < 0.42) this.bumpTriggered = false;
    if (p < 0.68) this.splashTriggered = false;
    if (p < 0.82) this.wakeNotified = false;

    // 1. Fish position & animation along intro timeline (0 -> 1)
    if (p < 0.48) {
      // Flopping horizontally on the sunlit weathered bridge planks (cleanly above deck surface!)
      this.fishPos.set(this.introFishStart.x, deckY + 0.30, 0.0);
      this.fishYaw = 0.08 + Math.sin(time * 0.9) * 0.06;
      this.fishPitch = 0;
      fishMode = 'flop';
      this.phase = 'intro';
    } else if (p < 0.77) {
      // Launched in graceful readable nose-down diving arc off the western bridge edge into the sea!
      const t = (p - 0.48) / (0.77 - 0.48);
      const x = THREE.MathUtils.lerp(this.introFishStart.x, -5.2, t);
      const z = THREE.MathUtils.lerp(0.0, -2.2, t);
      const arcY = (1 - t) * (1 - t) * (deckY + 0.30) + 2 * (1 - t) * t * 6.4 + t * t * -0.4;
      this.fishPos.set(x, arcY, z);
      this.fishYaw = THREE.MathUtils.lerp(1.22, 1.48, t); // nose clearly toward ocean entry (-X)
      this.fishPitch = THREE.MathUtils.lerp(0.32, -0.92, t);
      fishMode = 'fall';
      this.phase = 'intro';
    } else if (p < 0.88) {
      // Plunging down underwater with bubbles trailing
      const t = (p - 0.77) / (0.88 - 0.77);
      const easeOut = 1 - Math.pow(1 - t, 3);
      this.fishPos.set(
        THREE.MathUtils.lerp(-5.2, this.introFishWater.x, easeOut),
        THREE.MathUtils.lerp(-0.4, this.introFishWater.y, easeOut),
        THREE.MathUtils.lerp(-2.2, this.introFishWater.z, easeOut)
      );
      this.fishYaw = -0.15;
      this.fishPitch = THREE.MathUtils.lerp(-0.8, -0.05, easeOut);
      fishMode = 'wake';
      blink = 0.95;
      this.phase = 'intro';
    } else {
      // Slowly waking up underwater facing Gerbang Profil!
      const t = (p - 0.88) / 0.12;
      this.fishPos.copy(this.introFishWater);
      this.fishYaw = -0.12 + Math.sin(time * 0.9) * 0.04;
      this.fishPitch = -0.04;
      fishMode = 'wake';
      blink = t < 0.45 ? 1 - t / 0.45 : t < 0.62 ? ((t - 0.45) / 0.17) * 0.85 : Math.max(0, 0.85 - ((t - 0.62) / 0.32) * 0.85);
      this.phase = 'waking';
    }

    // 2. Oyen (Orange Cat) movement & choreography (accurate paw contact distance = ZERO head clipping!)
    if (p < 0.32) {
      const t = p / 0.32;
      this.orangeCat.root.position.set(THREE.MathUtils.lerp(8.4, 2.05, t), deckY, Math.sin(t * 6) * 0.06);
      catState = 'stalk';
      catPhase = t;
    } else if (p < 0.44) {
      const t = (p - 0.32) / 0.12;
      this.orangeCat.root.position.set(THREE.MathUtils.lerp(2.05, 1.85, t), deckY, 0);
      catState = 'crouch';
      catPhase = t;
    } else if (p < 0.56) {
      const t = (p - 0.44) / 0.12;
      // Cat reaches x=0.42 right at paw-swipe impact (paw touches x=-0.62 next to fish at -0.78!)
      const lungeX = t < 0.42 ? THREE.MathUtils.lerp(1.85, 0.42, t / 0.42) : THREE.MathUtils.lerp(0.42, -0.35, (t - 0.42) / 0.58);
      this.orangeCat.root.position.set(lungeX, deckY, 0);
      catState = 'lunge';
      catPhase = t;
    } else {
      this.orangeCat.root.position.set(-0.65, deckY, 0);
      catState = 'watch';
      catPhase = 1;
    }

    // Trigger one-shot dramatic events cleanly!
    if (p >= 0.48 && !this.bumpTriggered) {
      this.bumpTriggered = true;
      this.camShake = 0.52;
      this.audio.playCatBump();
      this.callbacks.onCue(`MEONG! Diseruduk si ${this.data.profile.catName || 'Oyen'}!`, '#fb923c');
    }
    if (p >= 0.755 && !this.splashTriggered) {
      this.splashTriggered = true;
      this.camShake = 0.45;
      this.audio.playSplash(1.1);
      this.triggerSplashCrown(-5.2, -2.2);
      this.spawnBurst(new THREE.Vector3(-5.2, -0.65, -2.2), 28, 3.8, 0.6);
      this.callbacks.onCue('BYUR!!', '#67e8f9');
    }
    if (p >= 0.89 && !this.wakeNotified) {
      this.wakeNotified = true;
      this.callbacks.onCue('Lambat laun kesadaranmu kembali di dasar samudra...', '#bae6fd');
    }

    // Sync models
    this.heroFish.root.visible = true;
    this.heroFish.root.position.copy(this.fishPos);
    this.heroFish.root.rotation.order = 'YXZ';
    this.heroFish.root.rotation.set(this.fishPitch, this.fishYaw, 0);
    this.heroFish.update(time, p > 0.48 ? 10 : 1, 0, fishMode, blink);
    this.orangeCat.update(time, catState, catPhase);

    // Camera choreography tracking the story
    if (p < 0.48) {
      const t = p / 0.48;
      this.tmpVecA.set(
        THREE.MathUtils.lerp(-7.8, -5.0, t) + Math.sin(time * 0.4) * 0.2,
        THREE.MathUtils.lerp(4.95, 3.85, t) + Math.cos(time * 0.55) * 0.08,
        THREE.MathUtils.lerp(8.2, 4.4, t)
      );
      this.tmpVecB.set(THREE.MathUtils.lerp(4.8, 0.55, t), deckY + 1.05, -0.35);
    } else if (p < 0.77) {
      const t = (p - 0.48) / 0.29;
      this.tmpVecA.set(
        THREE.MathUtils.lerp(-4.6, -8.8, t),
        THREE.MathUtils.lerp(3.65, 1.85, t),
        THREE.MathUtils.lerp(3.8, 3.2, t)
      );
      this.tmpVecB.copy(this.fishPos);
    } else {
      const t = (p - 0.77) / 0.23;
      const ease = 1 - Math.pow(1 - t, 3);
      this.tmpVecA.set(
        THREE.MathUtils.lerp(-8.8, this.introFishWater.x - 1.2, ease),
        THREE.MathUtils.lerp(1.4, this.introFishWater.y + 1.45, ease),
        THREE.MathUtils.lerp(3.0, this.introFishWater.z + 6.8, ease)
      );
      this.tmpVecB.copy(this.fishPos).add(this.tmpVecD.set(0, 0.15, -3.5 * ease));
    }

    const posAlpha = 1 - Math.exp(-7.5 * Math.max(dt, 0.001));
    const lookAlpha = 1 - Math.exp(-9.0 * Math.max(dt, 0.001));
    this.camPosSmooth.lerp(this.tmpVecA, posAlpha);
    this.camLookSmooth.lerp(this.tmpVecB, lookAlpha);

    // Subtle micro-shake on bump & splash
    const shakeX = this.camShake > 0.01 ? (Math.random() - 0.5) * this.camShake * 0.5 : 0;
    const shakeY = this.camShake > 0.01 ? (Math.random() - 0.5) * this.camShake * 0.4 : 0;
    this.camera.position.set(this.camPosSmooth.x + shakeX, this.camPosSmooth.y + shakeY, this.camPosSmooth.z);
    this.camera.lookAt(this.camLookSmooth);
    const fovTarget = p > 0.48 && p < 0.78 ? 64 : 58;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, fovTarget, 1 - Math.exp(-6.5 * Math.max(dt, 0.001)));
    this.camera.updateProjectionMatrix();

    // Waking-up blur & vignette overlay progression (starts AFTER splash plunge so splash crown is razor-sharp!)
    if (p < 0.785) {
      this.callbacks.onWakeBlur(0, 0, 0);
    } else if (p < 0.87) {
      const u = (p - 0.785) / 0.085;
      this.callbacks.onWakeBlur(u * 12, u * 0.48, u * 0.95);
    } else {
      const u = (p - 0.87) / 0.13;
      this.callbacks.onWakeBlur((1 - u) * 12, (1 - u) * 0.48, (1 - u) * 0.95);
    }
  }

  private updateExplore(dt: number, time: number): void {
    // Keep Oyen watching cutely from the bridge edge!
    this.orangeCat.root.position.set(-0.65, this.pier.deckY, 0);
    this.orangeCat.update(time, 'watch', 1);

    // Read controls
    let fwd = this.touchMoveY;
    let turn = this.touchMoveX;
    let vertical = this.touchRise;
    const dash = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchDash || Boolean(this.autopilotGoal);

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 0.75;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) turn -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) turn += 1;
    if (this.keys.has('Space')) vertical += 1;
    if (this.keys.has('KeyQ') || this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyX')) {
      vertical -= 1;
    }

    if (!this.dragging && Math.abs(fwd) > 0.2 && this.cameraMode === 'third') {
      this.orbitYawOffset = THREE.MathUtils.lerp(this.orbitYawOffset, 0, Math.min(1, dt * 1.4));
    }

    fwd = THREE.MathUtils.clamp(fwd, -0.8, 1);
    turn = THREE.MathUtils.clamp(turn, -1, 1);
    vertical = THREE.MathUtils.clamp(vertical, -1, 1);

    if (Math.abs(fwd) > 0.08 || Math.abs(turn) > 0.08 || Math.abs(vertical) > 0.08) {
      this.autopilotGoal = null;
    }

    // Autopilot gentle glide to curated open postcard vantage point for each zone!
    if (this.autopilotGoal) {
      const vp = this.zoneStops[this.autopilotGoal.id];
      const gx = vp.x;
      const gz = vp.z;
      const gy = Math.min(-2.5, Math.max(seabedHeight(gx, gz) + 2.8, vp.y));
      const dx = gx - this.fishPos.x;
      const dy = gy - this.fishPos.y;
      const dz = gz - this.fishPos.z;
      const dist = Math.hypot(dx, dy, dz);
      const arriveDist = this.autopilotGoal.id === 'profile' ? 2.0 : 4.5;
      if (dist < arriveDist) {
        const arrivedZone = this.autopilotGoal;
        this.autopilotGoal = null;
        this.autopilotAvoidSign = 0;
        // Aim directly from actual arrival position toward zone look target so narrow mobile viewports stay centered
        this.zoneArrivalHeading = Math.atan2(-(vp.lookX - this.fishPos.x), -(vp.lookZ - this.fishPos.z));
        this.fishYaw = this.zoneArrivalHeading;
        this.fishPitch = -0.05;
        this.fishVel.multiplyScalar(0.06);
        this.orbitYawOffset = 0;
        this.orbitPitch =
          arrivedZone.id === 'skills'
            ? 0.14
            : arrivedZone.id === 'education'
              ? 0.11
              : arrivedZone.id === 'profile' && this.camera.aspect < 0.8
                ? 0.24
                : 0.19;
        this.callbacks.onCue(`Tiba di ${arrivedZone.label}!`, arrivedZone.color);
      } else {
        const horizDistGoal = Math.max(0.001, Math.hypot(dx, dz));
        const ux = dx / horizDistGoal;
        const uz = dz / horizDistGoal;
        // Look ahead for dry islands / shallow shoals and steer smoothly around them instead of deadlocking
        const checkMax = Math.min(18, horizDistGoal);
        let directBlocked = false;
        for (let s = 3; s <= checkMax; s += 3) {
          if (seabedHeight(this.fishPos.x + ux * s, this.fishPos.z + uz * s) > -1.7) {
            directBlocked = true;
            break;
          }
        }
        let steerX = ux;
        let steerZ = uz;
        if (directBlocked) {
          if (this.autopilotAvoidSign === 0) {
            // Probe left vs right tangent clearance and lock chosen side until direct line clears
            const probeSide = (sign: number): number => {
              const tx = -uz * sign;
              const tz = ux * sign;
              let minClear = 0;
              for (const frac of [0.35, 0.7, 1.0]) {
                const vx = ux * (1 - frac) + tx * frac;
                const vz = uz * (1 - frac) + tz * frac;
                const vn = Math.hypot(vx, vz) || 1;
                const h = seabedHeight(this.fishPos.x + (vx / vn) * 10, this.fishPos.z + (vz / vn) * 10);
                minClear += Math.min(0, h + 1.5);
              }
              return minClear;
            };
            this.autopilotAvoidSign = probeSide(1) <= probeSide(-1) ? 1 : -1;
          }
          // Blend perpendicular tangent vector around shoreline, opening wider if very close
          const closeFloor = seabedHeight(this.fishPos.x + ux * 4.5, this.fishPos.z + uz * 4.5);
          const blend = closeFloor > -1.6 ? 0.96 : 0.78;
          steerX = ux * (1 - blend) + (-uz * this.autopilotAvoidSign) * blend;
          steerZ = uz * (1 - blend) + (ux * this.autopilotAvoidSign) * blend;
        } else if (this.autopilotAvoidSign !== 0) {
          // Verify corridor ahead is comfortably open before releasing tangent lock
          const hMid = seabedHeight(this.fishPos.x + ux * 9, this.fishPos.z + uz * 9);
          if (hMid < -2.4 || horizDistGoal < 10) {
            this.autopilotAvoidSign = 0;
          } else {
            steerX = ux * 0.65 + (-uz * this.autopilotAvoidSign) * 0.35;
            steerZ = uz * 0.65 + (ux * this.autopilotAvoidSign) * 0.35;
          }
        }
        const targetYaw = Math.atan2(-steerX, -steerZ);
        let diff = targetYaw - this.fishYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.fishYaw += diff * Math.min(1, dt * (directBlocked ? 5.2 : 3.6));
        fwd = dist < 5.0 ? 0.42 : dist < 9.5 ? 0.65 : 1.0;
        const safeTargetY = directBlocked ? Math.min(gy, -3.2) : gy;
        vertical = THREE.MathUtils.clamp((safeTargetY - this.fishPos.y) / 5, -0.95, 0.95);
        this.turnRate = THREE.MathUtils.clamp(diff, -1.5, 1.5);
      }
    } else {
      const turnSpeed = 2.05;
      this.turnRate = THREE.MathUtils.lerp(this.turnRate, -turn, Math.min(1, dt * 7));
      this.fishYaw += -turn * turnSpeed * dt;
    }

    // Forward horizontal + vertical swimming forces (with playful surface jump breach!)
    const maxSpeed = dash ? 21.5 : 12.2;
    const accel = dash ? 32 : 20;
    const forwardX = -Math.sin(this.fishYaw);
    const forwardZ = -Math.cos(this.fishYaw);

    if (this.fishPos.y > 0.15) {
      // Airborne jump arc above ocean!
      this.airborne = true;
      this.fishVel.y -= 17.5 * dt;
    } else {
      if (this.airborne) {
        this.airborne = false;
        this.audio.playSplash(0.85);
        this.triggerSplashCrown(this.fishPos.x, this.fishPos.z);
        this.spawnBurst(new THREE.Vector3(this.fishPos.x, -0.5, this.fishPos.z), 20, 3.8, 0.5);
      }
      this.fishVel.x += forwardX * fwd * accel * dt;
      this.fishVel.z += forwardZ * fwd * accel * dt;
      this.fishVel.y += vertical * (dash ? 18 : 13.5) * dt;

      // Breach jump if dashing/rising sharply right into surface!
      if (this.fishPos.y > -0.45 && vertical > 0.5 && Math.hypot(this.fishVel.x, this.fishVel.z) > 8.5) {
        this.fishVel.y = 8.4;
        this.audio.playSplash(0.72);
        this.triggerSplashCrown(this.fishPos.x, this.fishPos.z);
      }

      // Smooth water drag
      const drag = Math.pow(0.14, dt);
      this.fishVel.x *= drag;
      this.fishVel.z *= drag;
      this.fishVel.y *= Math.pow(0.12, dt);

      const curHoriz = Math.hypot(this.fishVel.x, this.fishVel.z);
      if (curHoriz > maxSpeed) {
        const s = maxSpeed / curHoriz;
        this.fishVel.x *= s;
        this.fishVel.z *= s;
      }
    }

    // Dash bubble streak & whoosh
    if (dash && Math.abs(fwd) > 0.1 && this.fishPos.y < 0) {
      if (time - this.lastDashSound > 0.75) {
        this.lastDashSound = time;
        this.audio.playDash();
      }
      if (Math.random() < 0.45) {
        this.spawnBurst(this.fishPos, 1, 1.4, 0.8);
      }
    }

    const prevX = this.fishPos.x;
    const prevZ = this.fishPos.z;
    this.fishPos.addScaledVector(this.fishVel, dt);

    // Prevent fish from beaching/teleporting up onto dry islands or volcanic ridges
    const floorAfter = seabedHeight(this.fishPos.x, this.fishPos.z);
    if (floorAfter > -0.65 && this.fishPos.y < floorAfter + 1.5) {
      this.fishPos.x = prevX;
      this.fishPos.z = prevZ;
      this.fishVel.x *= -0.35;
      this.fishVel.z *= -0.35;
    }

    // Keep safely above seabed floor
    const floor = seabedHeight(this.fishPos.x, this.fishPos.z);
    const minY = Math.min(-0.4, floor + 1.2);
    if (this.fishPos.y < minY) {
      this.fishPos.y = minY;
      this.fishVel.y = Math.max(0, this.fishVel.y);
    }

    // Soft ocean boundary current pushback
    const radialDist = Math.hypot(this.fishPos.x, this.fishPos.z);
    this.boundaryWarn = radialDist > WORLD_RADIUS - 12;
    if (radialDist > WORLD_RADIUS - 4) {
      const pull = (radialDist - (WORLD_RADIUS - 4)) * 2.5 * dt;
      this.fishPos.x -= (this.fishPos.x / radialDist) * pull;
      this.fishPos.z -= (this.fishPos.z / radialDist) * pull;
    }

    // Subtle pitch following vertical swim velocity
    const targetPitch = THREE.MathUtils.clamp(this.fishVel.y * 0.048, -0.58, 0.58);
    this.fishPitch = THREE.MathUtils.lerp(this.fishPitch, targetPitch, Math.min(1, dt * 8));

    const speed = this.fishVel.length();
    this.heroFish.root.position.copy(this.fishPos);
    this.heroFish.root.rotation.order = 'YXZ';
    this.heroFish.root.rotation.set(this.fishPitch, this.fishYaw, 0);
    this.heroFish.update(time, speed, this.turnRate, 'swim', 0);

    // Smooth camera switch: 3P (menampakkan ikan) <-> 1P (seolah-olah jadi ikan)
    const targetBlend = this.cameraMode === 'first' ? 1 : 0;
    this.firstPersonBlend = THREE.MathUtils.lerp(this.firstPersonBlend, targetBlend, Math.min(1, dt * 7.5));
    this.heroFish.root.visible = this.firstPersonBlend < 0.86;

    // 3P chase camera position (slight pull-back on narrow portrait viewports keeps badges clear of hero fish)
    const totalYaw = this.fishYaw + this.orbitYawOffset;
    const effectiveCamDist = this.camDist * (this.camera.aspect < 0.8 ? 1.2 : 1.0);
    const horizDist = Math.cos(this.orbitPitch) * effectiveCamDist;
    const vertDist = Math.sin(this.orbitPitch) * effectiveCamDist;
    this.tmpVecA.set(
      this.fishPos.x + Math.sin(totalYaw) * horizDist,
      Math.max(seabedHeight(this.fishPos.x + Math.sin(totalYaw) * horizDist, this.fishPos.z + Math.cos(totalYaw) * horizDist) + 1.0, this.fishPos.y + vertDist),
      this.fishPos.z + Math.cos(totalYaw) * horizDist
    );
    this.tmpVecB.set(
      this.fishPos.x - Math.sin(this.fishYaw) * 2.2,
      this.fishPos.y + 0.3,
      this.fishPos.z - Math.cos(this.fishYaw) * 2.2
    );

    // 1P eye camera position (force matrixWorld sync so zero 1-frame lag at high speed!)
    this.heroFish.root.updateMatrixWorld(true);
    this.heroFish.eyeAnchor.getWorldPosition(this.tmpVecC);
    const lookDirX = -Math.sin(this.fishYaw) * Math.cos(this.fishPitch);
    const lookDirY = Math.sin(this.fishPitch + (this.orbitPitch - 0.22) * -0.55);
    const lookDirZ = -Math.cos(this.fishYaw) * Math.cos(this.fishPitch);

    // Blend smoothly between 3P and 1P! (Zero per-frame allocations)
    this.tmpVecA.lerp(this.tmpVecC, this.firstPersonBlend);
    this.tmpVecD.set(
      this.tmpVecC.x + lookDirX * 10,
      this.tmpVecC.y + lookDirY * 10,
      this.tmpVecC.z + lookDirZ * 10
    );
    this.tmpVecB.lerp(this.tmpVecD, this.firstPersonBlend);

    const posRate = this.firstPersonBlend > 0.7 ? 24 : 7.5;
    const lookRate = this.firstPersonBlend > 0.7 ? 26 : 9.5;
    this.camPosSmooth.lerp(this.tmpVecA, 1 - Math.exp(-posRate * dt));
    this.camLookSmooth.lerp(this.tmpVecB, 1 - Math.exp(-lookRate * dt));
    this.camera.position.copy(this.camPosSmooth);
    this.camera.lookAt(this.camLookSmooth);

    // Gentle speed FOV surge for kinetic underwater sensation
    const targetFov = 58 + (dash && speed > 10 ? 11 : Math.min(5, speed * 0.35)) + this.firstPersonBlend * 4;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
      this.camera.updateProjectionMatrix();
    }

    // Check collectible Golden Pearl Rings!
    for (const p of this.reefWorld.pearlRings) {
      if (p.collected) continue;
      if (this.fishPos.distanceTo(p.position) < 3.4) {
        p.collected = true;
        p.mesh.visible = false;
        this.pearlsCollected++;
        this.fishVel.multiplyScalar(1.38);
        this.audio.playPearlChime();
        this.spawnBurst(p.position, 24, 5.2, 2.2);
        this.callbacks.onCue(`Mutiara Emas ditemukan! (${this.pearlsCollected}/${this.reefWorld.pearlRings.length})`, '#fde047');
        this.emitHud(true);
      }
    }

    // Check active Ocean Zone & discovery chime
    let foundZone: OceanZone | null = null;
    let bestZoneDist = Infinity;
    for (const z of OCEAN_ZONES) {
      const d = Math.hypot(this.fishPos.x - z.x, this.fishPos.z - z.z);
      if (d < z.radius && d < bestZoneDist) {
        bestZoneDist = d;
        foundZone = z;
      }
    }
    if (foundZone && foundZone.id !== this.activeZone?.id) {
      this.activeZone = foundZone;
      if (!this.visitedZones.has(foundZone.id)) {
        this.visitedZones.add(foundZone.id);
        this.audio.playZoneDiscover();
        this.callbacks.onCue(`Zona Baru: ${foundZone.label} — ${foundZone.subtitle}`, foundZone.color);
      }
    } else if (!foundZone) {
      this.activeZone = null;
    }

    // Check nearest interactive Monument for [E] prompt
    let closest: MonumentPayload | null = null;
    let closestLabel: string | null = null;
    let closestDist = 11.0;
    for (const m of this.monuments.items) {
      const d = this.fishPos.distanceTo(m.worldPos);
      if (d < closestDist) {
        closestDist = d;
        closest = m.payload;
        closestLabel = m.label;
      }
    }
    this.nearbyMonument = closest;
    this.nearbyPrompt = closestLabel ? `Tekan E / klik untuk melihat "${closestLabel}"` : null;
  }

  private updateAtmosphere(time: number): void {
    const camUnderwater = this.camera.position.y < -0.05;
    this.renderer.shadowMap.autoUpdate = !camUnderwater;
    this.monuments.setAboveWater(!camUnderwater);
    if (!camUnderwater) {
      this.fog.color.copy(this.aboveFogColor);
      this.fog.near = 50;
      this.fog.far = 225;
      this.scene.background = this.aboveFogColor;
      this.hemiLight.intensity = 1.25;
      this.sunLight.intensity = 2.42;
      this.sunLight.color.set('#ffe4b5');
      this.audio.setUnderwater(0, time);
    } else {
      const depth = Math.abs(this.camera.position.y);
      const tMid = THREE.MathUtils.clamp((depth - 4) / 14, 0, 1);
      const tDeep = THREE.MathUtils.clamp((depth - 18) / 16, 0, 1);
      this.tmpColorA.copy(this.shallowFogColor).lerp(this.midFogColor, tMid);
      this.tmpColorB.copy(this.tmpColorA).lerp(this.abyssFogColor, tDeep);

      // Subtle biome-tuned underwater color mood!
      const zId = this.activeZone?.id;
      if (zId === 'experiences') this.biomeFogColor.set('#064e44');
      else if (zId === 'achievements') this.biomeFogColor.set('#094d66');
      else if (zId === 'education') this.biomeFogColor.set('#142f59');
      else if (zId === 'projects') this.biomeFogColor.set('#07425c');
      else if (zId === 'socials') this.biomeFogColor.set('#0e829b');
      else if (zId === 'skills') this.biomeFogColor.set('#02142b');
      else this.biomeFogColor.copy(this.tmpColorB);

      this.tmpColorB.lerp(this.biomeFogColor, 0.42);
      this.biomeTintSmoothed.lerp(this.tmpColorB, 0.04);

      this.fog.color.copy(this.biomeTintSmoothed);
      this.fog.near = THREE.MathUtils.lerp(20, 12, tDeep);
      this.fog.far = THREE.MathUtils.lerp(122, 82, tDeep);
      this.scene.background = this.biomeTintSmoothed;
      this.hemiLight.intensity = THREE.MathUtils.lerp(1.45, 0.85, tDeep);
      this.sunLight.intensity = THREE.MathUtils.lerp(1.92, 0.82, tDeep);
      this.sunLight.color.set('#7dd3fc');
      this.audio.setUnderwater(1, time);
    }

    this.skyMat.uniforms.uTime.value = time;
    this.oceanMat.uniforms.uTime.value = time;
    this.oceanMat.uniforms.uCameraPos.value.copy(this.camera.position);
  }

  private updateBurstParticles(dt: number): void {
    // Underwater bubble particles (clamped safely below surface y = -0.15!)
    let anyActive = false;
    for (let i = 0; i < this.burstCount; i++) {
      if (this.burstLife[i] <= 0) continue;
      anyActive = true;
      this.burstLife[i] -= dt;
      if (this.burstLife[i] <= 0) {
        this.burstPos[i * 3 + 1] = -999;
      } else {
        this.burstPos[i * 3] += this.burstVel[i * 3] * dt;
        this.burstPos[i * 3 + 1] = Math.min(-0.15, this.burstPos[i * 3 + 1] + this.burstVel[i * 3 + 1] * dt);
        this.burstPos[i * 3 + 2] += this.burstVel[i * 3 + 2] * dt;
        this.burstVel[i * 3 + 1] += 1.6 * dt; // gentle underwater buoyancy
      }
    }
    if (anyActive) {
      (this.burstPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Crisp above-water splash droplets (realistic parabolic gravity)
    let anyDrop = false;
    for (let i = 0; i < this.dropletCount; i++) {
      if (this.dropletLife[i] <= 0) continue;
      anyDrop = true;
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
    if (anyDrop) {
      (this.dropletPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Animate 3D Splash Crown & expanding foaming rings
    if (this.splashCrownGroup.visible) {
      this.splashAnimAge += dt;
      const t = this.splashAnimAge / 1.15;
      if (t >= 1) {
        this.splashCrownGroup.visible = false;
      } else {
        const crownRise = Math.sin(Math.min(1, t * 1.4) * Math.PI);
        this.splashCrownMesh.scale.set(0.75 + t * 1.15, Math.max(0.05, crownRise * 1.38), 0.75 + t * 1.15);
        (this.splashCrownMesh.material as THREE.ShaderMaterial).uniforms.uOpacity.value = Math.max(0, (1 - t * 1.12) * 0.85);
        this.splashRingA.scale.setScalar(1 + t * 2.8);
        (this.splashRingA.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * 0.88);
        this.splashRingB.scale.setScalar(0.8 + t * 3.8);
        (this.splashRingB.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * 0.65);
      }
    }
  }

  private tick = (ts: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.tick);

    const rawDt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.simTime += dt;

    // FPS tracking
    this.fpsFrames++;
    this.fpsAcc += dt;
    if (this.fpsAcc >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAcc);
      this.fpsFrames = 0;
      this.fpsAcc = 0;
    }

    if (this.camShake > 0) {
      this.camShake = Math.max(0, this.camShake - dt * 1.45);
    }

    if (this.phase === 'loading') {
      this.orangeCat.update(this.simTime, 'stalk', 0);
      this.heroFish.update(this.simTime, 0, 0, 'flop', 0);
      this.tmpVecA.set(-7.8 + Math.sin(this.simTime * 0.25) * 0.55, 4.95 + Math.cos(this.simTime * 0.35) * 0.14, 8.2);
      this.tmpVecB.set(4.8, this.pier.deckY + 1.05, -0.35);
      this.camera.position.copy(this.tmpVecA);
      this.camera.lookAt(this.tmpVecB);
      this.camPosSmooth.copy(this.tmpVecA);
      this.camLookSmooth.copy(this.tmpVecB);
    } else if (this.phase === 'intro' || this.phase === 'waking') {
      this.applyIntroState(this.introProgress, this.simTime, dt);
    } else if (this.phase === 'explore') {
      this.updateExplore(dt, this.simTime);
    }

    this.updateAtmosphere(this.simTime);
    this.pier.update(this.simTime);
    this.reefWorld.update(this.simTime, dt, this.fog.color, this.fog.near, this.fog.far);
    this.wildlife.update(this.simTime, dt, this.fishPos);
    this.monuments.update(this.simTime, this.camera.position, this.camera.aspect);
    this.updateBurstParticles(dt);

    this.renderer.render(this.scene, this.camera);

    this.hudEmitAcc += dt;
    if (this.hudEmitAcc >= 0.08) {
      this.hudEmitAcc = 0;
      this.emitHud(false);
    }
  };

  private emitHud(force: boolean): void {
    void force;
    const deg = (((-this.fishYaw * 180) / Math.PI) % 360 + 360) % 360;
    this.callbacks.onHudUpdate({
      phase: this.phase,
      introProgress: this.introProgress,
      cameraMode: this.cameraMode,
      depth: Math.max(0, -this.fishPos.y),
      speed: this.fishVel.length(),
      headingDeg: deg,
      playerX: this.fishPos.x,
      playerY: this.fishPos.y,
      playerZ: this.fishPos.z,
      pearlsCollected: this.pearlsCollected,
      pearlsTotal: this.reefWorld.pearlRings.length,
      activeZone: this.activeZone,
      nearbyPrompt: this.nearbyPrompt,
      nearbyItem: this.nearbyMonument,
      muted: this.audio.isMuted(),
      autopilotTarget: this.autopilotGoal ? this.autopilotGoal.label : null,
      boundaryWarn: this.boundaryWarn,
      fps: this.currentFps,
    });
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.inputBlocked) return;
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLButtonElement ||
      e.target instanceof HTMLAnchorElement
    ) {
      return;
    }
    this.keys.add(e.code);
    if (this.phase === 'explore') {
      if (e.code === 'KeyC') {
        this.toggleCameraMode();
      } else if (e.code === 'KeyE' || e.code === 'Enter') {
        this.interactNearest();
      } else if (e.code === 'KeyM') {
        this.toggleMute();
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    } else if (this.phase === 'waking' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      this.skipIntro();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.inputBlocked) return;
    if (e.target !== this.renderer.domElement) return;
    this.dragging = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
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
    // Treat short click (< 6px drag) as 3D monument selection!
    if (this.pointerDownDist < 6 && this.phase === 'explore' && e.target === this.renderer.domElement) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.ndc, this.camera);
      const visibleBadges = this.monuments.badgeSprites.filter(
        (s) => s.visible && (s.material as THREE.SpriteMaterial).opacity > 0.25
      );
      const targets: THREE.Object3D[] = [...this.monuments.hitMeshes, ...visibleBadges];
      const hits = this.raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const monId = hits[0].object.userData.monumentId;
        const found = this.monuments.items.find((m) => m.id === monId);
        if (found) {
          this.audio.playBubble(0.16);
          this.callbacks.onOpenMonument(found.payload);
        }
      }
    }
    void this.dragStartX;
    void this.dragStartY;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.inputBlocked || this.phase !== 'explore') return;
    if (e.target !== this.renderer.domElement) return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.008, 4.8, 15.0);
  };

  private onResize = (): void => {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private onVisibilityChange = (): void => {
    if (!document.hidden) {
      this.lastTs = performance.now();
    }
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
    this.introScrollTrigger?.kill();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    this.pier?.dispose();
    this.heroFish?.dispose();
    this.orangeCat?.dispose();
    this.reefWorld?.dispose();
    this.wildlife?.dispose();
    this.monuments?.dispose();
    this.skyMat?.dispose();
    this.oceanMat?.dispose();
    this.textures?.dispose();
    this.burstPoints?.geometry.dispose();
    (this.burstPoints?.material as THREE.Material | undefined)?.dispose();
    this.dropletPoints?.geometry.dispose();
    (this.dropletPoints?.material as THREE.Material | undefined)?.dispose();
    this.splashCrownGroup?.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    this.audio.dispose();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}

export { SUN_DIRECTION };
