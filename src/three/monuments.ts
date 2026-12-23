import * as THREE from 'three';
import type { MonumentPayload, PortfolioData } from '../lib/types';
import { CAVE_CENTER, CAVE_FLOOR_Y, seabedHeight, waveHeightAt } from './noise';
import { createSocialGlyphCanvas, type ProceduralTexturePack } from './textures';
import type { MessengerCreature } from './models/wildlife';

export interface InteractiveMonument {
  id: string;
  group?: THREE.Group;
  hitMesh?: THREE.Mesh;
  worldPos: THREE.Vector3;
  baseY: number;
  label: string;
  accent: string;
  payload: MonumentPayload;
  spinTarget?: THREE.Object3D;
  messenger?: MessengerCreature;
  isFloatingBottle?: boolean;
  phase: number;
}

export interface MonumentSystem {
  root: THREE.Group;
  items: InteractiveMonument[];
  hitMeshes: THREE.Mesh[];
  rebuild: (data: PortfolioData, messengers: MessengerCreature[]) => void;
  update: (time: number) => void;
  dispose: () => void;
}

/**
 * Diegetic Natural Monument System!
 * - ZERO floating text billboard walls cluttering the ocean!
 * - ZERO ugly lamp poles standing in the sea!
 * - Projects sit naturally inside reef alcoves/shipwreck compartments.
 * - Socials float as sunlit glass message bottles near the shallow bay.
 * - Publications ride directly on LIVING Manta Rays & deep-sea Lanternfish!
 */
export function createMonumentSystem(
  textures: ProceduralTexturePack,
  initialData: PortfolioData,
  initialMessengers: MessengerCreature[]
): MonumentSystem {
  const root = new THREE.Group();
  root.name = 'NaturalMonuments';

  let items: InteractiveMonument[] = [];
  let hitMeshes: THREE.Mesh[] = [];
  const dGeos: THREE.BufferGeometry[] = [];
  const dMats: THREE.Material[] = [];
  const dTex: THREE.Texture[] = [];

  const tGeo = <T extends THREE.BufferGeometry>(g: T) => (dGeos.push(g), g);
  const tMat = <T extends THREE.Material>(m: T) => (dMats.push(m), m);
  const tTex = <T extends THREE.Texture>(t: T) => (dTex.push(t), t);

  const clear = () => {
    while (root.children.length > 0) root.remove(root.children[0]);
    for (const m of items) {
      if (m.messenger && m.hitMesh) {
        m.messenger.group.remove(m.hitMesh);
      }
    }
    dGeos.forEach((g) => g.dispose());
    dMats.forEach((m) => m.dispose());
    dTex.forEach((t) => t.dispose());
    dGeos.length = 0;
    dMats.length = 0;
    dTex.length = 0;
    items = [];
    hitMeshes = [];
  };

  const addDiegeticItem = (
    id: string,
    x: number,
    y: number,
    z: number,
    accent: string,
    label: string,
    payload: MonumentPayload,
    style: 'clam' | 'crate' | 'medal' | 'tablet' | 'bottle' | 'gauge' | 'caveStone',
    idx: number
  ) => {
    const brassMat=tMat(new THREE.MeshStandardMaterial({color:'#dca451',metalness:.68,roughness:.33}));
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const accentMat = tMat(
      new THREE.MeshStandardMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: style === 'bottle' ? 0.48 : 0.92,
        roughness: 0.22,
        metalness: 0.2,
      })
    );
    const stoneMat = tMat(new THREE.MeshStandardMaterial({ map: textures.marble, roughness: 0.82 }));
    const woodMat = tMat(new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.88 }));
    const shellMat = tMat(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.48, side: THREE.DoubleSide }));
    const spinTarget = new THREE.Group();
    spinTarget.position.y = 1.4;
    g.add(spinTarget);

    let hitR = 2.4;
    let isFloatingBottle = false;

    const indoors=id.startsWith('villa-')||id==='books'
    if(indoors){
      // Reading stands keep the central walkway clear. Each title is generated
      // from the same item that opens on Enter, including local admin edits.
      const cover=document.createElement('canvas')
      cover.width=512;cover.height=320
      const ctx=cover.getContext('2d')!
      ctx.fillStyle='#f9e4b8';ctx.fillRect(0,0,512,320)
      ctx.strokeStyle='#b38042';ctx.lineWidth=6;ctx.strokeRect(12,12,488,296)
      ctx.fillStyle='#064e48';ctx.textAlign='center';ctx.font='bold 21px sans-serif'
      ctx.fillText(payload.kind==='project'?'KARYA  /  ILMI':'CATATAN  /  ILMI',256,79)
      ctx.font='bold 41px Georgia';ctx.fillStyle='#4a2c17'
      const words=label.split(' ')
      const cut=words.length>2?Math.ceil(words.length/2):words.length
      ctx.fillText(words.slice(0,cut).join(' '),256,words.length>cut?151:177,442)
      ctx.fillText(words.slice(cut).join(' '),256,199,442)
      ctx.fillStyle='#b88444';ctx.fillRect(210,248,92,5)
      const tex=tTex(new THREE.CanvasTexture(cover));tex.colorSpace=THREE.SRGBColorSpace
      const paint=tMat(new THREE.MeshBasicMaterial({map:tex}))
      const support=new THREE.Mesh(tGeo(new THREE.BoxGeometry(.82,.93,.52)),woodMat)
      support.position.y=.46
      const lip=new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.34,.077,.72)),brassMat)
      lip.position.y=.94
      const backing=new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.29,.85,.092)),woodMat)
      backing.position.y=1.36;backing.rotation.x=-.16
      const page=new THREE.Mesh(tGeo(new THREE.PlaneGeometry(1.19,.744)),paint)
      page.position.set(0,1.369,.049);page.rotation.x=-.16
      g.add(support,lip,backing,page)
      g.rotation.y=-Math.PI/2+(25-z)*.13
      hitR=.85
    } else if (style === 'clam') {
      const mound=new THREE.Mesh(tGeo(new THREE.IcosahedronGeometry(1.42,2)),stoneMat);
      mound.scale.set(1.18,.4,1.03);mound.position.y=-.17;
      stoneMat.color.set('#455368');
      shellMat.vertexColors=true;
      shellMat.color.set(0xffffff);shellMat.roughness=.34;
      const valve=(upper:boolean)=>{
        const p:number[]=[],c:number[]=[],ix:number[]=[];
        const tone=new THREE.Color(),tint=new THREE.Color('#fff2cb');
        for(let ring=0;ring<=24;ring++)for(let i=0;i<=96;i++){
          const v=ring/24,u=i/96,a=(u-.5)*2.52;
          const flute=.5+.5*Math.cos(a*36);
          const r=v*(2.72+.12*flute-.56*a*a);
          const y=(upper?1:-1)*(.54*Math.sin(v*Math.PI)*Math.cos(a)+.128*flute*v+.11*a*a*v);
          p.push(r*Math.sin(a),y,r*Math.cos(a));
          tone.set(upper?'#b9747a':'#c28674').lerp(tint,.3+flute*.34).multiplyScalar(.28+.64*v+.28*flute);
          if(ring>22)tone.lerp(tint,.66);
          c.push(tone.r,tone.g,tone.b);
          if(ring&&i){const k=ring*97+i;ix.push(k-98,k-1,k,k-98,k,k-97)}
        }
        const geo=tGeo(new THREE.BufferGeometry());
        geo.setIndex(ix);geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
        geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));geo.computeVertexNormals();
        const m=new THREE.Mesh(geo,shellMat);m.position.set(0,.84,-1.13);m.rotation.x=upper?-1.08:.014;
        return m;
      };
      const lower=valve(false),upper=valve(true);
      accentMat.color.set('#f1e9d0');accentMat.emissive.set('#79daff');accentMat.emissiveIntensity=.3;
      accentMat.roughness=.17;accentMat.metalness=.33;
      const pearl=new THREE.Mesh(tGeo(new THREE.SphereGeometry(.658,36,22)),accentMat);
      spinTarget.position.y=1.24;spinTarget.add(pearl);
      for(const m of [mound,lower,upper,pearl]){m.castShadow=true;m.receiveShadow=true}
      g.add(mound,lower,upper);
      g.scale.setScalar(.67);g.rotation.y=-.42;
      hitR=3.2;
    } else if (style === 'crate') {
      // Natural sunken wooden cargo relic / treasure chest nestled on seabed!
      const base = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.85, 1.15, 1.35)), woodMat);
      base.position.y = 0.55;
      g.add(base);
      for(const x of [-.65,.65]){
        const strap=new THREE.Mesh(tGeo(new THREE.BoxGeometry(.12,1.19,1.39)),brassMat);
        strap.position.set(x,.56,0);g.add(strap);
      }
      const lid=new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.9,.14,1.33)),woodMat);
      lid.position.set(0,1.72,-.46);lid.rotation.x=1.16;g.add(lid);
      const seal=new THREE.Mesh(tGeo(new THREE.TorusGeometry(.23,.068,8,20)),accentMat);
      seal.position.set(0,.74,.71);g.add(seal);
    } else if (style === 'medal') {
      const foot=new THREE.Mesh(tGeo(new THREE.CylinderGeometry(.54,.92,1.3,24)),stoneMat);
      foot.position.y=.55;g.add(foot);
      const medal=new THREE.Mesh(tGeo(new THREE.CylinderGeometry(.69,.69,.16,36)),brassMat);
      medal.rotation.x=Math.PI/2;
      const rim=new THREE.Mesh(tGeo(new THREE.TorusGeometry(.6,.045,8,32)),accentMat);
      rim.position.z=.1;spinTarget.add(medal,rim);
    } else if(payload.kind==='experience'||payload.kind==='committees'){
      const post=new THREE.Mesh(tGeo(new THREE.CylinderGeometry(.22,.33,2.75,12)),woodMat)
      post.position.y=1.24;g.add(post)
      const bell=new THREE.Mesh(tGeo(new THREE.LatheGeometry([[.01,.59],[.35,.49],[.44,.21],[.5,-.22],[.68,-.43],[.7,-.5],[.59,-.49],[.36,.25],[.01,.45]].map(([x,y])=>new THREE.Vector2(x,y)),24)),brassMat)
      const bellClapper=new THREE.Mesh(tGeo(new THREE.SphereGeometry(.15,12,8)),accentMat)
      bellClapper.position.y=-.55;spinTarget.position.z=.62;spinTarget.add(bell,bellClapper)
    } else if (style === 'tablet' || style === 'caveStone') {
      const slab = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.65, 2.2, 0.32)), stoneMat);
      slab.position.y = 1.15;
      const rune = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.15, 1.55, 0.38)), accentMat);
      rune.position.y = 1.18;
      g.add(slab, rune);
      hitR = 2.6;
    } else if (style === 'bottle') {
      // Sculpted coral-stone pedestal deeply anchored into sandy seabed so slopes never expose floating edges!
      const plinth = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.15, 2.8, 2.15)), stoneMat);
      plinth.position.y = -0.78;
      const rim = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.38, 0.2, 2.38)), accentMat);
      rim.position.y = 0.68;
      const neck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.32, 0.48, 0.72, 10)), stoneMat);
      neck.position.y = 1.05;
      const haloRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(1.18, 0.14, 10, 24)), accentMat);
      haloRing.position.y = 0.72;
      const backing = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(1.06, 1.06, 0.24, 24)), stoneMat);
      backing.rotation.x = Math.PI / 2;
      backing.position.y = 0.72;
      spinTarget.position.y = 1.65;
      spinTarget.add(haloRing, backing);
      if (payload.kind === 'social') {
        const iconTex = tTex(new THREE.CanvasTexture(createSocialGlyphCanvas(payload.data.platform, accent)));
        iconTex.colorSpace = THREE.SRGBColorSpace;
        const faceMat = tMat(new THREE.MeshBasicMaterial({ map: iconTex, transparent: true }));
        const faceA = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(1.88, 1.88)), faceMat);
        faceA.position.set(0, 0.72, 0.15);
        const faceB = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(1.88, 1.88)), faceMat);
        faceB.position.set(0, 0.72, -0.15);
        faceB.rotation.y = Math.PI;
        spinTarget.add(faceA, faceB);
      }
      g.add(plinth, rim, neck);
      hitR = 2.8;
    } else {
      const base=new THREE.Mesh(tGeo(new THREE.CylinderGeometry(.35,.86,1.4,18)),woodMat);
      base.position.y=.64;g.add(base);
      const gauge=new THREE.Mesh(tGeo(new THREE.CylinderGeometry(.74,.74,.5,32)),brassMat);
      gauge.rotation.x=Math.PI/2;
      const needle=new THREE.Mesh(tGeo(new THREE.BoxGeometry(.09,.82,.07)),accentMat);
      needle.position.z=.3;needle.rotation.z=idx*.8;
      spinTarget.add(gauge,needle);
    }

    // Soft subtle bloom halo (small, NOT cluttered rings!)
    const glow = new THREE.Sprite(
      tMat(
        new THREE.SpriteMaterial({
          map: textures.glowSprite,
          color: accent,
          transparent: true,
          opacity: style === 'caveStone' || style === 'gauge' ? 0.55 : style === 'bottle' ? 0.18 : 0.32,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    glow.position.y = style === 'bottle' ? 2.25 : 1.5;
    glow.scale.set(style === 'bottle' ? 4.4 : 3.8, style === 'bottle' ? 4.4 : 3.8, 1);
    if(!indoors)g.add(glow);

    const hitMesh = new THREE.Mesh(tGeo(new THREE.SphereGeometry(hitR, 8, 8)), tMat(new THREE.MeshBasicMaterial({ visible: false })));
    hitMesh.position.y = style === 'bottle' ? 2.2 : 1.4;
    hitMesh.userData.monumentId = id;
    g.add(hitMesh);
    root.add(g);
    hitMeshes.push(hitMesh);

    items.push({
      id,
      group: g,
      hitMesh,
      worldPos: new THREE.Vector3(x, y + (style === 'bottle' ? 2.2 : 1.4), z),
      baseY: y,
      label,
      accent,
      payload,
      spinTarget,
      isFloatingBottle,
      phase: idx * 0.7,
    });
  };

  const rebuild = (data: PortfolioData, messengers: MessengerCreature[]) => {
    clear();
    let idx = 0;
    const featured=['gurindam','nailartbyaraa','pkkmb-oneqr']
    const picks=[...data.projects].sort((a,b)=>(featured.includes(a.id)?featured.indexOf(a.id):3)-(featured.includes(b.id)?featured.indexOf(b.id):3))
    picks.slice(0,3).forEach((data,i)=>addDiegeticItem('villa-'+i,29.2,4.45,18+i*2.36,data.color,data.title,{kind:'project',data},'crate',idx++))
    const career=data.experiences.find(x=>x.id==='exp-3')||data.experiences[0]
    if(career)addDiegeticItem('villa-career',34.9,4.45,23.65,'#eabc5b',career.role, {kind:'experience',data:career},'tablet',idx++)
    if(data.committees?.length)addDiegeticItem('villa-stage',34.9,4.45,26.35,'#79d8cc','Kepanitiaan ('+data.committees.length+')',{kind:'committees',data:data.committees},'tablet',idx++)
    if(data.publications[0])addDiegeticItem('books',29.2,4.45,28.3,'#ffcf83',data.publications[0].title,{kind:'publication',data:data.publications[0]},'tablet',idx++);

    // 1. Profile — Giant Pearl Clam inside Gerbang Profil (-2, -28)
    addDiegeticItem(
      'profile-main',
      .37,
      seabedHeight(.37, -27) + 0.19,
      -27,
      '#38bdf8',
      data.profile.name,
      { kind: 'profile', data: data.profile },
      'clam',
      idx++
    );

    // 2. Projects (17 real GitHub repos!) arranged in a clean U-amphitheater flanking the Sunken Galleon (-62, -40)
    // Leaves SE approach sightline (-37, -22) -> (-62, -40) completely OPEN so hull & sail stay unobstructed!
    data.projects.forEach((p, i) => {
      const ring = i < 9 ? 0 : 1;
      const rIdx = ring === 0 ? i : i - 9;
      const rTot = ring === 0 ? Math.min(9, data.projects.length) : Math.max(1, data.projects.length - 9);
      const ang = 1.32 + (rIdx / Math.max(1, rTot - 1)) * (Math.PI * 1.48);
      const rad = ring === 0 ? 15.0 : 22.5;
      const x = -62 + Math.cos(ang) * rad;
      const z = -40 + Math.sin(ang) * rad;
      addDiegeticItem(
        `proj-${p.id}`,
        x,
        seabedHeight(x, z) + 0.3,
        z,
        p.color || '#2dd4bf',
        p.title,
        { kind: 'project', data: p },
        'crate',
        idx++
      );
    });

    // 3. Achievements (16 real awards!) as glowing medal geodes inside Ceruk Bahari (58, -42)
    data.achievements.forEach((ac, i) => {
      const row = i < 8 ? 0 : 1;
      const rIdx = row === 0 ? i : i - 8;
      const rTot = row === 0 ? Math.min(8, data.achievements.length) : Math.max(1, data.achievements.length - 8);
      const t = rTot <= 1 ? 0 : (rIdx / (rTot - 1)) * 2 - 1;
      const x = 52 + row * 7.5 + Math.abs(t) * 3.5;
      const z = -42 + t * 18.0;
      addDiegeticItem(
        `ach-${ac.id}`,
        x,
        seabedHeight(x, z) + 0.25,
        z,
        i % 2 === 0 ? '#fbbf24' : '#38bdf8',
        ac.title,
        { kind: 'achievement', data: ac },
        'medal',
        idx++
      );
    });

    // 4. Experiences (9 real roles!) + Dedicated 35-entry Committees Stone Tablet inside Hutan Kelp (-66, 30)
    data.experiences.forEach((ex, i) => {
      const col = i < 5 ? 0 : 1;
      const rIdx = col === 0 ? i : i - 5;
      const x = -64 - col * 9.0;
      const z = 14 + rIdx * 8.2;
      addDiegeticItem(
        `exp-${ex.id}`,
        x,
        seabedHeight(x, z) + 0.2,
        z,
        '#4ade80',
        `${ex.role} — ${ex.organization}`,
        { kind: 'experience', data: ex },
        'tablet',
        idx++
      );
    });
    if (data.committees && data.committees.length > 0) {
      addDiegeticItem(
        'committees-board',
        -56,
        seabedHeight(-56, 30) + 0.2,
        30,
        '#86efac',
        `Kepanitiaan (${data.committees.length} Kegiatan)`,
        { kind: 'committees', data: data.committees },
        'tablet',
        idx++
      );
    }

    // 5. Education (2 institutions) among marble ruins (72, 46) — well clear of island cliff!
    data.education.forEach((ed, i) => {
      const x = 67.5 + i * 9.5;
      const z = 46 + (i % 2 === 0 ? -3.0 : 3.0);
      addDiegeticItem(
        `edu-${ed.id}`,
        x,
        seabedHeight(x, z) + 0.25,
        z,
        '#a78bfa',
        `${ed.degree} — ${ed.institution}`,
        { kind: 'education', data: ed },
        'tablet',
        idx++
      );
    });

    // 6. Social sculpted 3D medallions on coral-stone pedestals in open crescent bay (-6, 68)
    // Tight 22m arc keeps ALL 5 (Instagram, LinkedIn, GitHub, WhatsApp, Email) clearly framed together!
    const activeSocials = data.socials.filter((s) => s.enabled);
    activeSocials.forEach((soc, i) => {
      const t = activeSocials.length <= 1 ? 0 : (i / (activeSocials.length - 1)) * 2 - 1;
      const x = -6 + t * 11.0;
      const z = 68 - Math.abs(t) * 3.8;
      addDiegeticItem(
        `soc-${soc.id}`,
        x,
        Math.min(-3.8, seabedHeight(x, z)) + 0.15,
        z,
        soc.color || '#f472b6',
        `${soc.label} (${soc.handle})`,
        { kind: 'social', data: soc },
        'bottle',
        idx++
      );
    });

    // 7. Skills inside deep Abyssal Trench (0, -104)
    data.skills.forEach((sk, i) => {
      const back = i >= 5;
      const rIdx = back ? i - 5 : i;
      const t = (rIdx / 4) * 2 - 1;
      const x = t * (back ? 16 : 13);
      const z = back ? -108 : -96;
      addDiegeticItem(
        `sk-${sk.id}`,
        x,
        seabedHeight(x, z) + 0.4,
        z,
        back ? '#c084fc' : '#22d3ee',
        sk.name,
        { kind: 'skill', data: sk },
        'gauge',
        idx++
      );
    });

    // 8. Living Messenger Publications (Manta Rays & Deep-Sea Lanternfish — directly clickable in 3D!)
    messengers.forEach((m, i) => {
      const mHit = new THREE.Mesh(tGeo(new THREE.SphereGeometry(2.6, 8, 8)), tMat(new THREE.MeshBasicMaterial({ visible: false })));
      mHit.userData.monumentId = m.id;
      m.group.add(mHit);
      hitMeshes.push(mHit);
      items.push({
        id: m.id,
        hitMesh: mHit,
        worldPos: m.position,
        baseY: m.cy,
        label: `${m.publication.kind}: ${m.publication.title}`,
        accent: m.kind === 'lanternfish' ? '#22d3ee' : '#fde047',
        payload: { kind: 'publication', data: m.publication },
        messenger: m,
        phase: i * 0.9,
      });
    });

    // 9. Hidden Sea Cave Ancient Lore Stone (reward for reaching the cave via vortex OR tunnel!)
    addDiegeticItem(
      'cave-lore-secret',
      CAVE_CENTER.x + 3,
      CAVE_FLOOR_Y + 0.4,
      CAVE_CENTER.z - 8,
      '#f472b6',
      'Prasasti Goa Rahasia',
      {
        kind: 'caveLore',
        data: {
          title: 'Prasasti Goa Bawah Laut',
          subtitle: 'Kamu berhasil menembus pusaran badai!',
          body: 'Tidak semua jalan berakhir di batas samudra. Goa tersembunyi ini menyimpan harta koin evolusi (+35 XP per koin) dan pintu keluar langsung ke laguna utama. Terus jelajahi hingga kamu berevolusi menjadi Paus Biru!',
          accent: '#f472b6',
        },
      },
      'caveStone',
      idx++
    );
  };

  rebuild(initialData, initialMessengers);

  return {
    root,
    get items() {
      return items;
    },
    get hitMeshes() {
      return hitMeshes;
    },
    rebuild,
    update(time: number) {
      for (const m of items) {
        if (m.messenger) {
          m.worldPos = m.messenger.position;
          continue;
        }
        if (!m.group || !m.spinTarget) continue;
        if(m.id.startsWith('villa-')||m.id==='books')continue
        if (m.isFloatingBottle) {
          const wy = waveHeightAt(m.group.position.x, m.group.position.z, time);
          m.group.position.y = wy - 0.12;
          m.spinTarget.rotation.y = time * 0.35 + m.phase;
          m.spinTarget.rotation.z = 0.24 + Math.sin(time * 1.6 + m.phase) * 0.1;
          m.worldPos.set(m.group.position.x, wy + 0.65, m.group.position.z);
        } else {
          const isSocialPedestal = m.payload.kind === 'social';
          m.spinTarget.rotation.y = isSocialPedestal ? Math.sin(time * 0.65 + m.phase) * 0.28 : time * 0.65 + m.phase;
          if(m.id==='profile-main'){
            m.spinTarget.position.y=1.2+.043*Math.sin(time*1.6)
            m.worldPos.set(m.group.position.x,m.baseY+.98,m.group.position.z)
            continue
          }
          const hoverBase = isSocialPedestal ? 1.65 : 1.4;
          m.spinTarget.position.y = hoverBase + Math.sin(time * 1.5 + m.phase) * (isSocialPedestal ? 0.14 : 0.18);
          m.worldPos.set(m.group.position.x, m.baseY + hoverBase, m.group.position.z);
        }
      }
    },
    dispose() {
      clear();
    },
  };
}
