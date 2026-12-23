import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ProceduralTexturePack } from '../textures';

type P=[number,number,number];
const V=T.Vector3;
export type OctopusShowcaseController=ReturnType<typeof createOctopusShowcase>;

// World units are relative to a five-unit plank. The DOM text follows the
// same projection, while the animal can reach around either side of the timber.
export function createOctopusShowcase(tex:ProceduralTexturePack){
  const root=new T.Group(), carrier=new T.Group();
  root.visible=false;root.name='Kurator karang';root.add(carrier);
  const make=(color:string,roughness=.52,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const warm=make('#e65e36',.42), cool=make('#20a59c',.42),belly=make('#ffad87'),fleck=make('#ae4122');
  const ivory=make('#fff1d2'),coffee=make('#723a20',.22),black=make('#170f1c',.18),glint=new T.MeshBasicMaterial({color:'#ffffff'});
  const gold=make('#e0a34b',.36,.5),rope=make('#d99f57'),shade=make('#754024'),mouth=make('#641d21');
  const timber=new T.MeshStandardMaterial({map:tex.driftwoodBoard,roughness:.72,bumpMap:tex.driftwoodBoard,bumpScale:.014});
  timber.map!.anisotropy=4
  // Fine chromatophores and a wet rim, evaluated only on the guide's skin.
  for(const skin of [warm,cool]){
    skin.roughness=.31
    skin.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec2 cell=vec2(vViewPosition.xy)*42.;
        vec2 tile=floor(cell);
        float freckle=fract(sin(dot(tile,vec2(17.13,41.71)))*114.71);
        float dots=(1.-smoothstep(.012,.19,length(fract(cell)-.5)))*smoothstep(.68,.96,freckle);
        float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.8);
        outgoingLight*=1.-.17*dots;
        outgoingLight+=vec3(.185,.11,.055)*rim;
        #include <opaque_fragment>
      `)
    }
  }
  const elements=[warm,cool,belly,fleck,ivory,coffee,black,glint,gold,rope,shade,mouth,timber];
  const add=(parent:T.Object3D,geo:T.BufferGeometry,material:T.Material,x=0,y=0,z=0)=>{
    const m=new T.Mesh(geo,material);m.position.set(x,y,z);parent.add(m);return m;
  };
  const orb=(g:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h=w,d=w)=>{
    const o=add(g,new T.SphereGeometry(1,w>.38?48:20,w>.38?32:14),m,x,y,z);o.scale.set(w,h,d);return o;
  };
  function tube(g:T.Group,points:P[],radius:number,m:T.Material,tip=1){
    const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
    const geo=new T.TubeGeometry(curve,44,radius,12,false);
    const a=geo.attributes.position;
    const p=new V(),center=new V();
    for(let i=0;i<=44;i++){
      const t=i/44,ratio=T.MathUtils.lerp(1,tip,t**1.24);
      curve.getPointAt(t,center);
      for(let j=i*13;j<(i+1)*13;j++){
        p.fromBufferAttribute(a,j).sub(center).multiplyScalar(ratio).add(center);
        a.setXYZ(j,p.x,p.y,p.z);
      }
    }
    geo.computeVertexNormals();
    add(g,geo,m);
    return curve;
  }
  // Consolidate immobile details without baking the independently animated arms.
  function bake(g:T.Group){
    const batches=new Map<T.Material,T.BufferGeometry[]>();
    for(const o of [...g.children]){
      if(!(o instanceof T.Mesh))continue;
      o.updateMatrix();
      const part=o.geometry.index?o.geometry.toNonIndexed():o.geometry;
      part.applyMatrix4(o.matrix);
      const group=batches.get(o.material)??[];
      group.push(part);batches.set(o.material,group);
      if(part!==o.geometry)o.geometry.dispose();
      g.remove(o);
    }
    for(const [mat,parts] of batches){add(g,mergeGeometries(parts),mat);parts.forEach(p=>p.dispose())}
  }
  const wood=new T.Group();carrier.add(wood);
  for(let i=0;i<6;i++){
    const w=5+.078*Math.sin(i*2.37);
    const plank=add(wood,new RoundedBoxGeometry(w,.502,.193,3,.048),timber,.032*Math.sin(i*3.21),1.275-i*.51,0);
    const uv=plank.geometry.attributes.uv;
    for(let k=0;k<uv.count;k++)uv.setY(k,(uv.getY(k)+i)/6);
  }
  for(const s of [-1,1]){
    add(wood,new RoundedBoxGeometry(.25,3.2,.16,2,.05),shade,2.14*s,0,-.13);
    for(let side=0;side<3;side++){
      const points:P[]=[];
      for(let j=0;j<104;j++){
        const t=j/103,a=t*Math.PI*25+side*2.094;
        points.push([s*2.25+Math.sin(a)*.032,1.56-t*3.12,.152+.03*Math.cos(a)]);
      }
      add(wood,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),180,.034,6,false),side===1?shade:rope)
    }
    for(const y of [-1.32,1.32]){
      const knot=add(wood,new T.TorusGeometry(.086,.012,7,22),gold,2.405*s,y,.115)
      knot.rotation.y=s*.045
      orb(wood,gold,2.405*s,y,.11,.055,.055,.032);
      for(let j=0;j<3;j++){
        tube(wood,[[s*2.14,y-.08+j*.065,.12],[s*2.24,y-.05+j*.065,.205],[s*2.337,y-.044+j*.065,.12]],.034,rope)
      }
    }
  }
  bake(wood);
  const makeAnimal=(skin:T.Material)=>{
    const animal=new T.Group(),face=new T.Group(),eyes=new T.Group(),free:T.Group[]=[];
    carrier.add(animal);animal.add(face);face.add(eyes);
    orb(face,skin,0,.48,-.26,.688,.63,.53);
    orb(face,skin,0,.247,-.2,.55,.353,.431);
    for(const s of [-1,1]){
      orb(face,skin,s*.33,.332,.071,.206,.136,.105);
      orb(eyes,ivory,s*.245,.527,.213,.186,.223,.091);
      orb(eyes,coffee,s*.23,.51,.284,.143,.168,.057);
      orb(eyes,black,s*.22,.516,.32,.103,.133,.047);
      orb(eyes,glint,s*.22-.034,.584,.359,.037,.042,.018);
      orb(eyes,glint,s*.22+.045,.478,.366,.014);
      for(let j=0;j<4;j++){
        const x=.405+.053*j,y=.764-.06*j;
        const z=-.26+.53*Math.sqrt(Math.max(0,1-(x/.688)**2-((y-.48)/.63)**2));
        orb(face,belly,s*x,y,z,.027+(j%2)*.014,.022,.016);
      }
      // Upper loops frame the face and pass behind the timber.
      const arm=(pts:P[],r:number,loose=false)=>{
        const g=new T.Group();animal.add(g);
        const x=pts[0][0],y=pts[0][1],z=pts[0][2];
        g.position.set(s*x,y,z);
        const curve=tube(g,pts.map(([a,b,c])=>[s*(a-x),b-y,c-z]),r,skin,.09);
        for(let i=0;i<10;i++){
          const t=.29+i*.063,loc=curve.getPointAt(t),d=r*(1-.91*t**1.24);
          orb(g,belly,loc.x-.27*d*s,loc.y-.32*d,loc.z+d*.86,d*.32,d*.31,d*.165);
        }
        bake(g);if(loose)free.push(g);
      };
      arm([[.21,.13,-.24],[.75,.27,-.43],[1.13,.66,-.38],[1.37,.53,-.24],[1.24,.358,-.28],[1.205,.495,-.24]],.152,true);
      arm([[.26,.12,-.25],[.65,.156,-.19],[.9,.151,.045],[1.078,-.047,.191],[1.22,-.126,.193],[1.36,-.046,.178],[1.292,.022,.181]],.159);
      arm([[.31,.025,-.29],[1.04,-.44,-.32],[1.63,-.116,-.22],[1.82,.054,-.019],[1.956,-.076,.151],[2.06,-.221,.19],[2.15,-.158,.18]],.141);
      arm([[.09,.02,-.34],[.87,-.88,-.4],[1.47,-2.58,-.32],[1.72,-3.134,-.145],[1.5,-3.32,.021],[1.32,-3.115,.125],[1.51,-2.965,.156],[1.545,-3.056,.156]],.16);
    }
    tube(face,[[-.122,.281,.253],[-.052,.234,.265],[.044,.231,.264],[.121,.28,.246]],.017,mouth);
    for(let i=0;i<8;i++){
      const x=.059*(i-3.5),y=.895+.074*Math.sin(i*.85);
      const z=-.26+.525*Math.sqrt(Math.max(0,1-(x/.688)**2-((y-.48)/.63)**2));
      orb(face,belly,x,y,z,.018+(i%3)*.011,.025,.019)
    }
    bake(face);bake(eyes);
    return {animal,face,eyes,free};
  };
  const guide=makeAnimal(warm),friend=makeAnimal(cool);

  const card=document.querySelector<HTMLElement>('.octo-card-shell');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let progress=0,opening=false,turn=0;
  return {
    root,
    show(duo=false){if(opening)turn=1;opening=true;root.visible=true;friend.animal.visible=duo},
    hide(){opening=false},
    isShowing:()=>opening,
    update(time:number,dt:number,camera:T.PerspectiveCamera){
      if(!root.visible)return;
      const lowMotion=reduce.matches;
      progress=lowMotion?Number(opening):T.MathUtils.clamp(progress+Math.min(dt,.062)*(opening?1.72:-1.97),0,1);
      turn=Math.max(0,turn-dt*2.4);
      if(!progress&&!opening){root.visible=false;return}
      const ease=progress*progress*(3-2*progress),t=lowMotion?0:time;
      const unit=Math.min(window.innerWidth*.87,window.innerHeight*1.025,680)/5;
      const h=T.MathUtils.clamp(window.innerHeight*.79/unit-1.1,2.94,5.94);
      const distance=window.innerHeight/(unit*2*Math.tan(T.MathUtils.degToRad(camera.fov/2)));
      root.position.set(0,0,-distance);
      wood.scale.y=h/3.06;
      const tilt=lowMotion?0:(1-ease)*.18+Math.sin(turn*Math.PI)*.053+(friend.animal.visible?.012:0)*Math.sin(t*2)*(1-ease);
      const y=-.437-(1-ease)*(h/2+window.innerHeight/unit*.53+1.7);
      carrier.rotation.z=tilt;
      carrier.position.set((1-ease)*.79,y,0);
      for(const [idx,a] of [guide,friend].entries()){
        if(!a.animal.visible)continue;
        const duo=friend.animal.visible, scale=duo?.655:1;
        a.animal.position.set(duo?(idx===0?-1:1)*1.09:0,h/2,-.014);
        a.animal.scale.setScalar(scale);
        const phase=t*2+idx*2.7;
        a.face.position.y=Math.sin(phase)*.032;
        a.face.rotation.z=.044*Math.sin(phase*.77)-tilt*.65;
        const blink=lowMotion?0:Math.max(0,Math.cos(t*1.32+idx*2-2.18))**290;
        a.eyes.scale.y=1-blink*.915;a.eyes.position.y=.527*(1-a.eyes.scale.y);
        a.free.forEach((arm,i)=>arm.rotation.z=Math.sin(phase+i*2.5)*(.12+.34*(1-ease)));
        for(const child of a.animal.children)if(child!==a.face&&child.position.x!==0&&Math.abs(child.position.x)<.1)
          child.scale.y=h/(3.06*scale);
      }
      if(card){
        const width=unit*4.19+'px',height=unit*(h-.56)+'px';
        if(card.style.width!==width)card.style.width=width;
        if(card.style.height!==height)card.style.height=height;
        card.style.transform='translate('+carrier.position.x*unit+'px,'+(-y*unit)+'px) rotate('+(-tilt)+'rad)';
        card.style.opacity=String(ease);
      }
    },
    dispose(){root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()});elements.forEach(m=>m.dispose())}
  }
}
