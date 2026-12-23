import * as THREE from 'three';
import type { MarineArchetype } from '../../lib/types';
import {
  CAVE_FLOOR_Y,
  isInsideCave,
  mulberry32,
  seabedHeight,
  waveHeightAt,
  type WeatherWaveParams,
} from '../noise';
import {
  loadDiscoveredBiota,
  MARINE_CATALOG,
  saveDiscoveredBiota,
  type MarineHabitat,
  type MarineSpeciesDef,
} from './catalog';
import { buildArchetypeGeometry, createBiosphereMaterial } from './geometries';
import { MarineFxPool } from './fxPool';

interface BioSchool {
  cx: number;
  cz: number;
  cy: number;
  orbitR: number;
  angle: number;
  speed: number;
  roomX:number;roomZ:number;
  homeX: number;
  homeZ: number;
  habitat: MarineHabitat;
}

interface BioOrganism {
  species: MarineSpeciesDef;
  schoolIdx: number;
  slotInArch: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  pitch: number;
  phase: number;
  offsetR: number;
  offsetY: number;
  offsetAng: number;
  puffAmt: number;
  flashAmt: number;
  fxCooldown: number;
  breachPhase: number; // > 0 while leaping above surface!
  breachVy: number;
}

interface ArchBatch {
  arch: MarineArchetype;
  mesh: THREE.InstancedMesh;
  geo: THREE.BufferGeometry;
  mat: THREE.ShaderMaterial;
  fxAttr: THREE.InstancedBufferAttribute;
  items: BioOrganism[];
  originals: Float32Array[];
}

export interface BiosphereUpdateResult {
  stungByBio: THREE.Vector3 | null;
  stungSpeciesName: string | null;
  newlyDiscovered: MarineSpeciesDef | null;
}

export interface BiosphereWeatherInput {
  waveParams: WeatherWaveParams;
  windX: number;
  windZ: number;
  windStrength: number;
  rain: number;
  nightAmt: number;
  stormAmt: number;
  lightningFlash: number;
  causticMul: number;
  sunDir: THREE.Vector3;
}

const HABITAT_CENTERS: Record<MarineHabitat, [number, number, number][]> = {
  shallow: [[22, -20, 14], [18, 28, 16], [-24, 34, 14], [-18, -5, 10]],
  sand: [[-8, 66, 22], [18, 48, 18], [26, -24, 14], [-34, 58, 16]],
  reef: [[-18, -32, 18], [16, -34, 16], [34, -28, 16], [-32, -14, 16], [28, 24, 16]],
  kelp: [[-66, 30, 24], [-84, 16, 18], [-54, 48, 18]],
  wreck: [[-58, -38, 22], [-74, -52, 16], [-42, -56, 16]],
  pelagic: [[-315,30,80],[280,112,85],[-310,-356,104],[432,-122,80],[-120,198,75],[-140,36,36]],
  surface: [[-300,22,64],[292,115,72],[88,334,72],[-110,61,48]],
  trench: [[0,-655,72],[148,-536,92],[-420,315,85],[0,-104,18]],
  cave: [[132,-108,15],[182,-108,15],[182,-165,17],[239,-108,16]],
};

export class BiosphereSystem {
  public readonly root = new THREE.Group();
  private batches: ArchBatch[] = [];
  private schools: BioSchool[] = [];
  private organisms: BioOrganism[] = [];
  private fxPool: MarineFxPool;
  private discovered: Set<string>;
  private dummy = new THREE.Object3D();
  private tmpVec = new THREE.Vector3();
  private tmpTarget = new THREE.Vector3();
  private discoveryCooldown = 0;

  constructor(
    softPuffSprite: THREE.Texture,
    glowSprite: THREE.Texture,
    quality: 'high' | 'medium' | 'low'
  ) {
    this.root.name = 'MarineBiosphere174';
    this.discovered = loadDiscoveredBiota();
    this.fxPool = new MarineFxPool(softPuffSprite, glowSprite);
    this.root.add(this.fxPool.root);

    const rand = mulberry32(20261220);
    const schoolScale = quality === 'low' ? 0.35 : quality === 'medium' ? 0.65 : 1.0;

    // Group organism specs by archetype so ALL 174 species exist live with minimal draw calls!
    const byArch = new Map<MarineArchetype, BioOrganism[]>();

    for (const sp of MARINE_CATALOG) {
      const centers = HABITAT_CENTERS[sp.habitat];
      const pick = centers[Math.floor(rand() * centers.length)];
      const [hx, hz, hr] = pick;

      // Pick valid underwater spawn center + orbit radius clear of pier intro, Gerbang Profil, cave walls, and dry sand!
      let sx = hx;
      let sz = hz;
      const isBenthic = sp.behavior === 'benthic_crawl' || sp.archetype === 'echinoderm_star' || sp.archetype === 'crustacean';
      const baseOrbitR = sp.behavior === 'hover' || sp.behavior === 'ambush' ? 2.5 + rand() * 3.5 : sp.habitat === 'cave' ? 8.5 : 6.5 + rand() * 10.5;
      let orbitR = baseOrbitR;
      const isOrbitClear = (cx: number, cz: number, rad: number): boolean => {
        const minClear = sp.habitat === 'shallow' || isBenthic ? -0.95 : sp.habitat === 'surface' ? -1.4 : -2.2;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const px = cx + Math.cos(a) * rad;
          const pz = cz + Math.sin(a) * rad;
          if (sp.habitat === 'cave') {
            if (Math.hypot(px - hx, pz - hz) > 23.0) return false;
          } else {
            if (isInsideCave(px, pz)) return false;
            if (seabedHeight(px, pz) > minClear) return false;
          }
        }
        return true;
      };
      let foundValid = false;
      for (let att = 0; att < 36; att++) {
        const spread = att < 18 ? hr * 1.5 : hr * 2.2;
        const cx = hx + (rand() - 0.5) * spread;
        const cz = hz + (rand() - 0.5) * spread;
        const tryR = att < 18 ? baseOrbitR : Math.max(3.0, baseOrbitR * 0.55);
        if (sp.habitat !== 'cave') {
          if (isInsideCave(cx, cz)) continue;
          if (Math.hypot(cx - 12, cz - 2) < 28 && sp.habitat !== 'surface') continue;
          if (Math.hypot(cx + 2, cz + 22) < 24) continue; // Keep Gerbang Profil & Octopus camera clear!
          const fl = seabedHeight(cx, cz);
          if (fl > -2.4 && sp.habitat !== 'shallow' && sp.habitat !== 'surface') continue;
          if (fl > -1.1) continue;
        }
        if (!isOrbitClear(cx, cz, tryR + 1.8)) continue;
        sx = cx;
        sz = cz;
        orbitR = tryR;
        foundValid = true;
        break;
      }
      if (!foundValid) {
        // Fallback safely onto guaranteed open-water habitat anchor with tight orbit
        sx = hx;
        sz = hz;
        if (sp.habitat !== 'cave' && seabedHeight(sx, sz) > -2.0) {
          sx = -18;
          sz = 46;
        }
        orbitR = 3.2;
      }

      const floorAt = sp.habitat === 'cave' ? CAVE_FLOOR_Y : seabedHeight(sx, sz);
      const targetDepth = sp.depthMin + rand() * Math.max(1, sp.depthMax - sp.depthMin);
      const sy = isBenthic
        ? floorAt + Math.max(0.3, sp.size * 0.35)
        : sp.habitat === 'cave'
          ? CAVE_FLOOR_Y + 3.0 + rand() * 9.5
          : Math.min(-1.2, Math.max(floorAt + 1.4, -targetDepth));

      const schoolIdx = this.schools.length;
      this.schools.push({
        cx: sx,
        cz: sz,
        cy: sy,
        orbitR,
        angle: rand() * Math.PI * 2,
        speed: (sp.speed / 18) * (0.65 + rand() * 0.5) * (rand() > 0.5 ? 1 : -1),
        roomX:hx,roomZ:hz,homeX:sx,
        homeZ: sz,
        habitat: sp.habitat,
      });

      const count = sp.schoolCount <= 1 ? 1 : Math.max(2, Math.round(sp.schoolCount * schoolScale));
      const list = byArch.get(sp.archetype) || [];
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + rand() * 0.4;
        const offR = sp.behavior === 'schooling' ? 0.8 + rand() * 3.2 : rand() * 4.5;
        const offY = isBenthic ? 0 : (rand() - 0.5) * (sp.behavior === 'schooling' ? 2.2 : 3.2);
        const org: BioOrganism = {
          species: sp,
          schoolIdx,
          slotInArch: list.length,
          pos: new THREE.Vector3(sx + Math.cos(ang) * offR, sy + offY, sz + Math.sin(ang) * offR),
          vel: new THREE.Vector3(),
          yaw: rand() * Math.PI * 2,
          pitch: 0,
          phase: rand() * Math.PI * 2,
          offsetR: offR,
          offsetY: offY,
          offsetAng: ang,
          puffAmt: 0,
          flashAmt: 0,
          fxCooldown: rand() * 4,
          breachPhase: 0,
          breachVy: 0,
        };
        list.push(org);
        this.organisms.push(org);
      }
      byArch.set(sp.archetype, list);
    }

    // Build 1 InstancedMesh per archetype with custom per-species color/pattern/kinematics attributes!
    const cTmp = new THREE.Color();
    for (const [arch, items] of byArch.entries()) {
      const geo = buildArchetypeGeometry(arch);
      const count = items.length;
      const col1 = new Float32Array(count * 3);
      const col2 = new Float32Array(count * 3);
      const col3 = new Float32Array(count * 3);
      const params = new Float32Array(count * 4);
      const fx = new Float32Array(count * 4);

      for (let i = 0; i < count; i++) {
        const sp = items[i].species;
        cTmp.set(sp.color1); col1[i * 3] = cTmp.r; col1[i * 3 + 1] = cTmp.g; col1[i * 3 + 2] = cTmp.b;
        cTmp.set(sp.color2); col2[i * 3] = cTmp.r; col2[i * 3 + 1] = cTmp.g; col2[i * 3 + 2] = cTmp.b;
        cTmp.set(sp.color3); col3[i * 3] = cTmp.r; col3[i * 3 + 1] = cTmp.g; col3[i * 3 + 2] = cTmp.b;
        params[i * 4] = items[i].phase;
        params[i * 4 + 1] = sp.tailFreq;
        params[i * 4 + 2] = sp.tailAmp;
        params[i * 4 + 3] = sp.pattern;
        fx[i * 4] = sp.biolum;
        fx[i * 4 + 1] = 0;
        fx[i * 4 + 2] = 0;
        fx[i * 4 + 3] = 0.5;
      }

      geo.setAttribute('aColor1', new THREE.InstancedBufferAttribute(col1, 3));
      geo.setAttribute('aColor2', new THREE.InstancedBufferAttribute(col2, 3));
      geo.setAttribute('aColor3', new THREE.InstancedBufferAttribute(col3, 3));
      geo.setAttribute('aParams', new THREE.InstancedBufferAttribute(params, 4));
      const fxAttr = new THREE.InstancedBufferAttribute(fx, 4);
      fxAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aFx', fxAttr);

      const mat = createBiosphereMaterial(arch);
      const mesh = new THREE.InstancedMesh(geo, mat, count);
      mesh.frustumCulled = true;
      this.root.add(mesh);
      this.batches.push({ arch, mesh, geo, mat, fxAttr, items, originals:[col1.slice(),col2.slice(),col3.slice(),params.slice(),fx.slice()] });
    }
  }

  public getTotalSpeciesCount(): number {
    return MARINE_CATALOG.length;
  }

  public getDiscoveredCount(): number {
    return this.discovered.size;
  }

  public getDiscoveredIds(): Set<string> {
    return this.discovered;
  }

  public getLiveOrganismCount(): number {
    return this.organisms.length;
  }

  public getHazardInfos(): { id: string; nameId: string; effect: string; x: number; y: number; z: number; radius: number }[] {
    return this.organisms
      .filter((o) => o.species.effect === 'sting' || o.species.effect === 'spark')
      .map((o) => ({
        id: o.species.id,
        nameId: o.species.nameId,
        effect: o.species.effect,
        x: o.pos.x,
        y: o.pos.y,
        z: o.pos.z,
        radius: Math.max(1.85, o.species.size * 1.55),
      }));
  }

  public range=155
  public update(
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    playerScale: number,
    predatorImmune: boolean,
    weather: BiosphereWeatherInput,
    fogColor: THREE.Color,
    fogNear: number,
    fogFar: number,
    cameraPos?: THREE.Vector3
  ): BiosphereUpdateResult {
    const safeDt = Math.min(dt, 0.05);
    if (this.discoveryCooldown > 0) this.discoveryCooldown -= safeDt;

    let stungByBio: THREE.Vector3 | null = null;
    let stungSpeciesName: string | null = null;
    let newlyDiscovered: MarineSpeciesDef | null = null;

    // 1. Drift school anchors smoothly
    for (let i = 0; i < this.schools.length; i++) {
      const s = this.schools[i];
      s.angle += s.speed * safeDt;
      const windDrift = s.habitat === 'surface' ? weather.windStrength * 0.45 : 0;
      const cx = s.homeX + Math.cos(s.angle) * s.orbitR + Math.sin(time * 0.25) * windDrift;
      const cz = s.homeZ + Math.sin(s.angle) * s.orbitR + Math.cos(time * 0.2) * windDrift;
      s.cx = cx;
      s.cz = cz;
    }

    // 2. Update every batch & organism with real ecological behavior + weather response!
    for (const batch of this.batches) {
      const mat = batch.mat;
      mat.uniforms.uTime.value = time;
      mat.uniforms.uNight.value = weather.nightAmt;
      mat.uniforms.uLightning.value = weather.lightningFlash;
      mat.uniforms.uCausticMul.value = weather.causticMul;
      mat.uniforms.uSunDir.value.copy(weather.sunDir);
      mat.uniforms.uFogColor.value.copy(fogColor);
      mat.uniforms.uFogNear.value = fogNear;
      mat.uniforms.uFogFar.value = fogFar;

      const fxArr = batch.fxAttr.array as Float32Array;
      const isUpright = batch.arch === 'jellyfish_medusa' || batch.arch === 'seahorse_pipe';
      const isFlatGround = batch.arch === 'echinoderm_star';

      let active=0
      const attrs=['aColor1','aColor2','aColor3','aParams','aFx'].map(k=>batch.geo.attributes[k])
      for (let i = 0; i < batch.items.length; i++) {
        const o = batch.items[i];
        const sp = o.species;
        const sch = this.schools[o.schoolIdx];
        if((sch.cx-playerPos.x)**2+(sch.cz-playerPos.z)**2 > this.range**2)continue
        const slot=active++
        for(let k=0;k<attrs.length;k++){
          const a=attrs[k],n=a.itemSize
          a.array.set(batch.originals[k].subarray(i*n,i*n+n),slot*n)
        }
        if (o.fxCooldown > 0) o.fxCooldown -= safeDt;

        // Weather preference activity & diel vertical migration
        let weatherOffsetY = 0;
        let weatherSpeedMul = 1.0;
        if (sp.habitat === 'trench' || sp.weatherPref === 'night') {
          weatherOffsetY += weather.nightAmt * 7.5 + weather.stormAmt * 2.8;
          weatherSpeedMul = 0.9 + weather.nightAmt * 0.35;
        } else if (sp.weatherPref === 'storm') {
          weatherSpeedMul = 0.95 + weather.stormAmt * 0.45;
        } else if (sp.weatherPref === 'rain') {
          weatherOffsetY += weather.rain * 1.4;
          weatherSpeedMul = 0.95 + weather.rain * 0.35;
        } else if (sp.habitat === 'shallow' || sp.habitat === 'surface') {
          weatherOffsetY -= (weather.rain * 2.2 + weather.stormAmt * 1.8);
        }

        // School tightens during stormy water or predator proximity!
        const cohesion = sp.behavior === 'schooling' ? Math.max(0.45, 1.0 - weather.stormAmt * 0.42) : 1.0;

        // Desired natural position (strictly pulled back from dry land & cave walls!)
        const ang = sch.angle + o.offsetAng;
        let tx = sch.cx + Math.cos(ang) * o.offsetR * cohesion;
        let tz = sch.cz + Math.sin(ang) * o.offsetR * cohesion;
        const isBenthic = sp.behavior === 'benthic_crawl' || isFlatGround || batch.arch === 'crustacean';
        if (sp.habitat === 'cave') {
          const dc = Math.hypot(tx - sch.roomX, tz - sch.roomZ);
          if (dc > 23.5) {
            tx = sch.roomX + ((tx - sch.roomX) / dc) * 22.0;
            tz = sch.roomZ + ((tz - sch.roomZ) / dc) * 22.0;
          }
        } else if (isInsideCave(tx, tz) || seabedHeight(tx, tz) > -0.85) {
          tx = sch.homeX;
          tz = sch.homeZ;
        }
        const fl = sp.habitat === 'cave' ? CAVE_FLOOR_Y : seabedHeight(tx, tz);
        const surfY = waveHeightAt(tx, tz, time, weather.waveParams);
        const ty = isBenthic
          ? fl + Math.max(0.28, sp.size * 0.34)
          : sp.habitat === 'cave'
            ? Math.min(-4.2, Math.max(CAVE_FLOOR_Y + 2.2, sch.cy + o.offsetY + Math.sin(time * 0.9 + o.phase) * 0.9))
            : Math.min(surfY - 0.85, Math.max(fl + 1.2, sch.cy + o.offsetY + weatherOffsetY + Math.sin(time * 1.1 + o.phase) * 0.85));

        const distPlayer = o.pos.distanceTo(playerPos);

        // Species discovery!
        if (!newlyDiscovered && this.discoveryCooldown <= 0 && distPlayer < 11.5 + sp.size * 2.2 && !this.discovered.has(sp.id)) {
          this.discovered.add(sp.id);
          saveDiscoveredBiota(this.discovered);
          newlyDiscovered = sp;
          this.discoveryCooldown = 2.6;
        }

        let speedNorm = 0.45;
        let targetX = tx, targetY = ty, targetZ = tz;
        let moveRate = sp.speed * weatherSpeedMul;

        // ── Breach / Flying Fish / Dolphin leaps over choppy waves! ──
        if (o.breachPhase > 0) {
          o.breachVy -= 13.5 * safeDt;
          o.pos.y += o.breachVy * safeDt;
          o.pos.x += Math.sin(o.yaw) * sp.speed * 1.15 * safeDt;
          o.pos.z += Math.cos(o.yaw) * sp.speed * 1.15 * safeDt;
          const localWave = waveHeightAt(o.pos.x, o.pos.z, time, weather.waveParams);
          if (o.pos.y < localWave - 0.3 && o.breachVy < 0) {
            o.breachPhase = 0;
            this.fxPool.emit('spout', new THREE.Vector3(o.pos.x, localWave + 0.15, o.pos.z), 5, 2.2, 2.0);
          }
          o.pitch = THREE.MathUtils.clamp(-o.breachVy * 0.08, -0.7, 0.7);
          speedNorm = 1.0;
        } else {
          // Occasional weather-driven breaching (higher odds on squall/storm for flying fish & mobula!)
          const breachOdds =
            sp.behavior === 'breach' && sp.habitat !== 'cave'
              ? (sp.weatherPref === 'storm' ? 0.002 + weather.stormAmt * 0.009 : 0.0014 + weather.windStrength * 0.0008)
              : 0;
          if (breachOdds > 0 && o.fxCooldown <= 0 && o.pos.y > -4.8 && Math.random() < breachOdds) {
            o.breachPhase = 1;
            o.breachVy = sp.effect === 'glide' ? 6.8 : 8.2;
            o.fxCooldown = 9 + Math.random() * 10;
            this.fxPool.emit('spout', new THREE.Vector3(o.pos.x, surfY + 0.2, o.pos.z), 6, 1.8, 2.8);
          }

          // ── Player Interaction & Defense Effects! ──
          if (distPlayer < 9.5 + sp.size * 1.8) {
            if (sp.behavior === 'cleaner' && playerScale >= 1.18) {
              // Symbiotic cleaner fish circles peacefully around giant fish/whale!
              const cAng = time * 2.2 + o.phase;
              targetX = playerPos.x + Math.cos(cAng) * (playerScale * 1.4 + 1.2);
              targetY = playerPos.y + Math.sin(time * 1.6 + o.phase) * 0.7;
              targetZ = playerPos.z + Math.sin(cAng) * (playerScale * 1.4 + 1.2);
              speedNorm = 0.72;
            } else if (sp.effect === 'puff' && distPlayer < 7.8) {
              // Pufferfish / Porcupinefish inflates defensively!
              o.puffAmt = Math.min(1, o.puffAmt + safeDt * 3.8);
              speedNorm = 0.85;
            } else if (sp.threat === 'skittish' && distPlayer < 12) {
              // Flee gently away from player (predators remain calm ambient swimmers!)
              this.tmpVec.subVectors(o.pos, playerPos);
              if (this.tmpVec.lengthSq() > 0.01) {
                this.tmpVec.normalize();
                targetX = o.pos.x + this.tmpVec.x * 10;
                targetY = Math.min(surfY - 0.8, o.pos.y + this.tmpVec.y * 4);
                targetZ = o.pos.z + this.tmpVec.z * 10;
                moveRate = sp.speed * 1.75;
                speedNorm = 1.0;

                if (sp.effect === 'ink' && o.fxCooldown <= 0 && distPlayer < 8.5) {
                  this.fxPool.emit('ink', o.pos, 10, 2.2, 0.2);
                  o.fxCooldown = 10;
                } else if (sp.effect === 'sand_puff' && o.fxCooldown <= 0 && isBenthic) {
                  this.fxPool.emit('sand', o.pos, 8, 2.4, 0.5);
                  o.fxCooldown = 7;
                } else if (sp.effect === 'flash_school') {
                  o.flashAmt = 0.9;
                }
              }
            }

            if ((sp.effect === 'spark' || sp.effect === 'biolum_flash') && o.fxCooldown <= 0 && distPlayer < 9.5) {
              o.flashAmt = 1.0;
              this.fxPool.emit('spark', o.pos, 6, 2.2, 0.4);
              o.fxCooldown = 5.5 + Math.random() * 4;
            }

            if ((sp.effect === 'sting' || sp.effect === 'spark') && !stungByBio && distPlayer < Math.max(1.85, sp.size * 1.55)) {
              const push = new THREE.Vector3().subVectors(playerPos, o.pos);
              stungByBio = push.lengthSq() > 0.0001 ? push.normalize() : new THREE.Vector3(0, 1, 0);
              stungSpeciesName = sp.nameId;
              o.flashAmt = 1.0;
            }
          }

          if (sp.effect === 'puff' && distPlayer >= 9.0 && o.puffAmt > 0) {
            o.puffAmt = Math.max(0, o.puffAmt - safeDt * 0.9);
          }
          if (o.flashAmt > 0) {
            o.flashAmt = Math.max(0, o.flashAmt - safeDt * 1.6);
          }

          // Ambient whale/dolphin surface blowhole spout!
          if (sp.effect === 'spout' && o.pos.y > -3.2 && o.fxCooldown <= 0 && Math.random() < 0.008) {
            this.fxPool.emit('spout', new THREE.Vector3(o.pos.x, surfY + 0.35, o.pos.z), 7, 1.4, 3.6);
            o.fxCooldown = 8 + Math.random() * 6;
          }

          // Move smoothly toward target
          this.tmpTarget.set(targetX - o.pos.x, targetY - o.pos.y, targetZ - o.pos.z);
          const distT = this.tmpTarget.length();
          if (distT > 0.08) {
            this.tmpTarget.divideScalar(distT);
            const step = Math.min(distT, moveRate * safeDt);
            if(sp.behavior==='schooling'){
              // Each school occupies consecutive slots. Only inspect nearby schoolmates.
              const steer=this.tmpTarget.multiplyScalar(moveRate)
              let peers=0,ax=0,ay=0,az=0
              for(let j=Math.max(0,i-6);j<Math.min(batch.items.length,i+7);j++){
                const b=batch.items[j];if(j===i||b.schoolIdx!==o.schoolIdx)continue
                const d=b.pos.distanceToSquared(o.pos)
                if(d>25)continue
                const repel=d<1.2?-1.85/Math.max(.08,d):.065
                ax+=(b.pos.x-o.pos.x)*repel+b.vel.x*.23
                ay+=(b.pos.y-o.pos.y)*repel+b.vel.y*.23
                az+=(b.pos.z-o.pos.z)*repel+b.vel.z*.23
                peers++
              }
              if(peers){steer.x+=ax/peers;steer.y+=ay/peers;steer.z+=az/peers}
              o.vel.lerp(steer,1-Math.exp(-4*safeDt)).clampLength(0,moveRate*1.3)
              o.pos.addScaledVector(o.vel,safeDt);this.tmpTarget.copy(o.vel).normalize()
            }else o.pos.addScaledVector(this.tmpTarget, step);
            // Smooth wind drift for surface drifters
            if (sp.behavior === 'drift' && o.pos.y > -5.5 && sp.habitat !== 'cave') {
              o.pos.x += weather.windX * weather.windStrength * 0.25 * safeDt;
              o.pos.z += weather.windZ * weather.windStrength * 0.25 * safeDt;
            }
            const desiredYaw = Math.atan2(this.tmpTarget.x, this.tmpTarget.z);
            let dYaw = desiredYaw - o.yaw;
            while (dYaw > Math.PI) dYaw -= Math.PI * 2;
            while (dYaw < -Math.PI) dYaw += Math.PI * 2;
            o.yaw += dYaw * Math.min(1, safeDt * 4.2);
            o.pitch = THREE.MathUtils.lerp(o.pitch, THREE.MathUtils.clamp(-this.tmpTarget.y * 0.45, -0.4, 0.4), safeDt * 4);
          }

          // Keep strictly inside valid water column (never float in mid-air above dry sand or clip cave walls!)
          if (sp.habitat === 'cave') {
            const dc = Math.hypot(o.pos.x - sch.roomX, o.pos.z - sch.roomZ);
            if (dc > 24.0) {
              o.pos.x = sch.roomX + ((o.pos.x - sch.roomX) / dc) * 23.0;
              o.pos.z = sch.roomZ + ((o.pos.z - sch.roomZ) / dc) * 23.0;
            }
          } else {
            if (isInsideCave(o.pos.x, o.pos.z) || seabedHeight(o.pos.x, o.pos.z) > -0.78) {
              o.pos.x = THREE.MathUtils.lerp(o.pos.x, sch.homeX, 0.25);
              o.pos.z = THREE.MathUtils.lerp(o.pos.z, sch.homeZ, 0.25);
            }
          }
          const postFloor = sp.habitat === 'cave' ? CAVE_FLOOR_Y : seabedHeight(o.pos.x, o.pos.z);
          const postSurf = waveHeightAt(o.pos.x, o.pos.z, time, weather.waveParams);
          const minY = isBenthic ? postFloor + Math.max(0.24, sp.size * 0.3) : postFloor + 0.9;
          const maxY = sp.habitat === 'cave' ? -4.0 : postSurf - 0.55;
          if (minY <= maxY) {
            o.pos.y = THREE.MathUtils.clamp(o.pos.y, minY, maxY);
          } else {
            o.pos.y = Math.min(maxY, postFloor + 0.3);
          }
        }

        // Write instance matrix & per-organism FX buffer!
        this.dummy.position.copy(o.pos);
        if (isUpright) {
          this.dummy.rotation.set(0, o.yaw, Math.sin(time * 0.9 + o.phase) * 0.08);
        } else if (isFlatGround) {
          // Align starfish/echinoderms flush to sloped seabed normal!
          const fx = seabedHeight(o.pos.x + 0.6, o.pos.z) - seabedHeight(o.pos.x - 0.6, o.pos.z);
          const fz = seabedHeight(o.pos.x, o.pos.z + 0.6) - seabedHeight(o.pos.x, o.pos.z - 0.6);
          const slopeX = Math.atan2(fz, 1.2);
          const slopeZ = Math.atan2(-fx, 1.2);
          this.dummy.rotation.order = 'YXZ';
          this.dummy.rotation.set(slopeX * 0.75, o.yaw, slopeZ * 0.75);
        } else {
          this.dummy.rotation.order = 'YXZ';
          this.dummy.rotation.set(o.pitch, o.yaw, 0);
        }
        // Skip geometry intersecting the near plane while keeping the simulation alive.
        if(cameraPos && o.pos.distanceToSquared(cameraPos)<(.72+sp.size*Math.max(...sp.aspect)*.92)**2){
          active--
          continue
        }
        this.dummy.scale.set(sp.size * sp.aspect[0], sp.size * sp.aspect[1], sp.size * sp.aspect[2]);
        this.dummy.updateMatrix();
        batch.mesh.setMatrixAt(slot, this.dummy.matrix);

        fxArr[slot * 4 + 1] = o.puffAmt;
        fxArr[slot * 4 + 2] = o.flashAmt;
        fxArr[slot * 4 + 3] = speedNorm;
      }

      batch.mesh.count=active;batch.mesh.visible=active>0
      if(active){attrs.forEach(a=>a.needsUpdate=true);batch.mesh.instanceMatrix.needsUpdate = true;batch.fxAttr.needsUpdate = true;batch.mesh.computeBoundingSphere()}
    }

    this.fxPool.update(safeDt);
    return { stungByBio, stungSpeciesName, newlyDiscovered };
  }

  public dispose(): void {
    for (const b of this.batches) {
      b.geo.dispose();
      b.mat.dispose();
    }
    this.fxPool.dispose();
  }
}
