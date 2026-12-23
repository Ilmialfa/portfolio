import * as THREE from 'three';
import { mulberry32 } from './noise';

// Pack a seamless refracted light field, limestone noise, grains and polyps in one texture.
// Splat rays through a periodic wave field. Folds of the wave normals concentrate energy.
export function reefAtlas() {
  const n=384, tau=Math.PI*2, rng=mulberry32(5371);
  const pixels=new Uint8Array(n*n*4), light=new Float32Array(n*n);
  const field=Float32Array.from({length:128*128},rng);
  const smooth=(x:number)=>x*x*(3-2*x);
  function noise(x:number,z:number,s:number){
    const a=x*s, b=z*s, i=Math.floor(a),j=Math.floor(b);
    const u=smooth(a-i),v=smooth(b-j);
    const at=(h:number,k:number)=>field[(h%s)*128+k%s];
    return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1));
  }
  for(let j=0;j<2*n;j++) for(let i=0;i<2*n;i++){
    const u=i*tau/(2*n),v=j*tau/(2*n);
    const a=9*Math.cos(4*u+3*v+.4*Math.sin(3*v)),b=8*Math.sin(3*u-5*v),
          c=3.2*Math.cos(7*u+6*v+Math.sin(2*u)),d=3.1*Math.sin(8*v-5*u);
    const x=n+i*.5+a+b+c-d+8*Math.sin(3*u+2*Math.sin(v));
    const y=n+j*.5+a*.75-b*1.38+c*.85+d*1.65+7*Math.cos(4*v+Math.sin(u));
    const l=Math.floor(x),k=Math.floor(y),s=x-l,t=y-k;
    const p=(k%n)*n,q=((k+1)%n)*n;
    light[p+l%n]+=(1-s)*(1-t); light[p+(l+1)%n]+=s*(1-t);
    light[q+l%n]+=(1-s)*t; light[q+(l+1)%n]+=s*t;
  }
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){
    const x=i/n,z=j/n,k=j*n+i;
    const f=noise(x,z,4)*.37+noise(x,z,8)*.26+noise(x,z,16)*.18+noise(x,z,32)*.11+noise(x,z,64)*.08;
    const px=x*26+f*1.4,pz=z*30+noise(x,z,8)*1.1;
    const r=Math.hypot((px+.5*(Math.floor(pz)%2))%1-.5,pz%1-.5);
    pixels[k*4]=Math.min(255,Math.max(0,(light[k]-3)*11));
    pixels[k*4+1]=Math.min(255,Math.max(0,(f-.5)*460+128));
    pixels[k*4+2]=rng()*255;
    pixels[k*4+3]=Math.min(255,Math.max(0,255-1160*Math.abs(r-.31)));
  }
  const tex=new THREE.DataTexture(pixels,n,n);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}

export const causticGLSL=/* glsl */ `
  float waterLight(vec3 p,float t) {
    vec2 uv=(p.xz-p.y*vec2(-.34,-.42))*.155;
    vec2 drift=vec2(.014,-.021)*t;
    vec2 wave=vec2(sin(uv.y*5.+t*.69)+sin(uv.x*4.+t*.48),cos(uv.x*6.-t*.84));
    float a=texture2D(uAtlas,uv+.015*wave+drift).r;
    float b=texture2D(uAtlas,mat2(.74,.82,-.82,.74)*uv-.022*wave-drift*.76).r;
    float sparkle=smoothstep(.28,.84,a*b);
    return a*.74+b*.52+min(a,b)*.85+sparkle*.34;
  }
`;

export const reefLightGLSL = /* glsl */ `
  uniform sampler2D uAtlas;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && defined(SHADOWMAP_TYPE_PCF)
    uniform highp sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
    uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
  #endif
  float directLight(vec3 p, vec3 n) {
    float visibility=1.;
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && defined(SHADOWMAP_TYPE_PCF)
      vec3 q=(directionalShadowMatrix[0]*vec4(p+n*.028,1.)).xyz;
      float edge=max(abs(q.x-.5),abs(q.y-.5));
      if (edge < .5 && q.z>0. && q.z<1.) {
        q.z-=.00034;
        vec2 h=vec2(.00042,.00018);
        float l=texture(directionalShadowMap[0],q+vec3(h,0.))+
                texture(directionalShadowMap[0],q-vec3(h,0.))+
                texture(directionalShadowMap[0],q+vec3(-h.y,h.x,0.))+
                texture(directionalShadowMap[0],q+vec3(h.y,-h.x,0.));
        visibility=mix(l*.25,1.,smoothstep(.42,.495,edge));
      }
    #endif
    return visibility;
  }
  ${causticGLSL}
  vec3 inWater(vec3 col, vec3 p, float d, vec3 fog, float farZ) {
    vec3 ray=(p-cameraPosition)/max(.001,length(p-cameraPosition));
    float scatter=1.-exp(-max(0.,d-1.)*2.05/max(1.,farZ));
    float blue=smoothstep(0.,farZ,d);
    vec3 tint=fog*mix(.69,1.32,smoothstep(-.65,.33,ray.y));
    col*=exp(-vec3(.053,.011,.002)*max(d-2.,0.));
    return mix(col,tint,mix(scatter,1.,blue*.96));
  }
`;
