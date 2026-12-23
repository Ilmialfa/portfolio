import * as THREE from 'three'

// A single shared left/right foil. Integrate the local tangent along the span
// so the tip travels on an arc, without stretching the leading edge.
export function mantaFin(span:number, chord:number, sections=24){
  const sides=12
  const mesh=new THREE.BufferGeometry()
  const pos=new THREE.BufferAttribute(new Float32Array((sections+1)*sides*3),3)
  const colors=new THREE.BufferAttribute(new Float32Array(pos.count*3),3)
  const index:number[]=[]
  const dz=new Float32Array(pos.count), thickness=new Float32Array(pos.count)
  const edge=new Float32Array(pos.count)
  for(let i=0;i<=sections;i++){
    const u=i/sections
    const half=chord*Math.pow(1-u,.74)*(1-.32*u)
    for(let j=0;j<sides;j++){
      const a=2*Math.PI*j/sides, v=i*sides+j, next=i*sides+(j+1)%sides
      dz[v]=.30*u*u*chord-half*Math.cos(a)
      edge[v]=.5-.5*Math.cos(a)
      thickness[v]=half*Math.sin(a)*(.155-.08*u)
      const tone=Math.sin(a)<-.001?1:.42+.34*u+.11*Math.cos(a*2)
      colors.setXYZ(v,tone,tone,tone)
      if(i<sections)index.push(v,next,v+sides,next,next+sides,v+sides)
    }
  }
  mesh.setIndex(index)
  mesh.setAttribute('position',pos.setUsage(THREE.DynamicDrawUsage))
  mesh.setAttribute('color',colors)
  mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(),span+chord)
  function stroke(phase:number,power:number){
    let x=0,y=0
    for(let i=0;i<=sections;i++){
      const u=i/sections,mid=Math.max(0,(i-.5)/sections)
      const lag=phase-1.65*mid
      const slope=Math.pow(mid,.83)*(.08+(.73+.38*power)*(Math.sin(lag)+.10*Math.sin(2*lag-.5)))
      const c=Math.cos(slope),s=Math.sin(slope)
      if(i>0){ x+=span/sections*c;y+=span/sections*s }
      const twist=Math.sin(phase-1.65*u-1.14)*.22*u
      for(let v=i*sides;v<(i+1)*sides;v++){
        const h=thickness[v]+twist*edge[v]*chord*(1-u)
        pos.setXYZ(v,x-s*h,y+c*h,dz[v])
      }
    }
    pos.needsUpdate=true
    mesh.computeVertexNormals()
  }
  stroke(0,0)
  return {mesh,stroke}
}
