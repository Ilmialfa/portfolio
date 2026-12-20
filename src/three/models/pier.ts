import * as THREE from 'three';
import { seabedHeight } from '../noise';
import type { ProceduralTexturePack } from '../textures';

export interface PierController {
  root: THREE.Group;
  deckY: number;
  setSignName: (name: string, role?: string) => void;
  update: (time: number) => void;
  dispose: () => void;
}

function drawHarborSignCanvas(name: string, subtitle: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Warm painted harbor sign plank background
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0c3b5c');
  grad.addColorStop(1, '#07243c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(12, 12, 744, 232, 28);
  ctx.fill();

  // Golden weathered frame border
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#fb923c';
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fde68a';
  ctx.beginPath();
  ctx.roundRect(26, 26, 716, 204, 18);
  ctx.stroke();

  // Decorative anchor rivets
  ctx.fillStyle = '#fde68a';
  for (const [rx, ry] of [
    [52, 52],
    [716, 52],
    [52, 204],
    [716, 204],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const cleanName = (name || 'ARKA SAMUDRA').trim().toUpperCase();
  const displayName = cleanName.length > 26 ? cleanName.slice(0, 25) + '…' : cleanName;
  let nameFontSize = 62;
  ctx.font = `800 ${nameFontSize}px "Space Grotesk", system-ui, sans-serif`;
  while (ctx.measureText(displayName).width > 640 && nameFontSize > 32) {
    nameFontSize -= 2;
    ctx.font = `800 ${nameFontSize}px "Space Grotesk", system-ui, sans-serif`;
  }
  ctx.fillStyle = 'rgba(0, 12, 24, 0.72)';
  ctx.fillText(displayName, 384, 108, 652);
  ctx.fillStyle = '#fff7ed';
  ctx.fillText(displayName, 384, 102, 652);

  const cleanSub = (subtitle || 'PORTOFOLIO LAUTAN 3D').trim().toUpperCase();
  const displaySub = cleanSub.length > 42 ? cleanSub.slice(0, 41) + '…' : cleanSub;
  let subFontSize = 23;
  ctx.font = `700 ${subFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  while (ctx.measureText(displaySub).width > 620 && subFontSize > 15) {
    subFontSize -= 1;
    ctx.font = `700 ${subFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  }
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(displaySub, 384, 170, 636);

  return canvas;
}

export function createHarborPier(textures: ProceduralTexturePack, initialName = 'Arka Samudra', initialRole = 'Portofolio Lautan 3D'): PierController {
  const root = new THREE.Group();
  root.name = 'WoodenHarborPier';
  const extraMats: THREE.Material[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    extraMats.push(m);
    return m;
  };

  const deckY = 2.65;
  const pierMinX = -2.2;
  const pierMaxX = 16.5;
  const pierLength = pierMaxX - pierMinX;
  const pierCenterX = (pierMinX + pierMaxX) / 2;
  const pierWidth = 4.4;

  const plankMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlank,
    roughness: 0.82,
    metalness: 0.04,
  });

  const pilingMat = new THREE.MeshStandardMaterial({
    map: textures.woodPiling,
    roughness: 0.9,
    metalness: 0.02,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#4c321e', roughness: 0.88 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#c4a472', roughness: 0.95 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.7 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#fbbf24',
    emissiveIntensity: 2.1,
    roughness: 0.18,
  });
  const warmHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: '#fbbf24',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const shutterMat = trackMat(new THREE.MeshStandardMaterial({ color: '#0e7490', roughness: 0.72 }));
  const brickMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.9 }));

  // Main weathered wooden bridge deck
  const deckGeo = new THREE.BoxGeometry(pierLength, 0.26, pierWidth);
  const deck = new THREE.Mesh(deckGeo, plankMat);
  deck.position.set(pierCenterX, deckY - 0.13, 0);
  deck.receiveShadow = true;
  deck.castShadow = true;
  root.add(deck);

  // Subtle individual raised planks at the western bridge edge (-X) for crisp close-up silhouette!
  const edgePlankGeo = new THREE.BoxGeometry(0.46, 0.05, pierWidth + 0.08);
  for (let i = 0; i < 10; i++) {
    const px = pierMinX + 0.26 + i * 0.5;
    const ep = new THREE.Mesh(edgePlankGeo, plankMat);
    ep.position.set(px, deckY - 0.015, ((i % 3) - 1) * 0.04);
    ep.receiveShadow = true;
    ep.castShadow = true;
    root.add(ep);
  }

  // Heavy side stringer beams underneath the deck
  const beamGeo = new THREE.BoxGeometry(pierLength + 0.2, 0.34, 0.28);
  for (const bz of [-1.85, 0, 1.85]) {
    const beam = new THREE.Mesh(beamGeo, darkWoodMat);
    beam.position.set(pierCenterX, deckY - 0.42, bz);
    beam.castShadow = true;
    root.add(beam);
  }

  // Tall barnacle-covered wooden pilings going straight down into the seabed!
  const bollardPositionsX = [-1.6, 2.2, 6.2, 10.2, 14.2];
  for (const px of bollardPositionsX) {
    for (const pz of [-2.05, 2.05]) {
      const floorY = seabedHeight(px, pz) - 1.2;
      const topY = px === -1.6 ? deckY + 0.55 : deckY + 1.15;
      const h = topY - floorY;
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, h, 10), pilingMat);
      piling.position.set(px, floorY + h / 2, pz);
      piling.castShadow = true;
      piling.receiveShadow = true;
      root.add(piling);

      // Iron cap band (waterline foam is rendered smoothly by the ocean surface shader)
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.09, 10), ironMat);
      cap.position.set(px, topY - 0.14, pz);
      root.add(cap);

      // Wrapped mooring rope coils around front/side bollards
      if (px === 2.2 || px === 6.2 || px === 14.2) {
        for (let r = 0; r < 3; r++) {
          const coil = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.036, 7, 16), ropeMat);
          coil.rotation.x = Math.PI / 2;
          coil.position.set(px, deckY + 0.24 + r * 0.068, pz);
          root.add(coil);
        }
      }
    }
    // Underwater cross-bracing beam connecting each piling pair
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 4.1), darkWoodMat);
    brace.position.set(px, deckY - 1.85, 0);
    root.add(brace);
  }

  // Drooping hemp ropes connecting side bollards along both rails (western edge stays OPEN for the fish jump!)
  for (const pz of [-2.05, 2.05]) {
    for (let i = 0; i < bollardPositionsX.length - 1; i++) {
      const x1 = bollardPositionsX[i];
      const x2 = bollardPositionsX[i + 1];
      const y1 = x1 === -1.6 ? deckY + 0.42 : deckY + 0.96;
      const y2 = deckY + 0.96;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x1, y1, pz),
        new THREE.Vector3((x1 + x2) / 2, Math.min(y1, y2) - 0.34, pz + (pz > 0 ? 0.04 : -0.04)),
        new THREE.Vector3(x2, y2, pz),
      ]);
      const ropeMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.045, 6, false), ropeMat);
      root.add(ropeMesh);
    }
  }

  // Warm hanging harbor lantern posts on bridge (with chain, glass cage, iron struts & additive halo!)
  const lanternLights: THREE.PointLight[] = [];
  const lanternHalos: THREE.Sprite[] = [];
  for (const [lx, lz] of [
    [2.2, -2.05],
    [10.2, 2.05],
    [14.2, -2.05],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 2.55, 8), darkWoodMat);
    post.position.set(lx, deckY + 2.15, lz);
    post.castShadow = true;
    root.add(post);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.72), darkWoodMat);
    arm.position.set(lx, deckY + 3.32, lz * 0.85);
    root.add(arm);

    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.06), ironMat);
    strut.position.set(lx, deckY + 3.12, lz * 0.94);
    strut.rotation.x = lz < 0 ? 0.72 : -0.72;
    root.add(strut);

    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 5), ironMat);
    chain.position.set(lx, deckY + 3.18, lz * 0.72);
    root.add(chain);

    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.115, 0.30, 6), lanternGlowMat);
    lantern.position.set(lx, deckY + 2.92, lz * 0.72);
    root.add(lantern);

    // Iron cage ring & cap
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 6), ironMat);
    cap.position.set(lx, deckY + 3.12, lz * 0.72);
    root.add(cap);
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.05, 6), ironMat);
    bot.position.set(lx, deckY + 2.75, lz * 0.72);
    root.add(bot);

    const halo = new THREE.Sprite(trackMat(warmHaloMat.clone()));
    halo.position.set(lx, deckY + 2.92, lz * 0.72);
    halo.scale.set(1.28, 1.28, 1);
    root.add(halo);
    lanternHalos.push(halo);

    const pt = new THREE.PointLight('#fbbf24', 13, 18, 1.5);
    pt.position.set(lx, deckY + 2.75, lz * 0.72);
    root.add(pt);
    lanternLights.push(pt);
  }

  // Maritime pier props: slatted wooden crates, hooped barrels, coiled ropes, cleat & iron anchor
  const crateMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.85, color: '#d4a373' });
  const addCrate = (cx: number, cz: number, w: number, h: number, rot: number, stackY = 0) => {
    const g = new THREE.Group();
    g.position.set(cx, deckY + stackY + h / 2, cz);
    g.rotation.y = rot;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), crateMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    // Raised corner framing strips
    const frameGeo = new THREE.BoxGeometry(w + 0.05, 0.07, 0.07);
    for (const fy of [-h / 2 + 0.05, h / 2 - 0.05]) {
      for (const fz of [-w / 2, w / 2]) {
        const bar = new THREE.Mesh(frameGeo, darkWoodMat);
        bar.position.set(0, fy, fz);
        g.add(bar);
      }
    }
    const diag = new THREE.Mesh(new THREE.BoxGeometry(w * 1.18, 0.06, 0.05), darkWoodMat);
    diag.position.set(0, 0, w / 2 + 0.015);
    diag.rotation.z = 0.72;
    g.add(diag);
    root.add(g);
  };
  addCrate(7.35, 1.32, 0.92, 0.76, 0.24);
  addCrate(8.22, 1.48, 0.68, 0.60, -0.35);
  addCrate(7.42, 1.28, 0.56, 0.50, -0.18, 0.76);
  addCrate(12.8, 1.45, 0.78, 0.66, 0.42);

  const addBarrel = (bx: number, bz: number, rot = 0) => {
    const g = new THREE.Group();
    g.position.set(bx, deckY + 0.41, bz);
    g.rotation.y = rot;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.28, 0.82, 14), darkWoodMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    const bulge = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.38, 14), crateMat);
    bulge.castShadow = true;
    g.add(bulge);
    for (const hy of [-0.28, 0.0, 0.28]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(hy === 0 ? 0.345 : 0.31, 0.018, 6, 16), ironMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = hy;
      g.add(hoop);
    }
    root.add(g);
  };
  addBarrel(4.45, -1.32, 0.2);
  addBarrel(5.12, -1.48, 0.9);
  addBarrel(13.55, 1.38, 0.5);

  // Coiled flat mooring ropes resting on planks
  for (const [rx, rz, rscale] of [
    [1.15, 1.38, 1.0],
    [9.45, -1.35, 0.85],
    [14.8, -1.25, 0.95],
  ]) {
    const coilGroup = new THREE.Group();
    coilGroup.position.set(rx, deckY + 0.035, rz);
    coilGroup.scale.setScalar(rscale);
    for (let ring = 0; ring < 3; ring++) {
      const torus = new THREE.Mesh(new THREE.TorusGeometry(0.14 + ring * 0.085, 0.038, 7, 18), ropeMat);
      torus.rotation.x = Math.PI / 2;
      coilGroup.add(torus);
    }
    root.add(coilGroup);
  }

  // Leaning iron harbor anchor beside the front pilings
  const anchorGroup = new THREE.Group();
  anchorGroup.position.set(14.55, deckY + 0.48, -1.42);
  anchorGroup.rotation.set(0.28, 0.6, -0.35);
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.95, 6), ironMat);
  anchorGroup.add(shank);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.06), ironMat);
  stock.position.y = 0.34;
  anchorGroup.add(stock);
  const flukeArc = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 6, 12, Math.PI), ironMat);
  flukeArc.position.y = -0.14;
  flukeArc.rotation.z = Math.PI;
  anchorGroup.add(flukeArc);
  root.add(anchorGroup);

  // Classic red/white rescue lifebuoy hung on a side piling
  const buoyGroup = new THREE.Group();
  buoyGroup.position.set(2.2, deckY + 0.6, 2.34);
  const buoyRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.095, 10, 20),
    trackMat(new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 }))
  );
  buoyGroup.add(buoyRing);
  const stripeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 }));
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.1, 8, 6, 0.36), stripeMat);
    s.rotation.z = i * (Math.PI / 2) - 0.18;
    buoyGroup.add(s);
  }
  root.add(buoyGroup);

  // Dynamic wooden harbor nameplate sign (Bruno Simon-inspired 3D landmark!)
  let signTex = new THREE.CanvasTexture(drawHarborSignCanvas(initialName, initialRole));
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signMat = trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45, metalness: 0.05 }));
  const signGroup = new THREE.Group();
  signGroup.position.set(11.4, deckY, -2.55);
  signGroup.rotation.y = -0.82;
  for (const sx of [-2.05, 2.05]) {
    // Posts terminate cleanly inside the bottom frame of the board (y=1.9) so front & back text stay 100% unobstructed!
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.15, 8), darkWoodMat);
    post.position.set(sx, 0.85, -0.06);
    post.castShadow = true;
    signGroup.add(post);
  }
  const boardBack = new THREE.Mesh(new THREE.BoxGeometry(5.15, 1.72, 0.18), darkWoodMat);
  boardBack.position.set(0, 2.65, -0.06);
  boardBack.castShadow = true;
  signGroup.add(boardBack);
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(4.92, 1.58), signMat);
  boardFace.position.set(0, 2.65, 0.045);
  signGroup.add(boardFace);
  const boardFaceBack = new THREE.Mesh(new THREE.PlaneGeometry(4.92, 1.58), signMat);
  boardFaceBack.position.set(0, 2.65, -0.165);
  boardFaceBack.rotation.y = Math.PI;
  signGroup.add(boardFaceBack);
  root.add(signGroup);

  // Detailed harbor dockhouse / lighthouse cottage with porch, railing, shutters, mullions & chimney
  const shack = new THREE.Group();
  shack.position.set(17.1, deckY, 2.35);
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 2.75, 3.4),
    trackMat(new THREE.MeshStandardMaterial({ color: '#f4ead6', roughness: 0.82 }))
  );
  walls.position.y = 1.375;
  walls.castShadow = true;
  walls.receiveShadow = true;
  shack.add(walls);

  // Wooden porch extension with railing on the harbor-facing (-X) side
  const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 3.65), plankMat);
  porchFloor.position.set(-2.52, 0.08, 0);
  porchFloor.receiveShadow = true;
  shack.add(porchFloor);
  for (const rz of [-1.72, -0.45, 0.45, 1.72]) {
    const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 2.55, 8), darkWoodMat);
    pp.position.set(-3.02, 1.32, rz);
    pp.castShadow = true;
    shack.add(pp);
  }
  // Porch side rails
  for (const [z1, z2] of [[-1.72, -0.5], [0.5, 1.72]]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, Math.abs(z2 - z1)), darkWoodMat);
    rail.position.set(-3.02, 0.92, (z1 + z2) / 2);
    shack.add(rail);
    const lowRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, Math.abs(z2 - z1)), darkWoodMat);
    lowRail.position.set(-3.02, 0.45, (z1 + z2) / 2);
    shack.add(lowRail);
  }
  // Timber porch & cottage corner stilts anchored cleanly down into the sandy slope/seabed (never dangling!)
  for (const [sx, rz] of [[-2.95, -1.72], [-2.95, 1.72], [1.82, -1.52], [1.82, 1.52]]) {
    const wx = 17.1 + sx;
    const wz = 2.35 + rz;
    const floorY = Math.min(-0.6, seabedHeight(wx, wz) - 0.8);
    const stiltH = deckY - floorY;
    const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, stiltH, 8), pilingMat);
    stilt.position.set(sx, -stiltH / 2 + 0.05, rz);
    stilt.castShadow = true;
    shack.add(stilt);
  }
  const porchAwning = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.12, 3.8),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.shingleRoof, roughness: 0.72 }))
  );
  porchAwning.position.set(-2.55, 2.56, 0);
  porchAwning.rotation.z = 0.24;
  porchAwning.castShadow = true;
  shack.add(porchAwning);

  // Timber corner trim
  const cornerTrimGeo = new THREE.BoxGeometry(0.2, 2.82, 0.2);
  for (const cx of [-1.96, 1.96]) {
    for (const cz of [-1.66, 1.66]) {
      const ct = new THREE.Mesh(cornerTrimGeo, darkWoodMat);
      ct.position.set(cx, 1.41, cz);
      shack.add(ct);
    }
  }
  // Paneled door + brass handle + warm porch lamp
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.92, 0.96), darkWoodMat);
  door.position.set(-2.0, 0.96, -0.78);
  shack.add(door);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 0.68), crateMat);
  doorPanel.position.set(-2.02, 1.38, -0.78);
  shack.add(doorPanel);
  const doorknob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), trackMat(new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.8, roughness: 0.25 })));
  doorknob.position.set(-2.1, 0.92, -0.44);
  shack.add(doorknob);
  const porchLamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), lanternGlowMat);
  porchLamp.position.set(-2.2, 2.15, -0.78);
  shack.add(porchLamp);

  // Helper: framed multi-pane window with coastal shutters & sill
  const addWindow = (wx: number, wy: number, wz: number, rotY: number) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.96, 0.12), darkWoodMat);
    wg.add(frame);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.76), lanternGlowMat);
    glass.position.z = 0.068;
    wg.add(glass);
    // Mullion crossbars
    const mH = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.06), darkWoodMat);
    mH.position.z = 0.08;
    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.06), darkWoodMat);
    mV.position.z = 0.08;
    wg.add(mH, mV);
    // Sill & coastal shutters
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.1, 0.2), darkWoodMat);
    sill.position.set(0, -0.5, 0.06);
    wg.add(sill);
    for (const sx of [-0.72, 0.72]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.96, 0.06), shutterMat);
      sh.position.set(sx, 0, 0.06);
      wg.add(sh);
    }
    shack.add(wg);
  };
  addWindow(-2.02, 1.56, 0.74, -Math.PI / 2); // facing bridge
  addWindow(-0.35, 1.56, -1.72, Math.PI); // facing camera/north side
  addWindow(0.85, 1.56, -1.72, Math.PI);

  // Shingled pitched hip roof with overhanging eaves & chimney
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(3.55, 1.72, 4),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.shingleRoof, roughness: 0.68 }))
  );
  roof.position.y = 3.55;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.24, 1, 1.08);
  roof.castShadow = true;
  shack.add(roof);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.45, 0.62), brickMat);
  chimney.position.set(0.9, 3.65, -0.75);
  chimney.castShadow = true;
  shack.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 0.78), ironMat);
  chimneyCap.position.set(0.9, 4.4, -0.75);
  shack.add(chimneyCap);
  root.add(shack);

  // Iconic red-white striped Mercusuar (Lighthouse) with gallery balcony railing & glass mullions
  const islandTopY = seabedHeight(23, 2);
  const lighthouse = new THREE.Group();
  lighthouse.position.set(25.8, Math.max(1.2, islandTopY - 2.5), -1.8);

  // Deep stone foundation plinth seated solidly down into the steep rocky islet on every side
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.32, 4.6, 14), trackMat(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 })));
  lhBase.position.y = -1.2;
  lighthouse.add(lhBase);

  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 1.56, 7.6, 18),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.lighthouse, roughness: 0.52 }))
  );
  lhTower.position.y = 4.2;
  lhTower.castShadow = true;
  lighthouse.add(lhTower);

  // Small base doorway & side porthole window
  const lhDoor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.35, 0.2), darkWoodMat);
  lhDoor.position.set(-1.38, 1.25, 0.35);
  lhDoor.rotation.y = -0.25;
  lighthouse.add(lhDoor);

  const lhDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.22, 0.32, 18), ironMat);
  lhDeck.position.y = 8.0;
  lighthouse.add(lhDeck);

  // Gallery balcony handrail + vertical balusters
  const railRing = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.045, 6, 24), ironMat);
  railRing.rotation.x = Math.PI / 2;
  railRing.position.y = 8.68;
  lighthouse.add(railRing);
  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 5), ironMat);
    post.position.set(Math.cos(ba) * 1.26, 8.42, Math.sin(ba) * 1.26);
    lighthouse.add(post);
  }

  const lhGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 1.12, 16), lanternGlowMat);
  lhGlass.position.y = 8.68;
  lighthouse.add(lhGlass);
  // Glass cage mullions
  for (let m = 0; m < 6; m++) {
    const ma = (m / 6) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.18, 5), ironMat);
    bar.position.set(Math.cos(ma) * 0.79, 8.68, Math.sin(ma) * 0.79);
    lighthouse.add(bar);
  }
  const lhHalo = new THREE.Sprite(trackMat(warmHaloMat.clone()));
  lhHalo.position.y = 8.68;
  lhHalo.scale.set(2.55, 2.55, 1);
  lighthouse.add(lhHalo);
  lanternHalos.push(lhHalo);

  const lhRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.16, 1.2, 16),
    trackMat(new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.42 }))
  );
  lhRoof.position.y = 9.75;
  lighthouse.add(lhRoof);

  // Soft fading warm golden lighthouse beam (no hard cylinder edges!)
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 8.25;
  const lhBeamGeo = new THREE.ConeGeometry(2.8, 28, 18, 1, true);
  lhBeamGeo.rotateZ(Math.PI / 2);
  lhBeamGeo.translate(14, 0, 0);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {},
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        float fade = smoothstep(0.0, 0.82, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        gl_FragColor = vec4(1.0, 0.93, 0.65, fade * 0.14);
      }
    `,
  });
  const beamMesh = new THREE.Mesh(lhBeamGeo, beamMat);
  beamPivot.add(beamMesh);
  lighthouse.add(beamPivot);
  root.add(lighthouse);

  // Stylized curved coastal coconut palm trees on the lighthouse islet (arched downward naturally!)
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#78502e', roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.68, side: THREE.DoubleSide });
  const nutMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.85 }));
  const boulderMat = trackMat(new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9, flatShading: true }));
  const frondGeo = new THREE.PlaneGeometry(0.72, 3.25, 2, 7);
  frondGeo.rotateX(-Math.PI / 2); // local -Y -> +Z, local +Y -> -Z? Let's remap cleanly:
  {
    const fp = frondGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fp.count; i++) {
      // Shift Z so base sits at 0 and tip extends out to +3.25
      const rawZ = fp.getZ(i) + 1.625;
      const t = Math.max(0, Math.min(1, rawZ / 3.25));
      const widthTaper = Math.sin(Math.pow(t, 0.72) * Math.PI) * 1.15;
      const archY = Math.sin(t * Math.PI * 0.78) * 0.62 - t * t * 1.48;
      // Gentle V-fold along midrib for lush 3D volume
      const absX = Math.abs(fp.getX(i));
      fp.setX(i, fp.getX(i) * widthTaper);
      fp.setY(i, archY - absX * 0.28);
      fp.setZ(i, rawZ);
    }
    frondGeo.computeVertexNormals();
  }
  const palmSpots: [number, number, number][] = [
    [21.4, 4.4, 0.96],
    [25.8, -1.6, 1.12],
    [26.2, 4.1, 0.88],
  ];
  for (const [tx, tz, sc] of palmSpots) {
    const ty = Math.max(0.2, seabedHeight(tx, tz) - 0.35);
    const palm = new THREE.Group();
    palm.position.set(tx, ty, tz);
    palm.scale.setScalar(sc);
    const lean = (tx > 23 ? -1 : 1) * 0.14;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 4.5, 8), trunkMat);
    trunk.position.y = 2.25;
    trunk.rotation.z = lean;
    trunk.castShadow = true;
    palm.add(trunk);
    const crownX = -Math.sin(lean) * 2.25;
    const crownY = 4.35;
    const crown = new THREE.Group();
    crown.position.set(crownX, crownY, 0);
    for (let f = 0; f < 8; f++) {
      const frond = new THREE.Mesh(frondGeo, leafMat);
      frond.rotation.y = (f / 8) * Math.PI * 2 + (tx * 0.1);
      frond.rotation.x = (f % 2 === 0 ? -0.18 : 0.08);
      crown.add(frond);
    }
    // Small coconut cluster
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2;
      const nut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), nutMat);
      nut.position.set(Math.cos(a) * 0.19, -0.18, Math.sin(a) * 0.19);
      crown.add(nut);
    }
    palm.add(crown);
    root.add(palm);
  }

  // Coastal shoreline boulders framing the lighthouse island (clear of cottage porch!)
  const islandRocks: [number, number, number][] = [
    [18.8, 5.2, 1.15],
    [20.4, -2.8, 1.35],
    [27.4, 1.1, 1.25],
    [24.6, 5.8, 1.05],
    [22.4, -3.5, 0.9],
  ];
  for (const [rx, rz, rs] of islandRocks) {
    const ry = seabedHeight(rx, rz);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), boulderMat);
    rock.position.set(rx, ry + rs * 0.28, rz);
    rock.scale.set(1.25, 0.72, 1.05);
    rock.rotation.set(0.12, rx, 0.08);
    root.add(rock);
  }

  // Sculpted wooden sailboat (curved tapered bow/transom hull, deck planks, gunwales, cabin hatch, rigging & billowing sails!)
  const boat = new THREE.Group();
  boat.position.set(-0.6, 0.08, -11.4);
  boat.rotation.y = 0.28;
  const hullMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlank,
    color: '#f5a962',
    emissive: '#3b1804',
    emissiveIntensity: 0.16,
    roughness: 0.52,
  });
  const hullTrimMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.42 });
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2.75, 0.0); // pointed bow (-X)
  hullShape.quadraticCurveTo(-1.8, 0.92, 0.0, 1.04);
  hullShape.quadraticCurveTo(1.65, 1.02, 2.35, 0.74); // curved transom stern (+X)
  hullShape.lineTo(2.35, -0.74);
  hullShape.quadraticCurveTo(1.65, -1.02, 0.0, -1.04);
  hullShape.quadraticCurveTo(-1.8, -0.92, -2.75, 0.0);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.88,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.08,
    bevelSegments: 2,
    curveSegments: 14,
  });
  hullGeo.rotateX(Math.PI / 2); // shape XY -> XZ, extrude downward into Y
  {
    // Taper lower keel inward for true curved wooden sailboat chine silhouette!
    const hp = hullGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < hp.count; i++) {
      const y = hp.getY(i);
      const tBottom = THREE.MathUtils.clamp(-y / 1.02, 0, 1);
      const squeezeZ = 1.0 - tBottom * 0.56;
      hp.setZ(i, hp.getZ(i) * squeezeZ);
      // Slight elegant sheer rise at bow (-X) and stern (+X)
      const x = hp.getX(i);
      const sheer = Math.pow(Math.max(0, Math.abs(x) - 0.5) / 2.25, 1.8) * 0.24;
      hp.setY(i, y + 0.78 + sheer * (x < 0 ? 1.15 : 0.75));
    }
    hullGeo.computeVertexNormals();
  }
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  // Inner teak deck & raised cabin roof + painted gunwale waterline stripe
  const deckShape = hullShape.clone();
  const deckBoatGeo = new THREE.ShapeGeometry(deckShape, 12);
  deckBoatGeo.rotateX(-Math.PI / 2);
  const deckBoat = new THREE.Mesh(deckBoatGeo, plankMat);
  deckBoat.scale.set(0.92, 1, 0.90);
  deckBoat.position.y = 0.84;
  boat.add(deckBoat);

  const gunwaleCurvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    const x = -2.72 + u * 5.05;
    const halfW = u < 0.55 ? Math.sin((u / 0.55) * Math.PI * 0.5) * 1.04 : 1.04 - (u - 0.55) * 0.65;
    const sheer = Math.pow(Math.max(0, Math.abs(x) - 0.5) / 2.25, 1.8) * 0.24;
    gunwaleCurvePts.push(new THREE.Vector3(x, 0.88 + sheer * (x < 0 ? 1.15 : 0.75), halfW));
  }
  const rightRail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gunwaleCurvePts), 20, 0.06, 6, false), hullTrimMat);
  const leftRail = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(gunwaleCurvePts.map((p) => new THREE.Vector3(p.x, p.y, -p.z))),
      20,
      0.06,
      6,
      false
    ),
    hullTrimMat
  );
  boat.add(rightRail, leftRail);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.48, 1.06), trackMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 })));
  cabin.position.set(0.55, 1.04, 0);
  cabin.castShadow = true;
  boat.add(cabin);
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.1, 1.16), hullTrimMat);
  cabinRoof.position.set(0.55, 1.32, 0);
  boat.add(cabinRoof);

  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.068, 1.78, 6), darkWoodMat);
  // Rotate +Y (thin tip) to -X (forward past the bow) and tilt UPWARD by 0.22 rad!
  bowsprit.rotation.z = Math.PI / 2 - 0.22;
  bowsprit.position.set(-3.05, 1.16, 0);
  boat.add(bowsprit);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 4.8, 8), darkWoodMat);
  mast.position.set(0.05, 3.1, 0);
  mast.castShadow = true;
  boat.add(mast);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.25, 6), darkWoodMat);
  boom.rotation.z = Math.PI / 2;
  boom.position.set(1.18, 1.52, 0.08);
  boom.rotation.y = 0.16;
  boat.add(boom);

  // Subtle rigging stays (forestay, backstay, shrouds)
  const stayMat = trackMat(new THREE.MeshBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.55 }));
  const addStay = (a: THREE.Vector3, b: THREE.Vector3) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, dir.length(), 4), stayMat);
    cyl.position.copy(a).addScaledVector(dir, 0.5);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    boat.add(cyl);
  };
  addStay(new THREE.Vector3(0.05, 5.25, 0), new THREE.Vector3(-3.82, 1.36, 0));
  addStay(new THREE.Vector3(0.05, 5.25, 0), new THREE.Vector3(2.3, 1.0, 0));
  addStay(new THREE.Vector3(0.05, 4.5, 0), new THREE.Vector3(0.1, 0.92, 0.95));
  addStay(new THREE.Vector3(0.05, 4.5, 0), new THREE.Vector3(0.1, 0.92, -0.95));

  // Curved wind-bellied mainsail + jib
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(2.15, 0);
  sailShape.quadraticCurveTo(1.05, 1.85, 0, 3.65);
  sailShape.closePath();
  const sailMat = new THREE.MeshStandardMaterial({ color: '#fff7e6', roughness: 0.72, side: THREE.DoubleSide });
  const mainSailGeo = new THREE.ShapeGeometry(sailShape, 8);
  {
    const sp = mainSailGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) {
      const u = sp.getX(i) / 2.15;
      const v = sp.getY(i) / 3.65;
      sp.setZ(i, Math.sin(u * Math.PI) * Math.sin((1 - v * 0.65) * Math.PI) * 0.28);
    }
    mainSailGeo.computeVertexNormals();
  }
  const mainSail = new THREE.Mesh(mainSailGeo, sailMat);
  mainSail.position.set(0.12, 1.56, 0.04);
  mainSail.rotation.y = 0.16;
  mainSail.castShadow = true;
  boat.add(mainSail);

  const jibShape = new THREE.Shape();
  jibShape.moveTo(0, 0);
  jibShape.lineTo(-2.15, 0);
  jibShape.quadraticCurveTo(-0.85, 1.65, 0, 3.35);
  jibShape.closePath();
  const jibGeo = new THREE.ShapeGeometry(jibShape, 6);
  {
    const jp = jibGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < jp.count; i++) {
      const u = Math.abs(jp.getX(i)) / 2.15;
      const v = jp.getY(i) / 3.35;
      jp.setZ(i, Math.sin(u * Math.PI) * (1 - v) * 0.22);
    }
    jibGeo.computeVertexNormals();
  }
  const jibSail = new THREE.Mesh(jibGeo, sailMat);
  jibSail.position.set(-0.08, 1.65, -0.02);
  jibSail.rotation.y = -0.18;
  boat.add(jibSail);

  const boatLantern = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), lanternGlowMat);
  boatLantern.position.set(1.92, 1.25, 0);
  boat.add(boatLantern);
  const boatHalo = new THREE.Sprite(trackMat(warmHaloMat.clone()));
  boatHalo.position.set(1.92, 1.25, 0);
  boatHalo.scale.set(0.95, 0.95, 1);
  boat.add(boatHalo);
  lanternHalos.push(boatHalo);
  root.add(boat);

  // Sculpted circling seagulls (tapered body, head, beak, cambered two-segment swept wings with dark slate wingtips!)
  interface Gull {
    group: THREE.Group;
    leftWing: THREE.Group;
    rightWing: THREE.Group;
    radius: number;
    speed: number;
    height: number;
    angle: number;
  }
  const gulls: Gull[] = [];
  const gullMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65, side: THREE.DoubleSide });
  const gullTipMat = trackMat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65, side: THREE.DoubleSide }));
  const beakMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.5 }));
  const bodyGeo = new THREE.CapsuleGeometry(0.085, 0.34, 6, 8);
  bodyGeo.rotateX(Math.PI / 2);
  const innerWingShape = new THREE.Shape();
  innerWingShape.moveTo(0, -0.12);
  innerWingShape.quadraticCurveTo(0.32, -0.16, 0.56, 0.02);
  innerWingShape.quadraticCurveTo(0.3, 0.14, 0, 0.12);
  const innerWingGeo = new THREE.ShapeGeometry(innerWingShape, 6);
  innerWingGeo.rotateX(-Math.PI / 2);
  const tipWingShape = new THREE.Shape();
  tipWingShape.moveTo(0.54, 0.01);
  tipWingShape.lineTo(0.98, 0.16);
  tipWingShape.quadraticCurveTo(0.76, 0.18, 0.54, 0.08);
  const tipWingGeo = new THREE.ShapeGeometry(tipWingShape, 4);
  tipWingGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, gullMat);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 5), beakMat);
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 0.01, -0.28);
    g.add(body, beak);

    const lw = new THREE.Group();
    const lInner = new THREE.Mesh(innerWingGeo, gullMat);
    lInner.scale.x = -1;
    const lTip = new THREE.Mesh(tipWingGeo, gullTipMat);
    lTip.scale.x = -1;
    lTip.rotation.z = -0.18;
    lw.add(lInner, lTip);

    const rw = new THREE.Group();
    const rInner = new THREE.Mesh(innerWingGeo, gullMat);
    const rTip = new THREE.Mesh(tipWingGeo, gullTipMat);
    rTip.rotation.z = 0.18;
    rw.add(rInner, rTip);

    g.add(lw, rw);
    g.scale.setScalar(0.95 + (i % 3) * 0.15);
    root.add(g);
    gulls.push({
      group: g,
      leftWing: lw,
      rightWing: rw,
      radius: 11 + (i % 4) * 5.2,
      speed: 0.22 + (i % 3) * 0.08,
      height: 11.2 + (i % 4) * 2.2,
      angle: (i / 8) * Math.PI * 2,
    });
  }

  return {
    root,
    deckY,
    setSignName(name: string, role?: string) {
      const nextTex = new THREE.CanvasTexture(drawHarborSignCanvas(name, role || 'Portofolio Lautan 3D'));
      nextTex.colorSpace = THREE.SRGBColorSpace;
      signMat.map = nextTex;
      signMat.needsUpdate = true;
      signTex.dispose();
      signTex = nextTex;
    },
    update(time) {
      // Gentle lantern warmth flicker + soft halo pulse
      lanternLights.forEach((pt, idx) => {
        pt.intensity = 12.2 + Math.sin(time * 4.5 + idx * 1.9) * 1.8;
      });
      lanternHalos.forEach((h, idx) => {
        const base = idx === lanternHalos.length - 1 ? 0.95 : idx === lanternHalos.length - 2 ? 2.55 : 1.28;
        const s = base * (0.94 + Math.sin(time * 4.2 + idx * 1.5) * 0.06);
        h.scale.set(s, s, 1);
      });

      // Lighthouse beam rotation
      beamPivot.rotation.y = time * 0.36;

      // Boat buoyant bobbing on waves
      boat.position.y = Math.sin(time * 1.45) * 0.16;
      boat.rotation.z = Math.sin(time * 1.15) * 0.045;
      boat.rotation.x = Math.cos(time * 1.32) * 0.032;

      // Seagulls circling lazily overhead (facing cleanly along flight tangent!)
      for (const gull of gulls) {
        const a = gull.angle + time * gull.speed;
        const x = 6 + Math.cos(a) * gull.radius;
        const z = -2 + Math.sin(a) * gull.radius * 0.85;
        const y = gull.height + Math.sin(time * 1.8 + gull.angle) * 0.65;
        gull.group.position.set(x, y, z);
        const nx = 6 + Math.cos(a + 0.08) * gull.radius;
        const nz = -2 + Math.sin(a + 0.08) * gull.radius * 0.85;
        gull.group.lookAt(nx, y, nz);
        gull.group.rotateY(Math.PI);
        const flap = Math.sin(time * 5.2 + gull.angle * 3) * 0.42;
        gull.leftWing.rotation.z = flap;
        gull.rightWing.rotation.z = -flap;
      }
    },
    dispose() {
      const geos = new Set<THREE.BufferGeometry>();
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) geos.add(obj.geometry);
      });
      geos.forEach((g) => g.dispose());
      extraMats.forEach((m) => m.dispose());
      signTex.dispose();
      plankMat.dispose();
      pilingMat.dispose();
      darkWoodMat.dispose();
      ropeMat.dispose();
      ironMat.dispose();
      lanternGlowMat.dispose();
      crateMat.dispose();
      hullMat.dispose();
      hullTrimMat.dispose();
      sailMat.dispose();
      trunkMat.dispose();
      leafMat.dispose();
      beamMat.dispose();
      gullMat.dispose();
    },
  };
}
