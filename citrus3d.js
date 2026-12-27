import * as THREE from './vendor/three.module.min.js';

const VARIETY_PRESETS = {
  criolla: { color: '#F4810B', scaleXZ: 1.00, scaleY: 0.81, normal: 0.68, clearcoat: 0.24 },
  murcott: { color: '#F06E08', scaleXZ: 1.06, scaleY: 0.83, normal: 0.46, clearcoat: 0.32 },
  nova:    { color: '#DF4B08', scaleXZ: 1.03, scaleY: 0.88, normal: 0.52, clearcoat: 0.30 },
  dancy:   { color: '#F6760A', scaleXZ: 0.99, scaleY: 0.75, normal: 0.58, clearcoat: 0.26 },
  encore:  { color: '#EE5A08', scaleXZ: 1.07, scaleY: 0.79, normal: 0.42, clearcoat: 0.36 }
};

const FRUIT_RADIUS = 1.15;

// Module-level caches so Hero & Variedades reuse high-res procedural PBR maps
let cachedMandarinMaps = null;
let cachedLeafMaps = null;
let cachedWholePeeledMaps = null;
let cachedSegmentMaps = null;
let cachedShadowTex = null;

/**
 * Deterministic PRNG for consistent botanical textures across loads.
 */
function createRng(seed = 4207) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Bakes a procedural studio softbox environment map via PMREMGenerator so the
 * satin peel, glossy leaf, and juicy peeled segments catch soft natural light.
 */
function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#182a1e');

  const disposables = [];
  const addSoftbox = (w, h, colorHex, intensity, pos, lookAt = [0, 0, 0]) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const col = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
    disposables.push(geo, mat);
  };

  // Soft studio overhead-left key box
  addSoftbox(9, 7, '#fff7ec', 2.5, [-3.8, 6.2, 5.2]);
  // Broad gentle front-right fill box
  addSoftbox(10, 8, '#f0f8f2', 1.25, [6.2, 2.2, 6.0]);
  // Warm golden back rim
  addSoftbox(6, 9, '#ffbf6e', 1.9, [5.0, 4.0, -6.0]);
  // Overhead diffused ceiling
  addSoftbox(12, 12, '#fffbf2', 1.0, [0, 8.5, -1.0]);
  // Warm cream-apricot bounce floor
  addSoftbox(18, 18, '#ffd4ad', 1.05, [0, -5.0, 0]);

  const envRT = pmrem.fromScene(envScene, 0.055);
  disposables.forEach((d) => d.dispose());
  pmrem.dispose();

  return envRT.texture;
}

/**
 * Generates synchronized 1024x512 velvety-satin mandarin peel PBR maps:
 * - Soft micro-dimples visible delicately inside the studio highlight (no dark speckles)
 * - Warm golden-orange sunlit belly shading smoothly into deeper tangerine edges
 */
function createMandarinPBRMaps() {
  if (cachedMandarinMaps) return cachedMandarinMaps;

  const W = 1024;
  const H = 512;
  const count = W * H;
  const height = new Float32Array(count);
  const poreMask = new Float32Array(count);
  const rng = createRng(202607);

  // Layer 1: Gentle radial top-shoulder creases
  const ribHarmonics = [
    { f: 11, p: 0.4, a: 0.065 },
    { f: 17, p: 1.9, a: 0.050 },
    { f: 9,  p: 5.0, a: 0.048 }
  ];
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    let bandTop = 0;
    if (v > 0.72 && v < 0.992) {
      const t = (v - 0.72) / 0.272;
      bandTop = Math.sin(t * Math.PI) * Math.pow(1 - t * 0.2, 0.8);
    }
    if (bandTop <= 0.001) continue;
    const row = y * W;
    for (let x = 0; x < W; x++) {
      const u = (x / W) * Math.PI * 2;
      let rib = 0;
      for (let k = 0; k < ribHarmonics.length; k++) {
        const h = ribHarmonics[k];
        rib += Math.sin(u * h.f + h.p + v * 1.8) * h.a;
      }
      height[row + x] += rib * bandTop;
    }
  }

  // Layer 2: Soft cellular orange-peel puffiness (reduced 50% for satin finish)
  for (let i = 0; i < 1200; i++) {
    const cx = rng() * W;
    const cy = rng() * H;
    const v = cy / H;
    const sinPhi = Math.max(0.2, Math.sin(v * Math.PI));
    const r = 8 + rng() * 9;
    const rx = r / Math.max(0.45, Math.sqrt(sinPhi));
    const ry = r;
    const amp = (rng() > 0.44 ? 1 : -0.7) * (0.038 + rng() * 0.065);

    const minY = Math.max(0, Math.floor(cy - ry));
    const maxY = Math.min(H - 1, Math.ceil(cy + ry));
    const spanX = Math.ceil(rx);
    for (let y = minY; y <= maxY; y++) {
      const dy = (y - cy) / ry;
      const dy2 = dy * dy;
      const row = y * W;
      for (let ix = -spanX; ix <= spanX; ix++) {
        const dx = ix / rx;
        const d2 = dx * dx + dy2;
        if (d2 >= 1) continue;
        const x = (Math.floor(cx) + ix + W * 4) % W;
        height[row + x] += amp * Math.exp(-d2 * 3.0);
      }
    }
  }

  // Layer 3: Stratified fine oil-gland micro-dimples
  const cols = 156;
  const rows = 82;
  const cellH = H / rows;

  for (let gr = 0; gr < rows; gr++) {
    const vBase = (gr + 0.5) / rows;
    const sinPhi = Math.sin(vBase * Math.PI);
    const poleAtten = THREE.MathUtils.smoothstep(sinPhi, 0.08, 0.34);
    if (poleAtten <= 0.01) continue;

    const rowCols = Math.max(18, Math.round(cols * Math.max(0.24, sinPhi)));
    const localCellW = W / rowCols;

    for (let gc = 0; gc < rowCols; gc++) {
      const cx = (gc + 0.15 + rng() * 0.7) * localCellW;
      const cy = (gr + 0.15 + rng() * 0.7) * cellH;
      const baseR = 1.9 + rng() * 1.2;
      const ry = baseR;
      const rx = baseR / Math.max(0.32, sinPhi);
      const depth = (0.18 + rng() * 0.12) * poleAtten;

      const minY = Math.max(0, Math.floor(cy - ry * 1.5));
      const maxY = Math.min(H - 1, Math.ceil(cy + ry * 1.5));
      const spanX = Math.min(W >> 1, Math.ceil(rx * 1.5));

      for (let y = minY; y <= maxY; y++) {
        const dy = (y - cy) / ry;
        const dy2 = dy * dy;
        const row = y * W;
        for (let ix = -spanX; ix <= spanX; ix++) {
          const dx = ix / rx;
          const d2 = dx * dx + dy2;
          if (d2 >= 2.2) continue;
          const x = (Math.floor(cx) + ix + W * 4) % W;
          const idx = row + x;

          const pit = Math.exp(-d2 * 2.4);
          const rim = d2 > 0.48 ? Math.exp(-Math.pow(Math.sqrt(d2) - 1.05, 2) * 5.0) * 0.18 : 0;
          height[idx] += (-pit + rim) * depth;

          if (pit > 0.10) {
            const pVal = Math.min(1, pit * poleAtten);
            if (pVal > poreMask[idx]) poreMask[idx] = pVal;
          }
        }
      }
    }
  }

  const normalData = new Uint8Array(count * 4);
  const roughData = new Uint8Array(count * 4);
  const albedoData = new Uint8Array(count * 4);
  const normalStrength = 1.55;

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const yPrev = Math.max(0, y - 1);
    const yNext = Math.min(H - 1, y + 1);
    const row = y * W;
    const rowPrev = yPrev * W;
    const rowNext = yNext * W;

    // Warm golden sunlit middle belly shading smoothly toward deeper tangerine poles
    const bellyGlow = Math.exp(-Math.pow((v - 0.56) / 0.30, 2));
    const poleDeep = 1 - Math.sin(v * Math.PI);

    for (let x = 0; x < W; x++) {
      const idx = row + x;
      const xPrev = (x - 1 + W) % W;
      const xNext = (x + 1) % W;

      const dhdx = (height[row + xNext] - height[row + xPrev]) * normalStrength;
      const dhdy = (height[rowNext + x] - height[rowPrev + x]) * normalStrength;

      let nx = -dhdx;
      let ny = -dhdy;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);

      const o = idx * 4;
      normalData[o]     = Math.round((nx * inv * 0.5 + 0.5) * 255);
      normalData[o + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      normalData[o + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      normalData[o + 3] = 255;

      // Velvety satin roughness (0.30 waxy crowns .. 0.46 micro-dimples)
      const pm = poreMask[idx];
      const roughVal = THREE.MathUtils.clamp(0.30 + pm * 0.16, 0.28, 0.48);
      const rByte = Math.round(roughVal * 255);
      roughData[o] = rByte;
      roughData[o + 1] = rByte;
      roughData[o + 2] = rByte;
      roughData[o + 3] = 255;

      // Subtle warm orange pores (<5% shift — zero dark gritty dots)
      const mottle = Math.sin((x / W) * Math.PI * 8 + v * 5.0) * 0.015;
      let ar = 252 - pm * 10 - poleDeep * 10 + mottle * 90;
      let ag = 238 + bellyGlow * 14 - pm * 18 - poleDeep * 34 + mottle * 110;
      let ab = 214 + bellyGlow * 12 - pm * 18 - poleDeep * 26;

      // Delicate warm-olive calyx halo right at top rim
      const craterTint = v > 0.93 ? THREE.MathUtils.smoothstep(v, 0.93, 0.995) * 0.24 : 0;
      ar = THREE.MathUtils.lerp(ar, 206, craterTint);
      ag = THREE.MathUtils.lerp(ag, 196, craterTint);
      ab = THREE.MathUtils.lerp(ab, 138, craterTint);

      albedoData[o]     = Math.round(THREE.MathUtils.clamp(ar, 0, 255));
      albedoData[o + 1] = Math.round(THREE.MathUtils.clamp(ag, 0, 255));
      albedoData[o + 2] = Math.round(THREE.MathUtils.clamp(ab, 0, 255));
      albedoData[o + 3] = 255;
    }
  }

  const configureTex = (data, isSRGB) => {
    const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(1, 1);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  cachedMandarinMaps = {
    albedoTex: configureTex(albedoData, true),
    normalTex: configureTex(normalData, false),
    roughnessTex: configureTex(roughData, false)
  };
  return cachedMandarinMaps;
}

/**
 * Generates natural rich-green citrus leaf albedo + subtle delicate vein bump maps.
 */
function createLeafMaps() {
  if (cachedLeafMaps) return cachedLeafMaps;

  const W = 256;
  const H = 512;
  const rng = createRng(7719);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const cctx = colorCanvas.getContext('2d');

  // Authentic deep-to-vibrant chlorophyll citrus leaf green (no bright painted stripes)
  const bg = cctx.createLinearGradient(0, H, 0, 0);
  bg.addColorStop(0.0, '#2d7a0e');
  bg.addColorStop(0.35, '#3a9114');
  bg.addColorStop(0.72, '#479e17');
  bg.addColorStop(1.0, '#4ca619');
  cctx.fillStyle = bg;
  cctx.fillRect(0, 0, W, H);

  const sideGrad = cctx.createLinearGradient(0, 0, W, 0);
  sideGrad.addColorStop(0.0, 'rgba(18, 52, 6, 0.28)');
  sideGrad.addColorStop(0.32, 'rgba(104, 178, 36, 0.10)');
  sideGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
  sideGrad.addColorStop(0.68, 'rgba(104, 178, 36, 0.10)');
  sideGrad.addColorStop(1.0, 'rgba(18, 52, 6, 0.28)');
  cctx.fillStyle = sideGrad;
  cctx.fillRect(0, 0, W, H);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 320; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 8 + rng() * 18;
    const cg = cctx.createRadialGradient(x, y, 0, x, y, r);
    cg.addColorStop(0, rng() > 0.45 ? 'rgba(110, 184, 38, 0.08)' : 'rgba(22, 62, 8, 0.09)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    cctx.fillStyle = cg;
    cctx.beginPath();
    cctx.arc(x, y, r, 0, Math.PI * 2);
    cctx.fill();
  }

  // Faint, delicate lateral pinnate veins
  for (let i = 1; i <= 8; i++) {
    const t = i / 9;
    const yStart = H - (0.1 + t * 0.78) * H;
    const yMid = yStart - 16 - (1 - t) * 12;
    const yEnd = yStart - 44 - (1 - t) * 16;

    for (const dir of [-1, 1]) {
      const cpX = W / 2 + dir * (W * 0.24);
      const endX = W / 2 + dir * (W * (0.45 - Math.abs(t - 0.42) * 0.14));

      cctx.strokeStyle = 'rgba(143, 209, 54, 0.30)';
      cctx.lineWidth = Math.max(0.9, 2.0 - t * 0.8);
      cctx.beginPath();
      cctx.moveTo(W / 2, yStart);
      cctx.quadraticCurveTo(cpX, yMid, endX, yEnd);
      cctx.stroke();

      bctx.strokeStyle = 'rgba(66,66,66,0.48)';
      bctx.lineWidth = 2.6;
      bctx.beginPath();
      bctx.moveTo(W / 2, yStart);
      bctx.quadraticCurveTo(cpX, yMid, endX, yEnd);
      bctx.stroke();
    }
  }

  // Thin, subtle midrib
  cctx.strokeStyle = '#8fd136';
  cctx.lineCap = 'round';
  for (let s = 0; s < 16; s++) {
    const y0 = H - (s / 16) * H;
    const y1 = H - ((s + 1) / 16) * H;
    cctx.lineWidth = Math.max(1.0, 5.2 * (1 - s / 17.5));
    cctx.beginPath();
    cctx.moveTo(W / 2, y0);
    cctx.lineTo(W / 2, y1);
    cctx.stroke();

    bctx.strokeStyle = '#c8c8c8';
    bctx.lineWidth = Math.max(1.4, 6.2 * (1 - s / 17.5));
    bctx.beginPath();
    bctx.moveTo(W / 2, y0);
    bctx.lineTo(W / 2, y1);
    bctx.stroke();
  }

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = 4;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.colorSpace = THREE.NoColorSpace;

  cachedLeafMaps = { colorTex, bumpTex };
  return cachedLeafMaps;
}

/**
 * Builds the sleek lanceolate citrus leaf starting from the upper tip node of the
 * curved twig and arching closely over the upper-right shoulder of the mandarin
 * down toward the cleft between fruits (matching images.jpg).
 */
function createBotanicalLeafMesh(leafMaps) {
  const segLen = 48;
  const segWid = 24;
  const positions = new Float32Array((segLen + 1) * (segWid + 1) * 3);
  const uvs = new Float32Array((segLen + 1) * (segWid + 1) * 2);
  const indices = [];

  // Tip node at (-0.15, 0.43, 0.02), gracefully hugging upper-right shoulder into cleft
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 0.43, 0.02),
    new THREE.Vector3(0.26, 0.34, 0.08),
    new THREE.Vector3(0.74, 0.12, 0.12),
    new THREE.Vector3(1.06, -0.12, 0.12),
    new THREE.Vector3(1.26, -0.36, 0.09)
  ]);

  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const norm = new THREE.Vector3();
  let vi = 0;
  let ui = 0;

  for (let i = 0; i <= segLen; i++) {
    const v = i / segLen;
    spine.getPoint(v, pt);
    spine.getTangent(v, tan).normalize();

    // Broad sleek blade tilted gently toward front-top camera
    const faceTarget = new THREE.Vector3(0.20, 0.55, 0.82).normalize();
    side.crossVectors(tan, faceTarget);
    if (side.lengthSq() < 0.0001) side.set(0, 1, 0);
    side.normalize();
    norm.crossVectors(side, tan).normalize();
    if (norm.z < 0) norm.negate();

    // Sleek narrow-lanceolate profile (max halfW ~ 0.23)
    let halfW;
    if (v < 0.08) {
      halfW = 0.024 + (v / 0.08) * 0.068;
    } else {
      const b = (v - 0.08) / 0.92;
      const curve = Math.sin(Math.pow(b, 0.78) * Math.PI);
      halfW = 0.07 * (1 - b) + 0.225 * curve;
      if (b > 0.88) {
        const tipT = (b - 0.88) / 0.12;
        halfW *= Math.max(0, 1 - tipT * tipT * 0.94);
      }
    }

    for (let j = 0; j <= segWid; j++) {
      const u = j / segWid;
      const s = u * 2 - 1;
      const absS = Math.abs(s);

      const vFold = absS * 0.048 * (1 - v * 0.25);
      const edgeCurl = -Math.pow(absS, 2.6) * 0.028;
      const offsetN = vFold + edgeCurl;

      let px = pt.x + side.x * s * halfW + norm.x * offsetN;
      let py = pt.y + side.y * s * halfW + norm.y * offsetN;
      let pz = pt.z + side.z * s * halfW + norm.z * offsetN;

      // Analytical ellipsoid clearance guard over fruit shoulder (rx=1.28, ry=1.02)
      const fy = py + 0.92 * 0.83;
      const eDist = (px / 1.28) ** 2 + (fy / 1.02) ** 2 + (pz / 1.28) ** 2;
      if (v > 0.12 && eDist < 1.0) {
        const push = 1 / Math.sqrt(Math.max(0.25, eDist));
        px *= push;
        py = fy * push - 0.92 * 0.83;
        pz *= push;
      }

      positions[vi++] = px;
      positions[vi++] = py;
      positions[vi++] = pz;
      uvs[ui++] = u;
      uvs[ui++] = v;
    }
  }

  for (let i = 0; i < segLen; i++) {
    for (let j = 0; j < segWid; j++) {
      const a = i * (segWid + 1) + j;
      const b = (i + 1) * (segWid + 1) + j;
      const c = (i + 1) * (segWid + 1) + (j + 1);
      const d = i * (segWid + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshPhysicalMaterial({
    map: leafMaps.colorTex,
    bumpMap: leafMaps.bumpTex,
    bumpScale: 0.015,
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.48,
    clearcoatRoughness: 0.28,
    sheen: 0.18,
    sheenColor: new THREE.Color('#a4dc48'),
    side: THREE.DoubleSide,
    envMapIntensity: 0.85
  });

  return new THREE.Mesh(geo, mat);
}

/**
 * Generates geometry-locked 1024x512 PBR maps for the whole peeled 10-segment mandarin:
 * creamy-white fibrous albedo pith inside the 10 meridional seams, polar hollow core,
 * and organic lacy fiber web (~26% coverage) over luminous juicy orange segment backs.
 */
function createWholePeeledMaps() {
  if (cachedWholePeeledMaps) return cachedWholePeeledMaps;

  const W = 1024;
  const H = 512;
  const count = W * H;
  const albedoData = new Uint8Array(count * 4);
  const roughData = new Uint8Array(count * 4);
  const pithMask = new Float32Array(count);
  const height = new Float32Array(count);

  const hash2 = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const sinPhi = Math.sin(v * Math.PI);
    // Polar hollow core pith concentration
    const coreTop = THREE.MathUtils.smoothstep(v, 0.84, 0.96);
    const coreBot = THREE.MathUtils.smoothstep(1 - v, 0.86, 0.98);
    const corePith = Math.max(coreTop, coreBot) * 0.95;

    const row = y * W;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const theta = u * Math.PI * 2;
      // Match exact thetaMod used on 3D SphereGeometry UV vertices!
      const thetaMod = theta + 0.03 * Math.sin(theta * 2) + 0.02 * Math.cos(theta * 3);
      const lobeSin = Math.abs(Math.sin(5 * thetaMod));

      // Crisp creamy-white pith filling each of the 10 segment grooves
      const seamPith = Math.pow(Math.max(0, 1 - lobeSin / 0.23), 1.45) * 0.92;

      // Multi-frequency ridged lacy fiber web (~26% delicate coverage across orange backs)
      const w1 = Math.sin(theta * 14 + Math.sin(v * 18) * 1.4 + v * 12);
      const w2 = Math.cos(theta * 23 - Math.cos(v * 27) * 1.2 - v * 19);
      const w3 = Math.sin(theta * 37 + v * 31 + w1 * 0.9);
      const ridgeA = Math.pow(Math.max(0, 1 - Math.abs(w1 + w2 * 0.45) * 2.15), 2.8);
      const ridgeB = Math.pow(Math.max(0, 1 - Math.abs(w2 - w3 * 0.55) * 2.65), 3.4);
      // Slight longitudinal strand bias near the upper crown
      const strandBias = THREE.MathUtils.smoothstep(v, 0.52, 0.90) * 0.35 + 0.55;
      const lace = Math.min(0.88, (ridgeA * 0.62 + ridgeB * 0.52) * strandBias);

      // Subtle vertical juice-vesicle streaks along orange flesh
      const vesicle =
        Math.sin(theta * 92 + Math.sin(v * 40) * 0.8) * 0.04 +
        Math.cos(v * 140 + theta * 28) * 0.03 +
        (hash2(x * 0.5, y * 0.5) - 0.5) * 0.05;

      const pith = THREE.MathUtils.clamp(Math.max(corePith, seamPith, lace * (0.4 + sinPhi * 0.6)), 0, 1);
      const idx = row + x;
      pithMask[idx] = pith;
      height[idx] = pith * 0.42 + vesicle * 0.45;

      // Vibrant juicy orange flesh (#FA7C0A .. #FFA01E) blending cleanly into #FFF4E2 pith
      const belly = Math.sin(v * Math.PI);
      const fleshR = 250 + vesicle * 28;
      const fleshG = 122 + belly * 34 + vesicle * 55;
      const fleshB = 10 + belly * 12 + vesicle * 20;

      const ar = THREE.MathUtils.lerp(fleshR, 255, pith);
      const ag = THREE.MathUtils.lerp(fleshG, 244, pith);
      const ab = THREE.MathUtils.lerp(fleshB, 226, pith);

      const o = idx * 4;
      albedoData[o]     = Math.round(THREE.MathUtils.clamp(ar, 0, 255));
      albedoData[o + 1] = Math.round(THREE.MathUtils.clamp(ag, 0, 255));
      albedoData[o + 2] = Math.round(THREE.MathUtils.clamp(ab, 0, 255));
      albedoData[o + 3] = 255;

      // Matte white pith (0.84) vs glossy juicy orange membrane (0.35)
      const rByte = Math.round(THREE.MathUtils.lerp(0.35, 0.84, pith) * 255);
      roughData[o] = rByte;
      roughData[o + 1] = rByte;
      roughData[o + 2] = rByte;
      roughData[o + 3] = 255;
    }
  }

  const normalData = new Uint8Array(count * 4);
  const strength = 2.6;
  for (let y = 0; y < H; y++) {
    const yp = Math.max(0, y - 1);
    const yn = Math.min(H - 1, y + 1);
    const row = y * W;
    for (let x = 0; x < W; x++) {
      const xp = (x - 1 + W) % W;
      const xn = (x + 1) % W;
      const dhdx = (height[row + xn] - height[row + xp]) * strength;
      const dhdy = (height[yn * W + x] - height[yp * W + x]) * strength;
      let nx = -dhdx;
      let ny = -dhdy;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const o = (row + x) * 4;
      normalData[o]     = Math.round((nx * inv * 0.5 + 0.5) * 255);
      normalData[o + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      normalData[o + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      normalData[o + 3] = 255;
    }
  }

  const makeTex = (arr, isSRGB) => {
    const tex = new THREE.DataTexture(arr, W, H, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  cachedWholePeeledMaps = {
    albedoTex: makeTex(albedoData, true),
    normalTex: makeTex(normalData, false),
    roughnessTex: makeTex(roughData, false)
  };
  return cachedWholePeeledMaps;
}

/**
 * Builds the Hero right-hand whole peeled 10-segment mandarin tilted forward-right,
 * exposing the rosette of 10 plump lobes, deep grooves, hollow core & lacy white pith.
 */
function buildWholePeeledMandarin() {
  const maps = createWholePeeledMaps();
  const geo = new THREE.SphereGeometry(1.04, 160, 112);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;

    // Derive theta directly from UV so 3D grooves match pith texture seams 1:1
    const u = uv.getX(i);
    const theta = u * Math.PI * 2;
    const thetaMod = theta + 0.03 * Math.sin(theta * 2) + 0.02 * Math.cos(theta * 3);
    const lobe = Math.pow(Math.abs(Math.sin(5 * thetaMod)), 0.42);
    const sinPhi = Math.sqrt(Math.max(0, 1 - ny * ny));
    const radial = THREE.MathUtils.lerp(1.0, 0.87 + 0.14 * lobe, Math.pow(sinPhi, 0.45));

    x *= radial;
    z *= radial;
    y *= 0.82;

    // Flattened bottom resting base + deep central hollow core pits
    const rHoriz = Math.hypot(nx, nz);
    if (ny < -0.58) {
      const t = (-ny - 0.58) / 0.42;
      y += t * t * 0.10;
    }
    if (ny > 0.25) {
      y -= Math.exp(-rHoriz * rHoriz * 13) * 0.28;
    }
    if (ny < -0.25) {
      y += Math.exp(-rHoriz * rHoriz * 13) * 0.18;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshPhysicalMaterial({
    map: maps.albedoTex,
    normalMap: maps.normalTex,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: maps.roughnessTex,
    roughness: 0.90,
    metalness: 0.0,
    clearcoat: 0.26,
    clearcoatRoughness: 0.34,
    sheen: 0.32,
    sheenColor: new THREE.Color('#ffd39a'),
    emissive: new THREE.Color('#c85404'),
    emissiveIntensity: 0.08,
    envMapIntensity: 0.85
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(1.20, -0.14, 0.14);
  mesh.rotation.set(0.46, 0.16, -0.26);
  return mesh;
}

/**
 * Generates saturated amber-orange PBR maps for the 2 foreground D-wedge gajos:
 * rich juicy pulp (#F56E04..#FFA21A), subtle radiating vesicles, and a thin delicate
 * creamy-white pith rim strictly along the straight inner chord (u ≈ 0.5).
 */
function createSegmentPBRMaps() {
  if (cachedSegmentMaps) return cachedSegmentMaps;

  const S = 512;
  const rng = createRng(8841);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = S;
  albedoCanvas.height = S;
  const actx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = S;
  bumpCanvas.height = S;
  const bctx = bumpCanvas.getContext('2d');

  // Rich saturated tangerine-orange pulp base (never pale yellow)
  const pulpGrad = actx.createLinearGradient(0, 0, S, 0);
  pulpGrad.addColorStop(0.0, '#ff9814');
  pulpGrad.addColorStop(0.26, '#f56e04');
  pulpGrad.addColorStop(0.5, '#ff8e10');
  pulpGrad.addColorStop(0.74, '#f56e04');
  pulpGrad.addColorStop(1.0, '#ff9814');
  actx.fillStyle = pulpGrad;
  actx.fillRect(0, 0, S, S);

  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, S, S);

  // Subtle radiating spindle juice sacs
  for (let i = 0; i < 640; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const len = 18 + rng() * 32;
    const wid = 3.0 + rng() * 3.8;
    const angle = (rng() - 0.5) * 0.44 + ((y / S) - 0.5) * 0.52;

    actx.save();
    actx.translate(x, y);
    actx.rotate(angle);
    const vGrad = actx.createLinearGradient(-len / 2, 0, len / 2, 0);
    vGrad.addColorStop(0.0, 'rgba(255, 198, 86, 0.24)');
    vGrad.addColorStop(0.4, rng() > 0.35 ? 'rgba(255, 162, 26, 0.62)' : 'rgba(220, 88, 4, 0.50)');
    vGrad.addColorStop(1.0, 'rgba(255, 190, 74, 0.20)');
    actx.fillStyle = vGrad;
    actx.beginPath();
    actx.ellipse(0, 0, len / 2, wid / 2, 0, 0, Math.PI * 2);
    actx.fill();
    actx.restore();

    bctx.save();
    bctx.translate(x, y);
    bctx.rotate(angle);
    bctx.fillStyle = 'rgba(210, 210, 210, 0.35)';
    bctx.beginPath();
    bctx.ellipse(0, 0, len / 2, wid / 2, 0, 0, Math.PI * 2);
    bctx.fill();
    bctx.restore();
  }

  // Thin delicate creamy-white pith rim strictly along straight inner chord (u ≈ 0.5)
  const rimGrad = actx.createLinearGradient(S * 0.5 - 38, 0, S * 0.5 + 38, 0);
  rimGrad.addColorStop(0.0, 'rgba(255, 242, 218, 0)');
  rimGrad.addColorStop(0.5, 'rgba(255, 242, 218, 0.88)');
  rimGrad.addColorStop(1.0, 'rgba(255, 242, 218, 0)');
  actx.fillStyle = rimGrad;
  actx.fillRect(S * 0.5 - 38, 0, 76, S);

  // Subtle hair-thin pith threads tapering lightly from inner chord onto cheeks
  actx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    const x0 = S * 0.5 + (rng() - 0.5) * 26;
    const y0 = rng() * S;
    const dir = rng() > 0.5 ? 1 : -1;
    const span = 28 + rng() * 68;
    actx.strokeStyle = `rgba(255, 242, 218, ${(0.22 + rng() * 0.28).toFixed(2)})`;
    actx.lineWidth = 0.8 + rng() * 1.4;
    actx.beginPath();
    actx.moveTo(x0, y0);
    actx.quadraticCurveTo(x0 + dir * span * 0.5, y0 + (rng() - 0.5) * 32, x0 + dir * span, y0 + (rng() - 0.5) * 44);
    actx.stroke();
  }

  const bImg = bctx.getImageData(0, 0, S, S).data;
  const aImg = actx.getImageData(0, 0, S, S).data;
  const normalData = new Uint8Array(S * S * 4);
  const roughData = new Uint8Array(S * S * 4);

  for (let y = 0; y < S; y++) {
    const yp = Math.max(0, y - 1);
    const yn = Math.min(S - 1, y + 1);
    for (let x = 0; x < S; x++) {
      const xp = (x - 1 + S) % S;
      const xn = (x + 1) % S;
      const hL = bImg[(y * S + xp) * 4] / 255;
      const hR = bImg[(y * S + xn) * 4] / 255;
      const hD = bImg[(yp * S + x) * 4] / 255;
      const hU = bImg[(yn * S + x) * 4] / 255;

      let nx = (hL - hR) * 2.0;
      let ny = (hD - hU) * 2.0;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const o = (y * S + x) * 4;
      normalData[o]     = Math.round((nx * inv * 0.5 + 0.5) * 255);
      normalData[o + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      normalData[o + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      normalData[o + 3] = 255;

      const blue = aImg[o + 2] / 255;
      const rb = Math.round(THREE.MathUtils.clamp(0.28 + blue * 0.54, 0.26, 0.82) * 255);
      roughData[o] = rb;
      roughData[o + 1] = rb;
      roughData[o + 2] = rb;
      roughData[o + 3] = 255;
    }
  }

  const albedoTex = new THREE.CanvasTexture(albedoCanvas);
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.wrapS = THREE.RepeatWrapping;
  albedoTex.wrapT = THREE.ClampToEdgeWrapping;

  const makeLinTex = (arr) => {
    const tex = new THREE.DataTexture(arr, S, S, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.colorSpace = THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  cachedSegmentMaps = {
    albedoTex,
    normalTex: makeLinTex(normalData),
    roughnessTex: makeLinTex(roughData)
  };
  return cachedSegmentMaps;
}

/**
 * Closed 56x36 parametric plump rounded D-wedge mandarin gajo (blunt pillowy ends,
 * straight inner chord at theta=π / u=0.5, arched outer D-back at theta=0 / u=0).
 */
function createSegmentGeometry() {
  const segArc = 56;
  const segRing = 36;
  const positions = new Float32Array((segArc + 1) * (segRing + 1) * 3);
  const uvs = new Float32Array((segArc + 1) * (segRing + 1) * 2);
  const indices = [];

  let vi = 0;
  let ui = 0;

  for (let i = 0; i <= segArc; i++) {
    const v = i / segArc;
    const phi = v * Math.PI;
    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);

    // Broadly rounded blunt pillowy ends along X
    const x = Math.sign(cosPhi) * Math.pow(Math.abs(cosPhi), 0.78) * 0.50;
    const yHalf = 0.22 * Math.pow(sinPhi, 0.65);
    const archBow = -0.06 * cosPhi * cosPhi;
    const zScale = 0.16 * Math.pow(sinPhi, 0.72);

    for (let j = 0; j <= segRing; j++) {
      const u = j / segRing;
      const theta = u * Math.PI * 2;
      const s = Math.cos(theta); // -1 = straight chord bottom, +1 = curved outer arch top

      const y = s * yHalf + (s > 0 ? 0.04 * sinPhi : 0) + archBow;
      const z = Math.sin(theta) * zScale * (0.48 + 0.52 * ((s + 1) * 0.5));

      positions[vi++] = x;
      positions[vi++] = y;
      positions[vi++] = z;
      uvs[ui++] = u;
      uvs[ui++] = v;
    }
  }

  for (let i = 0; i < segArc; i++) {
    for (let j = 0; j < segRing; j++) {
      const a = i * (segRing + 1) + j;
      const b = (i + 1) * (segRing + 1) + j;
      const c = (i + 1) * (segRing + 1) + (j + 1);
      const d = i * (segRing + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Places the 2 plump rounded D-wedge gajos in the Hero foreground matching images.jpg:
 * - gajoFront resting flat on its straight inner chord in front-center
 * - gajoLeft resting on its curved outer belly tilted up-right behind/left
 */
function buildPeeledSegmentsGroup() {
  const maps = createSegmentPBRMaps();
  const geo = createSegmentGeometry();
  const mat = new THREE.MeshPhysicalMaterial({
    map: maps.albedoTex,
    normalMap: maps.normalTex,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: maps.roughnessTex,
    roughness: 0.78,
    metalness: 0.0,
    clearcoat: 0.36,
    clearcoatRoughness: 0.30,
    sheen: 0.30,
    sheenColor: new THREE.Color('#ffbe66'),
    emissive: new THREE.Color('#c85404'),
    emissiveIntensity: 0.10,
    envMapIntensity: 0.88
  });

  const group = new THREE.Group();

  const gajoFront = new THREE.Mesh(geo, mat);
  gajoFront.position.set(-0.08, -0.78, 1.24);
  gajoFront.rotation.set(0.08, -0.10, 0.0);
  gajoFront.scale.setScalar(1.04);
  group.add(gajoFront);

  const gajoLeft = new THREE.Mesh(geo, mat);
  gajoLeft.position.set(-0.78, -0.73, 0.92);
  gajoLeft.rotation.set(0.24, 0.36, 2.58);
  gajoLeft.scale.setScalar(1.00);
  group.add(gajoLeft);

  return group;
}

/**
 * Generates a soft warm-amber bounced contact shadow texture.
 */
function createContactShadowTexture() {
  if (cachedShadowTex) return cachedShadowTex;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(16, 22, 14, 0.68)');
  g.addColorStop(0.36, 'rgba(84, 38, 12, 0.30)');
  g.addColorStop(0.70, 'rgba(16, 28, 18, 0.08)');
  g.addColorStop(1.0, 'rgba(12, 28, 18, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  cachedShadowTex = new THREE.CanvasTexture(canvas);
  return cachedShadowTex;
}

/**
 * Builds the velvety-satin whole unpeeled mandarin with slender curved twig
 * and sleek shoulder-hugging lanceolate leaf (matching images.jpg).
 */
function buildMandarinRig(pbrMaps, leafMaps, initialPreset) {
  const rootGroup = new THREE.Group();

  const fruitGeo = new THREE.SphereGeometry(FRUIT_RADIUS, 128, 96);
  const pos = fruitGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;

    const phi = Math.acos(THREE.MathUtils.clamp(ny, -1, 1));
    const theta = Math.atan2(nz, nx);
    const sinPhi = Math.sin(phi);

    // Subtle organic lobing & smooth cushion skin
    const lobe = 0.008 * Math.cos(theta * 10) * Math.pow(sinPhi, 2);
    const shoulderMask = Math.exp(-Math.pow((ny - 0.80) / 0.14, 2));
    const wrinkle = shoulderMask * 0.007 * Math.sin(theta * 13 + 0.5);
    const pebble = 0.0035 * Math.sin(nx * 17 + ny * 11) * Math.cos(nz * 15);

    const radialScale = 1 + lobe + wrinkle + pebble;
    x *= radialScale;
    z *= radialScale;

    // Gentle cushion flattening at resting bottom & neat top calyx crater
    if (ny < -0.58) {
      const t = (-ny - 0.58) / 0.42;
      y += t * t * 0.13;
    }
    const rHoriz = Math.hypot(nx, nz);
    if (ny > 0.35) {
      y -= Math.exp(-rHoriz * rHoriz * 12) * 0.16;
    }
    if (ny < -0.35) {
      y += Math.exp(-rHoriz * rHoriz * 18) * 0.07;
    }

    pos.setXYZ(i, x, y, z);
  }
  fruitGeo.computeVertexNormals();

  const fruitMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialPreset.color),
    map: pbrMaps.albedoTex,
    normalMap: pbrMaps.normalTex,
    normalScale: new THREE.Vector2(initialPreset.normal, initialPreset.normal),
    roughnessMap: pbrMaps.roughnessTex,
    roughness: 0.95,
    metalness: 0.0,
    clearcoat: initialPreset.clearcoat,
    clearcoatRoughness: 0.36,
    clearcoatNormalMap: pbrMaps.normalTex,
    clearcoatNormalScale: new THREE.Vector2(initialPreset.normal * 0.72, initialPreset.normal * 0.72),
    sheen: 0.24,
    sheenColor: new THREE.Color('#ffbe66'),
    envMapIntensity: 0.88
  });

  const fruitMesh = new THREE.Mesh(fruitGeo, fruitMat);
  fruitMesh.scale.set(initialPreset.scaleXZ, initialPreset.scaleY, initialPreset.scaleXZ);
  rootGroup.add(fruitMesh);

  // Calyx, slender twig curving up-left, and shoulder-hugging lanceolate leaf attached near tip node
  const topGroup = new THREE.Group();
  topGroup.position.set(0, 0.92 * initialPreset.scaleY, 0);

  const calyxMat = new THREE.MeshStandardMaterial({
    color: '#4a8c16',
    roughness: 0.62,
    metalness: 0.0
  });

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.16;
    const sepalGeo = new THREE.ConeGeometry(0.068, 0.19, 7);
    sepalGeo.scale(1.0, 1.0, 0.36);
    const sepal = new THREE.Mesh(sepalGeo, calyxMat);
    sepal.position.set(Math.cos(angle) * 0.085, 0.014, Math.sin(angle) * 0.085);
    sepal.rotation.y = -angle + Math.PI / 2;
    sepal.rotation.x = Math.PI * 0.45;
    topGroup.add(sepal);
  }

  const receptacle = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.098, 0.05, 16), calyxMat);
  receptacle.position.y = 0.012;
  topGroup.add(receptacle);

  // Slender green twig curving gently up-left
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.01, 0.0),
    new THREE.Vector3(-0.05, 0.18, 0.01),
    new THREE.Vector3(-0.13, 0.36, 0.02),
    new THREE.Vector3(-0.18, 0.46, 0.02)
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 18, 0.028, 12, false);
  const sPos = stemGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const vx = sPos.getX(i);
    const vy = sPos.getY(i);
    const vz = sPos.getZ(i);
    const t = THREE.MathUtils.clamp(vy / 0.46, 0, 1);
    const ctr = stemCurve.getPoint(t);
    const flare = t > 0.78 ? 1.0 + (t - 0.78) * 1.6 : 1.0;
    sPos.setXYZ(i, ctr.x + (vx - ctr.x) * flare, vy, ctr.z + (vz - ctr.z) * flare);
  }
  stemGeo.computeVertexNormals();

  const stemMesh = new THREE.Mesh(
    stemGeo,
    new THREE.MeshStandardMaterial({ color: '#458714', roughness: 0.64, metalness: 0.0 })
  );
  topGroup.add(stemMesh);

  // Pale-green cut tip on upper twig end
  const cutTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.012, 14),
    new THREE.MeshStandardMaterial({ color: '#b7d96c', roughness: 0.72, metalness: 0.0 })
  );
  cutTip.position.set(-0.182, 0.464, 0.02);
  cutTip.rotation.set(0.18, 0.08, 0.48);
  topGroup.add(cutTip);

  // Sleek lanceolate leaf hugging the upper-right shoulder
  const leafMesh = createBotanicalLeafMesh(leafMaps);
  topGroup.add(leafMesh);

  rootGroup.add(topGroup);
  return { rootGroup, fruitMesh, fruitMat, topGroup, leafMesh };
}

/**
 * Shared studio stage factory with PMREM lighting, smooth pointer drag inertia,
 * ResizeObserver responsiveness, and off-screen IntersectionObserver pausing.
 */
function createCitrusStage(canvasEl, fallbackEl, options) {
  const {
    initialPreset = VARIETY_PRESETS.murcott,
    isHeroTrio = false,
    cameraZ = 6.35,
    fov = 35,
    shadowSize = [5.2, 3.8],
    shadowPos = [0.04, -0.99, 0.24],
    autoSpinSpeed = 0.0022,
    floatAmp = 0.032
  } = options;

  const wrapper = canvasEl?.parentElement;
  if (!canvasEl || !wrapper) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
  } catch (err) {
    wrapper.classList.add('is-fallback');
    if (fallbackEl) fallbackEl.hidden = false;
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.environment = createStudioEnvironment(renderer);

  const initialW = wrapper.clientWidth || 360;
  const initialH = wrapper.clientHeight || 360;
  const camera = new THREE.PerspectiveCamera(fov, initialW / initialH, 0.1, 50);
  camera.position.set(0, 0.28, cameraZ);
  camera.lookAt(0, -0.06, 0);
  renderer.setSize(initialW, initialH, false);

  const hemi = new THREE.HemisphereLight(0xfff9ee, 0x16301f, 0.58);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff3de, 1.85);
  keyLight.position.set(-4.0, 5.5, 4.8);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xdaf3de, 0.78);
  fillLight.position.set(5.2, 1.6, 4.4);
  scene.add(fillLight);

  const rimLight = new THREE.PointLight(0xffa44c, 1.9, 16);
  rimLight.position.set(4.0, 3.0, -3.5);
  scene.add(rimLight);

  const pbrMaps = createMandarinPBRMaps();
  const leafMaps = createLeafMaps();
  const turntable = new THREE.Group();
  scene.add(turntable);

  const rig = buildMandarinRig(pbrMaps, leafMaps, initialPreset);
  if (isHeroTrio) {
    rig.rootGroup.position.set(-1.06, -0.08, -0.18);
    turntable.scale.setScalar(0.74);
    turntable.add(buildWholePeeledMandarin());
    turntable.add(buildPeeledSegmentsGroup());
  } else {
    rig.rootGroup.position.set(-0.14, -0.06, 0);
    turntable.scale.setScalar(0.95);
  }
  turntable.add(rig.rootGroup);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    opacity: 0.40,
    depthWrite: false
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(shadowSize[0], shadowSize[1]), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(shadowPos[0], shadowPos[1], shadowPos[2]);
  turntable.add(shadowMesh);

  const target = {
    color: new THREE.Color(initialPreset.color),
    scaleXZ: initialPreset.scaleXZ,
    scaleY: initialPreset.scaleY,
    normal: initialPreset.normal,
    clearcoat: initialPreset.clearcoat
  };

  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let velX = 0;
  let velY = 0;
  let targetTiltX = isHeroTrio ? 0.12 : 0.10;
  let targetTiltZ = 0;
  let isVisible = true;
  let rafId = null;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const onPointerDown = (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    wrapper.classList.add('is-dragging');
    try {
      canvasEl.setPointerCapture(e.pointerId);
    } catch (_) {
      // ignore
    }
  };

  const onPointerMove = (e) => {
    if (isDragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.0085;
      velX = dy * 0.0055;
      turntable.rotation.y += velY;
      turntable.rotation.x = THREE.MathUtils.clamp(turntable.rotation.x + velX, -0.35, 0.58);
    } else {
      const rect = wrapper.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        targetTiltX = (isHeroTrio ? 0.12 : 0.10) + ny * 0.10;
        targetTiltZ = -nx * 0.04;
      }
    }
  };

  const onPointerUp = (e) => {
    isDragging = false;
    wrapper.classList.remove('is-dragging');
    try {
      canvasEl.releasePointerCapture(e.pointerId);
    } catch (_) {
      // ignore
    }
  };

  const onPointerLeave = () => {
    if (!isDragging) {
      targetTiltX = isHeroTrio ? 0.12 : 0.10;
      targetTiltZ = 0;
    }
  };

  canvasEl.addEventListener('pointerdown', onPointerDown);
  canvasEl.addEventListener('pointermove', onPointerMove);
  canvasEl.addEventListener('pointerup', onPointerUp);
  canvasEl.addEventListener('pointercancel', onPointerUp);
  wrapper.addEventListener('pointerleave', onPointerLeave);

  const handleResize = () => {
    const w = wrapper.clientWidth;
    const h = wrapper.clientHeight;
    if (w < 10 || h < 10) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  const resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
  if (resizeObs) resizeObs.observe(wrapper);
  window.addEventListener('resize', handleResize);

  const visObs =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              isVisible = entry.isIntersecting;
              if (isVisible && !rafId) {
                renderLoop(performance.now());
              }
            });
          },
          { threshold: 0.05 }
        )
      : null;
  if (visObs) visObs.observe(wrapper);

  turntable.rotation.set(targetTiltX, isHeroTrio ? -0.06 : -0.14, 0);

  /* Movimiento ligado al scroll (solo Hero): al bajar, el trío gira, se eleva
     levemente y se aleja, sumándose a la inercia del arrastre y al giro idle. */
  const baseScale = turntable.scale.x;
  const scrollLinked = isHeroTrio && !reducedMotion;
  let scrollTarget = 0;
  let scrollCurrent = 0;
  let scrollApplied = 0;
  if (scrollLinked) {
    const readScroll = () => {
      const vh = window.innerHeight || 1;
      scrollTarget = THREE.MathUtils.clamp(window.scrollY / vh, 0, 1);
    };
    window.addEventListener('scroll', readScroll, { passive: true });
    readScroll();
    scrollCurrent = scrollApplied = scrollTarget;
  }

  const renderFrame = (timeMs) => {
    const t = timeMs * 0.001;
    const floatY = reducedMotion ? 0 : Math.sin(t * 1.15) * floatAmp;
    turntable.position.y = floatY;

    if (scrollLinked) {
      scrollCurrent = THREE.MathUtils.lerp(scrollCurrent, scrollTarget, 0.09);
      turntable.rotation.y += (scrollCurrent - scrollApplied) * 2.6;
      scrollApplied = scrollCurrent;
      const eased = scrollCurrent * scrollCurrent * (3 - 2 * scrollCurrent);
      turntable.position.y += eased * 0.42;
      turntable.position.x = eased * 0.18;
      turntable.scale.setScalar(baseScale * (1 - eased * 0.12));
    }

    const k = 0.085;
    rig.fruitMesh.scale.x = THREE.MathUtils.lerp(rig.fruitMesh.scale.x, target.scaleXZ, k);
    rig.fruitMesh.scale.y = THREE.MathUtils.lerp(rig.fruitMesh.scale.y, target.scaleY, k);
    rig.fruitMesh.scale.z = THREE.MathUtils.lerp(rig.fruitMesh.scale.z, target.scaleXZ, k);
    rig.fruitMat.color.lerp(target.color, k);
    rig.fruitMat.clearcoat = THREE.MathUtils.lerp(rig.fruitMat.clearcoat, target.clearcoat, k);

    const nCurr = THREE.MathUtils.lerp(rig.fruitMat.normalScale.x, target.normal, k);
    rig.fruitMat.normalScale.set(nCurr, nCurr);
    rig.fruitMat.clearcoatNormalScale.set(nCurr * 0.72, nCurr * 0.72);

    rig.topGroup.position.y = 0.92 * rig.fruitMesh.scale.y;

    if (!reducedMotion) {
      rig.leafMesh.rotation.z = Math.sin(t * 1.2) * 0.014;
    }

    if (!isDragging) {
      velX *= 0.92;
      velY *= 0.92;
      const idleSpin = reducedMotion ? 0 : autoSpinSpeed;
      turntable.rotation.y += idleSpin + velY;
      turntable.rotation.x = THREE.MathUtils.lerp(
        turntable.rotation.x + velX,
        targetTiltX + (scrollLinked ? scrollCurrent * 0.22 : 0),
        0.055
      );
      turntable.rotation.z = THREE.MathUtils.lerp(turntable.rotation.z, targetTiltZ, 0.055);
    }

    renderer.render(scene, camera);
  };

  function renderLoop(now) {
    if (!isVisible) {
      rafId = null;
      return;
    }
    renderFrame(now);
    rafId = window.requestAnimationFrame(renderLoop);
  }

  renderFrame(performance.now());
  rafId = window.requestAnimationFrame(renderLoop);

  return {
    setVariety(key) {
      const preset = VARIETY_PRESETS[key];
      if (!preset) return;
      target.color.set(preset.color);
      target.scaleXZ = preset.scaleXZ;
      target.scaleY = preset.scaleY;
      target.normal = preset.normal;
      target.clearcoat = preset.clearcoat;
      velY += 0.14;
    }
  };
}

export function initHeroCitrus3D(canvasEl, fallbackEl) {
  return createCitrusStage(canvasEl, fallbackEl, {
    initialPreset: VARIETY_PRESETS.murcott,
    isHeroTrio: true,
    cameraZ: 6.35,
    fov: 35,
    shadowSize: [5.2, 3.8],
    shadowPos: [0.04, -0.99, 0.24],
    autoSpinSpeed: 0.0020,
    floatAmp: 0.028
  });
}

export function initVarietyCitrus3D(canvasEl, fallbackEl) {
  return createCitrusStage(canvasEl, fallbackEl, {
    initialPreset: VARIETY_PRESETS.criolla,
    isHeroTrio: false,
    cameraZ: 5.25,
    fov: 35,
    shadowSize: [3.6, 3.0],
    shadowPos: [-0.12, -0.98, 0.0],
    autoSpinSpeed: 0.0036,
    floatAmp: 0.042
  });
}
