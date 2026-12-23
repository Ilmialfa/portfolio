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
  path = new T.CatmullRomCurve3(
    [
      [-24, -7, -26],
      [-40, -8, -43],
      [-58, -7, -58],
      [-34, -12, -72],
      [7, -15, -65],
      [42, -8, -57],
      [76, -9, -67],
      [98, -17, -85],
      [124, -18, -103],
    ].map((p) => new V(...p))
  );
  distance = this.path.getLength();
  previous = 0;
  start = 0;
  progress = 0;
  lane = 0;
  speed = 0;
  gate = 0;
  boost = 0;
  gates: T.Mesh[] = [];
  barrel = new V(-36, -10, -30);
  shock = new T.Mesh(
    new T.TorusGeometry(1, 0.046, 10, 80),
    new T.MeshBasicMaterial({ color: '#a7fff9', transparent: true, depthWrite: false })
  );
  flow = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
  constructor() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    g.fillStyle = 'rgba(25,154,171,.055)';
    g.fillRect(0, 0, 256, 256);
    for (let i = -4; i <= 12; i++) {
      g.strokeStyle = i % 3 ? '#94fff444' : '#31e7ff88';
      g.beginPath();
      g.moveTo(0, i * 32);
      g.lineTo(256, i * 32 - 128);
      g.stroke();
    }
    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(9, 1);
    this.flow.map = tex;
    const tube = new T.Mesh(new T.TubeGeometry(this.path, 180, 3.5, 28, false), this.flow);
    this.root.add(tube, this.shock);
    this.shock.visible = false;
    for (let i = 1; i <= 12; i++) {
      const hazard = i % 3 === 0,
        u = i / 13,
        dir = this.path.getTangentAt(u);
      const m = new T.Mesh(
        new T.TorusGeometry(hazard ? 1.13 : 1.52, 0.092, 10, 48),
        new T.MeshBasicMaterial({ color: hazard ? '#ff6656' : '#5effdc' })
      );
      m.position.copy(this.path.getPointAt(u)).addScaledVector(new V(-dir.z, 0, dir.x), this.offset(i));
      m.lookAt(m.position.clone().add(dir));
      if (hazard)
        for (let j = 0; j < 5; j++) {
          const loop = new T.Mesh(new T.TorusGeometry(0.84 - j * 0.14, 0.05, 7, 28), m.material);
          loop.position.z = j * 0.25;
          m.add(loop);
        }
      this.root.add(m);
      this.gates.push(m);
    }
    const b = assembly();
    b.add(new T.CylinderGeometry(0.78, 0.78, 2.1, 22), '#aa4427', 0, 0, 0);
    for (const y of [-0.85, 0, 0.85]) b.add(new T.CylinderGeometry(0.82, 0.82, 0.14, 22), '#f9c35b', 0, y, 0);
    const m = b.bake();
    m.position.copy(this.barrel);
    this.root.add(m);
  }
  offset(i: number) {
    return i % 3 === 0 ? 0 : i % 2 ? 1.3 : -1.3;
  }
  begin() {
    this.progress = this.gate = this.lane = this.boost = this.speed = 0;
    this.previous = this.start = performance.now();
  }
  step(dt: number, turn: number, throttle: number, dash: boolean, p: T.Vector3) {
    const now = performance.now();
    dt = Math.min(0.25, (now - this.previous) / 1000);
    this.previous = now;
    this.lane = T.MathUtils.clamp(this.lane + turn * dt * 5.6, -2.55, 2.55);
    this.speed = T.MathUtils.damp(this.speed, (dash ? 14 : 9) + 5 * throttle + this.boost, 5, dt);
    this.boost = T.MathUtils.damp(this.boost, 0, 1.2, dt);
    this.progress = Math.min(1, this.progress + (dt * this.speed) / this.distance);
    const dir = this.path.getTangentAt(this.progress);
    p.copy(this.path.getPointAt(this.progress)).addScaledVector(new V(-dir.z, 0, dir.x), this.lane);
    if (this.gate < 12 && this.progress >= (this.gate + 1) / 13) {
      this.gate++;
      if (Math.abs(this.lane - this.offset(this.gate)) < 1.25) this.boost = this.gate % 3 ? 14 : -8;
    }
    return Math.atan2(-dir.x, -dir.z);
  }
}
