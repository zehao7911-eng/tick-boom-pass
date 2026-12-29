import * as THREE from '../vendor/three.module.min.js';
import { TABLE_Y } from './beachclub.js?v=3';

export class PartyBomb {
  constructor(parent, tex, beach) {
    this.parent = parent;
    this.t = tex;
    this.beach = beach;
    this.root = new THREE.Group();
    parent.add(this.root);

    this.time = 0;
    this.visible = true;
    this.pos = new THREE.Vector3(0, 1.0, 0);

    this.flight = {
      active: false,
      t: 0,
      dur: 0.38,
      p0: new THREE.Vector3(),
      p1: new THREE.Vector3(),
      ctrl: new THREE.Vector3(),
      trailCol: '#ffe458',
      isCurve: false,
      onArrive: null,
    };

    this._buildPixarBomb();
  }

  _buildPixarBomb() {
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    const brassMat = new THREE.MeshPhysicalMaterial({ color: '#f8c848', metalness: 0.88, roughness: 0.16, envMapIntensity: 1.45 });
    const darkTrim = new THREE.MeshPhysicalMaterial({ color: '#1b2b44', roughness: 0.24, metalness: 0.35, clearcoat: 0.85 });

    // 1. Sculpted Glossy Dual-Tone Enamelled Party Bomb Shell
    this.shellMat = new THREE.MeshPhysicalMaterial({
      map: this.t.bomb,
      color: '#ff3e5e',
      emissive: '#ff1832',
      emissiveIntensity: 0.08,
      roughness: 0.14,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.35,
    });
    this.shell = new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 24), this.shellMat);
    this.shell.castShadow = true;
    this.bodyGroup.add(this.shell);

    // 2. Crossed 3D Brushed-Gold Metallic Straps with Tiny Dome Rivets!
    const strap1 = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.032, 10, 36), brassMat);
    const strap2 = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.032, 10, 36), brassMat);
    strap2.rotation.y = Math.PI / 2;
    this.bodyGroup.add(strap1, strap2);

    const rivetGeo = new THREE.SphereGeometry(0.036, 8, 6);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rv = new THREE.Mesh(rivetGeo, brassMat);
      rv.position.set(Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46);
      this.bodyGroup.add(rv);
    }

    // 3. Large Illuminated Front Heat-Gauge Medallion Dial (`!` & segmented heat arc!)
    const dialBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.08, 24), brassMat);
    dialBezel.rotation.x = Math.PI / 2;
    dialBezel.position.set(0, 0.03, 0.41);
    this.dialMat = new THREE.MeshBasicMaterial({ map: this.t.bombDial });
    const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.21, 24), this.dialMat);
    dialFace.position.set(0, 0.03, 0.455);
    this.bodyGroup.add(dialBezel, dialFace);

    // 4. Twin Sculpted Brass Pressure-Steam Whistle Pipes on Upper Left & Right Shoulders!
    this.whistles = [];
    [-1, 1].forEach((side) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.36, 0.28, 0.02);
      wg.rotation.z = -side * 0.65;
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.18, 12), brassMat);
      pipe.position.y = 0.09;
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.055, 0.08, 14), darkTrim);
      bell.position.y = 0.20;
      wg.add(pipe, bell);
      this.bodyGroup.add(wg);
      this.whistles.push(wg);
    });

    // 5. Sculpted Brass Top Fuse Collar + Braided Spiral 3D Fuse Rope + Blazing Spark Tip!
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.20, 0.15, 18), brassMat);
    collar.position.y = 0.44;
    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 20), darkTrim);
    capRing.rotation.x = Math.PI / 2;
    capRing.position.y = 0.51;
    this.bodyGroup.add(collar, capRing);

    this.fusePivot = new THREE.Group();
    this.fusePivot.position.y = 0.51;
    this.bodyGroup.add(this.fusePivot);

    this.fuseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.12, 0.22, 0.08),
      new THREE.Vector3(0.32, 0.36, -0.04),
      new THREE.Vector3(0.46, 0.26, 0.06),
    ]);
    this.fuseMesh = new THREE.Mesh(
      new THREE.TubeGeometry(this.fuseCurve, 20, 0.036, 8, false),
      new THREE.MeshStandardMaterial({ color: '#e6c28a', roughness: 0.85 })
    );
    this.fusePivot.add(this.fuseMesh);

    this.sparkTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#fff288' })
    );
    this.sparkHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.t.glow, color: '#ff9624', transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.sparkHalo.scale.setScalar(0.76);
    this.sparkTip.add(this.sparkHalo);
    this.fusePivot.add(this.sparkTip);

    // 6. Glowing 3D Daredevil Cook Multiplier Halo Ring
    this.cookMat = new THREE.MeshBasicMaterial({ color: '#ffe04d', transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    this.cookRing = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.74, 36), this.cookMat);
    this.cookRing.rotation.x = -Math.PI / 2;
    this.root.add(this.cookRing);

    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.54, 22),
      new THREE.MeshBasicMaterial({ map: this.t.glow, color: '#08323e', transparent: true, opacity: 0.38, depthWrite: false })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = TABLE_Y + 0.016;
    this.parent.add(this.shadow);
  }

  setVisible(flag) {
    this.visible = flag;
    this.root.visible = flag;
    this.shadow.visible = flag;
    if (!flag) this.beach.bombTrail.clear();
  }

  setPosition(vec) {
    this.pos.copy(vec);
    this.root.position.copy(vec);
  }

  launchFlight(fromPos, toPos, isCurve = false, trailCol = '#ffe458', onArrive = null) {
    this.flight.active = true;
    this.flight.t = 0;
    this.flight.dur = isCurve ? 0.30 : 0.38;
    this.flight.p0.copy(fromPos);
    this.flight.p1.copy(toPos);
    this.flight.isCurve = isCurve;
    this.flight.trailCol = trailCol;
    this.flight.onArrive = onArrive;

    const mid = fromPos.clone().lerp(toPos, 0.5);
    mid.y += isCurve ? 1.05 : 1.55;
    if (isCurve) {
      const dir = toPos.clone().sub(fromPos);
      const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
      mid.addScaledVector(perp, (Math.random() < 0.5 ? -1 : 1) * 1.85);
    }
    this.flight.ctrl.copy(mid);
    this.beach.bombTrail.clear();
  }

  update(dt, fuseFrac, cookMult = 1, isHumanCooking = false) {
    this.time += dt;
    if (!this.visible) return;

    const t = this.time;
    const urgency = Math.max(0, Math.min(1, 1 - fuseFrac));

    if (this.flight.active) {
      const f = this.flight;
      f.t += dt / f.dur;
      const k = Math.min(1, f.t);
      const u = 1 - k;
      this.pos.set(
        u * u * f.p0.x + 2 * u * k * f.ctrl.x + k * k * f.p1.x,
        u * u * f.p0.y + 2 * u * k * f.ctrl.y + k * k * f.p1.y,
        u * u * f.p0.z + 2 * u * k * f.ctrl.z + k * k * f.p1.z
      );
      this.root.position.copy(this.pos);
      this.bodyGroup.rotation.x += dt * (f.isCurve ? 13 : 7);
      this.bodyGroup.rotation.y += dt * (f.isCurve ? 16 : 6);
      this.beach.bombTrail.push(this.pos, f.trailCol);
      if (k >= 1) {
        f.active = false;
        this.beach.bombTrail.clear();
        const cb = f.onArrive;
        f.onArrive = null;
        if (cb) cb();
      }
    } else {
      // Gently face dial toward camera while rocking playfully with urgency!
      this.bodyGroup.rotation.x *= Math.exp(-8 * dt);
      this.bodyGroup.rotation.y = Math.sin(t * (2.5 + urgency * 8)) * 0.24;
      this.bodyGroup.rotation.z = Math.cos(t * (4 + urgency * 12)) * (0.04 + urgency * 0.08);
    }

    // Physical Inflation (1.0× -> 1.70×) + Elastic Heartbeat Throbs!
    const pulseRate = 5 + urgency * 22;
    const throb = Math.sin(t * pulseRate) * (0.035 + urgency * 0.12);
    const baseScale = 1.0 + Math.pow(urgency, 1.35) * 0.64;
    this.bodyGroup.scale.set(
      baseScale * (1 + throb),
      baseScale * (1 - throb * 0.6),
      baseScale * (1 + throb)
    );

    if (urgency > 0.70 && Math.sin(t * 28) > 0.25) {
      this.shellMat.color.set('#fff0b4');
      this.shellMat.emissive.set('#ff3448');
      this.shellMat.emissiveIntensity = 1.45;
    } else {
      const c = new THREE.Color('#ff3e5e').lerp(new THREE.Color('#ff1430'), urgency);
      this.shellMat.color.copy(c);
      this.shellMat.emissive.set('#ff243c');
      this.shellMat.emissiveIntensity = 0.08 + urgency * 0.95;
    }

    // Rattle brass pressure whistles & shoot cartoon steam puffs from both pipes when heating up!
    this.whistles.forEach((w, i) => {
      const vib = urgency > 0.35 ? Math.sin(t * 42 + i * 2) * urgency * 0.14 : 0;
      w.rotation.z = (i === 0 ? 0.65 : -0.65) + vib;
      if (urgency > 0.45 && Math.random() < dt * (7 + urgency * 16)) {
        const wp = new THREE.Vector3();
        w.getWorldPosition(wp);
        this.beach.smokePool.spawn(wp.add(new THREE.Vector3(0, 0.22, 0)), new THREE.Vector3((i === 0 ? -1 : 1) * 1.4, 1.8 + Math.random(), 0.2), {
          ttl: 0.42, grav: 0.4, size0: 0.18, size1: 0.48, color: '#ffffff', alpha: 0.78,
        });
      }
    });

    const fuseScale = Math.max(0.18, fuseFrac);
    this.fuseMesh.scale.setScalar(fuseScale);
    const tipLocal = this.fuseCurve.getPoint(Math.min(1, fuseScale));
    this.sparkTip.position.copy(tipLocal).multiplyScalar(fuseScale);
    this.sparkHalo.scale.setScalar(0.65 + Math.sin(t * 36) * 0.18 + urgency * 0.36);

    if (Math.random() < dt * (30 + urgency * 44)) {
      const wp = new THREE.Vector3();
      this.sparkTip.getWorldPosition(wp);
      this.beach.sparkPool.spawn(wp, new THREE.Vector3((Math.random() - 0.5) * 2.0, 1.5 + Math.random() * 1.8, (Math.random() - 0.5) * 2.0), {
        ttl: 0.26, grav: -6, size0: 0.24, size1: 0.03, color: Math.random() < 0.5 ? '#ffe44d' : '#ff6420', alpha: 0.96,
      });
    }

    if (isHumanCooking) {
      const cols = ['#24e0a0', '#24d4ff', '#ffe04d', '#ff8c24', '#ff3458'];
      this.cookMat.color.set(cols[Math.min(4, cookMult - 1)]);
      this.cookMat.opacity = 0.85;
      this.cookRing.scale.setScalar(1.0 + (cookMult - 1) * 0.13 + Math.sin(t * 14) * 0.07);
      this.cookRing.position.y = -0.35;
    } else {
      this.cookMat.opacity = 0;
    }

    const r = Math.hypot(this.pos.x, this.pos.z);
    this.shadow.visible = r < 2.65;
    if (this.shadow.visible) {
      this.shadow.position.set(this.pos.x, TABLE_Y + 0.016, this.pos.z);
      this.shadow.scale.setScalar(Math.max(0.4, baseScale * (1.0 - (this.pos.y - TABLE_Y) * 0.14)));
    }
  }
}
