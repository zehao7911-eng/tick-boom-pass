import * as THREE from '../vendor/three.module.min.js';
import { TABLE_Y, FLOOR_Y } from './beachclub.js?v=3';

// Portrait 9:16 VIP Stage Semicircle:
// 0: South (YOU / P1 — sleek 1st-person 3D Hands, ZERO foreground head occlusion!)
// 1: NW (LUNA — Coral DJ Fox), 2: North (KAI — Golden Shiba Champ), 3: NE (MAX — Mint Crown-Eyed Frog)
export const SEAT_SPECS = [
  { name: 'YOU',  x:  0.0,  z:  2.72, rotY:  Math.PI, bodyCol: '#2494ff', accCol: '#ffe04d', species: 'hands' },
  { name: 'LUNA', x: -1.86, z: -1.75, rotY:  0.68,    bodyCol: '#ff5278', accCol: '#ffe468', species: 'fox' },
  { name: 'KAI',  x:  0.0,  z: -2.76, rotY:  0.0,     bodyCol: '#2678f2', accCol: '#ffbe28', species: 'shiba' },
  { name: 'MAX',  x:  1.86, z: -1.75, rotY: -0.68,    bodyCol: '#22c898', accCol: '#ff6488', species: 'frog' },
];

function createHeartGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.04);
  s.bezierCurveTo(0, 0.14, -0.14, 0.16, -0.14, 0.04);
  s.bezierCurveTo(-0.14, -0.06, 0, -0.12, 0, -0.18);
  s.bezierCurveTo(0, -0.12, 0.14, -0.06, 0.14, 0.04);
  s.bezierCurveTo(0.14, 0.16, 0, 0.14, 0, 0.04);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.022, bevelSegments: 3 });
  geo.center();
  return geo;
}

// Sculpted First-Person 3D Party Hands for Seat 0 (YOU) — sleek white gloves + sky-blue/gold wristbands!
function buildPlayerHands(spec, shared) {
  const root = new THREE.Group();
  const fig = new THREE.Group();
  fig.position.y = TABLE_Y;
  root.add(fig);

  const sleeveMat = new THREE.MeshPhysicalMaterial({ color: spec.bodyCol, roughness: 0.24, clearcoat: 0.8 });
  const gloveMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.20, clearcoat: 0.85, envMapIntensity: 0.9 });

  const makeHand = (side) => {
    const hg = new THREE.Group();
    // Rounded glossy cartoon glove palm
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), gloveMat);
    palm.scale.set(1.05, 0.72, 1.18);
    palm.castShadow = true;
    hg.add(palm);

    // 3 Cute sculpted cartoon fingers + inward thumb
    [-0.10, 0, 0.10].forEach((fx, i) => {
      const fin = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.14, 6, 10), gloveMat);
      fin.rotation.x = Math.PI / 2;
      fin.position.set(fx, 0.01, 0.22 + (i === 1 ? 0.04 : 0));
      hg.add(fin);
    });
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.12, 6, 10), gloveMat);
    thumb.rotation.set(Math.PI / 2, 0, side * 0.55);
    thumb.position.set(-side * 0.22, 0.02, 0.08);
    hg.add(thumb);

    // Stylish Sky-Blue & Gold Sport Wristband Cuff with smooth rounded cap!
    const cuff = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.18, 8, 14), sleeveMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.02, -0.22);
    const goldBand = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.028, 8, 18), shared.gold);
    goldBand.position.set(0, -0.02, -0.14);
    hg.add(cuff, goldBand);
    return hg;
  };

  const handL = makeHand(-1);
  const handR = makeHand(1);
  handL.position.set(-0.68, 0.42, 0.55);
  handR.position.set(0.68, 0.42, 0.55);
  fig.add(handL, handR);

  const head = new THREE.Group(); // dummy for shared API
  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#64f6ff', transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  shield.visible = false;
  fig.add(shield);

  const dizzyGroup = new THREE.Group();
  dizzyGroup.visible = false;
  fig.add(dizzyGroup);

  const hitProxy = new THREE.Mesh(new THREE.SphereGeometry(0.1, 4, 4), new THREE.MeshBasicMaterial({ visible: false }));
  fig.add(hitProxy);

  return { root, fig, head, handL, handR, shield, dizzyGroup, hitProxy };
}

// Sculpted Pop-Mart / Nintendo Animal-Crossing 3D Party Mascots (LUNA Fox, KAI Shiba, MAX Crown-Eyed Frog)!
function buildPopMartMascot(spec, shared, tex) {
  const root = new THREE.Group();

  // Designer Pastel Cushioned Resort Barstool with Gold Footring
  const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.24, 16), shared.white);
  stoolLeg.position.y = FLOOR_Y + 0.62;
  const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.032, 8, 20), shared.gold);
  footRing.rotation.x = Math.PI / 2;
  footRing.position.y = FLOOR_Y + 0.46;
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.52, 0.24, 22), new THREE.MeshPhysicalMaterial({ color: spec.bodyCol, roughness: 0.30, clearcoat: 0.5 }));
  cushion.position.y = FLOOR_Y + 1.32;
  root.add(stoolLeg, footRing, cushion);

  const fig = new THREE.Group();
  fig.position.y = FLOOR_Y + 1.44;
  root.add(fig);

  const bodyMat = new THREE.MeshPhysicalMaterial({ color: spec.bodyCol, roughness: 0.20, clearcoat: 0.85, envMapIntensity: 0.95 });
  const accMat = new THREE.MeshPhysicalMaterial({ color: spec.accCol, roughness: 0.18, clearcoat: 0.90, envMapIntensity: 1.05 });

  // Plump Cute Designer Outfit Torso + Crisp Collar + Lapel/Zipper Accent!
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 18), bodyMat);
  torso.scale.set(1.02, 1.10, 0.92);
  torso.position.y = 0.50;
  torso.castShadow = true;
  fig.add(torso);

  const shirt = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14), shared.white);
  shirt.scale.set(0.92, 0.94, 0.58);
  shirt.position.set(0, 0.48, 0.34);
  fig.add(shirt);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.075, 10, 22), accMat);
  collar.rotation.x = Math.PI / 2 + 0.15;
  collar.position.set(0, 0.94, 0.05);
  fig.add(collar);

  // Sculpted Expressive Vinyl Head with Crisp Hand-Painted Face Texture!
  const head = new THREE.Group();
  head.position.y = 1.44;
  fig.add(head);

  const faceMap = spec.species === 'fox' ? tex.faceFox : (spec.species === 'shiba' ? tex.faceShiba : tex.faceFrog);
  const headMat = new THREE.MeshPhysicalMaterial({ map: faceMap, roughness: 0.20, clearcoat: 0.82, clearcoatRoughness: 0.14, envMapIntensity: 0.95 });
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.56, 30, 22), headMat);
  // Rotate -PI/2 so texture u=0.5 faces directly +Z toward the camera!
  skull.rotation.y = -Math.PI / 2;
  skull.scale.set(1.06, 0.94, 1.00);
  skull.castShadow = true;
  head.add(skull);

  if (spec.species === 'fox') {
    // LUNA: Sculpted Pointed Coral Fox Ears (outer coral + cream inner) + White-and-Gold DJ Headphones!
    const earMat = new THREE.MeshPhysicalMaterial({ color: '#ff6a82', roughness: 0.22, clearcoat: 0.78 });
    [-0.36, 0.36].forEach((ex) => {
      const eg = new THREE.Group();
      eg.position.set(ex, 0.46, 0.02);
      eg.rotation.z = -Math.sign(ex) * 0.34;
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.46, 14), earMat);
      outer.position.y = 0.18;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.30, 12), shared.cream);
      inner.position.set(0, 0.15, 0.08);
      eg.add(outer, inner);
      head.add(eg);
    });
    // Fluffy side cheek tufts
    [-0.54, 0.54].forEach((cx) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 10), shared.cream);
      tuft.position.set(cx, -0.10, 0.06);
      tuft.rotation.z = Math.sign(cx) * -1.2;
      head.add(tuft);
    });
    // Sleek White & Gold DJ Headphones!
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.048, 10, 28, Math.PI), shared.white);
    band.position.y = 0.06;
    head.add(band);
    [-0.58, 0.58].forEach((hx) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16), shared.gold);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 0.04, 0.04);
      const pad = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 8, 16), shared.white);
      pad.rotation.y = Math.PI / 2;
      pad.position.set(hx - Math.sign(hx) * 0.05, 0.04, 0.04);
      head.add(cup, pad);
    });
  } else if (spec.species === 'shiba') {
    // KAI: Sculpted Rounded Golden Shiba Ears + Stylish Gold-Rimmed Sunglasses Pushed Up on Forehead!
    const earMat = new THREE.MeshPhysicalMaterial({ color: '#ffb638', roughness: 0.22, clearcoat: 0.78 });
    [-0.36, 0.36].forEach((ex) => {
      const eg = new THREE.Group();
      eg.position.set(ex, 0.44, 0.02);
      eg.rotation.z = -Math.sign(ex) * 0.30;
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.38, 14), earMat);
      outer.position.y = 0.14;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 12), shared.cream);
      inner.position.set(0, 0.12, 0.07);
      eg.add(outer, inner);
      head.add(eg);
    });
    // Cool Tinted Gold-Rimmed Shades resting stylishly on KAI's forehead!
    const shadesG = new THREE.Group();
    shadesG.position.set(0, 0.34, 0.44);
    shadesG.rotation.x = -0.35;
    const lensMat = new THREE.MeshPhysicalMaterial({ color: '#142a48', roughness: 0.08, clearcoat: 1.0, metalness: 0.45 });
    [-0.19, 0.19].forEach((lx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.026, 8, 18), shared.gold);
      rim.position.x = lx;
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), lensMat);
      lens.position.set(lx, 0, 0.01);
      shadesG.add(rim, lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.032, 0.03), shared.gold);
    shadesG.add(bridge);
    head.add(shadesG);
  } else {
    // MAX: Iconic Adorable Pop-Mart Crown-Eyed Tropical Frog with Hawaiian Flower Lei!
    const frogMat = new THREE.MeshPhysicalMaterial({ color: '#36d49c', roughness: 0.20, clearcoat: 0.85 });
    [-0.28, 0.28].forEach((ex) => {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), frogMat);
      dome.position.set(ex, 0.44, 0.12);
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), shared.white);
      sclera.position.set(ex, 0.45, 0.24);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), shared.eyeDark);
      pupil.position.set(ex, 0.45, 0.34);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), shared.white);
      glint.position.set(ex + 0.03, 0.49, 0.41);
      head.add(dome, sclera, pupil, glint);
    });
    // Cute Hawaiian Hibiscus Petals around Max's collar!
    const leiCols = ['#ff5278', '#ffe04d', '#ffffff', '#ff8c38'];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), new THREE.MeshStandardMaterial({ color: leiCols[k % 4], roughness: 0.4 }));
      petal.position.set(Math.cos(a) * 0.38, 0.94, Math.sin(a) * 0.36 + 0.04);
      fig.add(petal);
    }
  }

  // Cute Glossy Paw Mittens
  const pawMat = spec.species === 'frog'
    ? new THREE.MeshPhysicalMaterial({ color: '#36d49c', roughness: 0.22, clearcoat: 0.8 })
    : shared.cream;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), pawMat);
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), pawMat);
  handL.position.set(-0.56, 0.72, 0.36);
  handR.position.set(0.56, 0.72, 0.36);
  fig.add(handL, handR);

  // Shimmering Bait-Shield Dome
  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(0.98, 18, 14),
    new THREE.MeshBasicMaterial({ color: '#64f6ff', transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  shield.position.y = 1.08;
  shield.visible = false;
  fig.add(shield);

  // 3 Spinning Golden Dizzy Stars when BOMBED!
  const dizzyGroup = new THREE.Group();
  dizzyGroup.position.y = 2.22;
  dizzyGroup.visible = false;
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), shared.goldStar);
    st.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
    dizzyGroup.add(st);
  }
  fig.add(dizzyGroup);

  const hitProxy = new THREE.Mesh(new THREE.SphereGeometry(1.22, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
  hitProxy.position.y = 1.15;
  fig.add(hitProxy);

  return { root, fig, head, handL, handR, shield, dizzyGroup, hitProxy };
}

export class PartyCharacters {
  constructor(parent, tex) {
    this.parent = parent;
    this.t = tex;
    this.root = new THREE.Group();
    parent.add(this.root);

    this.shared = {
      white: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.32 }),
      cream: new THREE.MeshPhysicalMaterial({ color: '#fff5e4', roughness: 0.26, clearcoat: 0.65 }),
      gold: new THREE.MeshPhysicalMaterial({ color: '#f8c848', metalness: 0.86, roughness: 0.18, envMapIntensity: 1.4 }),
      eyeDark: new THREE.MeshPhysicalMaterial({ color: '#142038', roughness: 0.10, clearcoat: 1.0 }),
      goldStar: new THREE.MeshBasicMaterial({ color: '#ffe44d' }),
      heartMat: new THREE.MeshPhysicalMaterial({ color: '#ff2e58', roughness: 0.12, metalness: 0.15, clearcoat: 1.0, emissive: '#6e0820', emissiveIntensity: 0.28 }),
      heartGeo: createHeartGeo(),
    };

    this.seats = [];
    this.time = 0;
    this._buildAllSeats();
  }

  _buildAllSeats() {
    SEAT_SPECS.forEach((spec, idx) => {
      const m = spec.species === 'hands'
        ? buildPlayerHands(spec, this.shared)
        : buildPopMartMascot(spec, this.shared, this.t);
      m.root.position.set(spec.x, 0, spec.z);
      m.root.rotation.y = spec.rotY;
      m.hitProxy.userData.seatIdx = idx;
      this.root.add(m.root);

      const ringMat = new THREE.MeshBasicMaterial({ color: spec.bodyCol, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 28), ringMat);
      ring.rotation.x = -Math.PI / 2;
      const dirIn = new THREE.Vector3(-spec.x, 0, -spec.z).normalize();
      const ringPos = new THREE.Vector3(spec.x, TABLE_Y + 0.02, spec.z).addScaledVector(dirIn, idx === 0 ? 1.15 : 1.08);
      ring.position.copy(ringPos);
      this.root.add(ring);

      // 2 Gleaming Ruby-Crystal 3D Hearts on Gold Bezel Coasters!
      const hearts = [];
      const perp = new THREE.Vector3(-dirIn.z, 0, dirIn.x);
      [-0.22, 0.22].forEach((off) => {
        const hg = new THREE.Group();
        const gem = new THREE.Mesh(this.shared.heartGeo, this.shared.heartMat);
        gem.position.y = 0.22;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.04, 14), this.shared.gold);
        base.position.y = 0.02;
        hg.add(gem, base);
        hg.position.copy(ringPos).addScaledVector(perp, off);
        hg.position.y = TABLE_Y + 0.01;
        hg.rotation.y = spec.rotY;
        this.root.add(hg);
        hearts.push({ g: hg, gem });
      });

      this.seats.push({
        idx,
        spec,
        ...m,
        ring,
        ringMat,
        hearts,
        active: true,
        lives: 2,
        holding: false,
        throwT: 0,
        fakeT: 0,
        baitT: 0,
        dizzyT: 0,
      });
    });
  }

  reset(mode = '4p') {
    this.seats.forEach((s, idx) => {
      const enabled = mode === '4p' ? true : (idx === 0 || idx === 2);
      s.active = enabled;
      s.lives = enabled ? 2 : 0;
      s.holding = false;
      s.throwT = 0;
      s.fakeT = 0;
      s.baitT = 0;
      s.dizzyT = 0;
      s.root.visible = enabled;
      s.fig.visible = enabled;
      s.fig.scale.setScalar(1);
      s.fig.position.set(0, s.spec.species === 'hands' ? TABLE_Y : FLOOR_Y + 1.44, 0);
      s.ring.visible = enabled;
      s.dizzyGroup.visible = false;
      s.shield.visible = false;
      s.hearts.forEach((h) => { h.g.visible = enabled; });
    });
  }

  getSeat(idx) {
    return this.seats[idx];
  }

  getAliveSeats() {
    return this.seats.filter((s) => s.active && s.lives > 0);
  }

  getClickableProxies(excludeIdx = -1) {
    return this.seats.filter((s) => s.active && s.lives > 0 && s.idx !== excludeIdx).map((s) => s.hitProxy);
  }

  getBombHoldPos(idx) {
    const s = this.seats[idx];
    const dirIn = new THREE.Vector3(-s.spec.x, 0, -s.spec.z).normalize();
    const reach = idx === 0 ? 1.48 : 1.05;
    return new THREE.Vector3(s.spec.x, TABLE_Y + (idx === 0 ? 0.72 : 0.94), s.spec.z).addScaledVector(dirIn, reach);
  }

  setHolder(idx) {
    this.seats.forEach((s) => { s.holding = s.idx === idx; });
  }

  triggerThrow(idx) {
    const s = this.seats[idx];
    if (s) s.throwT = 1.0;
  }

  triggerFake(idx) {
    const s = this.seats[idx];
    if (s) s.fakeT = 1.0;
  }

  triggerBaitFlinch(idx) {
    const s = this.seats[idx];
    if (s && s.active && s.lives > 0) s.baitT = 1.35;
  }

  damageSeat(idx) {
    const s = this.seats[idx];
    if (!s || !s.active) return false;
    s.lives = Math.max(0, s.lives - 1);
    s.dizzyT = 2.1;
    s.hearts.forEach((h, i) => { h.g.visible = i < s.lives; });
    if (s.lives <= 0) {
      s.active = false;
      s.ring.visible = false;
      return true;
    }
    return false;
  }

  update(dt, bombWorldPos, urgency = 0, canPassFromIdx = -1) {
    this.time += dt;
    const t = this.time;

    for (const s of this.seats) {
      if (!s.root.visible) continue;

      if (!s.active && s.lives <= 0) {
        s.fig.scale.multiplyScalar(Math.max(0.01, 1 - dt * 2.4));
        s.fig.position.y += dt * 1.4;
        if (s.fig.scale.x < 0.05) s.fig.visible = false;
        continue;
      }

      if (s.spec.species === 'hands') {
        // Sleek 1st-person 3D Hands cradling, shivering, faking & flicking the bomb!
        const shiver = s.holding ? Math.sin(t * (24 + urgency * 30)) * (0.02 + urgency * 0.07) : 0;
        const lunge = s.throwT > 0 ? Math.sin(s.throwT * Math.PI) * 0.55 : (s.fakeT > 0 ? Math.sin(s.fakeT * Math.PI) * 0.38 : 0);
        if (s.throwT > 0) s.throwT = Math.max(0, s.throwT - dt * 4.5);
        if (s.fakeT > 0) s.fakeT = Math.max(0, s.fakeT - dt * 3.8);

        const spread = s.holding ? 0.56 + urgency * 0.22 : 0.78;
        const fwd = s.holding ? 1.16 + lunge : 0.62 + lunge;
        const elev = s.holding ? 0.58 + Math.sin(t * 20) * 0.03 : 0.34 + Math.sin(t * 3.2) * 0.04;
        s.handL.position.set(-spread + shiver, elev, fwd);
        s.handR.position.set(spread + shiver, elev, fwd);
        s.handL.rotation.set(s.holding ? 0.24 : 0.28, 0.42, -0.24);
        s.handR.rotation.set(s.holding ? 0.24 : 0.28, -0.42, 0.24);
      } else {
        const bob = Math.sin(t * 3.4 + s.idx * 1.5) * 0.045;
        const shiver = s.holding ? Math.sin(t * (22 + urgency * 32)) * (0.02 + urgency * 0.075) : 0;
        s.fig.position.set(shiver, FLOOR_Y + 1.44 + bob, 0);

        if (s.throwT > 0) {
          s.throwT = Math.max(0, s.throwT - dt * 4.5);
          s.fig.position.z = Math.sin(s.throwT * Math.PI) * 0.34;
          s.fig.rotation.x = Math.sin(s.throwT * Math.PI) * 0.22;
        } else if (s.fakeT > 0) {
          s.fakeT = Math.max(0, s.fakeT - dt * 3.8);
          s.fig.position.z = Math.sin(s.fakeT * Math.PI) * 0.42;
          s.fig.rotation.y = Math.sin(s.fakeT * Math.PI * 2) * 0.35;
        } else {
          s.fig.rotation.set(s.holding ? -urgency * 0.18 : 0, 0, 0);
        }

        if (s.holding) {
          s.handL.position.set(-0.46 - urgency * 0.14, 0.94 + Math.sin(t * 28) * 0.04, 0.62);
          s.handR.position.set(0.46 + urgency * 0.14, 0.94 + Math.cos(t * 28) * 0.04, 0.62);
        } else if (s.baitT > 0) {
          s.baitT = Math.max(0, s.baitT - dt);
          s.handL.position.set(-0.44, 1.24, 0.56);
          s.handR.position.set(0.44, 1.24, 0.56);
        } else {
          s.handL.position.set(-0.56, 0.72 + bob * 1.4, 0.36);
          s.handR.position.set(0.56, 0.72 - bob * 1.4, 0.36);
        }

        s.shield.visible = s.baitT > 0;
        if (s.shield.visible) s.shield.scale.setScalar(0.95 + Math.sin(t * 14) * 0.06);

        if (s.dizzyT > 0) {
          s.dizzyT = Math.max(0, s.dizzyT - dt);
          s.dizzyGroup.visible = true;
          s.dizzyGroup.rotation.y += dt * 7.5;
          s.head.rotation.z = Math.sin(t * 18) * 0.22;
        } else {
          s.dizzyGroup.visible = false;
          s.head.rotation.z = Math.sin(t * 2.2 + s.idx) * 0.05;
          if (bombWorldPos) {
            const localB = s.root.worldToLocal(bombWorldPos.clone());
            s.head.rotation.y = THREE.MathUtils.clamp(Math.atan2(localB.x, localB.z) * 0.35, -0.50, 0.50);
          }
        }
      }

      const isTarget = canPassFromIdx >= 0 && s.idx !== canPassFromIdx;
      s.ringMat.opacity = isTarget ? 0.62 + Math.sin(t * 8 + s.idx) * 0.28 : 0.22;
      s.ring.scale.setScalar(isTarget ? 1.08 + Math.sin(t * 8 + s.idx) * 0.12 : 0.92);

      s.hearts.forEach((h, i) => {
        if (!h.g.visible) return;
        h.gem.position.y = 0.22 + Math.sin(t * 4 + i + s.idx) * 0.03;
        h.gem.rotation.y += dt * 1.6;
      });
    }
  }
}
