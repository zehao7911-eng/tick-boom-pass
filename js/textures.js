import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function toTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Bright Sunlit Riviera Daylight HDR Environment Map (Sharp Specular Highlights on Glossy Vinyl & Brass!)
export function createBeachEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  const skyGeo = new THREE.SphereGeometry(24, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 vP;
      void main() {
        float y = vP.y * 0.5 + 0.5;
        vec3 bot = vec3(0.95, 0.87, 0.76);
        vec3 hor = vec3(0.76, 0.93, 1.00);
        vec3 top = vec3(0.20, 0.60, 0.98);
        vec3 col = mix(bot, hor, smoothstep(0.32, 0.52, y));
        col = mix(col, top, smoothstep(0.52, 0.92, y));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  const sun = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 4.5, 3.4) }));
  sun.position.set(10, 14, 8);
  envScene.add(sun);

  const fill = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.7, 3.3) }));
  fill.position.set(-12, 7, -6);
  envScene.add(fill);

  const rt = pmrem.fromScene(envScene, 0.025);
  pmrem.dispose();
  return rt.texture;
}

// High-Craft Illustrated Pop-Mart / Animal-Crossing Character Face Textures (Sharp Eyes, Highlights, Blush, Smiles!)
function createMascotFaceTex(kind) {
  const S = 512;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');

  // Soft pastel skin/fur backdrop matching each character's signature palette!
  if (kind === 'fox') {
    g.fillStyle = '#ff6a82';
    g.fillRect(0, 0, S, S);
    // Cream scalloped lower cheeks & muzzle mask
    g.fillStyle = '#fff5e6';
    g.beginPath();
    g.ellipse(S * 0.5, S * 0.64, S * 0.44, S * 0.30, 0, 0, Math.PI * 2);
    g.fill();
  } else if (kind === 'shiba') {
    g.fillStyle = '#ffb638';
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#fff7e8';
    g.beginPath();
    g.ellipse(S * 0.5, S * 0.65, S * 0.42, S * 0.28, 0, 0, Math.PI * 2);
    g.fill();
    // Signature cute cream Shiba eyebrow dots!
    g.fillStyle = '#fff8ec';
    g.beginPath();
    g.ellipse(S * 0.37, S * 0.36, 20, 12, -0.15, 0, Math.PI * 2);
    g.ellipse(S * 0.63, S * 0.36, 20, 12, 0.15, 0, Math.PI * 2);
    g.fill();
  } else {
    // Mint Frog: lush mint face with creamy cheerful chin!
    g.fillStyle = '#36d49c';
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#ebfff2';
    g.beginPath();
    g.ellipse(S * 0.5, S * 0.72, S * 0.44, S * 0.25, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Soft warm peach-pink blush cheeks
  const drawBlush = (cx, cy) => {
    const r = g.createRadialGradient(cx, cy, 4, cx, cy, 46);
    r.addColorStop(0, 'rgba(255, 108, 136, 0.62)');
    r.addColorStop(1, 'rgba(255, 108, 136, 0)');
    g.fillStyle = r;
    g.beginPath();
    g.arc(cx, cy, 46, 0, Math.PI * 2);
    g.fill();
  };
  drawBlush(S * 0.29, S * 0.59);
  drawBlush(S * 0.71, S * 0.59);

  // Expressive Illustrated Glossy Eyes (centered cleanly on the front hemisphere UV around x=0.5!)
  if (kind !== 'frog') {
    const drawEye = (cx, cy, flip = 1) => {
      // Rich deep navy-espresso iris
      g.fillStyle = '#18243c';
      g.beginPath();
      g.ellipse(cx, cy, 24, 30, 0, 0, Math.PI * 2);
      g.fill();

      // Warm crescent lower highlight glow inside iris (Nintendo anime sheen!)
      g.fillStyle = kind === 'fox' ? '#ff82a8' : '#58c8ff';
      g.beginPath();
      g.ellipse(cx, cy + 12, 14, 9, 0, 0, Math.PI * 2);
      g.fill();

      // Crisp big & small specular catchlights
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(cx - 7 * flip, cy - 10, 9.5, 0, Math.PI * 2);
      g.arc(cx + 8 * flip, cy + 5, 4.5, 0, Math.PI * 2);
      g.fill();

      // Playful curved upper eyelash wing for Luna
      if (kind === 'fox') {
        g.strokeStyle = '#18243c';
        g.lineWidth = 6;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(cx + 18 * flip, cy - 12);
        g.lineTo(cx + 30 * flip, cy - 22);
        g.stroke();
      }
    };
    drawEye(S * 0.37, S * 0.49, -1);
    drawEye(S * 0.63, S * 0.49, 1);

    // Cute tiny rounded button nose
    g.fillStyle = '#242c44';
    g.beginPath();
    g.ellipse(S * 0.5, S * 0.56, 13, 9, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.65)';
    g.beginPath();
    g.ellipse(S * 0.49, S * 0.545, 5, 3, 0, 0, Math.PI * 2);
    g.fill();

    // Cheerful cute W-cat/shiba smile
    g.strokeStyle = '#242c44';
    g.lineWidth = 7;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(S * 0.465, S * 0.615, 18, 0.15 * Math.PI, 0.9 * Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(S * 0.535, S * 0.615, 18, 0.1 * Math.PI, 0.85 * Math.PI);
    g.stroke();
  } else {
    // Frog has big sculpted crown eyes on TOP of head, so front face gets a huge adorable cheeky smile + cute freckles!
    g.strokeStyle = '#143c32';
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(S * 0.5, S * 0.48, 64, 0.18 * Math.PI, 0.82 * Math.PI);
    g.stroke();

    // Cute tiny happy open mouth tongue peek
    g.fillStyle = '#ff6c86';
    g.beginPath();
    g.ellipse(S * 0.5, S * 0.60, 22, 13, 0, 0, Math.PI * 2);
    g.fill();

    // Cute nostrils
    g.fillStyle = '#144c3c';
    g.beginPath();
    g.arc(S * 0.44, S * 0.45, 5.5, 0, Math.PI * 2);
    g.arc(S * 0.56, S * 0.45, 5.5, 0, Math.PI * 2);
    g.fill();
  }

  const tex = toTex(c, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

// Sculpted Designer Inlaid Walnut + White Marble + Coastal-Teal Mosaic Party Table Texture!
function createPartyTableTex() {
  const S = 1024;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const cx = S / 2, cy = S / 2;

  // Rich brushed walnut outer wood rim
  g.fillStyle = '#c88c56';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    g.strokeStyle = i % 2 ? 'rgba(92,50,18,0.16)' : 'rgba(255,238,208,0.18)';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(cx, cy, S * 0.46 + (hash(i) - 0.5) * 28, a, a + 0.5);
    g.stroke();
  }

  // Crisp White Marble inlay border ring
  g.fillStyle = '#faf6ee';
  g.beginPath();
  g.arc(cx, cy, S * 0.44, 0, Math.PI * 2);
  g.fill();

  // Deep saturated Mediterranean Coastal-Teal tabletop playing field
  const rad = g.createRadialGradient(cx, cy, 30, cx, cy, S * 0.405);
  rad.addColorStop(0, '#189cb4');
  rad.addColorStop(0.60, '#0e7892');
  rad.addColorStop(1, '#08526a');
  g.fillStyle = rad;
  g.beginPath();
  g.arc(cx, cy, S * 0.405, 0, Math.PI * 2);
  g.fill();

  // Geometric Art-Deco Sunburst tile pattern subtly etched in turquoise glass!
  g.strokeStyle = 'rgba(255, 255, 255, 0.11)';
  g.lineWidth = 3;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 115, cy + Math.sin(a) * 115);
    g.lineTo(cx + Math.cos(a) * 405, cy + Math.sin(a) * 405);
    g.stroke();
  }

  // Brushed Gold metallic inlay trim circles
  g.strokeStyle = '#ffd864';
  g.lineWidth = 9;
  g.beginPath();
  g.arc(cx, cy, S * 0.39, 0, Math.PI * 2);
  g.stroke();

  g.save();
  g.setLineDash([20, 14]);
  g.strokeStyle = 'rgba(255, 224, 96, 0.88)';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(cx, cy, S * 0.23, 0, Math.PI * 2);
  g.stroke();
  g.restore();

  // Crisp Directional Gold Chevrons pointing to Luna (NW), Kai (N), Max (NE)
  [Math.PI * 1.24, Math.PI * 1.5, Math.PI * 1.76].forEach((ang) => {
    g.save();
    g.translate(cx + Math.cos(ang) * 285, cy + Math.sin(ang) * 285);
    g.rotate(ang + Math.PI / 2);
    g.fillStyle = 'rgba(255, 228, 108, 0.82)';
    g.beginPath();
    g.moveTo(0, -28);
    g.lineTo(24, 14);
    g.lineTo(0, 2);
    g.lineTo(-24, 14);
    g.closePath();
    g.fill();
    g.restore();
  });

  // Glowing center starburst Lazy-Susan medallion
  const cr = g.createRadialGradient(cx, cy, 8, cx, cy, 110);
  cr.addColorStop(0, 'rgba(255, 236, 134, 0.42)');
  cr.addColorStop(1, 'rgba(255, 236, 134, 0)');
  g.fillStyle = cr;
  g.beginPath();
  g.arc(cx, cy, 110, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = '#fff5c8';
  g.beginPath();
  for (let k = 0; k < 16; k++) {
    const r = k % 2 === 0 ? 52 : 24;
    const a = (k / 16) * Math.PI * 2;
    if (k === 0) g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    else g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  g.closePath();
  g.fill();

  return toTex(c);
}

// Warm Sunlit Herringbone / Travertine Resort Deck Texture (Rich Tactile Detail, Zero Flat Stripes!)
function createDeckTex() {
  const S = 512;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  g.fillStyle = '#ebd4b0';
  g.fillRect(0, 0, S, S);
  const step = 128;
  for (let y = 0; y < S; y += step) {
    for (let x = 0; x < S; x += step) {
      const n = hash(x * 7 + y * 13);
      const r = Math.floor(236 + n * 16);
      const gr = Math.floor(216 + n * 14);
      const b = Math.floor(184 + n * 14);
      g.fillStyle = `rgb(${r},${gr},${b})`;
      g.fillRect(x + 3, y + 3, step - 6, step - 6);
      // Subtle sunlit stone flecks
      g.fillStyle = 'rgba(255,250,240,0.28)';
      g.fillRect(x + 6, y + 6, step - 12, 8);
    }
  }
  return toTex(c, 4, 4, true);
}

// Crisp Scalloped Resort Umbrella Canopy Texture
function createUmbrellaTex(colA = '#ff4866', colB = '#fffaf2') {
  const S = 512;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const stripes = 12;
  const w = S / stripes;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 === 0 ? colA : colB;
    g.fillRect(i * w, 0, w + 1, S);
  }
  // Golden scalloped tassel trim band along outer umbrella rim!
  g.fillStyle = '#ffd24c';
  g.fillRect(0, S - 26, S, 26);
  return toTex(c);
}

// Designer Enamelled Bomb Shell Texture (Satin-Gloss Dual-Tone with Metallic Rivets!)
function createBombShellTex() {
  const W = 512, H = 256;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.45, '#f2f4f8');
  grad.addColorStop(1, '#cfd6e2');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  // Crisp high-fashion racing stripe & rivet accents around equator
  g.fillStyle = 'rgba(20, 32, 54, 0.22)';
  g.fillRect(0, 108, W, 40);
  g.fillStyle = 'rgba(255, 255, 255, 0.72)';
  g.fillRect(0, 104, W, 5);
  g.fillRect(0, 148, W, 5);
  return toTex(c);
}

// Illuminated Front Heat-Gauge Dial Texture on the Pixar Party Bomb!
function createBombDialTex() {
  const S = 256;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const cx = S / 2, cy = S / 2;

  g.fillStyle = '#18243c';
  g.beginPath();
  g.arc(cx, cy, 120, 0, Math.PI * 2);
  g.fill();

  g.strokeStyle = '#ffdc58';
  g.lineWidth = 14;
  g.beginPath();
  g.arc(cx, cy, 112, 0, Math.PI * 2);
  g.stroke();

  // Segmented glowing gauge arc
  const segs = ['#24e0a0', '#ffe04d', '#ff8c24', '#ff3454'];
  segs.forEach((col, i) => {
    g.strokeStyle = col;
    g.lineWidth = 18;
    g.beginPath();
    g.arc(cx, cy, 82, Math.PI * (0.85 + i * 0.34), Math.PI * (1.15 + i * 0.34));
    g.stroke();
  });

  // Bold Comic Exclamation Star Icon
  g.fillStyle = '#ffe85c';
  g.font = '900 108px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('!', cx, cy + 8);
  return toTex(c);
}

function createRadialTex(stops) {
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  stops.forEach(([o, col]) => rad.addColorStop(o, col));
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 128);
  return toTex(c);
}

function createSparkTex() {
  const c = makeCanvas(64, 64);
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(32, 32, 0, 32, 32, 28);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.32, 'rgba(255,244,180,0.74)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(32, 2); g.lineTo(36, 28); g.lineTo(62, 32); g.lineTo(36, 36);
  g.lineTo(32, 62); g.lineTo(28, 36); g.lineTo(2, 32); g.lineTo(28, 28);
  g.closePath();
  g.fill();
  return toTex(c);
}

export function createTickBoomTextures(renderer) {
  return {
    env: createBeachEnvMap(renderer),
    table: createPartyTableTex(),
    deck: createDeckTex(),
    umbrellaCoral: createUmbrellaTex('#ff4866', '#fffaf2'),
    umbrellaTeal: createUmbrellaTex('#1ac6c0', '#fffaf2'),
    faceFox: createMascotFaceTex('fox'),
    faceShiba: createMascotFaceTex('shiba'),
    faceFrog: createMascotFaceTex('frog'),
    bomb: createBombShellTex(),
    bombDial: createBombDialTex(),
    glow: createRadialTex([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,244,200,0.62)'], [1, 'rgba(255,255,255,0)']]),
    smoke: createRadialTex([[0, 'rgba(255,255,255,0.94)'], [0.55, 'rgba(245,248,255,0.46)'], [1, 'rgba(245,248,255,0)']]),
    spark: createSparkTex(),
  };
}
