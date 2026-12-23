import * as THREE from 'three';
import { mulberry32, seabedHeight, isInsideCave, isInsideCaveTunnel } from '../noise';
import { reefLightGLSL } from '../reefLight';
import type { ColliderRegistry } from '../colliders';

const tau = Math.PI*2;
const {sin,cos}=Math;
type Kind='limestone'|'table'|'finger'|'sponge'|'ribbon'|'boulder';
type Point=[number, number, number, number, number];
type Quality='high'|'medium'|'low';

// Sweep rings along a growth axis. Radius, lobes, tissue colour and shade vary with age.
function colony(kind:Kind, near:boolean) {
  const rand=mulberry32(834);
  const xyz:number[]=[], indices:number[]=[], pigment:number[]=[], flexibility:number[]=[];
  function stem(rows:Point[],sides:number,wrinkle=0,bend=0){
    const offset=xyz.length/3;
    rows.forEach(([x,y,z,r,tone],i)=>{
      for(let k=0;k<sides;k++){
        const a=k*tau/sides;
        const lobe=1+wrinkle*(.36*sin(5*a+x*3)+.46*cos(3*a-z*4)+.21*sin(9*a+z)+.26*cos(2*a+y*7));
        const h=y+wrinkle*r*(.18*sin(5*a+x*10)+.25*cos(3*a+z*4));
        xyz.push(x+r*cos(a)*lobe,h,z+r*sin(a)*lobe);
        pigment.push(tone*(.95+.09*cos(a+1.9)),tone,tone*.98);
        flexibility.push(bend*Math.max(y,0)**1.7);
        if(i>0){
          const a0=offset+(i-1)*sides+k, b0=offset+(i-1)*sides+(k+1)%sides;
          indices.push(a0,a0+sides,b0,b0,a0+sides,b0+sides);
        }
      }
    });
  }
  if(kind==='limestone'||kind==='boulder'){
    const rock=kind==='limestone', n=rock?1:5;
    for(let i=0;i<n;i++){
      const a=i*2.4,x=i?.43*cos(a):0,z=i?.43*sin(a):0,r=i?.27+rand()*.12:rock?1:.53;
      const rows:Point[]=[];
      const steps=near?8:3;
      for(let j=0;j<=steps;j++){
        const t=j/steps,h=cos((1-t)*Math.PI);
        const y=rock?h:r*(h+.46);
        rows.push([x+.09*y,y,z-.04*y,Math.max(.002,sin(t*Math.PI)*r),.34+.68*t]);
      }
      stem(rows,near?16:7,rock?.23:.105);
    }
  } else if(kind==='table'){
    for(let i=0;i<(near?7:5);i++){
      const a=i*2.4,x=cos(a)*.38,z=sin(a)*.38,y=i*.112+.13,r=.44*(1.02+rand()*.54-i*.06);
      const rows:Point[]=[[x*.31,-.08,z*.31,.096,.19],[x*.65,y-.087,z*.65,r*.31,.47],
        [x,y+.034,z,r,.85],[x,y+.079,z,r*1.013,1.96],
        [x,y+.065,z,r*.90,1.08],[x,y+.012,z,r*.43,.71],[x,y,z,.001,.53]];
      stem(near?rows:[rows[0],rows[2],rows[3],rows[6]],near?19:7,.22);
    }
  } else if(kind==='sponge'){
    for(let i=0;i<(near?8:6);i++){
      const a=i*2.4,r=.084+rand()*.081,x=.17*Math.sqrt(i)*cos(a),z=.17*Math.sqrt(i)*sin(a);
      const h=1.12-i*.066+rand()*.23;
      const rows:Point[]=[[x*.65,-.12,z*.65,r*.78,.28],[x*.89,h*.4,z*.89,r,.66],
        [x*1.17,h*.87,z*1.17,r*.9,.83],[x*1.2,h*.97,z*1.2,r*1.12,1.13],
        [x*1.2,h,z*1.2,r,1.91],[x*1.2,h-.02,z*1.2,r*.7,.67],
        [x*1.18,h*.78,z*1.18,r*.53,.075],[x*1.16,h*.69,z*1.16,.001,.03]];
      stem(near?rows:[rows[0],rows[3],rows[4],rows[7]],near?10:6,.075);
    }
  } else if(kind==='finger'){
    for(let i=0;i<(near?8:6);i++){
      const a=i*2.4,h=1.13-i*.069+rand()*.23;
      const x=cos(a)*(.15+i*.081),z=sin(a)*(.14+i*.081);
        stem([[0,-.11,0,.092,.32],[x*.55,h*.36,z*.55,.069,.6],[x,h*.73,z,.047,.92],
        [x*.95,h*.96,z*1.12,.032,1.54],[x*.95,h,z*1.12,.003,2.1]],near?7:4,.05);
      for(let j=0;j<(near?5:2);j++){
        const f=.34+j*.094,t=a+(j%2?1.1:-1.31)+rand(),l=.14+rand()*.19;
        const ax=x*(.43+j*.119),az=z*(.43+j*.119);
        const ex=ax+l*cos(t),ez=az+l*sin(t),ey=h*f+.21+rand()*.21;
        stem([[ax,h*f-.083,az,.048,.67],[ex,ey-.15,ez,.036,1.02],
          [ex+.023,ey-.035,ez,.024,1.62],[ex+.023,ey,ez,.003,2.42]],near?5:3);
      }
    }
  } else {
    for(let i=0;i<(near?22:10);i++){
      const a=2.4*i, h=.54+rand()*.95,w=.026+rand()*.061;
      const o=xyz.length/3, steps=near?6:3;
      for(let j=0;j<=steps;j++){
        const u=j/steps,r=.064+.18*rand()*.15+u*u*(1.35-h*.56)*.73;
        const x=r*cos(a)+.05*sin(6*u+a),y=h*u-.08,z=r*sin(a);
        const width=w*(.36+.68*sin(u*Math.PI))*(j===steps?.035:1);
        for(const s of [-1,1]){
          xyz.push(x+s*width*sin(a+u*.78),y,z-s*width*cos(a+u*.78));
          pigment.push(.24+u*.96,.28+u*.84,.35+u*.56);
          flexibility.push(u*u*.17);
        }
        const k=o+j*2;
        if(j>0)indices.push(k-2,k,k-1,k-1,k,k+1);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(pigment,3));
  g.setAttribute('flex',new THREE.Float32BufferAttribute(flexibility,1));
  g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}

function gardenMaterial(seabed:THREE.ShaderMaterial){
  const src=seabed.uniforms;
  return new THREE.ShaderMaterial({
    lights:true,vertexColors:true,side:THREE.DoubleSide,shadowSide:THREE.DoubleSide,
    uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),
      uAtlas:src.uAtlas,uTime:src.uTime,uFogColor:src.uFogColor,uFogFar:src.uFogFar,
      uCausticMul:src.uCausticMul,uNight:src.uNight,uLightning:src.uLightning},
    vertexShader:/* glsl */`
      uniform float uTime;
      attribute float flex;
      varying vec3 vPos, vNormalW, vTint;
      varying float vDist;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        p.xz+=flex*vec2(sin(uTime*1.42+p.z*.73+p.y*1.17),cos(uTime*.95+p.x));
        vPos=p.xyz;
        mat3 basis=mat3(instanceMatrix);
        vec3 n=normal/max(vec3(.0001),vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
        vec3 nw=basis*n;
        vNormalW=nw/max(.00001,length(nw));
        vTint=color*instanceColor;
        vTint+=max(color.g-1.08,0.)*vec3(.57,.52,.36);
        vec4 view=viewMatrix*p;
        vDist=-view.z;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:/* glsl */`
      uniform float uTime,uFogFar,uNight,uCausticMul,uLightning;
      uniform vec3 uFogColor;
      varying vec3 vPos, vNormalW, vTint;
      varying float vDist;
      ${reefLightGLSL}
      void main(){
        vec3 n=vNormalW/max(.0001,length(vNormalW))*(gl_FrontFacing?1.:-1.);
        vec2 st=vPos.xz+vPos.y*vec2(.61,.83);
        vec4 pores=texture2D(uAtlas,st*.72);
        vec4 algae=texture2D(uAtlas,st*.25);
        float light=directLight(vPos,n);
        float ndl=max(0.,dot(n,vec3(-.30,.858,-.415)));
        float sky=.5+.5*n.y;
        float detail=.48+algae.g*.66+(pores.b-.5)*.31+pores.a*.52;
        // Cool tips in the deep reef, warm fans in the shallows.
        float shelf=smoothstep(-32.,-11.,vPos.y);
        float tissue=smoothstep(.02,.25,abs(vTint.r-vTint.g));
        vec3 albedo=vTint*detail*mix(vec3(.68,.94,1.18),vec3(1.12,.98,.87),shelf*tissue);
        float lip=pow(1.-abs(clamp(dot(n,normalize(cameraPosition-vPos)),-1.,1.)),3.);
        albedo+=tissue*lip*vec3(.095,.062,.05);
        float day=smoothstep(-39.,-8.,vPos.y)*uCausticMul;
        vec3 amb=vec3(.11,.21,.31)*(.5+sky*.83)*(.44+.56*light);
        vec3 diffuse=vec3(1.04,1.,.89)*(.15+ndl)*(.74+waterLight(vPos,uTime)*1.31)*light*day;
        vec3 c=albedo*(amb+diffuse+uLightning*.55);
        float glow=(1.-smoothstep(-23.,-10.,vPos.y)+uNight)*smoothstep(.65,1.36,vTint.g);
        c+=vec3(.015,.56,.72)*glow;
        c=inWater(c,vPos,vDist,uFogColor,uFogFar);
        gl_FragColor=vec4(clamp(c,0.,6.),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

const hues:Record<Kind,string[]>={
  limestone:['#395862','#485865','#395863','#494f55','#476863'],
  table:['#dd6558','#8c6499','#eb875c','#bb4a56','#cb8655','#5db8b0'],
  finger:['#e66369','#fc9342','#efa374','#b967ae','#ffb05e','#ee7164'],
  sponge:['#b573c7','#bd5363','#eaa843','#7456a2','#66aab7'],
  ribbon:['#5c9c4e','#38a782','#92b947','#237d73','#6ba85f'],
  boulder:['#d79156','#6cbead','#c98a40','#8bb377','#aa796e']
};
type Piece={kind:Kind; transform:THREE.Matrix4; tint:THREE.Color; scale:number};
type Cluster={bounds:THREE.Sphere; pieces:Piece[]};

export function createCoralGarden(seabed:THREE.ShaderMaterial,colliders:ColliderRegistry){
  const root=new THREE.Group(), material=gardenMaterial(seabed);
  root.name='Coral colonies';
  const rand=mulberry32(30198), transform=new THREE.Object3D();
  const clusters:Cluster[]=[];
  const makeCluster=(x:number,y:number,z:number,r:number)=>{
    const c:Cluster={bounds:new THREE.Sphere(new THREE.Vector3(x,y,z),r),pieces:[]};
    clusters.push(c);return c;
  };
  function add(c:Cluster,kind:Kind,x:number,y:number,z:number,sx:number,sy=sx,sz=sx){
    const palette=hues[kind];
    const tint=new THREE.Color(palette[Math.floor(rand()*palette.length)]).multiplyScalar(.8+rand()*.48);
    if(kind==='finger'||kind==='sponge'||kind==='table'){
      const warm=THREE.MathUtils.smoothstep(Math.sin(x*.18+z*.09),-.65,.75)
      tint.lerp(new THREE.Color(warm>.5?'#f78d57':'#9184ea'),.28)
    }
    transform.position.set(x,y,z);
    transform.rotation.set((rand()-.5)*.32,rand()*tau,(rand()-.5)*.32);
    transform.scale.set(sx,sy,sz);transform.updateMatrix();
    c.pieces.push({kind,transform:transform.matrix.clone(),tint,scale:Math.max(sx,sy,sz)});
  }
  const growth:Kind[]=['table','finger','boulder','sponge','finger','ribbon','table'];
  function mound(x:number,z:number,r:number,h:number,showcase=false){
    const y=seabedHeight(x,z);
    if(!showcase && Math.hypot(x+24,z+50)<8+r)return;
    if(y>-h-1.9 || y<-46 || isInsideCave(x,z)||isInsideCaveTunnel(x,z))return;
    const c=makeCluster(x,y,z,r*2+h+1.4);
    add(c,'limestone',x,y-.12,z,r,h,r*.91);
    if(h>1.15)colliders.addSphere('ledge-'+clusters.length,x,y+.12,z,Math.min(h,r)*.95,'rock');
    const count=showcase?18:9;
    for(let i=0;i<count;i++){
      const a=i*2.4+rand()*.58,t=Math.sqrt((i+.4)/count)*1.11;
      const xx=x+r*t*cos(a),zz=z+r*.91*t*sin(a);
      const yy=Math.max(y-.21+Math.sqrt(Math.max(0,1-t*t))*h,seabedHeight(xx,zz)-.07);
      const idx=Math.floor(rand()*growth.length);
      const kind=t>1?'ribbon':growth[idx];
      const w=Math.min(1.67,r*(.21+rand()*.33));
      add(c,kind,xx,yy-w*.15,zz,w,w*(.7+rand()*.74),w);
      if(t>.8){
        const xx=x+r*t*cos(a)*1.33,zz=z+r*t*sin(a)*1.24;
        const yy=seabedHeight(xx,zz);
        add(c,'limestone',xx,yy,zz,w*.68,w*.37,w*.79);
        if(rand()>.34)add(c,rand()>.5?'ribbon':'sponge',xx,yy+w*.18,zz,w*.5,w*(.55+rand()*.8),w*.5);
      }
    }
  }
  // Keep a navigable channel between the two banks, then build asymmetric pinnacles.
  for(const [x,z,w,h] of [
    [-7.8,-11,2.55,1.65],[3.1,-12.5,2.5,1.68],[-8.1,-16.9,3.6,2.35],
    [3.7,-17.9,3.55,2.09],[-10.8,-20.7,4,4.7],[6.4,-22.3,3.45,3.58],
    [-6.86,-21.3,1.94,1.24],[2.42,-22,1.86,1.28],[-8.3,-27.5,3.6,3.22],[4.38,-27.8,3.2,3.6],
    [-9.9,-31.8,4.7,3.03],[5.1,-32.9,3.7,1.99],[-15,-29,5.2,6.8],[10,-29,5.2,5.8],
    [-13,-39.2,5.8,4.8],[8,-39.2,4.8,5.2],[-6.8,-43.5,3.32,2.4],[4.1,-47,4.3,3.5]
  ])mound(x,z,w,h,true);

  for(let i=0;i<1050;i++){
    const a=rand()*tau,r=10+Math.sqrt(rand())*215;
    const x=cos(a)*r,z=sin(a)*r;
    if((Math.abs(x+2)<13&&z>-43&&z<3)||Math.hypot(x+62,z+40)<14||Math.hypot(x-72,z-46)<13||
      Math.hypot(x+6,z-64)<13||Math.hypot(x-58,z+42)<7||Math.hypot(x+66,z-30)<10)continue;
    const w=1.18+rand()*2.64;
    mound(x,z,w,w*(.32+rand()*.49));
  }

  for(const [x,z,r,h] of [[-31,-49,2.4,1.5],[-17,-49,2.8,1.6],[-28,-58,3.4,1.65],[-21,-60,3.2,1.9]])mound(x,z,r,h,true)

  // A natural limestone bridge, with coral growing only on the lit outer edge.
  const floor=seabedHeight(-2,-28);
  const bridge=makeCluster(-2,floor+3,-28,10);
  for(let i=0;i<=18;i++){
    const a=i*Math.PI/18,x=-2+cos(a)*6.25,y=floor+sin(a)*5.33,z=-28+.58*cos(3*a);
    const w=1.15+rand()*.6;
    add(bridge,'limestone',x,y,z,w,.65+rand()*.69,w*1.25);
    if(i>1&&i<17)colliders.addSphere('bridge'+i,x,y,z,.8,'arch');
    for(let k=0;k<4;k++){
      const kind=growth[Math.floor(rand()*growth.length)];
      add(bridge,kind,x+rand()-.5,y+.33+rand()*.51,z+rand()*2.11-.74,.38+rand()*.84);
    }
  }
  for(let i=0;i<85;i++){
    const z=-11-rand()*29,x=-2+(i%2?1:-1)*(1.32+rand()*2.7),y=seabedHeight(x,z);
    const s=.07+.45*rand()**2,c=makeCluster(x,y,z,1.5);
    add(c,'limestone',x,y,z,s,s*.46,s*.65);
    if(i%4===0)add(c,'ribbon',x,y-.065,z,s+.1,.42+rand()*.64,s+.1);
  }

  // Compact only nearby colonies into a fixed set of instanced batches.
  const makeBatch=(kind:Kind,near:boolean)=>{
    const capacity=kind==='limestone'?620:320;
    const mesh=new THREE.InstancedMesh(colony(kind,near),material,capacity);
    mesh.name=kind+(near?' close':' distant');
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0,new THREE.Color());
    mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow=near;
    mesh.count=0;mesh.computeBoundingSphere();root.add(mesh);
    return {mesh,capacity};
  };
  const batches=new Map<Kind,ReturnType<typeof makeBatch>[]>();
  for(const k of Object.keys(hues) as Kind[])batches.set(k,[makeBatch(k,true),makeBatch(k,false)]);
  const clip=new THREE.Matrix4(), view=new THREE.Frustum();
  const eye=new THREE.Vector3(),direction=new THREE.Vector3(),lastEye=new THREE.Vector3(0,1e5,0),lastDirection=new THREE.Vector3();
  const sphere=new THREE.Sphere();
  let lastQuality:Quality|undefined,lastAspect=0;
  function update(camera:THREE.PerspectiveCamera,quality:Quality){
    const pos=camera.position;
    root.visible=pos.y<1.15 && pos.y>-62 && pos.lengthSq()<270*270;
    if(!root.visible){lastQuality=undefined;return}
    camera.getWorldDirection(direction);
    if(quality===lastQuality && lastAspect===camera.aspect && lastEye.distanceToSquared(pos)<.16 && direction.dot(lastDirection)>.999)return;
    lastEye.copy(pos);lastDirection.copy(direction);lastQuality=quality;lastAspect=camera.aspect;
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const max=quality==='low'?24:quality==='medium'?35:45,close=quality==='low'?4.9:quality==='medium'?8:12.5;
    const low=quality==='low';
    for(const pair of batches.values())for(const b of pair)b.mesh.count=0;
    for(const c of clusters){
      const d2=c.bounds.center.distanceToSquared(pos);
      if(d2>(max+c.bounds.radius)**2)continue;
      sphere.copy(c.bounds);sphere.radius+=3;
      if(d2>12*12 && !view.intersectsSphere(sphere))continue;
      for(const piece of c.pieces){
        eye.setFromMatrixPosition(piece.transform);
        const d=eye.distanceToSquared(pos);
        if(d>max*max || (piece.kind!=='limestone' && d>(14+15*piece.scale)**2))continue;
        sphere.center.copy(eye);
        sphere.radius=2.24*piece.scale+1.26;
        if(d>(low?14:42)&&!view.intersectsSphere(sphere))continue;
        if(low&&d>170&&piece.scale<.82&&piece.kind!=='limestone')continue;
        const detailRange=close*Math.min(1.24,.58+.42*piece.scale);
        const batch=batches.get(piece.kind)![d<detailRange*detailRange?0:1],m=batch.mesh;
        if(m.count>=batch.capacity)continue;
        m.setMatrixAt(m.count,piece.transform);m.setColorAt(m.count++,piece.tint);
      }
    }
    for(const pair of batches.values()) for(const {mesh:m} of pair){
      m.visible=m.count>0;
      if(!m.visible)continue;
      m.instanceMatrix.needsUpdate=true;
      m.instanceColor!.needsUpdate=true;
      m.computeBoundingSphere();
      if(m.boundingSphere)m.boundingSphere.radius+=.65;
    }
  }
  return {root,update,dispose(){material.dispose();for(const m of root.children)if(m instanceof THREE.InstancedMesh)m.dispose()}};
}
