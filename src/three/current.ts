import * as T from 'three';
import { assembly } from './models/coast';
const V = T.Vector3;
export const clock = (ms: number) =>
  String(Math.floor(ms / 60000)).padStart(2, '0') +
  ':' +
  String(Math.floor(ms / 1000) % 60).padStart(2, '0') +
  '.' +
  String(Math.floor(ms % 1000)).padStart(3, '0');
export class Current {
  root = new T.Group();
  path=new T.CatmullRomCurve3([[-38,-10,-86],[-56,-8,-104],[-62,-7,-138],[-29,-9,-154],[-15,-12,-184],[26,-16,-191],[58,-9,-165],[33,-10,-137],[43,-12,-113],[70,-7,-88],[53,-8,-61],[18,-14,-77],[1,-22,-111],[-18,-17,-110]].map(a=>new V(...a)),true)
  readonly distance=this.path.getLength()
  readonly laps=3
  readonly perLap=21
  start=0
  countdown=0
  previous=0
  elapsed=0
  progress=0
  lane=0
  speed=0
  gate=0
  lap=1
  bestCombo=0
  hits=0
  clears=0
  combo=0
  drift=0
  pitch=0
  lapTimes:number[]=[]
  private checkpoint=0
  private laneSpeed=0
  private boost=0
  private notice=''
  private until=0
  event:'blast'|'boost'|'lap'|null=null
  gates:T.Group[]=[]
  barrel=new V(-36,-10,-30)
  readonly sparks=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:'#ffcc69',transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}))
  private course=new T.Group()
  shock=new T.Mesh(new T.TorusGeometry(1,.046,10,80),new T.MeshBasicMaterial({color:'#a7fff9',transparent:true,depthWrite:false}))
  flow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
  private forward=new V()
  private normal=new V()
  private point=new V()
  get qualified(){return this.clears>=12&&this.bestCombo>=3}
  get status(){
    if(this.countdown>0)return 'Lap 1/3 · Bersiap '+Math.ceil(this.countdown/1000)+'\nAmbil 12 penguat · Kombo ×3\nHindari pelampung ×'
    const d=Math.max(0,((this.gate+1)/(this.perLap+1)-(this.progress*this.laps-this.lap+1))*this.distance)
    const side=this.offset(this.gate+1)-this.lane
    const steer=side>0?'→':'←'
    const dodge=side>0?'←':'→'
    const hint=this.gate===this.perLap?(this.lap===this.laps?'Finis':'Lap berikutnya'):this.hazard(this.gate+1)?
      (Math.abs(side)>1.55?'Aman · pelampung':'Hindari '+dodge):Math.abs(side)<1.2?'Lurus · penguat':'Penguat '+steer
    return 'Lap '+this.lap+'/3   '+clock(this.elapsed)+'\n'+Math.round(this.speed*3.6)+' km/j   ◆ '+this.clears+'/12  ×'+this.bestCombo+'   '+(this.drift>0?'⇢':'⇠')+' arus\n'+
      (this.elapsed<this.until?this.notice:hint+'  '+Math.round(d)+' m')
  }
  constructor(){
    const shards:number[]=[]
    for(let i=0;i<37;i++){
      const a=i*2.39996,dx=Math.cos(a),dy=Math.sin(a),r=.28+.025*(i%17),z=(i%7-3)*.14
      shards.push(dx*r,dy*r,z,dx*r-dy*.044,dy*r+dx*.044,z,dx*(r+.3),dy*(r+.3),z)
    }
    this.sparks.geometry.setAttribute('position',new T.Float32BufferAttribute(shards,3))
    this.shock.add(this.sparks)
    this.root.add(this.course,this.shock)
    this.shock.visible=false
    this.course.visible=false
    // Thin current filaments travel along the curve. No opaque tube wall.
    const c=document.createElement('canvas');c.width=1024;c.height=512
    const ctx=c.getContext('2d')!
    for(let j=0;j<75;j++){
      const x=(j*211)%1024,y=8+(j*173)%496,w=14+(j*37)%210
      for(const start of [x,x-1024]){
        const g=ctx.createLinearGradient(start,y,start+w,y)
        g.addColorStop(0,'#188bff00');g.addColorStop(.82,j%4?'#8cffff55':'#c6ffffaa');g.addColorStop(1,'#eaffff00')
        ctx.fillStyle=g;ctx.fillRect(start,y,w,j%7===0?3:1.35)
      }
    }
    const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(13,1)
    this.flow.map=tex
    this.course.add(new T.Mesh(new T.TubeGeometry(this.path,384,4.6,24,true),this.flow))
    const jets=new T.MeshBasicMaterial({color:'#93fff0'})
    const amber=new T.MeshBasicMaterial({color:'#ffb236'})
    const shell=assembly(),mine=assembly()
    // Ceramic speed gate with brass buckles and paired arrowheads.
    shell.add(new T.TorusGeometry(1.64,.102,8,48),'#127873',0,0,0)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a)
      shell.box(1.64*x,1.64*y,0,.27,.17,.37,'#e6a744',a)
      shell.box(1.64*x,1.64*y,0,.29,.08,.4,'#fff1c1',a)
    }
    mine.add(new T.SphereGeometry(.82,20,14),'#a9321f',0,0,0)
    for(const y of [-.38,0,.38]){
      mine.add(new T.TorusGeometry(y?.74:.83,.075,6,24).rotateX(Math.PI/2),'#3a2322',0,y,0)
    }
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      mine.add(new T.CylinderGeometry(.11,.15,.44,7).rotateZ(a),'#ff952f',-Math.sin(a)*.89,Math.cos(a)*.89,0)
    }
    const arch=shell.bake(),bomb=mine.bake()
    const rim=new T.Mesh(new T.TorusGeometry(1.5,.043,7,52),jets)
    const cross=new T.Mesh(new T.BoxGeometry(.16,.94,.11),amber)
    const halo=new T.Mesh(new T.TorusGeometry(1.28,.026,6,48),amber)
    for(let i=1;i<=this.perLap;i++){
      const gate=new T.Group()
      gate.add(arch.clone(),rim.clone())
      const danger=new T.Group();danger.add(bomb.clone(),halo.clone())
      for(const sign of [-1,1]){
        const x=cross.clone();x.rotation.z=sign*Math.PI/4;x.position.z=-.86;danger.add(x)
        for(let j=0;j<2;j++){
          const stripe=cross.clone();stripe.material=jets
          stripe.rotation.z=sign*.98;stripe.scale.set(.72,.78,.8)
          stripe.position.set(sign*.29,-1.21+j*.32,-.14);gate.add(stripe)
        }
      }
      const pair=new T.Group();pair.add(gate,danger)
      this.course.add(pair);this.gates.push(pair)
    }
    const finish=new T.Mesh(new T.TorusGeometry(4.36,.18,8,64),amber)
    finish.position.copy(this.path.getPointAt(0))
    finish.lookAt(this.path.getPointAt(.002));this.course.add(finish)
    const b=assembly()
    b.add(new T.CylinderGeometry(.78,.78,2.1,22),'#aa4427',0,0,0)
    for(const y of [-.85,0,.85])b.add(new T.CylinderGeometry(.82,.82,.14,22),'#f9c35b',0,y,0)
    const m=b.bake();m.position.copy(this.barrel);this.root.add(m)
  }
  hazard(i:number){return i%3===0||(this.lap>=2&&i===7)||(this.lap===3&&i===16)}
  offset(i:number){
    if(this.hazard(i))return this.lap===1?0:1.28*Math.sin(i*2.15+this.lap+this.elapsed*.0017)
    return ((i+this.lap)%2===0?1:-1)*(1.48+.24*this.lap)
  }
  begin(){
    this.progress=this.gate=this.lane=this.speed=this.elapsed=this.checkpoint=this.laneSpeed=this.boost=0
    this.bestCombo=this.hits=this.clears=this.combo=this.until=0
    this.lapTimes=[];this.lap=1
    this.countdown=3000
    this.previous=this.start=performance.now()
    this.course.visible=true
  }
  stop(){this.start=0;this.course.visible=false}
  private flash(msg:string,ms:number){
    this.notice=msg;this.until=this.elapsed+ms
  }
  step(_dt:number,turn:number,throttle:number,dash:boolean,p:T.Vector3,paused=false){
    const now=performance.now()
    this.event=null
    const interval=paused?0:Math.max(0,now-this.previous)
    const held=Math.min(this.countdown,interval)
    this.countdown-=held
    const dt=Math.min(.25,(interval-held)/1000)
    this.elapsed+=interval-held
    this.previous=now
    if(!dt&&paused)return Math.atan2(-this.forward.x,-this.forward.z)
    const wave=this.progress*this.laps*Math.PI*2
    this.drift=(.54+.36*this.lap)*Math.sin(wave*4+this.lap*.85)
    this.laneSpeed=T.MathUtils.damp(this.laneSpeed,turn*6.6+this.drift,9,dt)
    this.lane=T.MathUtils.clamp(this.lane+this.laneSpeed*dt,-3.16,3.16)
    const push=1.25*Math.cos(wave*6)+.45*this.lap
    const target=(dash?13:9)+4*throttle+push+this.boost
    this.speed=T.MathUtils.damp(this.speed,Math.max(3,target),4,dt)
    this.boost=T.MathUtils.damp(this.boost,0,1.4,dt)
    this.progress=Math.min(1,this.progress+dt*this.speed/(this.distance*this.laps))
    const u=this.progress*this.laps-this.lap+1
    if(this.gate<this.perLap&&u>=(this.gate+1)/(this.perLap+1)){
      const i=++this.gate
      const delta=this.lane-this.offset(i)
      if(this.hazard(i)){
        if(Math.abs(delta)<1.44){
          this.hits++;this.combo=0;this.event='blast'
          this.boost=-8;this.speed*=.32
          this.laneSpeed=(delta>=0?1:-1)*12
          this.flash('Benturan · arus melemah',1100)
        }
      }else if(Math.abs(delta)<1.42){
        this.clears++;this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo);this.event='boost'
        this.boost=6+Math.min(5,this.combo)
        this.flash('Dorongan ×'+this.combo,435)
      }else this.combo=0
    }
    if(u>=1){
      const split=Math.round(this.elapsed)-this.checkpoint
      this.lapTimes.push(split);this.checkpoint+=split
      if(this.lap<this.laps){
        this.flash('Lap '+this.lap+' · '+clock(split),1500)
        this.lap++;this.gate=0;this.event='lap'
      }
    }
    const distance=this.progress*this.laps%1
    this.path.getTangentAt(distance,this.forward)
    this.normal.set(-this.forward.z,0,this.forward.x).normalize()
    this.path.getPointAt(distance,p).addScaledVector(this.normal,this.lane)
    this.pitch=Math.asin(this.forward.y)
    this.gates.forEach((group,k)=>{
      group.visible=k>=this.gate&&k<this.gate+4
      if(!group.visible)return
      const at=(k+1)/(this.perLap+1)
      this.path.getPointAt(at,this.point);this.path.getTangentAt(at,this.forward)
      this.normal.set(-this.forward.z,0,this.forward.x).normalize()
      group.position.copy(this.point).addScaledVector(this.normal,this.offset(k+1))
      group.lookAt(this.point.copy(group.position).add(this.forward))
      const bomb=this.hazard(k+1)
      group.children[0].visible=!bomb;group.children[1].visible=bomb
      if(bomb)group.children[1].children[1].scale.setScalar(1+.08*Math.sin(this.elapsed*.004))
    })
    this.path.getTangentAt((distance+.006)%1,this.forward)
    return Math.atan2(-this.forward.x,-this.forward.z)
  }
}
