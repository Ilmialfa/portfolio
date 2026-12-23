import * as THREE from 'three';
import { mantaFin } from './mantaFin';
import type { FishPalette, FishSpeciesId } from '../../lib/types';
import { causticGLSL } from '../reefLight';
import type { ProceduralTexturePack } from '../textures';

export type FishAnimMode = 'flop' | 'fall' | 'wake' | 'swim' | 'stun';

export type Livery={primary:string;secondary:string;accent:string;pattern:'bars'|'dots'|'plain';glow:boolean;charm:boolean}
const lengths={clownfish:.45,butterfly:.6,manta:4,turtle:1.8,dolphin:3.2,shark:2.5,orca:8,whale:25}
export interface HeroFishController {
  paint:(style:Livery|null)=>void;
  root: THREE.Group;
  eyeAnchor: THREE.Object3D;
  speciesId: FishSpeciesId;
  setPalette: (palette: FishPalette) => void;
  setSpecies: (id: FishSpeciesId) => void;
  update: (time: number, speed: number, turnRate: number, mode: FishAnimMode, blinkAmount?: number) => void;
  dispose: () => void;
}

const FIN_ACCENT: Record<FishPalette, string> = {
  orange: '#ff700b',
  coral: '#fb7185',
  gold: '#f59e0b',
  cyan: '#22d3ee',
};

interface SpeciesRig {
  finStroke?:(phase:number,power:number)=>void;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  eyeAnchor: THREE.Object3D;
  tailPivot?: THREE.Group;
  rearPivot?: THREE.Group;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  eyelids?: THREE.Mesh[];
  blowMist?: THREE.Mesh;
  materials: THREE.Material[];
  extraTextures?: THREE.Texture[];
}

// Each section is [longitudinal position, half width, belly, back]. The snout,
// shoulder and narrow caudal peduncle join one continuous, deformable skin.
type Section=[number,number,number,number];
function buildReefFish(textures:ProceduralTexturePack,palette:FishPalette,butterfly:boolean):SpeciesRig{
  const group=new THREE.Group(),bodyPivot=new THREE.Group(),eyeAnchor=new THREE.Object3D();
  group.add(bodyPivot);bodyPivot.add(eyeAnchor);eyeAnchor.position.set(0,.09,-.96);
  const bodyMat=new THREE.MeshStandardMaterial({
    map:butterfly?textures.butterflyBody:textures.fishScales[palette],
    roughness:.41,metalness:.035
  });
  const finMat=new THREE.MeshStandardMaterial({color:butterfly?'#ffc41b':FIN_ACCENT[palette],
    map:textures.fishFin,roughness:.46,side:THREE.DoubleSide,shadowSide:THREE.DoubleSide});
  const pupilMat=new THREE.MeshStandardMaterial({color:'#050918',roughness:.18});
  const irisMat=new THREE.MeshStandardMaterial({color:'#f99a28',metalness:.37,roughness:.19});
  const glintMat=new THREE.MeshBasicMaterial({color:'#f5ffff'});
  const sections:Section[]=butterfly?[
    [-.96,.004,-.092,-.076],[-.923,.059,-.128,-.025],[-.79,.083,-.155,.015],[-.69,.111,-.242,.154],
    [-.52,.159,-.396,.353],[-.30,.185,-.49,.481],[-.01,.171,-.49,.513],
    [.22,.147,-.388,.438],[.42,.094,-.204,.276],[.58,.061,-.086,.093],[.72,.026,-.082,.075],[.765,.002,-.01,.01]
  ]:[
    [-.915,.004,-.06,-.041],[-.888,.079,-.099,.004],[-.83,.129,-.151,.09],
    [-.738,.175,-.222,.198],[-.596,.218,-.296,.302],[-.41,.242,-.338,.369],
    [-.192,.236,-.34,.394],[.026,.206,-.303,.363],[.232,.149,-.231,.286],
    [.412,.10,-.152,.178],[.555,.074,-.105,.115],[.681,.052,-.11,.094],[.741,.005,-.012,.012]
  ];
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  const smooth=(k:number,t:number,c:number)=>{
    const a=sections[Math.max(0,k-1)][c],b=sections[k][c],d=sections[k+1][c],e=sections[Math.min(sections.length-1,k+2)][c];
    return b+.5*t*(d-a+t*(2*a-5*b+4*d-e+t*(3*(b-d)+e-a)));
  };
  const n=36,m=(sections.length-1)*5;
  for(let i=0;i<=m;i++){
    const k=Math.min(sections.length-2,Math.floor(i/5)),t=i*.2-k;
    const z=smooth(k,t,0),w=smooth(k,t,1),lo=smooth(k,t,2),hi=smooth(k,t,3);
    for(let j=0;j<n;j++){
      const a=j*Math.PI*2/n;
      pos.push(w*Math.cos(a),lo+(hi-lo)*(.5+.5*Math.sin(a)),z);
      uv.push((z-sections[0][0])/(sections[sections.length-1][0]-sections[0][0]),.5+.5*Math.sin(a));
      if(i>0){
        const h=(i-1)*n+j,l=(i-1)*n+(j+1)%n;
        idx.push(h,l,h+n,l,l+n,h+n);
      }
    }
  }
  const geometry=(v:number[],u:number[],i:number[])=>{
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(i);g.computeVertexNormals();
    return g;
  };
  const skin=new THREE.Mesh(geometry(pos,uv,idx),bodyMat);
  skin.castShadow=true;skin.receiveShadow=true;bodyPivot.add(skin);

  // Fins are cambered membranes. Their rays spread from the root towards a rounded rim.
  function fin(parent:THREE.Group,sample:(s:number,t:number)=>[number,number,number]){
    const v:number[]=[],u:number[]=[],ix:number[]=[];
    for(let i=0;i<=32;i++)for(let j=0;j<=9;j++){
      const s=i/32,t=j/9;
      v.push(...sample(s,t));u.push(t,s);
      const k=i*10+j;
      if(j&&i)ix.push(k-11,k-1,k,k-11,k,k-10);
    }
    const f=new THREE.Mesh(geometry(v,u,ix),finMat);f.castShadow=true;parent.add(f);
  }
  fin(bodyPivot,(s,t)=>{
    const a=(s-.5)*2,h=butterfly?.325:.353;
    const l=Math.sqrt(Math.max(0,1-a*a));
    return [.025*Math.sin(3*s)*t, a*(.083*(1-t)+(h-.037*a*a)*t),.593+t*(.424+.142*l-(butterfly?.19*l:0))];
  });
  fin(bodyPivot,(s,t)=>{
    const z=-.52+s*.99,base=butterfly?.436-.26*s*s:.283+.12*Math.sin(4.82*s)-.13*s;
    const ridge=butterfly?.26+.65*Math.exp(-((s-.31)**2)*23):.191-.06*Math.exp(-((s-.54)**2)*134)+.067*s;
    const h=ridge*Math.sin(Math.PI*s)**.44;
    return [.021*Math.sin(6*s)*t,base+h*t,z+t*(butterfly?.69:.18)*Math.sin(s*2.36)];
  });
  fin(bodyPivot,(s,t)=>{
    const r=Math.sin(Math.PI*s)**.62;
    return [.018*t,-(butterfly?.38:.256)*(1-s*.83)-t*r*(butterfly?.319:.229),.035+.48*s+.17*t];
  });
  const wings:THREE.Group[]=[];
  for(const side of [-1,1]){
    const wing=new THREE.Group();wing.position.set(side*(butterfly?.16:.228),-.025,-.333);
    wings.push(wing);bodyPivot.add(wing);
    fin(wing,(s,t)=>{
      const r=Math.sqrt(Math.max(0,1-(2*s-1)**2));
      return [side*(.28*t+.057*Math.sin(t*3)),(s-.5)*(.118+.264*t)-t*.136,(.098+.216*r)*t];
    });
    fin(bodyPivot,(s,t)=>[side*(.072+.087*t),-(butterfly?.373:.269)-t*(.124+.068*Math.sin(Math.PI*s)),-.35+s*.18+.173*t]);
    const cx=butterfly?.148:.174,cy=butterfly?.073:.077,cz=butterfly?-.568:-.675;
    const orb=(r:number,offset:number,y:number,z:number,mat:THREE.Material)=>{
      const o=new THREE.Mesh(new THREE.SphereGeometry(r,18,12),mat);
      o.position.set(side*(cx+offset),cy+y,cz+z);o.scale.x=.48;bodyPivot.add(o);
    };
    orb(.084,.002,0,0,pupilMat);
    orb(.073,.018,0,0,irisMat);
    orb(.057,.031,0,-.006,pupilMat);
    orb(.015,.058,.022,-.027,glintMat);
    const mouth=butterfly?[[0,-.084,-.962],[.054,-.082,-.94],[.08,-.063,-.845]]:
      [[0,-.051,-.916],[.081,-.053,-.89],[.143,-.028,-.815]];
    const line=new THREE.CatmullRomCurve3(mouth.map(([x,y,z])=>new THREE.Vector3(side*x,y,z)));
    bodyPivot.add(new THREE.Mesh(new THREE.TubeGeometry(line,10,.0075,5,false),pupilMat));
  }
  return {group,bodyPivot,eyeAnchor,leftWing:wings[0],rightWing:wings[1],materials:[bodyMat,finMat,pupilMat,irisMat,glintMat]};
}

function buildClownfishRig(textures:ProceduralTexturePack,palette:FishPalette) {
  return buildReefFish(textures,palette,false);
}
function buildButterflyRig(textures:ProceduralTexturePack) {
  return buildReefFish(textures,'gold',true);
}

function buildMantaRig(): SpeciesRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);
  const topMat = new THREE.MeshStandardMaterial({ color: '#0f2942', roughness: 0.42, metalness: 0.12 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.4 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 12), topMat);
  body.scale.set(1.05, 0.28, 1.8);
  bodyPivot.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.66, 14, 10), bellyMat);
  belly.scale.set(1.0, 0.22, 1.72);
  belly.position.y = -0.08;
  bodyPivot.add(belly);

  const foil=mantaFin(2.75,1.15)
  const foilMat=new THREE.MeshStandardMaterial({color:'#305576',roughness:.48,vertexColors:true})
  for(const side of [-1,1]){
    const wing=new THREE.Mesh(foil.mesh,foilMat)
    wing.scale.x=side
    wing.castShadow=true
    bodyPivot.add(wing)
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.069,12,8),topMat)
    eye.position.set(side*.476,.053,-.927)
    bodyPivot.add(eye)
    for(let j=0;j<7;j++){
      const x=.185+.038*j,z=-.67+.112*j
      const mark=new THREE.Mesh(new THREE.SphereGeometry(.048-.002*j,8,5),bellyMat)
      mark.position.set(side*x,.203*Math.sqrt(1-(x/.756)**2-(z/1.296)**2),z)
      mark.scale.set(.93,.24,1.55)
      bodyPivot.add(mark)
    }
  }

  for (const sx of [-0.36, 0.36]) {
    const horn = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.45, 4, 8), topMat);
    horn.rotation.x = Math.PI / 2;
    horn.position.set(sx, -0.02, -1.36);
    bodyPivot.add(horn);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, 1.15);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.06, 2.4, 6), topMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.z = 1.2;
  tailPivot.add(tail);
  bodyPivot.add(tailPivot);

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.2, -1.18);
  bodyPivot.add(eyeAnchor);
  return { group, bodyPivot, eyeAnchor, tailPivot, finStroke:foil.stroke, materials: [topMat, bellyMat, accentMat,foilMat] };
}

function buildTurtleRig(): SpeciesRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);
  const shellMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.55, flatShading: true });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#84cc16', roughness: 0.65 });

  const shell = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), shellMat);
  shell.scale.set(0.88, 0.46, 1.16);
  shell.castShadow = true;
  bodyPivot.add(shell);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.1, 6, 18), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(0.96, 1.26, 1);
  rim.position.y = -0.09;
  bodyPivot.add(rim);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), skinMat);
  head.scale.set(0.88, 0.78, 1.25);
  head.position.set(0, -0.06, -1.18);
  bodyPivot.add(head);

  const flipShape = new THREE.Shape();
  flipShape.moveTo(0, 0.14);
  flipShape.quadraticCurveTo(0.75, 0.28, 1.26, -0.1);
  flipShape.quadraticCurveTo(0.6, -0.22, 0, -0.14);
  flipShape.closePath();
  const flipGeo = new THREE.ExtrudeGeometry(flipShape, { depth: 0.06, bevelEnabled: false });
  flipGeo.rotateX(Math.PI / 2);

  const leftWing = new THREE.Group();
  leftWing.position.set(-0.68, -0.06, -0.45);
  const fl = new THREE.Mesh(flipGeo, skinMat);
  fl.scale.x = -1;
  leftWing.add(fl);
  const rightWing = new THREE.Group();
  rightWing.position.set(0.68, -0.06, -0.45);
  rightWing.add(new THREE.Mesh(flipGeo, skinMat));
  bodyPivot.add(leftWing, rightWing);

  for (const sx of [-0.46, 0.46]) {
    const back = new THREE.Mesh(flipGeo, skinMat);
    back.scale.set(sx < 0 ? -0.48 : 0.48, 0.7, 0.5);
    back.position.set(sx, -0.12, 0.85);
    bodyPivot.add(back);
  }

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.12, -1.35);
  bodyPivot.add(eyeAnchor);
  return { group, bodyPivot, eyeAnchor, leftWing, rightWing, materials: [shellMat, rimMat, skinMat] };
}

function buildCetaceanRig(
  bodyColor: string,
  bellyColor: string,
  lenMul: number,
  heightMul: number,
  dorsalScale: number,
  isOrca = false,
  isWhale = false
): SpeciesRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.36, metalness: 0.08 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: bellyColor, roughness: 0.5 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.1 });

  const bodyGeo = new THREE.SphereGeometry(0.62, 22, 16);
  const bp = bodyGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const tRear = THREE.MathUtils.clamp(z / 0.62, 0, 1);
    const taper = 1 - tRear * tRear * 0.66;
    bp.setXYZ(i, x * 0.82 * taper, y * heightMul * (1 - tRear * 0.5), z * lenMul);
  }
  bodyGeo.computeVertexNormals();
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  bodyPivot.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), bellyMat);
  belly.scale.set(0.75, 0.34, lenMul * 0.82);
  belly.position.set(0, -0.26 * heightMul, -0.1 * lenMul);
  bodyPivot.add(belly);

  if (isOrca) {
    for (const s of [-1, 1]) {
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bellyMat);
      patch.scale.set(0.45, 0.62, 1.55);
      patch.position.set(s * 0.4, 0.12, -0.45 * lenMul);
      bodyPivot.add(patch);
    }
  }

  // Snout / rostrum
  const snout = new THREE.Mesh(new THREE.ConeGeometry(isWhale ? 0.48 : 0.24, isWhale ? 1.1 : 0.68, 12), bodyMat);
  snout.rotation.x = -Math.PI / 2;
  snout.scale.set(isWhale ? 1.0 : 0.85, 1.0, isWhale ? 0.52 : 0.72);
  snout.position.set(0, -0.06, -0.58 * lenMul - 0.18);
  bodyPivot.add(snout);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), eyeMat);
    eye.position.set(s * 0.38, 0.08, -0.48 * lenMul);
    bodyPivot.add(eye);
  }

  // Dorsal fin
  const dorsal = new THREE.Shape();
  dorsal.moveTo(-0.22, 0);
  dorsal.quadraticCurveTo(0.08, 0.82 * dorsalScale, 0.42, 0.92 * dorsalScale);
  dorsal.quadraticCurveTo(0.24, 0.42 * dorsalScale, 0.28, 0);
  dorsal.closePath();
  const dMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(dorsal, { depth: 0.07, bevelEnabled: false }), bodyMat);
  dMesh.rotation.y = -Math.PI / 2;
  dMesh.position.set(0.035, 0.48 * heightMul, -0.05);
  bodyPivot.add(dMesh);

  // Side flippers
  const flip = new THREE.Shape();
  flip.moveTo(0, 0.14);
  flip.quadraticCurveTo(0.55, 0.16, 1.05 * (isWhale ? 1.35 : 0.9), -0.32);
  flip.quadraticCurveTo(0.45, -0.25, 0, -0.14);
  flip.closePath();
  const flipGeo = new THREE.ExtrudeGeometry(flip, { depth: 0.05, bevelEnabled: false });
  flipGeo.rotateX(Math.PI / 2);
  const leftWing = new THREE.Group();
  leftWing.position.set(-0.42, -0.14, -0.26 * lenMul);
  const lf = new THREE.Mesh(flipGeo, bodyMat);
  lf.scale.x = -1;
  leftWing.add(lf);
  const rightWing = new THREE.Group();
  rightWing.position.set(0.42, -0.14, -0.26 * lenMul);
  rightWing.add(new THREE.Mesh(flipGeo, bodyMat));
  bodyPivot.add(leftWing, rightWing);

  // Horizontal fluke tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, 0.56 * lenMul);
  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0, 0.12);
  flukeShape.quadraticCurveTo(0.55, 0.42, 0.98 * (isWhale ? 1.25 : 0.92), 0.1);
  flukeShape.quadraticCurveTo(0.45, -0.04, 0, -0.18);
  flukeShape.quadraticCurveTo(-0.45, -0.04, -0.98 * (isWhale ? 1.25 : 0.92), 0.1);
  flukeShape.quadraticCurveTo(-0.55, 0.42, 0, 0.12);
  const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, { depth: 0.05, bevelEnabled: false });
  flukeGeo.rotateX(Math.PI / 2);
  const fluke = new THREE.Mesh(flukeGeo, bodyMat);
  fluke.rotation.y = Math.PI;
  fluke.position.z = 0.25;
  tailPivot.add(fluke);
  bodyPivot.add(tailPivot);

  let blowMist: THREE.Mesh | undefined;
  if (isWhale) {
    const mistMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.42, depthWrite: false });
    blowMist = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 10, 1, true), mistMat);
    blowMist.rotation.x = Math.PI;
    blowMist.position.set(0, 1.2, -0.45 * lenMul);
    blowMist.visible = false;
    bodyPivot.add(blowMist);
  }

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.2, -0.78 * lenMul);
  bodyPivot.add(eyeAnchor);
  return { group, bodyPivot, eyeAnchor, tailPivot, leftWing, rightWing, blowMist, materials: [bodyMat, bellyMat, eyeMat] };
}

function createBlueWhaleSkinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  // Sphere UV: v=0 (top of canvas) is dorsal (+Y), v=1 (bottom) is ventral (-Y)
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1b3a5c');
  grad.addColorStop(0.28, '#285680');
  grad.addColorStop(0.55, '#467ca3');
  grad.addColorStop(0.72, '#a3cbe2');
  grad.addColorStop(0.84, '#d8ebf5');
  grad.addColorStop(1.0, '#e6f2f8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Characteristic pale mottled patches along upper back and flanks of a Blue Whale
  for (let i = 0; i < 120; i++) {
    const x = (i * 73 + 19) % 512;
    const y = 26 + ((i * 53) % 240);
    const rx = 6 + (i % 14);
    const ry = 3 + (i % 7);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(186, 224, 245, 0.28)' : 'rgba(125, 178, 212, 0.20)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (i % 5) * 0.16 - 0.32, 0, Math.PI * 2);
    ctx.fill();
  }

  // Painted parallel ventral throat pleat grooves on lower hemisphere (clean, flush, zero jagged geometry!)
  ctx.strokeStyle = 'rgba(48, 86, 118, 0.55)';
  ctx.lineWidth = 3;
  for (let y = 365; y <= 502; y += 11) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(310, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Dedicated sculpted low-poly Blue Whale (Lv.8 flagship!):
 * ONE continuous organic vertex-sculpted body (broad flat U-shaped rostrum,
 * natural tapered peduncle, subtle integrated blowhole crown), flush painted
 * mottled slate-cerulean skin & grooved pale ventral throat pouch, crisp dark
 * mouth seam, small falcate dorsal fin ~70% back, long swept airfoil pectoral
 * fins, and wide deeply notched crescent horizontal tail fluke!
 */
function buildBlueWhaleRig(): SpeciesRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const skinTex = createBlueWhaleSkinTexture();
  const topMat = new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.62, metalness: 0.04 });
  const flankMat = new THREE.MeshStandardMaterial({ color: '#336692', roughness: 0.6, metalness: 0.04 });
  const pleatLightMat = new THREE.MeshStandardMaterial({ color: '#d4e8f3', roughness: 0.72 });
  const jawSeamMat = new THREE.MeshStandardMaterial({ color: '#13263d', roughness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0b1220', roughness: 0.12 });

  // Single seamless continuous hydrodynamic Blue Whale hull (rotateY(PI/2) aligns throat pleats front-to-back!)
  const bodyGeo = new THREE.SphereGeometry(0.72, 32, 22);
  bodyGeo.rotateY(Math.PI / 2);
  const bp = bodyGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const t = z / 0.72; // -1 snout tip -> +1 tail peduncle tip
    let width = 1.0;
    let height = 0.86;
    let yShift = 0;
    if (t < 0) {
      const tf = -t; // 0 mid -> 1 nose
      // Broad majestic U-shaped flat blue whale rostrum integrated seamlessly into torso!
      width = 1.02 - Math.pow(tf, 2.5) * 0.28;
      height = 0.86 - Math.pow(tf, 1.35) * 0.44;
      // Gently flatten top of rostrum & swell throat pouch slightly downward
      if (y > 0) {
        height *= 0.86 - tf * 0.14;
      } else {
        height *= 1.02 + Math.sin(tf * Math.PI) * 0.12;
      }
      // Subtle integrated blowhole hump ridge around t = -0.45
      if (y > 0.15) {
        const bh = Math.exp(-Math.pow((tf - 0.42) / 0.16, 2)) * (1 - Math.min(1, Math.abs(x) / 0.35));
        yShift += bh * 0.1;
      }
      yShift -= tf * 0.06;
    } else {
      // Smooth athletic tapering peduncle toward tail fluke
      width = Math.max(0.17, 1.02 * (1 - Math.pow(t, 1.28) * 0.84));
      height = Math.max(0.24, 0.86 * (1 - Math.pow(t, 1.18) * 0.68));
      yShift = t * 0.06;
      // Gentle dorsal ridge emerging along rear back
      if (y > 0.1 && Math.abs(x) < 0.22 && t > 0.28) {
        yShift += Math.sin(((t - 0.28) / 0.72) * Math.PI) * 0.055;
      }
    }
    bp.setXYZ(i, x * width, y * height + yShift, z * 3.78);
  }
  bodyGeo.computeVertexNormals();
  const body = new THREE.Mesh(bodyGeo, topMat);
  body.castShadow = true;
  bodyPivot.add(body);

  // Subtle recessed double blowholes nestled flush on the blowhole hump
  for (const s of [-0.065, 0.065]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), jawSeamMat);
    nostril.scale.set(0.8, 0.32, 1.85);
    nostril.position.set(s, 0.56, -1.14);
    bodyPivot.add(nostril);
  }

  // Smooth flush pale lower jaw rim hugging seamlessly beneath mouth seam
  const jawGeo = new THREE.SphereGeometry(0.62, 22, 14);
  const jp = jawGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < jp.count; i++) {
    const x = jp.getX(i), y = jp.getY(i), z = jp.getZ(i);
    const t = THREE.MathUtils.clamp((z / 0.62 + 1) * 0.5, 0, 1);
    const w = 0.94 - Math.pow(Math.max(0, t - 0.6) / 0.4, 1.6) * 0.46;
    jp.setXYZ(i, x * w, y * 0.36, z * 2.55);
  }
  jawGeo.computeVertexNormals();
  const jawPouch = new THREE.Mesh(jawGeo, pleatLightMat);
  jawPouch.position.set(0, -0.22, -0.96);
  bodyPivot.add(jawPouch);

  // Subtle dark mouth seam curving gently back to the eye corners
  for (const s of [-1, 1]) {
    const seamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, -2.72),
      new THREE.Vector3(s * 0.39, -0.05, -2.35),
      new THREE.Vector3(s * 0.58, -0.1, -1.68),
      new THREE.Vector3(s * 0.64, -0.14, -1.04),
    ]);
    bodyPivot.add(new THREE.Mesh(new THREE.TubeGeometry(seamCurve, 12, 0.022, 5, false), jawSeamMat));
  }

  // Gentle wide-set dark eyes nestled flush near mouth corners
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
    eye.position.set(s * 0.66, -0.03, -1.2);
    bodyPivot.add(eye);
  }

  // Small iconic swept-back falcate dorsal fin (~70% back, integrated cleanly into spine!)
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(-0.34, -0.08);
  dorsalShape.quadraticCurveTo(0.02, 0.24, 0.3, 0.38);
  dorsalShape.quadraticCurveTo(0.18, 0.12, 0.28, -0.08);
  dorsalShape.closePath();
  const dMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 1 }),
    flankMat
  );
  dMesh.rotation.y = -Math.PI / 2;
  dMesh.position.set(0.03, 0.34, 1.18);
  bodyPivot.add(dMesh);

  // Long gracefully swept airfoil pectoral fins
  const flip = new THREE.Shape();
  flip.moveTo(0, -0.2);
  flip.quadraticCurveTo(0.76, -0.28, 1.92, 0.56);
  flip.quadraticCurveTo(1.24, 0.6, 0.62, 0.36);
  flip.quadraticCurveTo(0.28, 0.24, 0, 0.22);
  flip.closePath();
  const flipGeo = new THREE.ExtrudeGeometry(flip, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.014, bevelSegments: 1 });
  flipGeo.rotateX(Math.PI / 2);

  const leftWing = new THREE.Group();
  leftWing.position.set(-0.56, -0.15, -0.6);
  const lf = new THREE.Mesh(flipGeo, flankMat);
  lf.scale.x = -1;
  lf.rotation.z = 0.2;
  leftWing.add(lf);

  const rightWing = new THREE.Group();
  rightWing.position.set(0.56, -0.15, -0.6);
  const rf = new THREE.Mesh(flipGeo, flankMat);
  rf.rotation.z = -0.2;
  rightWing.add(rf);
  bodyPivot.add(leftWing, rightWing);

  // Sculpted tapering tail peduncle + wide, deeply notched crescent horizontal tail fluke!
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.05, 2.08);
  const peduncle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 0.8, 10), flankMat);
  peduncle.rotation.x = Math.PI / 2;
  peduncle.scale.set(0.75, 1.0, 1.12);
  peduncle.position.z = 0.28;
  tailPivot.add(peduncle);

  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0, 0.0);
  flukeShape.quadraticCurveTo(0.95, 0.14, 1.98, 1.08);
  flukeShape.quadraticCurveTo(1.22, 0.86, 0.56, 0.76);
  flukeShape.quadraticCurveTo(0.18, 0.7, 0.0, 0.44);
  flukeShape.quadraticCurveTo(-0.18, 0.7, -0.56, 0.76);
  flukeShape.quadraticCurveTo(-1.22, 0.86, -1.98, 1.08);
  flukeShape.quadraticCurveTo(-0.95, 0.14, 0, 0.0);
  flukeShape.closePath();
  const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.014, bevelSegments: 1 });
  flukeGeo.rotateX(Math.PI / 2);
  const fluke = new THREE.Mesh(flukeGeo, flankMat);
  fluke.position.z = 0.5;
  tailPivot.add(fluke);
  bodyPivot.add(tailPivot);

  // Mist spout plume near double blowhole
  const mistMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.42, depthWrite: false });
  const blowMist = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.0, 10, 1, true), mistMat);
  blowMist.rotation.x = Math.PI;
  blowMist.position.set(0, 1.5, -1.16);
  blowMist.visible = false;
  bodyPivot.add(blowMist);

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.25, -2.8);
  bodyPivot.add(eyeAnchor);

  return {
    group,
    bodyPivot,
    eyeAnchor,
    tailPivot,
    leftWing,
    rightWing,
    blowMist,
    materials: [topMat, flankMat, pleatLightMat, jawSeamMat, eyeMat],
    extraTextures: [skinTex],
  };
}

function buildSharkRig(): SpeciesRig {
  const group=new THREE.Group(),bodyPivot=new THREE.Group(),eyeAnchor=new THREE.Object3D()
  group.add(bodyPivot)
  bodyPivot.add(eyeAnchor)
  eyeAnchor.position.set(0,.06,-1.55)

  // Radial sections from a broad flattened rostrum to a narrow caudal peduncle.
  const sections=[
    [-1.75,.005,.01,-.012],[-1.68,.126,.071,-.01],[-1.47,.214,.135,0],
    [-1.21,.26,.226,0],[-.88,.308,.303,0],[-.53,.328,.356,0],
    [-.16,.306,.347,.01],[.27,.244,.292,.018],[.76,.156,.2,.026],
    [1.18,.091,.124,.04],[1.45,.062,.083,.06],[1.61,.048,.069,.095]
  ]
  const profile=new THREE.CatmullRomCurve3(sections.map(([z,x,y])=>new THREE.Vector3(x,y,z)))
  const geo=new THREE.BufferGeometry(),pos:number[]=[],uv:number[]=[],idx:number[]=[]
  for(let j=0;j<=48;j++){
    const v=profile.getPoint(j/48)
    for(let k=0;k<=28;k++){
      const a=k*Math.PI/14
      pos.push(v.x*Math.sin(a),v.y*Math.cos(a)+.04*Math.max(0,v.z*v.z*v.z)/1.7,v.z)
      uv.push(j/48,k/28)
      if(j<48&&k<28){
        const n=j*29+k
        idx.push(n,n+29,n+1,n+1,n+29,n+30)
      }
    }
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeVertexNormals()
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=256
  const ctx=canvas.getContext('2d')!
  const gr=ctx.createLinearGradient(0,0,0,256)
  for(const [y,c] of [[0,'#3a5462'],[.18,'#698894'],[.265,'#87a1a7'],[.315,'#dbddcc'],[.5,'#fff5dd'],[.685,'#dbddcc'],[.735,'#87a1a7'],[.82,'#698894'],[1,'#3a5462']] as const)gr.addColorStop(y,c)
  ctx.fillStyle=gr;ctx.fillRect(0,0,512,256)
  for(let i=0;i<5300;i++){
    ctx.fillStyle=i%2?'#1e373914':'#fdf2d91a'
    ctx.fillRect((i*101)%512,(i*i*7+i*71)%251,1.6,.8)
  }
  for(const side of [-1,1]){
    ctx.save()
    if(side<0){ctx.translate(0,256);ctx.scale(1,-1)}
    ctx.lineCap='round'
    for(let i=0;i<5;i++){
      const x=168+i*10
      ctx.strokeStyle='#334850';ctx.lineWidth=3.4
      ctx.beginPath();ctx.moveTo(x,53+i);ctx.quadraticCurveTo(x-10,68,x-3,84-i);ctx.stroke()
    }
    ctx.strokeStyle='#384247';ctx.lineWidth=3.3
    ctx.beginPath();ctx.moveTo(103,83);ctx.quadraticCurveTo(91,97,67,128);ctx.stroke()
    ctx.restore()
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4
  const skin=new THREE.MeshStandardMaterial({map,roughness:.46,bumpMap:map,bumpScale:.0025})
  const fin=new THREE.MeshStandardMaterial({color:'#577785',roughness:.55})
  const ink=new THREE.MeshStandardMaterial({color:'#0b121a',roughness:.12})
  const iris=new THREE.MeshStandardMaterial({color:'#c8b694',roughness:.28})
  bodyPivot.add(new THREE.Mesh(geo,skin))
  const blade=(shape:THREE.Shape,depth:number)=>new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.009,bevelThickness:.006,bevelSegments:2,curveSegments:8})
  function keel(shape:THREE.Shape,z:number,y:number,scale=1){
    const mesh=new THREE.Mesh(blade(shape,.044).rotateY(-Math.PI/2),fin)
    mesh.position.set(.022*scale,y,z);mesh.scale.setScalar(scale);bodyPivot.add(mesh)
  }
  const dorsal=new THREE.Shape()
  dorsal.moveTo(-.32,0);dorsal.bezierCurveTo(-.105,.26,.023,.498,.248,.598)
  dorsal.quadraticCurveTo(.172,.154,.37,.024);dorsal.lineTo(.23,-.04);dorsal.closePath()
  keel(dorsal,-.09,.296);keel(dorsal,1.13,.14,.34)
  const caudal=new THREE.Shape()
  caudal.moveTo(-.16,.041);caudal.quadraticCurveTo(.28,.316,.72,.841)
  caudal.lineTo(.73,.657);caudal.lineTo(.67,.592);caudal.lineTo(.717,.59)
  caudal.quadraticCurveTo(.54,.186,.225,-.015)
  caudal.quadraticCurveTo(.31,-.343,.471,-.518)
  caudal.quadraticCurveTo(.216,-.48,-.133,-.028);caudal.closePath()
  keel(caudal,1.513,.08)
  for(const side of [-1,1]){
    const wing=new THREE.Shape()
    wing.moveTo(.144,-.78);wing.bezierCurveTo(.456,-.61,.884,-.25,1.12,.121)
    wing.quadraticCurveTo(.588,-.157,.22,-.251);wing.closePath()
    const surface=blade(wing,.042).rotateX(Math.PI/2)
    for(const [z,y,f] of [[0,-.126,1],[.838,-.146,.45]]){
      const m=new THREE.Mesh(surface.clone(),fin)
      m.position.set(0,y,z);m.scale.set(side*f,f,f);m.rotation.z=-side*.176;bodyPivot.add(m)
    }
    surface.dispose()
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.047,12,8),iris)
    eye.position.set(side*.235,.04,-1.316);eye.scale.x=.58
    const pupil=new THREE.Mesh(new THREE.SphereGeometry(.036,12,8),ink)
    pupil.position.set(side*.252,.04,-1.326);pupil.scale.x=.54
    const nostril=new THREE.Mesh(new THREE.SphereGeometry(.018,8,6),ink)
    nostril.scale.set(1,.46,1.82);nostril.position.set(side*.148,-.05,-1.61)
    bodyPivot.add(eye,pupil,nostril)
  }
  bodyPivot.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true}})
  return {group,bodyPivot,eyeAnchor,materials:[skin,fin,ink,iris],extraTextures:[map]}
}

export function createHeroFish(textures: ProceduralTexturePack, initialPalette: FishPalette, water:THREE.ShaderMaterial): HeroFishController {
  const root = new THREE.Group();
  root.name = 'HeroFish';

  let palette = initialPalette;
  let currentId: FishSpeciesId = 'clownfish';
  let rig: SpeciesRig = buildClownfishRig(textures, palette);
  root.add(rig.group);

  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: '#fde68a',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glowSprite.scale.set(2.2, 1.8, 1);
  root.add(glowSprite);

  let style: Livery | null = null;
  let length = 1,
    finPower=0,
    phase = 0,
    last = 0;
  const charm = new THREE.Mesh(
    new THREE.TorusGeometry(0.054, 0.013, 8, 22),
    new THREE.MeshStandardMaterial({ color: '#ffce72', metalness: 0.74 })
  );
  root.add(charm);
  const spine = Array.from({ length: 11 }, () => 0);
  const tissue: { m: THREE.Mesh; base: Float32Array; alpha: Float32Array; axis: THREE.Vector3 }[] = [];
  function bind() {
    tissue.length = 0;
    for(const material of rig.materials){
      if(!(material instanceof THREE.MeshStandardMaterial))continue;
      material.onBeforeCompile=shader=>{
        const u=water.uniforms;
        shader.uniforms.uAtlas=u.uAtlas;shader.uniforms.uReefTime=u.uTime;
        shader.uniforms.uCausticMul=u.uCausticMul;
        shader.vertexShader='varying vec3 vReefPos;\n'+shader.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\nvReefPos=(modelMatrix*vec4(transformed,1.)).xyz;');
        shader.fragmentShader=`varying vec3 vReefPos;
          uniform sampler2D uAtlas;
          uniform float uReefTime,uCausticMul;
          ${causticGLSL}
        `+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float exposure=smoothstep(-38.,-7.,vReefPos.y)*(1.-smoothstep(-1.,0.,vReefPos.y));
          float sunward=max(0.,dot(normal,mat3(viewMatrix)*vec3(-.3,.858,-.415)));
          float caustic=waterLight(vReefPos,uReefTime);
          outgoingLight*=mix(vec3(1.),vec3(.86,.77,.68)+vec3(.92,1.12,1.24)*caustic*sunward*uCausticMul,exposure);
          #include <opaque_fragment>
        `);
      };
    }
    rig.group.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(rig.group);
    length = lengths[currentId];
    const size = bounds.getSize(new THREE.Vector3()),
      scale = length / (currentId === 'manta' ? size.x : size.z);
    glowSprite.scale.setScalar(Math.min(3, length * 0.86));
    charm.position.set(length * 0.105, length * 0.095, -length * 0.23);
    charm.scale.setScalar(Math.min(length * 1.4, 2));
    charm.rotation.y = Math.PI / 2;
    rig.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o === rig.blowMist) return;
      if(currentId==='manta'||currentId==='turtle')return;
      if(currentId!=='clownfish'&&currentId!=='butterfly')o.geometry=o.geometry.clone();
      const a = o.geometry.attributes.position;
      const weights = new Float32Array(a.count),
        v = new THREE.Vector3();
      for (let i = 0; i < a.count; i++) {
        v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
        weights[i] = THREE.MathUtils.clamp(((v.z - bounds.min.z) / size.z) * 10, 0, 9.9999);
      }
      const vertical = ['dolphin', 'orca', 'whale'].includes(currentId);
      const axis = new THREE.Vector3(vertical ? 0 : 1, vertical ? 1 : 0, 0).applyQuaternion(
        o.getWorldQuaternion(new THREE.Quaternion()).invert()
      );
      tissue.push({ m: o, base: a.array.slice() as Float32Array, alpha: weights, axis });
    });
    rig.group.scale.setScalar(scale);
    paint(style);
  }
  function paint(next: Livery | null) {
    style = next;
    charm.visible = !!style?.charm;
    for (const { m, alpha } of tissue) {
      const mat = m.material as THREE.MeshStandardMaterial;
      if (!mat.isMeshStandardMaterial || !mat.color || mat.color.getHex() < 0x161616 || mat===rig.materials[3] && (currentId==='clownfish'||currentId==='butterfly')) continue;
      if (!mat.userData.original)
        mat.userData.original = {
          map: mat.map,
          color: mat.color.clone(),
          em: mat.emissive.clone(),
          intensity: mat.emissiveIntensity,
        };
      const orig = mat.userData.original;
      mat.map = style ? null : orig.map;
      mat.color.copy(style ? new THREE.Color(0xffffff) : orig.color);
      mat.vertexColors = !!style;
      mat.emissive.copy(style?.glow ? new THREE.Color(style.accent) : orig.em);
      mat.emissiveIntensity = style?.glow ? 0.48 : orig.intensity;
      mat.needsUpdate = true;
      if (!style) continue;
      const rgb = new Float32Array(alpha.length * 3),
        colors = [style.primary, style.secondary, style.accent].map((c) => new THREE.Color(c));
      alpha.forEach((z, i) => {
        const y = m.geometry.attributes.position.getY(i);
        const mark =
          style!.pattern === 'bars'
            ? Math.cos(z * 2.5) > 0.5
            : style!.pattern === 'dots' && Math.cos(z * 4) * Math.sin(y * 18) > 0.52;
        colors[z > 7.4 ? 2 : mark || y < -0.24 ? 1 : 0].toArray(rgb, i * 3);
      });
      m.geometry.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    }
  }
  bind();
  const disposeRig = (target: SpeciesRig) => {
    const geos = new Set<THREE.BufferGeometry>();
    target.group.traverse((o) => {
      if (o instanceof THREE.Mesh) geos.add(o.geometry);
    });
    geos.forEach((g) => g.dispose());
    target.materials.forEach((m) => m.dispose());
    target.extraTextures?.forEach((t) => t.dispose());
    if (target.blowMist) {
      (target.blowMist.material as THREE.Material).dispose();
    }
    root.remove(target.group);
  };

  const buildForId = (id: FishSpeciesId): SpeciesRig => {
    switch (id) {
      case 'clownfish':
        return buildClownfishRig(textures, palette);
      case 'butterfly':
        return buildButterflyRig(textures);
      case 'manta':
        return buildMantaRig();
      case 'turtle':
        return buildTurtleRig();
      case 'dolphin':
        return buildCetaceanRig('#38bdf8', '#e0f2fe', 2.25, 0.85, 0.72, false, false);
      case 'shark':
        return buildSharkRig();
      case 'orca':
        return buildCetaceanRig('#0f172a', '#f8fafc', 2.55, 0.96, 1.15, true, false);
      case 'whale':
        return buildBlueWhaleRig();
    }
  };

  const setSpecies = (id: FishSpeciesId) => {
    if (id === currentId) return;
    currentId = id;
    disposeRig(rig);
    rig = buildForId(id);
    bind();
    root.add(rig.group);
  };

  return {
    root,
    get eyeAnchor() {
      return rig.eyeAnchor;
    },
    get speciesId() {
      return currentId;
    },
    setPalette(next: FishPalette) {
      palette = next;
      if (currentId === 'clownfish') {
        disposeRig(rig);
        rig = buildClownfishRig(textures, palette);
        bind();root.add(rig.group);
      }
    },
    setSpecies,paint,
    update(time, speed, turnRate, mode, blinkAmount = 0) {
      const speedNorm = Math.min(1, speed / 18);
      const bp = rig.bodyPivot;
      const dt=Math.min(.08,Math.max(0,time-last));last=time
      const reefFish=currentId==='clownfish'||currentId==='butterfly'
      const swim=Math.min(1,speed/(reefFish?5.8:14))
      finPower=THREE.MathUtils.damp(finPower,speedNorm,3.6,dt)
      phase+=dt*(currentId==='manta'?1.63+1.17*finPower:currentId==='turtle'?1.88+1.55*finPower:currentId==='whale'?1.24+speedNorm:reefFish?5.9+swim*12.4+Math.sin(time*1.3)*.5:3.7+speedNorm*5)
      if(mode==='swim'){
        for(let i=0;i<=10;i++){
          const u=i*.1
          const wave=reefFish?Math.sin(phase-u*5.4)*(.043+swim*.084)+turnRate*.064:Math.sin(phase-u*4.6)*.102+turnRate*.035
          // A stiff trunk and flexible peduncle give sharks a travelling lateral beat.
          const sharkWave=Math.sin(phase*1.06-5.2*u)*(.052+.099*swim)+turnRate*.029
          spine[i]=(currentId==='shark'?sharkWave*u*u*(.36+.76*u):wave*u*u)*length/rig.group.scale.x
        }
        if(currentId!=='manta'&&currentId!=='turtle')for(const {m,base,alpha,axis} of tissue){
          const a=m.geometry.attributes.position
          for(let i=0;i<a.count;i++){
            const u=alpha[i],j=Math.floor(u),v=THREE.MathUtils.lerp(spine[j],spine[j+1],u-j)
            a.setXYZ(i,base[i*3]+v*axis.x,base[i*3+1]+v*axis.y,base[i*3+2]+v*axis.z)
          }
          a.needsUpdate=true
        }
      }
      const isFlatGlider = currentId === 'manta' || currentId === 'turtle';
      const isVerticalFluke = currentId === 'dolphin' || currentId === 'orca' || currentId === 'whale';

      if (mode === 'flop') {
        const hopPhase = Math.max(0, Math.sin(time * 2.8));
        const hop = Math.pow(hopPhase, 5);
        bp.rotation.z = isFlatGlider ? Math.sin(time * 10) * hop * 0.14 : -Math.PI * 0.18 + Math.sin(time * 14) * hop * 0.14;
        bp.rotation.x = Math.sin(time * 3.1) * 0.04 + hop * 0.1;
        bp.rotation.y = Math.sin(time * 2.2) * 0.08;
        bp.position.y = 0.004 + hop * 0.072;
        if (rig.tailPivot) rig.tailPivot.rotation.y = Math.sin(time * 15 - 0.8) * (0.28 + hop * 0.35);
        glowSprite.material.opacity = 0.04;
      } else if (mode === 'fall') {
        bp.position.y = 0;
        bp.rotation.z = Math.PI * 0.16 + Math.sin(time * 4.2) * 0.14;
        bp.rotation.x = -0.3 + Math.sin(time * 6.5) * 0.08;
        bp.rotation.y = Math.sin(time * 5.0) * 0.12;
        if (rig.tailPivot) rig.tailPivot.rotation.y = Math.sin(time * 22) * 0.42;
        glowSprite.material.opacity = 0.12;
      } else if (mode === 'wake') {
        bp.position.y = Math.sin(time * 1.4) * 0.08;
        bp.rotation.z = THREE.MathUtils.damp(bp.rotation.z,0,5,dt);
        bp.rotation.x = Math.sin(time * 1.8) * 0.06;
        bp.rotation.y = Math.sin(time * 1.1) * 0.09;
        if (rig.tailPivot) rig.tailPivot.rotation.y = Math.sin(time * 4.4) * 0.22;
        glowSprite.material.opacity = 0.18;
      } else if (mode === 'stun') {
        bp.rotation.z = Math.sin(time * 24) * 0.55;
        bp.rotation.x = Math.cos(time * 19) * 0.28;
        glowSprite.material.opacity = 0.32;
      } else {
        const stroke=phase*.85+Math.sin(phase*.5)*.16;
        const amp = 0.14 + speedNorm * 0.26;
        bp.position.y = Math.sin(phase * 0.5) * 0.035;
        const targetBank = THREE.MathUtils.clamp(turnRate * 0.42, -0.52, 0.52);
        bp.rotation.z = THREE.MathUtils.lerp(bp.rotation.z, targetBank, 1-Math.exp(-dt*9));
        bp.rotation.x = THREE.MathUtils.lerp(bp.rotation.x, 0, 1-Math.exp(-dt*8));

        if (isFlatGlider) {
          rig.finStroke?.(phase,finPower)
          const flap=Math.sin(phase)*(.25+finPower*.21)
          bp.rotation.y=THREE.MathUtils.damp(bp.rotation.y,0,6,dt)
          bp.rotation.x=.047*Math.sin(phase-.89)
          bp.position.y=.047*Math.cos(phase-.45)
          if (rig.leftWing) rig.leftWing.rotation.z = flap;
          if (rig.rightWing) rig.rightWing.rotation.z = -flap;
          if (currentId === 'turtle') {
            if (rig.leftWing) rig.leftWing.rotation.x = flap * 1.25;
            if (rig.rightWing) rig.rightWing.rotation.x = flap * 1.25;
          }
          if(rig.tailPivot){
            rig.tailPivot.rotation.x=.074*Math.sin(phase-1.35)
            rig.tailPivot.rotation.y=.064*Math.cos(phase*.67)-turnRate*.13
          }
        } else if (isVerticalFluke) {
          bp.rotation.y = 0;
          if (rig.tailPivot) rig.tailPivot.rotation.x = Math.sin(phase) * amp * 1.35;
          bp.rotation.x = Math.sin(phase - 0.6) * 0.04;
          if (rig.leftWing) rig.leftWing.rotation.z = Math.sin(phase * 0.5) * 0.12;
          if (rig.rightWing) rig.rightWing.rotation.z = -Math.sin(phase * 0.5) * 0.12;
        } else {
          bp.rotation.y = Math.sin(phase) * 0.04;
          if (rig.rearPivot) rig.rearPivot.rotation.y = Math.sin(phase - 0.65) * amp + turnRate * 0.08;
          if (rig.tailPivot) rig.tailPivot.rotation.y = Math.sin(phase - 1.3) * (amp * 1.4) + turnRate * 0.12;
          if(reefFish){
            const sweep=.31+swim*.26+Math.sin(stroke)*(.39-.24*swim);
            if(rig.leftWing)rig.leftWing.rotation.set(.18*Math.cos(stroke),sweep-turnRate*.18,-.14*Math.sin(stroke))
            if(rig.rightWing)rig.rightWing.rotation.set(.18*Math.cos(stroke+.3),-sweep-turnRate*.18,.14*Math.sin(stroke+.3))
          } else{
            if (rig.leftWing) rig.leftWing.rotation.y = -0.15 + Math.sin(stroke) * 0.28;
            if (rig.rightWing) rig.rightWing.rotation.y = 0.15 - Math.sin(stroke) * 0.28;
          }
        }
        glowSprite.material.opacity = style?.glow?.19:.018 + speedNorm * .03;
      }

      if (rig.blowMist) {
        const showBlow = root.position.y > -2.5 && Math.sin(time * 0.65) > 0.72;
        rig.blowMist.visible = showBlow;
        if (showBlow) {
          rig.blowMist.scale.setScalar(0.85 + Math.sin(time * 4.0) * 0.25);
        }
      }

      if (rig.eyelids) {
        const periodicBlink = mode === 'swim' && Math.sin(time * 0.9) > 0.985 ? 0.9 : 0;
        const lidClose = Math.max(blinkAmount, periodicBlink);
        for (const lid of rig.eyelids) {
          lid.rotation.x = -Math.PI * 0.52 + lidClose * Math.PI * 0.48;
        }
      }
    },
    dispose() {
      disposeRig(rig);
      glowSprite.material.dispose();charm.geometry.dispose();charm.material.dispose();
    },
  };
}
