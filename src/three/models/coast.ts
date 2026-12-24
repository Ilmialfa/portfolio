import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seabedHeight as bed, waveHeightAt, type WeatherWaveParams } from '../noise';
import { createHeroFish } from './fishSpecies';
import type { ProceduralTexturePack } from '../textures';
const V = T.Vector3;
// Bake fixed components into one vertex-coloured surface per movable part.
export function assembly() {
  const parts: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, c: string, x: number, y: number, z: number) {
    g.translate(x, y, z);
    g.deleteAttribute('uv');
    const a = g.attributes.position,
      col = new T.Color(c),
      rgb = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) col.toArray(rgb, i * 3);
    g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    parts.push(g.index ? g.toNonIndexed() : g);
  }
  return {
    add,
    box: (x: number, y: number, z: number, w: number, h: number, d: number, c: string, tilt = 0) =>
      add(new T.BoxGeometry(w, h, d).rotateZ(tilt), c, x, y, z),
    orb: (x: number, y: number, z: number, w: number, h: number, d: number, c: string) =>
      add(new T.SphereGeometry(1, 12, 9).scale(w, h, d), c, x, y, z),
    bake: () => {
      const m = new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 }));
      m.receiveShadow = m.castShadow = true;
      return m;
    },
  };
}
const wood = '#915339',
  dark = '#41282b',
  linen = '#fff0cf',
  sea = '#1a6170',
  sun = '#ffc356';
export function walker(shirt: string, skin = '#ac6044', style = 0) {
  const root = new T.Group(),
    b = assembly();
  const shorts=style%2?'#3b3555':sea
  const hair=style===1?'#542f29':'#261b21'
  b.add(new T.CylinderGeometry(.232,.19,.51,14).scale(1,1,.68),shirt,0,1.106,0)
  b.orb(0,1.31,0,.268,.13,.156,shirt)
  b.orb(0,.84,0,.215,.13,.146,shorts)
  b.orb(0,1.42,0,.091,.118,.092,skin)
  b.add(new T.TorusGeometry(.115,.016,5,16).rotateX(1.57),linen,0,1.422,0)
  b.orb(0,1.605,-.009,.16,.193,.157,skin)
  b.orb(0,1.705,.03,.177,.128,.167,hair)
  b.orb(0,1.578,-.16,.024,.028,.027,skin)
  b.orb(0,1.527,-.155,.037,.008,.008,'#802d27')
  if(style===0||style===3){
    b.orb(0,1.775,0,.312,.026,.312,'#f0bc73')
    b.orb(0,1.808,0,.19,.102,.19,'#fad899')
    b.add(new T.CylinderGeometry(.186,.192,.035,24),sea,0,1.805,0)
  }else{
    for(let i=-2;i<3;i++)b.orb(i*.054,1.728-.01*i,-.094+i*i*.008,.061,.065,.067,hair)
    if(style===1)b.orb(0,1.65,.185,.119,.126,.128,hair)
  }
  for(const s of [-1,1]){
    b.orb(s*.155,1.59,0,.029,.046,.027,skin)
    b.orb(s*.065,1.611,-.148,.017,.022,.013,dark)
    b.orb(s*.065-.005,1.619,-.159,.005,.006,.005,linen)
    b.box(s*.066,1.65,-.145,.056,.011,.011,hair,.14*s)
  }
  if(style%2===0)for(let i=0;i<4;i++)b.orb(0,1.33-i*.106,-.156+i*.005,.012,.012,.01,linen)
  else for(let i=0;i<3;i++)b.add(new T.CylinderGeometry(.225-.007*i,.224-.007*i,.032,16).scale(1,1,.68),linen,0,1.24-i*.084,0)
  const body = b.bake();
  root.add(body);
  const bones: T.Object3D[] = [];
  for (const arm of [false, true])
    for (const s of [-1, 1]) {
      const a = assembly(),
        k = assembly();
      if(arm){
        a.orb(0,-.16,0,.071,.212,.07,skin)
        a.add(new T.CapsuleGeometry(.092,.118,5,10),shirt,0,-.063,0)
        k.orb(0,-.125,0,.059,.18,.062,skin)
        k.orb(0,-.31,-.013,.055,.085,.064,skin)
        k.orb(.036*s,-.293,-.057,.026,.04,.023,skin)
      }else{
        a.orb(0,-.21,0,.082,.245,.089,skin)
        a.add(new T.CylinderGeometry(.105,.099,.28,12),shorts,0,-.11,0)
        k.orb(0,-.143,0,.073,.213,.072,skin)
        k.orb(0,-.334,-.048,.087,.061,.146,skin)
        k.orb(0,-.369,-.048,.093,.032,.15,dark)
        k.orb(0,-.322,-.094,.094,.043,.045,shirt)
      }
      const upper = a.bake(),
        lower = k.bake();
      upper.position.set((arm ? 0.245 : 0.113) * s, arm ? 1.34 : 0.8, 0);
      lower.position.y = arm ? -.333 : -.39;
      lower.castShadow = upper.castShadow = false;
      upper.add(lower);
      body.add(upper);
      bones.push(upper, lower);
    }
  const reading=style===5||style===6
  if(reading){
    const book=assembly()
    for(const side of [-1,1]){
      book.box(side*.105,0,0,.215,.026,.26,sea,side*.21)
      book.box(side*.104,.018,0,.204,.024,.247,linen,side*.21)
      for(let k=0;k<5;k++)book.box(side*.111,.032,-.069+k*.026,.128,.002,.006,wood,side*.21)
    }
    const pages=book.bake()
    pages.position.set(0,1.116,-.427);pages.rotation.x=.46
    body.add(pages)
  }
  const last=new V()
  let stride=0,started=false,greeting=0,lastMove=0
  return {
    root,
    move(t: number, speed: number, wave = false) {
      const step=last.distanceTo(root.position)
      greeting=T.MathUtils.damp(greeting,wave?1:0,4,Math.min(.1,Math.max(0,t-lastMove)))
      lastMove=t
      if(started&&step<1.2)stride+=step*4.8
      started=true
      last.copy(root.position)
      const amount=Math.min(1,speed)
      body.position.y=.032*Math.abs(Math.sin(stride))*amount
      body.rotation.y=.075*Math.sin(stride)*amount+.035*Math.sin(t*1.7)
      body.rotation.z=.024*Math.cos(stride)*amount+.009*(1-amount)*Math.sin(t*1.21+style)
      body.rotation.x=reading?-.078+.01*Math.sin(t*.93):0
      bones.forEach((b,i)=>{
        if(reading&&i>=4){
          b.rotation.x=i%2?1.28+.018*Math.sin(t*1.7):.54
          b.rotation.z=(i>=6?-1:1)*(i%2?.23:.05)
          return
        }
        const phase=stride+(i%4>=2?Math.PI:0)
        const f=Math.sin(phase)*amount
        b.rotation.x=i%2?(i>3?.22+.21*Math.max(0,f):-.64*Math.max(0,Math.cos(phase))*amount):f*(i>3?-.44:.58)
        b.rotation.z=i===6?.115+greeting*(2.055+.13*Math.sin(t*2)):i===7?.59*greeting*Math.sin(t*4):i===4?-.115:0
      });
    },
  };
}
export function coast(tex: ProceduralTexturePack,water:T.ShaderMaterial) {
  const root = new T.Group(),
    villa = assembly(),
    player = walker('#ff623d');
  root.add(player.root);
  for (let i = 0; i < 46; i++) villa.box(32, 4.29, 16 + i * 0.4, 13, 0.28, 0.389, i % 3 ? wood : '#b77449');
  for (let z = 16; z <= 34; z += 3)
    for (const x of [26, 38]) {
      villa.box(x, 4, z, 0.22, 8, 0.22, dark);
      villa.box(x, 7.8, z, 0.36, 0.26, 3.2, wood);
    }
  villa.box(38, 6, 25, 0.13, 3.5, 18, sea);
  for (let i = 0; i < 66; i++) villa.box(37.84, 6, 16 + i * 0.276, 0.16, 3.6, 0.085, wood);
  for (const z of [16, 25, 34]) villa.box(32, 7.84, z, 14, 0.32, 0.2, dark);
  // Two pitched tile slopes, a ridge beam and a shaded veranda.
  for(const side of [-1,1]){
    // Louvered gable screens shade the reading corners, leaving the center open.
    const edge=25+side*8.96
    for(const x of [26.45,29.2,34.8,37.55]){
      villa.box(x,6.06,edge,.108,3.32,.15,dark)
      villa.box(x,4.57,edge,.22,.24,.23,linen)
      villa.box(x,7.55,edge,.23,.17,.235,sun)
    }
    for(const x of [27.82,36.18]){
      for(let j=0;j<12;j++){
        const slat=new T.BoxGeometry(2.7,.1,.19).rotateX(side*.47)
        villa.add(slat,j%3===0?'#b27a4a':wood,x,5.74+j*.152,edge)
      }
    }
    for(let n=0;n<14;n++){
      const x=26.2+n*.89
      villa.box(x,4.94,edge,.086,.99,.086,wood)
      if(n<13)for(const d of [-1,1])villa.box(x+.445,4.98,edge,.059,1.16,.063,wood,d*.85)
    }
    villa.box(32,5.46,edge,12.28,.136,.174,linen)
    if(side===1)for(let n=0;n<13;n++){
      const x=25.42-n*.45,y=4.42-n*.32
      villa.box(x-.2,y+.013,25,.048,.035,7.16,'#cc9a64')
    }
    const pitch=-side*.397
    villa.box(32+side*3.87,9.48,25,8.54,.18,20.6,sea,pitch)
    for(let j=0;j<17;j++){
      const u=j*.46+.19
      villa.box(32+side*u,11.26-u*.42,25,.53,.124,20.62,j%3===0?'#19515d':'#256976',pitch+.053*side)
    }
    for(let z=15;z<=35;z+=2) villa.box(32+side*3.9,9.282, z,8.62,.19,.147,wood,pitch)
    villa.box(32+side*7.77,7.895,25,.21,.256,20.95,linen)
    const z=25+side*3.69
    villa.box(22.76,3.4,z,7.36,.135,.175,wood,.618)
    for(let i=0;i<=12;i+=3){
      const x=25.45-i*.45,y=4.42-i*.32
      villa.box(x,y+.44,z,.145,1.07,.145,dark)
      villa.orb(x,y+1.012,z,.116,.097,.116,sun)
    }
    for(let j=0;j<9;j++){
      const zp=25+side*(4+j*.645)
      villa.box(26,4.91,zp,.095,1,.095,wood)
      villa.box(26,5.42,zp,.205,.115,.66,linen)
    }
    // A reading alcove with paperbacks, a writing desk and potted palms.
    const shelf=25+side*5.25
    for(let j=0;j<4;j++){
      villa.box(37.39,4.55+j*.58,shelf,.64,.065,3.65,wood)
      if(j===3)break
      for(let n=0;n<17;n++){
        const h=.27+.18*Math.abs(Math.sin(j+n*1.73))
        villa.box(37.36,4.58+j*.58+h/2,shelf-1.48+.174*n,.452,h,.149,[sea,'#b24d39',sun,linen][(n+j)%4])
      }
    }
    for(const end of [-1,1])villa.box(37.39,5.43,shelf+end*1.81,.65,1.85,.096,dark)
    villa.box(33,5.187,shelf,1.23,.13,3.7,'#b4764a')
    for(const dx of [-.45,.45])for(const dz of [-1.61,1.61])villa.box(33+dx,4.8,shelf+dz,.101,.77,.101,dark)
    villa.box(33,5.276,shelf,.59,.05,.825,linen)
    for(const x of [26.9,36]){
      villa.add(new T.CylinderGeometry(.387,.24,.66,12),'#b35837',x,4.763,25+side*8)
      for(let n=0;n<9;n++){
        const a=n*2.4
        villa.add(new T.SphereGeometry(1,7,5).scale(.128,.73,.071).rotateZ(.34+n*.094).rotateY(a),n%2?'#31724e':'#71a350',x-.32*Math.cos(a),5.46,25+side*8+.32*Math.sin(a))
      }
    }
  }
  villa.box(32,11.32,25,.41,.23,21.28,dark)
  for(const z of [17.5,20.5,29.5,32.5]){
    villa.box(25.88,7.18,z,.039,1.15,.039,dark)
    villa.add(new T.CylinderGeometry(.142,.326,.496,16),sun,25.88,6.63,z)
    villa.orb(25.88,6.366,z,.132,.121,.132,linen)
  }
  for (let i = 0; i < 13; i++) villa.box(25.45 - i * 0.45, 4.25 - i * 0.32, 25, 0.47, 0.34, 7.5, i % 2 ? wood : '#b87a4e');
  for (const z of [18, 24, 30]) {
    villa.box(30, 7.48, z, 0.05, 0.8, 0.05, dark);
    villa.orb(30, 7.02, z, 0.39, 0.4, 0.39, sun);
    villa.box(35, 5, z, 1, 0.22, 3, wood);
    villa.box(35, 5.21, z, 1, 0.24, 3, linen);
  }
  for (const z of [19, 31]) {
    villa.box(27, 6.8, z, 1.9, 0.11, 2.7, linen, 0.19);
    for (const s of [-1, 1]) villa.box(27.5, 5.53, z + s * 1.1, 0.09, 2.6, 0.09, dark);
  }
  for (const z of [-0.56, 0.56]) villa.box(-2.3, 1.1, z, 0.09, 4.6, 0.09, wood);
  for (let i = 0; i < 10; i++) villa.box(-2.3, -0.6 + i * 0.37, 0, 0.12, 0.11, 1.1, wood);
  const house = villa.bake();
  root.add(house);
  const guests = [sea, sun, '#f26155', linen, '#ec9157', '#28786b'].map((c, i) => {
    const g = walker(c, i % 2 ? '#713e31' : '#db926b', i+1);
    root.add(g.root);
    return g;
  });
  const boats = [0, 1, 2].map((i) => {
    const a = assembly();
    a.orb(0, 0, 0, 1.55, 1, 4.7, i ? wood : sea);
    a.orb(0, 0.42, 0, 1.58, 0.64, 4.65, linen);
    a.box(0, 4, 0, 0.12, 8, 0.12, wood);
    if (i !== 1)
      for (const s of [-1, 1]) {
        const shape = new T.Shape();
        shape.moveTo(0, 0);
        shape.lineTo(0, 6);
        shape.quadraticCurveTo(2.3, 4, 3.35, 0);
        shape.closePath();
        a.add(
          new T.ExtrudeGeometry(shape, { depth: 0.032, bevelEnabled: false }).rotateY(s * 1.25),
          s < 0 ? linen : '#e86a39',
          0,
          1.6,
          -s * 0.2
        );
      }
    else {
      a.box(0, 1.3, 1, 2, 1.75, 2, sea);
      a.box(0, 2.2, 1, 2.5, 0.16, 2.5, linen);
      for (let k = 0; k < 14; k++) a.box(1.57, 0.31, k * 0.25 - 2, 0.035, 1.55, 0.035, wood);
    }
    for (const s of [-1, 1]) a.orb(s * 1.48, 0.035, 4, 0.22, 0.06, 4, linen);
    const m = a.bake();
    root.add(m);
    return m;
  });
  const flock = assembly();
  for (let i = 0; i < 16; i++)
    for (const s of [-1, 1])
      flock.box(Math.cos(i * 9) * 16 + s * 0.45, i % 5, Math.sin(i * 6) * 15, 1, 0.064, 0.27, linen, s * 0.35);
  const birds = flock.bake();
  root.add(birds);
  const pod = ['whale', 'dolphin', 'dolphin', 'dolphin', 'dolphin'].map((id, i) => {
    const f = createHeroFish(tex, 'cyan',water);
    f.setSpecies(i ? 'dolphin' : 'whale');
    root.add(f.root);
    return f;
  });
  const crab = assembly();
  crab.orb(0, 0.14, 0, 0.22, 0.1, 0.17, '#dc5225');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) crab.box(s * 0.21, 0.085, 0.1 - i * 0.064, 0.26, 0.032, 0.033, wood, -s * 0.45);
    crab.orb(s * 0.2, 0.19, -0.2, 0.09, 0.083, 0.1, '#f7792d');
    crab.orb(s * 0.08, 0.24, -0.12, 0.03, 0.035, 0.03, dark);
  }
  const crabs = crab.bake();
  root.add(crabs);
  const bones = assembly();
  for (let i = 0; i < 30; i++) {
    const z = -i * 0.78,
      r = Math.sin(((i + 1) * Math.PI) / 31);
    bones.orb(0, 0.82, z, 0.32 + r * 0.22, 0.28 + r * 0.16, 0.36, linen);
    if (i > 2 && i < 20)
      for (const s of [-1, 1]) {
        const curve = new T.CatmullRomCurve3([
          new V(0, 0.85, z),
          new V(2.25 * s * r, 0.2, z),
          new V(2.7 * s * r, 1.78, z - 0.4),
          new V(1.4 * s * r, 3.1 * r, z - 0.56),
        ]);
        bones.add(new T.TubeGeometry(curve, 16, 0.105, 7), linen, 0, 0, 0);
      }
  }
  for (const s of [-1, 1]) bones.orb(s * 0.8, 0.48, 1, 0.58, 0.55, 3.2, linen);
  // Small tube-worm colonies share a single draw call with the skeleton.
  for(let colony=0;colony<9;colony++){
    const side=colony%2?1:-1
    for(let n=0;n<10;n++){
      const a=2.4*n,r=.2*Math.sqrt(n)
      const x=side*(2.25+.38*Math.sin(colony))+r*Math.cos(a),z=-colony*2.35+r*Math.sin(a)
      const h=.38+.59*Math.abs(Math.sin(a+colony)),floor=bed(x,z-650)-bed(0,-650)-.08
      bones.add(new T.CylinderGeometry(.055,.085,h,6),'#d9c3aa',x,floor+h/2,z)
      bones.add(new T.CylinderGeometry(.123,.046,.22,8),n%3?'#e5553c':'#ffb370',x,floor+h+.09,z)
    }
  }
  const fall = bones.bake();
  fall.position.set(0, bed(0, -650), -650);
  root.add(fall);
  return {
    root,
    player,
    pod,
    update(t: number, w: WeatherWaveParams, pos: T.Vector3) {
      fall.visible=Math.abs(pos.z+660)<95&&pos.y< -100
      house.visible = pos.length() < 165;
      const cx = 19.5 + 0.8 * Math.sin(t * 1.8);
      crabs.position.set(cx, bed(cx, 21), 21);
      guests.forEach((g, i) => {
        const x = 22.0 + i * 1.3,
          z = 15 + Math.sin(t * 0.27 + i) * 3 + i * 10;
        g.root.visible = pos.length() < 80;
        if(i<3){
          g.root.position.set(x,i===1?Math.max(bed(x,z),4.42-Math.ceil((25.215-x)/.45)*.32):bed(x,z),z)
          const heading=Math.atan2(.19,-Math.cos(t*.27+i))
          g.root.rotation.y=heading
          g.move(t+i,Math.abs(Math.cos(t*.27+i)),i===1&&Math.sin(t*.52)>.3)
        }else if (i === 3) {
          g.root.position.set(5, 2.65, -1.6);
          g.root.rotation.y = 0;
          g.move(t, 0);
        }else if(i>3){
          const side=i===4?1:-1
          g.root.position.set(31.95,4.44,25+side*5.25);
          g.root.rotation.y=Math.PI/2+.08*Math.cos(t*.52+i)
          g.move(t,0)
        }
      });
      boats.forEach((m, i) => {
        const a = t * 0.033 + i * 2.1,
          x = 6 + Math.sin(a) * 102,
          z = 10 + Math.cos(a) * 92;
        m.position.set(x, waveHeightAt(x, z, t, w), z);
        m.rotation.set(0.06 * Math.cos(t), Math.PI / 2 + a, 0.09 * Math.sin(t + i));
      });
      birds.position.set(32 * Math.cos(t * 0.18), 18, 32 * Math.sin(t * 0.18));
      pod.forEach((f, i) => {
        const a = t * 0.083 - i * 0.095,
          phase = t * 1.29 - i * .68;
        f.root.visible = Math.abs(pos.x + 315) < 170;
        if (!f.root.visible) return;
        // The pod follows the tangent of an ellipse and breathes in staggered arcs.
        const x=-315+Math.sin(a)*46,z=-2+Math.cos(a)*36+i*2.6
        const vx=.083*46*Math.cos(a),vz=-.083*36*Math.sin(a)
        const surface=waveHeightAt(x,z,t,w)
        const depth=i?-2.1+3.56*Math.sin(phase):-9.5+1.58*Math.sin(.32*t)
        const vy=i?4.59*Math.cos(phase):.506*Math.cos(.32*t)
        f.root.position.set(x,depth+(i?.54*surface:0),z)
        f.root.rotation.order = 'YXZ';
        f.root.rotation.set(Math.atan2(vy,Math.hypot(vx,vz)),Math.atan2(-vx,-vz),i?.12*Math.sin(phase-.5):.065*Math.sin(t*.37))
        f.update(t+i,Math.hypot(vx,vy,vz),0,'swim');
      });
    },
  };
}
