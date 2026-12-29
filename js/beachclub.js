import * as THREE from '../vendor/three.module.min.js';

export const TABLE_Y = 0.0;
export const TABLE_R = 2.65;
export const FLOOR_Y = -2.05;

class SpritePool {
  constructor(parent, count, texture, additive = false) {
    this.items = [];
    this.cursor = 0;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const s = new THREE.Sprite(mat);
      s.visible = false;
      parent.add(s);
      this.items.push({ s, vel: new THREE.Vector3(), life: 0, ttl: 1, grav: -8, size0: 0.24, size1: 0.04, alpha: 1, active: false });
    }
  }

  spawn(pos, vel, { ttl = 0.65, grav = -8, size0 = 0.26, size1 = 0.04, color = '#ffffff', alpha = 1 } = {}) {
    const it = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    it.active = true;
    it.s.visible = true;
    it.s.position.copy(pos);
    it.vel.copy(vel);
    it.life = 0;
    it.ttl = ttl;
    it.grav = grav;
    it.size0 = size0;
    it.size1 = size1;
    it.alpha = alpha;
    it.s.material.color.set(color);
    it.s.material.opacity = alpha;
    it.s.scale.setScalar(size0);
  }

  update(dt) {
    for (const it of this.items) {
      if (!it.active) continue;
      it.life += dt;
      if (it.life >= it.ttl) { it.active = false; it.s.visible = false; continue; }
      const k = it.life / it.ttl;
      it.vel.y += it.grav * dt;
      it.s.position.addScaledVector(it.vel, dt);
      it.s.scale.setScalar(it.size0 + (it.size1 - it.size0) * k);
      it.s.material.opacity = it.alpha * (1 - k * k);
    }
  }
}

class ConfettiPool {
  constructor(parent, count = 320) {
    const geo = new THREE.BoxGeometry(0.125, 0.016, 0.08);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.30, metalness: 0.16 });
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.data = [];
    this.cursor = 0;
    this.dummy = new THREE.Object3D();
    const palette = ['#ff4268', '#ffd844', '#24dfd0', '#489cff', '#ff8c38', '#ffffff', '#d868ff'];
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      col.set(palette[i % palette.length]);
      this.mesh.setColorAt(i, col);
      this.data.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), rv: new THREE.Vector3(), life: 0, active: false });
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceColor.needsUpdate = true;
    parent.add(this.mesh);
  }

  burst(origin, count = 64, power = 5.4) {
    for (let i = 0; i < count; i++) {
      const d = this.data[this.cursor];
      this.cursor = (this.cursor + 1) % this.data.length;
      d.active = true;
      d.life = 0;
      d.p.copy(origin);
      const a = Math.random() * Math.PI * 2;
      const sp = (0.35 + Math.random() * 0.85) * power;
      d.v.set(Math.cos(a) * sp, 2.5 + Math.random() * power * 1.15, Math.sin(a) * sp);
      d.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      d.rv.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16);
    }
  }

  update(dt) {
    let any = false;
    for (let i = 0; i < this.data.length; i++) {
      const d = this.data[i];
      if (!d.active) continue;
      any = true;
      d.life += dt;
      d.v.y -= 6.5 * dt;
      d.v.x *= Math.exp(-0.9 * dt);
      d.v.z *= Math.exp(-0.9 * dt);
      d.p.addScaledVector(d.v, dt);
      d.r.x += d.rv.x * dt;
      d.r.y += d.rv.y * dt;
      const s = d.life > 1.9 ? Math.max(0, 1 - (d.life - 1.9) / 0.5) : 1;
      if (s <= 0.01 || d.p.y < FLOOR_Y - 0.4) { d.active = false; this.dummy.scale.setScalar(0); }
      else { this.dummy.position.copy(d.p); this.dummy.rotation.copy(d.r); this.dummy.scale.setScalar(s); }
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (any || this._wasAny) this.mesh.instanceMatrix.needsUpdate = true;
    this._wasAny = any;
  }
}

class BombTrail {
  constructor(parent, count = 18) {
    this.count = count;
    this.pts = [];
    const geo = new THREE.SphereGeometry(0.18, 10, 8);
    this.nodes = [];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#ffe458', transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending });
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      parent.add(m);
      this.nodes.push(m);
    }
  }

  clear() {
    this.pts.length = 0;
    for (const n of this.nodes) n.visible = false;
  }

  push(pos, color = '#ffe458') {
    this.pts.unshift(pos.clone());
    if (this.pts.length > this.count) this.pts.pop();
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (i < this.pts.length) {
        const k = 1 - i / this.count;
        n.visible = true;
        n.position.copy(this.pts[i]);
        n.scale.setScalar(0.2 + k * 0.95);
        n.material.color.set(color);
        n.material.opacity = k * k * 0.75;
      } else {
        n.visible = false;
      }
    }
  }
}

export class BeachClubScene {
  constructor(scene, tex) {
    this.scene = scene;
    this.t = tex;
    this.time = 0;
    this.root = new THREE.Group();
    scene.add(this.root);

    this.clouds = [];
    this.palms = [];
    this.bulbs = [];
    this.pennants = [];
    this.shockwaves = [];
    this.sailboat = null;

    this._initMaterials();
    this._buildRivieraSkyAndOcean();
    this._buildTerraceAndTable();

    this.sparkPool = new SpritePool(this.root, 360, tex.spark, true);
    this.smokePool = new SpritePool(this.root, 150, tex.smoke, false);
    this.confetti = new ConfettiPool(this.root, 320);
    this.bombTrail = new BombTrail(this.root, 18);
  }

  _initMaterials() {
    const t = this.t;
    this.m = {
      tableTop: new THREE.MeshPhysicalMaterial({ map: t.table, roughness: 0.22, metalness: 0.04, clearcoat: 0.65, clearcoatRoughness: 0.18, envMapIntensity: 0.85 }),
      walnut: new THREE.MeshStandardMaterial({ color: '#b67844', roughness: 0.44, envMapIntensity: 0.40 }),
      brass: new THREE.MeshPhysicalMaterial({ color: '#f6c858', metalness: 0.88, roughness: 0.18, envMapIntensity: 1.4 }),
      deck: new THREE.MeshStandardMaterial({ map: t.deck, roughness: 0.68, envMapIntensity: 0.26 }),
      whiteMatte: new THREE.MeshStandardMaterial({ color: '#fcfdff', roughness: 0.42, envMapIntensity: 0.38 }),
      terracotta: new THREE.MeshStandardMaterial({ color: '#e2744a', roughness: 0.60 }),
      terracottaDark: new THREE.MeshStandardMaterial({ color: '#c45836', roughness: 0.66 }),
      foliage: new THREE.MeshStandardMaterial({ color: '#2ca064', roughness: 0.48, side: THREE.DoubleSide }),
      foliageLight: new THREE.MeshStandardMaterial({ color: '#52cf82', roughness: 0.44, side: THREE.DoubleSide }),
      hibiscus: new THREE.MeshStandardMaterial({ color: '#ff5280', roughness: 0.40 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#dff6ff', transparent: true, opacity: 0.24, roughness: 0.08, clearcoat: 1.0 }),
      bulbGlow: new THREE.MeshBasicMaterial({ color: '#fff3b8' }),
      wire: new THREE.MeshBasicMaterial({ color: '#384c5e' }),
      umbCoral: new THREE.MeshStandardMaterial({ map: t.umbrellaCoral, roughness: 0.50, side: THREE.DoubleSide }),
      umbTeal: new THREE.MeshStandardMaterial({ map: t.umbrellaTeal, roughness: 0.50, side: THREE.DoubleSide }),
      cliffStone: new THREE.MeshStandardMaterial({ color: '#ead4b0', roughness: 0.84, flatShading: true }),
      cliffGreen: new THREE.MeshStandardMaterial({ color: '#4cb67a', roughness: 0.78, flatShading: true }),
      villaWall: new THREE.MeshStandardMaterial({ color: '#fffaf2', roughness: 0.52 }),
      villaDome: new THREE.MeshPhysicalMaterial({ color: '#2494f2', roughness: 0.20, clearcoat: 0.88 }),
      villaRoof: new THREE.MeshStandardMaterial({ color: '#ee6a4c', roughness: 0.50 }),
    };
  }

  _buildRivieraSkyAndOcean() {
    this.scene.environment = this.t.env;

    // 1. Vibrant Sunlit Riviera Azure Sky Dome with Warm Golden Sun-Glow!
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec3 vP;
        void main() {
          float h = clamp(vP.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 sea = vec3(0.03, 0.34, 0.62);
          vec3 hor = vec3(0.46, 0.82, 0.98);
          vec3 mid = vec3(0.08, 0.45, 0.88);
          vec3 top = vec3(0.024, 0.20, 0.66);
          vec3 col = mix(sea, hor, smoothstep(0.45, 0.52, h));
          col = mix(col, mid, smoothstep(0.52, 0.70, h));
          col = mix(col, top, smoothstep(0.70, 0.94, h));

          vec3 sunDir = normalize(vec3(0.44, 0.34, -0.82));
          float s = max(0.0, dot(vP, sunDir));
          col += vec3(1.0, 0.90, 0.64) * pow(s, 11.0) * 0.46;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.root.add(new THREE.Mesh(new THREE.SphereGeometry(72, 32, 20), skyMat));

    // 2. Crisp Fine-Sparkling Riviera Ocean Shader (Multi-Octave Shimmer — Zero Blurry Stripes!)
    this.oceanMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec3 vPos; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vPos = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: `
        uniform float uTime;
        varying vec3 vPos;
        void main() {
          vec2 p = vPos.xz * 1.15;
          float w1 = sin(p.x * 1.8 + uTime * 1.6 + sin(p.y * 1.4 - uTime * 0.9));
          float w2 = cos(p.y * 2.5 - uTime * 1.3 + cos(p.x * 2.1 + uTime * 0.7));
          float w3 = sin((p.x + p.y) * 3.8 + uTime * 2.1) * 0.35;
          float w = (w1 + w2) * 0.4 + w3;

          float distFade = clamp(length(vPos.xz) / 42.0, 0.0, 1.0);
          vec3 nearCol = vec3(0.04, 0.58, 0.78);
          vec3 deepCol = vec3(0.02, 0.34, 0.68);
          vec3 col = mix(nearCol, deepCol, distFade);
          col += vec3(0.04, 0.12, 0.14) * smoothstep(-0.3, 0.7, w);

          // Tiny crisp sparkling diamond sun-glints on the ocean surface!
          float sparkle = pow(max(0.0, w * 0.5 + 0.5), 11.0);
          float sunPath = exp(-pow((vPos.x - 2.8) * 0.16, 2.0));
          col += vec3(1.0, 0.97, 0.86) * sparkle * (0.45 + sunPath * 1.15);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sea = new THREE.Mesh(new THREE.CircleGeometry(68, 48), this.oceanMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = FLOOR_Y - 0.65;
    this.root.add(sea);

    // 3. Distant Sunlit Mediterranean Cliffs + Tiny Whitewashed Santorini Villas + Gliding Sailboat!
    [[-9.2, -31, 5.2, 2.2, 3.6], [9.6, -32, 5.5, 2.4, 3.8]].forEach(([cx, cz, sx, sy, sz], idx) => {
      const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), this.m.cliffStone);
      cliff.position.set(cx, FLOOR_Y - 0.3, cz);
      cliff.scale.set(sx, sy, sz);
      this.root.add(cliff);
      const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), this.m.cliffGreen);
      cap.position.set(cx + (idx === 0 ? -0.8 : 0.8), FLOOR_Y + 0.85, cz - 0.5);
      cap.scale.set(sx * 0.72, sy * 0.55, sz * 0.72);
      this.root.add(cap);

      // Cute perched whitewashed Riviera villa
      const vg = new THREE.Group();
      vg.position.set(cx * 0.78, FLOOR_Y + 1.05, cz + 1.5);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 1.1), this.m.villaWall);
      box.position.y = 0.5;
      vg.add(box);
      const roof = idx === 0
        ? new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), this.m.villaDome)
        : new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.6, 4), this.m.villaRoof);
      if (idx === 1) roof.rotation.y = Math.PI / 4;
      roof.position.y = idx === 0 ? 1.0 : 1.3;
      vg.add(roof);
      this.root.add(vg);
    });

    // Adorable Miniature White Sailboat gliding slowly across the bay!
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 0.45), this.m.whiteMatte);
    const sail = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.4, 3), this.m.whiteMatte);
    sail.position.set(0.05, 0.82, 0);
    sail.scale.set(1.2, 1, 0.14);
    boat.add(hull, sail);
    boat.position.set(-2.5, FLOOR_Y - 0.45, -18.5);
    this.root.add(boat);
    this.sailboat = boat;

    // 4. Fluffy Stylized White Cumulus Clouds
    [[-4.6, 5.2, -23, 0.96], [4.8, 5.8, -25, 1.08], [0.2, 6.6, -27, 0.95]].forEach(([x, y, z, s], idx) => {
      const cg = new THREE.Group();
      cg.position.set(x, y, z);
      cg.scale.setScalar(s);
      const cMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, envMapIntensity: 0.25 });
      [[0, 0, 0, 1.22], [-1.05, -0.2, 0.1, 0.86], [1.08, -0.18, 0.05, 0.92]].forEach(([px, py, pz, pr]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 14, 10), cMat);
        puff.position.set(px, py, pz);
        puff.scale.set(1.25, 0.72, 0.85);
        cg.add(puff);
      });
      this.root.add(cg);
      this.clouds.push({ g: cg, x0: x, ph: idx * 1.3 });
    });

    // 5. Crisp Sunlit Resort Daylight Rig
    this.hemi = new THREE.HemisphereLight('#bce6ff', '#dba874', 0.82);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#fff2d2', 1.76);
    this.sun.position.set(7.0, 13.5, 6.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -7.0;
    this.sun.shadow.camera.right = 7.0;
    this.sun.shadow.camera.top = 7.0;
    this.sun.shadow.camera.bottom = -7.0;
    this.sun.shadow.bias = -0.00045;
    this.scene.add(this.sun);

    this.fill = new THREE.DirectionalLight('#9ad8ff', 0.68);
    this.fill.position.set(-7.5, 5.5, -4.5);
    this.scene.add(this.fill);
  }

  _buildPalmLeafGeo() {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.28, 0.50, 0.16, 1.22);
    s.quadraticCurveTo(0.05, 1.56, 0, 1.72);
    s.quadraticCurveTo(-0.05, 1.56, -0.16, 1.22);
    s.quadraticCurveTo(-0.28, 0.50, 0, 0);
    const geo = new THREE.ShapeGeometry(s, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setZ(i, -y * y * 0.24);
    }
    geo.computeVertexNormals();
    return geo;
  }

  _buildTerraceAndTable() {
    const m = this.m;

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.0, 0.5, 48), m.deck);
    deck.position.y = FLOOR_Y - 0.25;
    deck.receiveShadow = true;
    this.root.add(deck);

    // Clean White Glass Balcony Railing with White Architectural Posts
    const railRing = new THREE.Mesh(new THREE.TorusGeometry(8.35, 0.10, 10, 48), m.whiteMatte);
    railRing.rotation.x = Math.PI / 2;
    railRing.position.y = FLOOR_Y + 1.85;
    this.root.add(railRing);
    const railGlass = new THREE.Mesh(new THREE.CylinderGeometry(8.35, 8.35, 1.75, 48, 1, true), m.glass);
    railGlass.position.y = FLOOR_Y + 0.92;
    this.root.add(railGlass);

    // Striped Coral & Teal Designer Parasols + Swaying Tropical Palm Planters with Pink Hibiscus Blossoms!
    const frondGeo = this._buildPalmLeafGeo();
    [[-3.6, -5.65, m.umbCoral], [3.6, -5.65, m.umbTeal]].forEach(([ux, uz, uMat], idx) => {
      const ug = new THREE.Group();
      ug.position.set(ux, FLOOR_Y, uz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.4, 10), m.whiteMatte);
      pole.position.y = 2.2;
      ug.add(pole);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.0, 0.74, 16, 1, true), uMat);
      canopy.position.y = 4.25;
      ug.add(canopy);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), m.brass);
      finial.position.y = 4.66;
      ug.add(finial);
      this.root.add(ug);

      const pg = new THREE.Group();
      pg.position.set(ux * 0.80, FLOOR_Y, uz + 1.2);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.44, 0.90, 18), m.terracotta);
      pot.position.y = 0.45;
      pg.add(pot);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.07, 8, 18), m.terracottaDark);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.88;
      pg.add(rim);

      const crown = new THREE.Group();
      crown.position.y = 0.86;
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + idx;
        const leaf = new THREE.Mesh(frondGeo, k % 2 ? m.foliage : m.foliageLight);
        leaf.rotation.set(0.30 + (k % 2) * 0.22, a, 0);
        leaf.scale.setScalar(0.76 + (k % 3) * 0.14);
        crown.add(leaf);
      }
      // Cute blooming pink hibiscus flower tucked in the palm crown!
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), m.hibiscus);
      fl.position.set(0.28 * (idx === 0 ? 1 : -1), 0.22, 0.32);
      crown.add(fl);
      pg.add(crown);
      this.root.add(pg);
      this.palms.push({ g: crown, ph: idx * 1.6 });
    });

    // Festive Overhead Alternating Café Bulbs & Colorful Party Pennants cleanly along far horizon!
    const flagGeo = new THREE.ConeGeometry(0.17, 0.32, 3);
    const flagCols = ['#ff4b62', '#ffd238', '#22d4c8', '#3898ff', '#ff8636'];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.8, 4.25, -7.2),
      new THREE.Vector3(-2.1, 3.35, -7.2),
      new THREE.Vector3(0.0, 3.08, -7.2),
      new THREE.Vector3(2.1, 3.35, -7.2),
      new THREE.Vector3(4.8, 4.25, -7.2),
    ]);
    this.root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.024, 6, false), m.wire));
    for (let i = 1; i <= 11; i++) {
      const pt = curve.getPoint(i / 12);
      if (i % 2 === 1) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), m.bulbGlow);
        bulb.position.copy(pt).add(new THREE.Vector3(0, -0.14, 0));
        this.root.add(bulb);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: this.t.glow, color: '#ffe078', transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        halo.position.copy(bulb.position);
        halo.scale.setScalar(0.55);
        this.root.add(halo);
        this.bulbs.push({ halo, ph: i * 0.9 });
      } else {
        const fm = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ color: flagCols[Math.floor(i / 2) % flagCols.length], roughness: 0.45 }));
        fm.rotation.x = Math.PI;
        fm.scale.set(1, 1, 0.16);
        fm.position.copy(pt).add(new THREE.Vector3(0, -0.18, 0));
        this.root.add(fm);
        this.pennants.push({ mesh: fm, ph: i * 0.7 });
      }
    }

    // HERO CENTERPIECE: Sculpted Walnut, Marble & Coastal-Teal Designer Party Table (`TABLE_Y = 0`)!
    const topDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(TABLE_R, TABLE_R, 0.30, 56),
      [m.walnut, m.tableTop, m.walnut]
    );
    topDisc.position.y = TABLE_Y - 0.15;
    topDisc.receiveShadow = true;
    topDisc.castShadow = true;
    this.root.add(topDisc);

    // Double Beveled Brushed Brass Trim Rings framing the tabletop edge!
    const brassTop = new THREE.Mesh(new THREE.TorusGeometry(TABLE_R + 0.01, 0.055, 12, 60), m.brass);
    brassTop.rotation.x = Math.PI / 2;
    brassTop.position.y = TABLE_Y - 0.03;
    const brassBot = new THREE.Mesh(new THREE.TorusGeometry(TABLE_R + 0.01, 0.04, 10, 60), m.brass);
    brassBot.rotation.x = Math.PI / 2;
    brassBot.position.y = TABLE_Y - 0.27;
    this.root.add(brassTop, brassBot);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 1.95, 24), m.whiteMatte);
    ped.position.y = TABLE_Y - 1.12;
    this.root.add(ped);

    // Cute Chilled Tropical Cocktails with Mini Umbrellas & Straws perched cleanly at table side accents!
    [[-1.85, 0.92, '#ff6488', '#ffe04d'], [1.85, 0.92, '#30e0d4', '#ff5278']].forEach(([dx, dz, liqCol, umbCol]) => {
      const dg = new THREE.Group();
      dg.position.set(dx, TABLE_Y, dz);
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.13, 0.38, 16),
        new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.42, roughness: 0.06, clearcoat: 1.0 })
      );
      cup.position.y = 0.19;
      const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 14), new THREE.MeshStandardMaterial({ color: liqCol, roughness: 0.22 }));
      liq.position.y = 0.15;
      const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8), m.whiteMatte);
      straw.position.set(0.05, 0.30, 0);
      straw.rotation.z = -0.25;
      const miniUmb = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.09, 10), new THREE.MeshStandardMaterial({ color: umbCol, roughness: 0.42 }));
      miniUmb.position.set(-0.08, 0.46, 0);
      miniUmb.rotation.z = 0.32;
      dg.add(cup, liq, straw, miniUmb);
      this.root.add(dg);
    });
  }

  spawnShockwave(pos, color = '#ffe04d', maxR = 2.8) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.46, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    mesh.position.copy(pos);
    this.root.add(mesh);
    this.shockwaves.push({ mesh, t: 0, maxR });
  }

  spawnPassBurst(pos, color = '#ffe04d', big = false) {
    this.spawnShockwave(pos, color, big ? 3.2 : 1.8);
    for (let i = 0; i < (big ? 22 : 10); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.6 + Math.random() * 2.8;
      this.sparkPool.spawn(pos, new THREE.Vector3(Math.cos(a) * sp, 1.4 + Math.random() * 2.2, Math.sin(a) * sp), {
        ttl: 0.48, grav: -6, size0: big ? 0.34 : 0.22, size1: 0.03, color: i % 2 ? '#ffffff' : color, alpha: 1,
      });
    }
  }

  spawnExplosion(pos) {
    this.spawnShockwave(pos, '#ff4868', 4.8);
    this.spawnShockwave(pos, '#ffe04d', 3.4);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const sp = 1.6 + Math.random() * 2.6;
      this.smokePool.spawn(pos, new THREE.Vector3(Math.cos(a) * sp, 1.0 + Math.random() * 2.2, Math.sin(a) * sp), {
        ttl: 0.85, grav: -1.6, size0: 0.55, size1: 1.45, color: i % 3 === 0 ? '#ffe8b8' : '#ffffff', alpha: 0.90,
      });
    }
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2.4 + Math.random() * 4.8;
      this.sparkPool.spawn(pos, new THREE.Vector3(Math.cos(a) * sp, 2.0 + Math.random() * 4.4, Math.sin(a) * sp), {
        ttl: 0.78, grav: -8.5, size0: 0.40, size1: 0.04, color: i % 2 ? '#ffe04d' : '#ff4c6c', alpha: 1,
      });
    }
    this.confetti.burst(pos, 120, 6.2);
  }

  spawnFirework(x = 0, y = 4.2, z = -9.5) {
    const pos = new THREE.Vector3(x, y, z);
    const cols = ['#ff4868', '#ffe04a', '#36f0e6', '#ff8e38', '#ffffff'];
    const mainCol = cols[Math.floor(Math.random() * cols.length)];
    for (let i = 0; i < 36; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const sp = 3.2 + Math.random() * 3.6;
      this.sparkPool.spawn(pos, new THREE.Vector3(Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp + 1.2, Math.sin(ph) * Math.sin(th) * sp), {
        ttl: 0.88 + Math.random() * 0.34, grav: -4.2, size0: 0.44, size1: 0.04, color: i % 3 === 0 ? '#ffffff' : mainCol, alpha: 1,
      });
    }
    this.spawnShockwave(pos, mainCol, 4.4);
  }

  update(dt, camera = null) {
    this.time += dt;
    const t = this.time;

    this.oceanMat.uniforms.uTime.value = t;
    if (this.sailboat) {
      this.sailboat.position.x = -3.8 + ((t * 0.16) % 8.4);
      this.sailboat.rotation.z = Math.sin(t * 2.1) * 0.05;
    }
    for (const c of this.clouds) c.g.position.x = c.x0 + Math.sin(t * 0.14 + c.ph) * 1.4;
    for (const pl of this.palms) pl.g.rotation.z = Math.sin(t * 1.6 + pl.ph) * 0.055;
    for (const b of this.bulbs) b.halo.scale.setScalar(0.52 + Math.sin(t * 4.5 + b.ph) * 0.07);
    for (const p of this.pennants) p.mesh.rotation.z = Math.sin(t * 3.1 + p.ph) * 0.12;

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.t += dt * 2.6;
      if (sw.t >= 1) { this.root.remove(sw.mesh); this.shockwaves.splice(i, 1); continue; }
      sw.mesh.scale.setScalar(1 + sw.t * sw.maxR * 2.1);
      sw.mesh.material.opacity = (1 - sw.t) * 0.92;
      if (camera) sw.mesh.lookAt(camera.position);
    }

    this.sparkPool.update(dt);
    this.smokePool.update(dt);
    this.confetti.update(dt);
  }
}
