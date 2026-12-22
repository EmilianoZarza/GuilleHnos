import * as THREE from './vendor/three.module.min.js';

const VARIETY_PRESETS = {
  criolla: { color: '#F28B18', scaleXZ: 1.00, scaleY: 0.83, normal: 1.65, clearcoat: 0.36 },
  murcott: { color: '#EC6E12', scaleXZ: 1.07, scaleY: 0.86, normal: 1.18, clearcoat: 0.56 },
  nova:    { color: '#D94A12', scaleXZ: 1.04, scaleY: 0.91, normal: 1.30, clearcoat: 0.52 },
  dancy:   { color: '#F37A14', scaleXZ: 0.99, scaleY: 0.76, normal: 1.42, clearcoat: 0.44 },
  encore:  { color: '#F05C0E', scaleXZ: 1.08, scaleY: 0.80, normal: 1.12, clearcoat: 0.64 }
};

const FRUIT_RADIUS = 1.32;

// Module-level texture caches so Hero and Variedades share high-res PBR maps cleanly
let cachedMandarinMaps = null;
let cachedLeafMaps = null;
let cachedSegmentMaps = null;
let cachedShadowTex = null;

/**
 * Deterministic PRNG for consistent procedural botanical textures.
 */
function createRng(seed = 4207) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Bakes a procedural studio softbox environment map via PMREMGenerator so every
 * dimple, leaf vein, and juice vesicle catches realistic soft area reflections.
 */
function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#16291e');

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

  // Warm overhead-left key softbox
  addSoftbox(7, 5, '#fff5e6', 3.2, [-4, 6, 5]);
  // Soft front-right fill softbox
  addSoftbox(8, 6, '#eef8f0', 1.35, [6, 2, 6]);
  // Golden back-right rim strip
  addSoftbox(4.5, 9, '#ffbb66', 2.4, [5, 4, -6]);
  // Subtle warm top fill
  addSoftbox(10, 10, '#fffaf0', 1.05, [0, 8, -1]);
  // Warm cream-apricot bounce floor
  addSoftbox(16, 16, '#ffd2a8', 0.95, [0, -5, 0]);

  const envRT = pmrem.fromScene(envScene, 0.04);
  disposables.forEach((d) => d.dispose());
  pmrem.dispose();

  return envRT.texture;
}

/**
 * Generates synchronized 1024x512 equirectangular PBR maps for mandarin rind:
 * - heightfield combining radial shoulder creases, medium puffiness, and ~12,792 oil glands
 * - tangent-space normalTex (used for BOTH normalMap & clearcoatNormalMap)
 * - roughnessTex (waxy crowns vs. matte recessed pores)
 * - albedoTex (SRGBColorSpace: sun-kissed shoulder, warm belly, dark amber pore centers)
 */
function createMandarinPBRMaps() {
  if (cachedMandarinMaps) return cachedMandarinMaps;

  const W = 1024;
  const H = 512;
  const count = W * H;
  const height = new Float32Array(count);
  const poreMask = new Float32Array(count);
  const rng = createRng(202607);

  // Layer 1: Radial top-shoulder puckered creases (v near 0.74..0.96)
  const ribHarmonics = [
    { f: 11, p: 0.4, a: 0.14 },
    { f: 17, p: 1.9, a: 0.11 },
    { f: 23, p: 3.1, a: 0.085 },
    { f: 9,  p: 5.0, a: 0.10 }
  ];
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    // Smooth band near top shoulder, attenuated smoothly to 0 at v -> 1.0 pole
    let bandTop = 0;
    if (v > 0.68 && v < 0.995) {
      const t = (v - 0.68) / 0.315;
      bandTop = Math.sin(t * Math.PI) * Math.pow(1 - t * 0.25, 0.7);
    }
    const bandBot = v < 0.20 ? Math.sin((v / 0.20) * Math.PI) * 0.32 : 0;
    const band = bandTop + bandBot;
    if (band <= 0.001) continue;

    const row = y * W;
    for (let x = 0; x < W; x++) {
      const u = (x / W) * Math.PI * 2;
      let rib = 0;
      for (let k = 0; k < ribHarmonics.length; k++) {
        const h = ribHarmonics[k];
        rib += Math.sin(u * h.f + h.p + v * 2.2) * h.a;
      }
      height[row + x] += rib * band;
    }
  }

  // Layer 2: ~1,300 medium soft Gaussian domes (cellular orange-peel puffiness)
  for (let i = 0; i < 1300; i++) {
    const cx = rng() * W;
    const cy = rng() * H;
    const v = cy / H;
    const sinPhi = Math.max(0.2, Math.sin(v * Math.PI));
    const r = 7 + rng() * 8;
    const rx = r / Math.max(0.45, Math.sqrt(sinPhi));
    const ry = r;
    const amp = (rng() > 0.42 ? 1 : -0.7) * (0.08 + rng() * 0.14);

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
        height[row + x] += amp * Math.exp(-d2 * 3.1);
      }
    }
  }

  // Layer 3: Stratified jittered grid (156 x 82 = 12,792 oil-gland dimple pits)
  const cols = 156;
  const rows = 82;
  const cellW = W / cols;
  const cellH = H / rows;

  for (let gr = 0; gr < rows; gr++) {
    const vBase = (gr + 0.5) / rows;
    const sinPhi = Math.sin(vBase * Math.PI);
    // Keep poles free of pinched stretching
    const poleAtten = THREE.MathUtils.smoothstep(sinPhi, 0.08, 0.34);
    if (poleAtten <= 0.01) continue;

    // Fewer horizontal pits near poles to keep pore size physically uniform
    const rowCols = Math.max(18, Math.round(cols * Math.max(0.24, sinPhi)));
    const localCellW = W / rowCols;

    for (let gc = 0; gc < rowCols; gc++) {
      const cx = (gc + 0.15 + rng() * 0.7) * localCellW;
      const cy = (gr + 0.15 + rng() * 0.7) * cellH;
      const baseR = 2.0 + rng() * 1.45;
      const ry = baseR;
      const rx = baseR / Math.max(0.32, sinPhi);
      const depth = (0.34 + rng() * 0.24) * poleAtten;

      const minY = Math.max(0, Math.floor(cy - ry * 1.55));
      const maxY = Math.min(H - 1, Math.ceil(cy + ry * 1.55));
      const spanX = Math.min(W >> 1, Math.ceil(rx * 1.55));

      for (let y = minY; y <= maxY; y++) {
        const dy = (y - cy) / ry;
        const dy2 = dy * dy;
        const row = y * W;
        for (let ix = -spanX; ix <= spanX; ix++) {
          const dx = ix / rx;
          const d2 = dx * dx + dy2;
          if (d2 >= 2.35) continue;
          const x = (Math.floor(cx) + ix + W * 4) % W;
          const idx = row + x;

          // Deep pit core + subtle raised oil-gland collar rim
          const pit = Math.exp(-d2 * 2.55);
          const rim = d2 > 0.45 ? Math.exp(-Math.pow(Math.sqrt(d2) - 1.08, 2) * 5.2) * 0.24 : 0;
          height[idx] += (-pit + rim) * depth;

          if (pit > 0.08) {
            const pVal = Math.min(1, pit * poleAtten * 1.15);
            if (pVal > poreMask[idx]) poreMask[idx] = pVal;
          }
        }
      }
    }
  }

  // Derive tangent-space normalTex, linear roughnessTex, and sRGB albedoTex
  const normalData = new Uint8Array(count * 4);
  const roughData = new Uint8Array(count * 4);
  const albedoData = new Uint8Array(count * 4);

  const normalStrength = 3.4;

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const yPrev = Math.max(0, y - 1);
    const yNext = Math.min(H - 1, y + 1);
    const row = y * W;
    const rowPrev = yPrev * W;
    const rowNext = yNext * W;

    // Macro latitude shading: sun-kissed golden upper shoulder, deeper tangerine belly
    const shoulderLift = Math.exp(-Math.pow((v - 0.78) / 0.22, 2));
    const bellyWarm = Math.exp(-Math.pow((v - 0.26) / 0.28, 2));
    const poleFade = THREE.MathUtils.smoothstep(v, 0.0, 0.09) * THREE.MathUtils.smoothstep(1 - v, 0.0, 0.07);

    for (let x = 0; x < W; x++) {
      const idx = row + x;
      const xPrev = (x - 1 + W) % W;
      const xNext = (x + 1) % W;

      // Central differences (height increases out from surface)
      const dhdx = (height[row + xNext] - height[row + xPrev]) * normalStrength;
      const dhdy = (height[rowNext + x] - height[rowPrev + x]) * normalStrength;

      let nx = -dhdx;
      let ny = -dhdy;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const o = idx * 4;
      normalData[o]     = Math.round((nx * 0.5 + 0.5) * 255);
      normalData[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalData[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalData[o + 3] = 255;

      // Roughness: waxy gloss (~0.22) on raised gland crowns vs matte (~0.58) in pore pits
      const pm = poreMask[idx];
      const hLift = THREE.MathUtils.clamp(height[idx] * 0.65, -0.15, 0.15);
      const roughVal = THREE.MathUtils.clamp(0.24 + pm * 0.34 - hLift * 0.25, 0.19, 0.62);
      const rByte = Math.round(roughVal * 255);
      roughData[o]     = rByte;
      roughData[o + 1] = rByte;
      roughData[o + 2] = rByte;
      roughData[o + 3] = 255;

      // Albedo (multiplied by variety material color, so stay bright neutral-warm)
      // Raised crowns brighten golden; recessed pore pits deepen slightly reddish-amber
      const mottle = Math.sin((x / W) * Math.PI * 10 + v * 7.2) * 0.025 + Math.cos((x / W) * Math.PI * 6 - v * 11.4) * 0.02;
      let ar = 250 + shoulderLift * 5 - bellyWarm * 4 - pm * 44 + mottle * 120;
      let ag = 236 + shoulderLift * 18 - bellyWarm * 22 - pm * 88 + mottle * 160;
      let ab = 216 + shoulderLift * 14 - bellyWarm * 28 - pm * 96 + mottle * 100;

      // Slight warm-olive calyx halo right inside top crater rim
      const craterTint = v > 0.91 ? THREE.MathUtils.smoothstep(v, 0.91, 0.99) * 0.35 : 0;
      ar = THREE.MathUtils.lerp(ar, 210, craterTint);
      ag = THREE.MathUtils.lerp(ag, 198, craterTint);
      ab = THREE.MathUtils.lerp(ab, 145, craterTint);

      // Slight subtle warmth at bottom blossom end
      const bottomShade = 0.88 + poleFade * 0.12;
      albedoData[o]     = Math.round(THREE.MathUtils.clamp(ar * bottomShade, 0, 255));
      albedoData[o + 1] = Math.round(THREE.MathUtils.clamp(ag * bottomShade, 0, 255));
      albedoData[o + 2] = Math.round(THREE.MathUtils.clamp(ab * bottomShade, 0, 255));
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
 * Generates high-resolution 256x512 botanical citrus leaf chlorophyll albedo + pinnate vein bump maps.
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

  // Rich natural citrus leaf chlorophyll gradient (base darker -> mid glossy green -> sunlit tip)
  const bg = cctx.createLinearGradient(0, H, 0, 0);
  bg.addColorStop(0.0, '#2c680c');
  bg.addColorStop(0.32, '#3d8612');
  bg.addColorStop(0.7, '#4f9a16');
  bg.addColorStop(1.0, '#60aa1c');
  cctx.fillStyle = bg;
  cctx.fillRect(0, 0, W, H);

  // Darker edge tint & soft inter-vein highlights
  const sideGrad = cctx.createLinearGradient(0, 0, W, 0);
  sideGrad.addColorStop(0.0, 'rgba(20, 52, 6, 0.34)');
  sideGrad.addColorStop(0.28, 'rgba(130, 198, 46, 0.14)');
  sideGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
  sideGrad.addColorStop(0.72, 'rgba(130, 198, 46, 0.14)');
  sideGrad.addColorStop(1.0, 'rgba(20, 52, 6, 0.34)');
  cctx.fillStyle = sideGrad;
  cctx.fillRect(0, 0, W, H);

  // Bump map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, W, H);

  // Subtle organic mottling
  for (let i = 0; i < 420; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 6 + rng() * 18;
    const bright = rng() > 0.45;
    const cg = cctx.createRadialGradient(x, y, 0, x, y, r);
    cg.addColorStop(0, bright ? 'rgba(136, 204, 52, 0.11)' : 'rgba(22, 62, 8, 0.12)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    cctx.fillStyle = cg;
    cctx.beginPath();
    cctx.arc(x, y, r, 0, Math.PI * 2);
    cctx.fill();
  }

  // 9 pairs of arching pinnate lateral veins
  for (let i = 1; i <= 9; i++) {
    const t = i / 10;
    const yStart = H - (0.1 + t * 0.80) * H;
    const yMid = yStart - 16 - (1 - t) * 14;
    const yEnd = yStart - 46 - (1 - t) * 20;
    const veinAlpha = 0.65 - t * 0.2;

    for (const dir of [-1, 1]) {
      const cpX = W / 2 + dir * (W * 0.26);
      const endX = W / 2 + dir * (W * (0.47 - Math.abs(t - 0.42) * 0.16));

      // Color vein
      cctx.strokeStyle = `rgba(182, 224, 78, ${veinAlpha.toFixed(2)})`;
      cctx.lineWidth = Math.max(1.4, 3.3 - t * 1.4);
      cctx.beginPath();
      cctx.moveTo(W / 2, yStart);
      cctx.quadraticCurveTo(cpX, yMid, endX, yEnd);
      cctx.stroke();

      // Secondary fine reticulated branches
      cctx.strokeStyle = `rgba(168, 212, 68, ${(veinAlpha * 0.45).toFixed(2)})`;
      cctx.lineWidth = 1.0;
      cctx.beginPath();
      cctx.moveTo(W / 2 + dir * (W * 0.18), (yStart + yMid) * 0.5);
      cctx.lineTo(W / 2 + dir * (W * 0.34), yEnd - 10);
      cctx.stroke();

      // Recessed upper-surface vein crease + slight pillow highlight
      bctx.strokeStyle = 'rgba(58,58,58,0.65)';
      bctx.lineWidth = Math.max(2, 4.5 - t * 1.6);
      bctx.beginPath();
      bctx.moveTo(W / 2, yStart);
      bctx.quadraticCurveTo(cpX, yMid, endX, yEnd);
      bctx.stroke();

      bctx.strokeStyle = 'rgba(180,180,180,0.42)';
      bctx.lineWidth = 5;
      bctx.beginPath();
      bctx.moveTo(W / 2, yStart + 5);
      bctx.quadraticCurveTo(cpX, yMid + 5, endX, yEnd + 5);
      bctx.stroke();
    }
  }

  // Prominent yellow-green central midrib
  const midGrad = cctx.createLinearGradient(0, H, 0, 0);
  midGrad.addColorStop(0.0, '#d0ea6e');
  midGrad.addColorStop(0.6, '#bce452');
  midGrad.addColorStop(1.0, '#8ec22a');
  cctx.strokeStyle = midGrad;
  cctx.lineCap = 'round';
  for (let s = 0; s < 16; s++) {
    const y0 = H - (s / 16) * H;
    const y1 = H - ((s + 1) / 16) * H;
    cctx.lineWidth = Math.max(1.5, 9.2 * (1 - s / 17.5));
    cctx.beginPath();
    cctx.moveTo(W / 2, y0);
    cctx.lineTo(W / 2, y1);
    cctx.stroke();

    bctx.strokeStyle = '#d4d4d4';
    bctx.lineWidth = Math.max(2.0, 10.5 * (1 - s / 17.5));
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
 * Builds the large sweeping botanical citrus leaf (48x24 parametric BufferGeometry)
 * with winged petiole, crenate margin, V-fold midrib, inter-vein pillowing, and
 * guaranteed clearance outside the mandarin body across all 5 variety scales.
 */
function createBotanicalLeafMesh(leafMaps) {
  const segLen = 48;
  const segWid = 24;
  const vertCount = (segLen + 1) * (segWid + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  // Spine arching up-right from the lower stem and draping gracefully past the right shoulder
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, 0.16, 0.01),
    new THREE.Vector3(0.56, 0.30, 0.08),
    new THREE.Vector3(1.24, 0.06, 0.14),
    new THREE.Vector3(1.66, -0.58, 0.16),
    new THREE.Vector3(1.88, -1.28, 0.12)
  ]);

  const upRef = new THREE.Vector3(0, 0, 1);
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const norm = new THREE.Vector3();

  let vi = 0;
  let ui = 0;

  for (let i = 0; i <= segLen; i++) {
    const v = i / segLen; // 0 = stem attachment, 1 = acuminate leaf tip
    spine.getPoint(v, pt);
    spine.getTangent(v, tan).normalize();

    // Orient the leaf blade normal toward the front-upper camera so the broad
    // glossy veined surface is clearly visible right next to the fruit contour
    const faceTarget = new THREE.Vector3(0.24 - v * 0.14, 0.42 - v * 0.22, 0.90).normalize();
    side.crossVectors(tan, faceTarget);
    if (side.lengthSq() < 0.0001) side.set(0, 1, 0);
    side.normalize();
    norm.crossVectors(side, tan).normalize();
    if (norm.z < 0) norm.negate();

    // Citrus winged petiole -> broad ovate blade -> pointed acuminate tip
    let halfW;
    if (v < 0.09) {
      const p = v / 0.09;
      halfW = 0.045 + Math.sin(p * Math.PI * 0.5) * 0.085;
    } else {
      const b = (v - 0.09) / 0.91;
      // Asymmetric ovate profile (fullest around b = 0.36)
      const baseCurve = Math.sin(Math.pow(b, 0.72) * Math.PI);
      const crenate = 1 + 0.022 * Math.sin(b * Math.PI * 22);
      halfW = (0.12 * (1 - b) + 0.50 * baseCurve) * crenate;
      if (b > 0.85) {
        const tipT = (b - 0.85) / 0.15;
        halfW *= Math.max(0, 1 - tipT * tipT * 0.92);
      }
    }

    for (let j = 0; j <= segWid; j++) {
      const u = j / segWid; // 0..1 across width
      const s = u * 2 - 1; // -1..+1
      const absS = Math.abs(s);

      // Raised V-fold midrib + gentle pillowing between lateral veins
      const vFold = absS * 0.075 * (1 - v * 0.3);
      const edgeCurl = -Math.pow(absS, 2.8) * 0.055;
      const veinPillow = Math.sin(v * Math.PI * 16 - absS * 2.1) * 0.014 * Math.sin(absS * Math.PI);
      const midribBump = Math.exp(-absS * absS * 60) * 0.012 * (1 - v * 0.5);
      const offsetN = vFold + edgeCurl + veinPillow + midribBump;

      let px = pt.x + side.x * s * halfW + norm.x * offsetN;
      let py = pt.y + side.y * s * halfW + norm.y * offsetN;
      let pz = pt.z + side.z * s * halfW + norm.z * offsetN;

      // Analytical ellipsoid clearance so blade never clips into the widest variety body
      const fy = py + 0.90;
      const eDist = (px / 1.56) ** 2 + (fy / 1.15) ** 2 + (pz / 1.56) ** 2;
      if (v > 0.14 && eDist < 1.0) {
        const push = 1 / Math.sqrt(Math.max(0.2, eDist));
        px *= push;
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
    bumpScale: 0.022,
    roughness: 0.30,
    metalness: 0.0,
    clearcoat: 0.62,
    clearcoatRoughness: 0.24,
    sheen: 0.22,
    sheenColor: new THREE.Color('#c8f066'),
    side: THREE.DoubleSide,
    envMapIntensity: 0.95
  });

  const mesh = new THREE.Mesh(geo, mat);
  return mesh;
}

/**
 * Generates procedural 512x512 PBR maps for peeled mandarin segments (gajos):
 * radiating translucent-looking golden-orange juice vesicles + branching creamy-white pith fibers.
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

  // Rich juicy golden-orange base pulp
  const pulpGrad = actx.createLinearGradient(0, 0, S, 0);
  pulpGrad.addColorStop(0.0, '#ffae2a');
  pulpGrad.addColorStop(0.25, '#f28714');
  pulpGrad.addColorStop(0.5, '#ff9c1e');
  pulpGrad.addColorStop(0.75, '#f07c10');
  pulpGrad.addColorStop(1.0, '#ffae2a');
  actx.fillStyle = pulpGrad;
  actx.fillRect(0, 0, S, S);

  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, S, S);

  // Radiating spindle juice vesicles
  for (let i = 0; i < 620; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const len = 18 + rng() * 34;
    const wid = 3.2 + rng() * 4.2;
    const angle = (rng() - 0.5) * 0.48 + ((y / S) - 0.5) * 0.55;

    actx.save();
    actx.translate(x, y);
    actx.rotate(angle);
    const vGrad = actx.createLinearGradient(-len / 2, 0, len / 2, 0);
    const bright = rng() > 0.35;
    vGrad.addColorStop(0.0, 'rgba(255, 224, 152, 0.28)');
    vGrad.addColorStop(0.35, bright ? 'rgba(255, 198, 72, 0.62)' : 'rgba(232, 118, 12, 0.55)');
    vGrad.addColorStop(0.75, 'rgba(255, 156, 30, 0.52)');
    vGrad.addColorStop(1.0, 'rgba(255, 220, 140, 0.24)');
    actx.fillStyle = vGrad;
    actx.beginPath();
    actx.ellipse(0, 0, len / 2, wid / 2, 0, 0, Math.PI * 2);
    actx.fill();
    actx.restore();

    bctx.save();
    bctx.translate(x, y);
    bctx.rotate(angle);
    bctx.fillStyle = 'rgba(218, 218, 218, 0.38)';
    bctx.beginPath();
    bctx.ellipse(0, 0, len / 2, wid / 2, 0, 0, Math.PI * 2);
    bctx.fill();
    bctx.restore();
  }

  // Creamy-white albedo pith membrane bands along dorsal/ventral seams (u ≈ 0, 0.5, 1.0)
  const drawPithBand = (cx, width, alpha) => {
    const g = actx.createLinearGradient(cx - width, 0, cx + width, 0);
    g.addColorStop(0.0, 'rgba(255, 248, 232, 0)');
    g.addColorStop(0.5, `rgba(255, 248, 232, ${alpha})`);
    g.addColorStop(1.0, 'rgba(255, 248, 232, 0)');
    actx.fillStyle = g;
    actx.fillRect(cx - width, 0, width * 2, S);
  };
  drawPithBand(0, 52, 0.72);
  drawPithBand(S, 52, 0.72);
  drawPithBand(S * 0.5, 42, 0.62);

  // Branching delicate creamy-white pith fibers across the cheeks
  actx.lineCap = 'round';
  for (let i = 0; i < 42; i++) {
    const fromEdge = rng() > 0.5 ? 0 : S * 0.5;
    const x0 = fromEdge + (rng() - 0.5) * 44;
    const y0 = rng() * S;
    const dir = rng() > 0.5 ? 1 : -1;
    const span = 48 + rng() * 115;
    const cpX = x0 + dir * span * 0.55;
    const cpY = y0 + (rng() - 0.5) * 58;
    const x1 = x0 + dir * span;
    const y1 = y0 + (rng() - 0.5) * 76;

    actx.strokeStyle = `rgba(255, 250, 238, ${(0.34 + rng() * 0.42).toFixed(2)})`;
    actx.lineWidth = 1.2 + rng() * 2.4;
    actx.beginPath();
    actx.moveTo(x0, y0);
    actx.quadraticCurveTo(cpX, cpY, x1, y1);
    actx.stroke();

    bctx.strokeStyle = 'rgba(240, 240, 240, 0.5)';
    bctx.lineWidth = 2.0;
    bctx.beginPath();
    bctx.moveTo(x0, y0);
    bctx.quadraticCurveTo(cpX, cpY, x1, y1);
    bctx.stroke();
  }

  // Convert bumpCanvas to normalTex & roughnessTex (white pith matte vs glossy vesicles)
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

      let nx = (hL - hR) * 2.4;
      let ny = (hD - hU) * 2.4;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const o = (y * S + x) * 4;
      normalData[o]     = Math.round((nx * inv * 0.5 + 0.5) * 255);
      normalData[o + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      normalData[o + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      normalData[o + 3] = 255;

      // Whiteness detects pith fibers -> higher roughness; orange vesicles -> juicier sheen
      const blue = aImg[o + 2] / 255;
      const rough = THREE.MathUtils.clamp(0.24 + blue * 0.55, 0.22, 0.80);
      const rb = Math.round(rough * 255);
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
 * Builds a closed smooth rounded crescent wedge (mandarin gajo).
 */
function createSegmentGeometry() {
  const segArc = 48;
  const segRing = 32;
  const R_arc = 0.66;
  const positions = new Float32Array((segArc + 1) * (segRing + 1) * 3);
  const uvs = new Float32Array((segArc + 1) * (segRing + 1) * 2);
  const indices = [];

  let vi = 0;
  let ui = 0;

  for (let i = 0; i <= segArc; i++) {
    const v = i / segArc; // 0 -> bottom tip, 1 -> top tip
    const ang = (v - 0.5) * Math.PI * 0.90;
    const taper = Math.pow(Math.max(0, Math.sin(v * Math.PI)), 0.72);

    // Outer dorsal arc center offset
    const cx = Math.cos(ang) * R_arc * 0.65 - R_arc * 0.25;
    const cy = Math.sin(ang) * R_arc * 0.95;

    for (let j = 0; j <= segRing; j++) {
      const u = j / segRing;
      const theta = u * Math.PI * 2;

      // Teardrop cross-section: plump rounded outer back (cos > 0), softly rounded inner chord (cos < 0)
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const wedgeWidth = (c > 0 ? 0.30 : 0.22) * taper;
      const cheekThickness = (0.145 + c * 0.055) * taper;

      // Project locally perpendicular to the crescent arc
      const rx = Math.cos(ang);
      const ry = Math.sin(ang);

      const radialOff = c * wedgeWidth;
      const lateralZ = s * cheekThickness;

      positions[vi++] = cx + rx * radialOff;
      positions[vi++] = cy + ry * radialOff;
      positions[vi++] = lateralZ;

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
 * Builds the 3 plump peeled mandarin gajos arranged in the front-left foreground
 * matching the user's reference photo composition.
 */
function buildPeeledSegmentsGroup() {
  const maps = createSegmentPBRMaps();
  const geo = createSegmentGeometry();
  const mat = new THREE.MeshPhysicalMaterial({
    map: maps.albedoTex,
    normalMap: maps.normalTex,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: maps.roughnessTex,
    roughness: 0.72,
    metalness: 0.0,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
    sheen: 0.35,
    sheenColor: new THREE.Color('#ffd38a'),
    emissive: new THREE.Color('#c85a08'),
    emissiveIntensity: 0.14,
    envMapIntensity: 0.9
  });

  const group = new THREE.Group();

  // Back-left leaning segment nestled next to the mandarin (outer arc left-front)
  const gajo1 = new THREE.Mesh(geo, mat);
  gajo1.position.set(-1.18, -0.44, 0.44);
  gajo1.rotation.set(0.14, -0.52, -0.44);
  gajo1.scale.setScalar(1.04);
  group.add(gajo1);

  // Middle upright segment showing its broad juicy cheek & white pith veins
  const gajo2 = new THREE.Mesh(geo, mat);
  gajo2.position.set(-0.74, -0.52, 0.86);
  gajo2.rotation.set(0.12, 0.28, -2.18);
  gajo2.scale.setScalar(0.98);
  group.add(gajo2);

  // Foreground horizontal crescent resting belly-down with tips curving upward like a smile
  const gajo3 = new THREE.Mesh(geo, mat);
  gajo3.position.set(-0.46, -0.78, 1.32);
  gajo3.rotation.set(0.32, 0.18, -Math.PI * 0.5);
  gajo3.scale.setScalar(1.02);
  group.add(gajo3);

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
  const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(18, 22, 14, 0.72)');
  g.addColorStop(0.32, 'rgba(82, 38, 12, 0.34)');
  g.addColorStop(0.68, 'rgba(18, 30, 18, 0.10)');
  g.addColorStop(1.0, 'rgba(12, 30, 18, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  cachedShadowTex = new THREE.CanvasTexture(canvas);
  return cachedShadowTex;
}

/**
 * Builds the photorealistic sculpted mandarin rig:
 * - 128x96 sphere with flattened base, deep puckered calyx crater, shoulder ribs & macro pebble
 * - Synchronized PBR maps (albedo, normalMap + clearcoatNormalMap, roughnessMap)
 * - 6-pointed fleshy calyx + tall clipped woody-green stem with diagonal cut pith face
 * - One large sweeping botanical citrus leaf draping outside the right contour
 * - Optional 3 tiny surface condensation dew droplets resting directly on fruit/leaf
 */
function buildMandarinRig(pbrMaps, leafMaps, initialPreset, withSurfaceDew = false) {
  const rootGroup = new THREE.Group();

  // High-detail sculpted fruit sphere (128x96)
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

    // Subtle 10-segment equatorial lobing
    const lobe = 0.012 * Math.cos(theta * 10) * Math.pow(sinPhi, 2);

    // Radial top-shoulder wrinkle ribs (ny in [0.58, 0.94])
    const shoulderMask = Math.exp(-Math.pow((ny - 0.78) / 0.14, 2));
    const wrinkle = shoulderMask * (0.015 * Math.sin(theta * 13 + 0.5) + 0.010 * Math.cos(theta * 19 - 1.1));

    // Seamless 3D trigonometric macro-pebble vertex displacement (~±0.014)
    const pebble =
      0.008 * Math.sin(nx * 19 + ny * 11) * Math.cos(nz * 17) +
      0.006 * Math.cos(nx * 29 - nz * 23 + ny * 15);

    const radialScale = 1 + lobe + wrinkle + pebble;
    x *= radialScale;
    z *= radialScale;

    // Slightly fuller upper shoulder
    if (ny > 0.15) {
      const sBoost = 1 + 0.022 * Math.sin(((ny - 0.15) / 0.85) * Math.PI);
      x *= sBoost;
      z *= sBoost;
    }

    // Cushion base flattening (ny < -0.58)
    if (ny < -0.58) {
      const t = (-ny - 0.58) / 0.42;
      y += t * t * 0.16;
    }

    // Deep puckered top calyx crater & subtle bottom blossom dimple
    const rHoriz = Math.hypot(nx, nz);
    if (ny > 0.35) {
      y -= Math.exp(-rHoriz * rHoriz * 11) * 0.22;
    }
    if (ny < -0.35) {
      y += Math.exp(-rHoriz * rHoriz * 18) * 0.085;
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
    roughness: 0.88,
    metalness: 0.0,
    clearcoat: initialPreset.clearcoat,
    clearcoatRoughness: 0.26,
    clearcoatNormalMap: pbrMaps.normalTex,
    clearcoatNormalScale: new THREE.Vector2(initialPreset.normal * 0.82, initialPreset.normal * 0.82),
    sheen: 0.28,
    sheenColor: new THREE.Color('#ffb35c'),
    envMapIntensity: 0.95
  });

  const fruitMesh = new THREE.Mesh(fruitGeo, fruitMat);
  fruitMesh.scale.set(initialPreset.scaleXZ, initialPreset.scaleY, initialPreset.scaleXZ);
  rootGroup.add(fruitMesh);

  // Calyx, tall clipped woody-green stem & large sweeping leaf
  const topGroup = new THREE.Group();
  topGroup.position.set(0, 1.07 * initialPreset.scaleY, 0);

  const calyxMat = new THREE.MeshStandardMaterial({
    color: '#466f14',
    roughness: 0.64,
    metalness: 0.0
  });

  // 6-pointed fleshy green star calyx hugging crater
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.14;
    const sepalGeo = new THREE.ConeGeometry(0.082, 0.24, 7);
    sepalGeo.scale(1.0, 1.0, 0.36);
    const sepal = new THREE.Mesh(sepalGeo, calyxMat);
    sepal.position.set(Math.cos(angle) * 0.10, 0.015, Math.sin(angle) * 0.10);
    sepal.rotation.y = -angle + Math.PI / 2;
    sepal.rotation.x = Math.PI * 0.45;
    topGroup.add(sepal);
  }

  const receptacle = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.118, 0.06, 18), calyxMat);
  receptacle.position.y = 0.015;
  topGroup.add(receptacle);

  // Tall clipped woody-green stem (~0.68 units tall) flaring slightly at base & top node
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.01, 0.0),
    new THREE.Vector3(0.018, 0.22, 0.01),
    new THREE.Vector3(0.048, 0.46, 0.018),
    new THREE.Vector3(0.072, 0.68, 0.01)
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 18, 0.042, 14, false);
  // Subtle organic taper: slightly flared at base and top clipped node
  const sPos = stemGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const vx = sPos.getX(i);
    const vy = sPos.getY(i);
    const vz = sPos.getZ(i);
    const t = THREE.MathUtils.clamp(vy / 0.68, 0, 1);
    const ctr = stemCurve.getPoint(t);
    const flare = t < 0.2 ? 1.24 - t * 1.4 : t > 0.8 ? 0.92 + (t - 0.8) * 1.1 : 0.94;
    sPos.setXYZ(i, ctr.x + (vx - ctr.x) * flare, vy, ctr.z + (vz - ctr.z) * flare);
  }
  stemGeo.computeVertexNormals();

  const stemMat = new THREE.MeshStandardMaterial({
    color: '#4c7a16',
    roughness: 0.68,
    metalness: 0.0
  });
  const stemMesh = new THREE.Mesh(stemGeo, stemMat);
  topGroup.add(stemMesh);

  // Oblique diagonal pruned cut tip showing pale yellow-green pith face
  const cutTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, 0.014, 16),
    new THREE.MeshStandardMaterial({ color: '#c4dc74', roughness: 0.75, metalness: 0.0 })
  );
  cutTip.position.set(0.073, 0.685, 0.01);
  cutTip.rotation.set(0.22, 0.1, -0.52);
  topGroup.add(cutTip);

  // Large sweeping botanical citrus leaf
  const leafMesh = createBotanicalLeafMesh(leafMaps);
  topGroup.add(leafMesh);

  // Tiny condensation dew droplets resting directly on the leaf blade & fruit shoulder (Hero)
  if (withSurfaceDew) {
    const dewMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.86,
      roughness: 0.05,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.5
    });
    const dewGeo = new THREE.SphereGeometry(1, 18, 18);
    const dewSpots = [
      { parent: topGroup, pos: [0.84, 0.25, 0.22], scale: [0.036, 0.022, 0.034] },
      { parent: topGroup, pos: [1.34, -0.06, 0.25], scale: [0.026, 0.018, 0.026] },
      { parent: fruitMesh, pos: [0.46, 0.72, 1.02], scale: [0.034, 0.028, 0.020] }
    ];
    dewSpots.forEach((d) => {
      const drop = new THREE.Mesh(dewGeo, dewMat);
      drop.position.set(d.pos[0], d.pos[1], d.pos[2]);
      drop.scale.set(d.scale[0], d.scale[1], d.scale[2]);
      d.parent.add(drop);
    });
  }

  rootGroup.add(topGroup);

  return { rootGroup, fruitMesh, fruitMat, topGroup, leafMesh };
}

/**
 * Shared studio stage factory with PMREM lighting, smooth pointer drag inertia,
 * responsive ResizeObserver, and off-screen IntersectionObserver pausing.
 */
function createCitrusStage(canvasEl, fallbackEl, options) {
  const {
    initialPreset = VARIETY_PRESETS.murcott,
    withSegments = false,
    cameraZ = 6.25,
    fov = 35,
    shadowSize = [4.4, 3.6],
    shadowPos = [-0.1, -1.24, 0.16],
    autoSpinSpeed = 0.0028,
    floatAmp = 0.042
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
  camera.position.set(0, 0.25, cameraZ);
  camera.lookAt(0, -0.05, 0);
  renderer.setSize(initialW, initialH, false);

  // Key / fill / rim lights tuned to complement the studio softbox environment map
  const hemi = new THREE.HemisphereLight(0xfff9ee, 0x16301f, 0.55);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.9);
  keyLight.position.set(-4.2, 5.4, 4.8);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xdaf3de, 0.72);
  fillLight.position.set(5.2, 1.4, 4.2);
  scene.add(fillLight);

  const rimLight = new THREE.PointLight(0xffa042, 2.2, 16);
  rimLight.position.set(4.2, 3.2, -3.6);
  scene.add(rimLight);

  const pbrMaps = createMandarinPBRMaps();
  const leafMaps = createLeafMaps();
  const turntable = new THREE.Group();
  scene.add(turntable);

  const rig = buildMandarinRig(pbrMaps, leafMaps, initialPreset, withSegments);
  if (withSegments) {
    rig.rootGroup.position.set(0.58, 0.10, -0.32);
    turntable.scale.setScalar(0.76);
    const segmentsGroup = buildPeeledSegmentsGroup();
    turntable.add(segmentsGroup);
  } else {
    rig.rootGroup.position.set(-0.34, -0.06, 0);
    turntable.scale.setScalar(0.84);
  }
  turntable.add(rig.rootGroup);

  // Contact shadow
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(shadowSize[0], shadowSize[1]), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(shadowPos[0], shadowPos[1], shadowPos[2]);
  turntable.add(shadowMesh);

  // Morph target state
  const target = {
    color: new THREE.Color(initialPreset.color),
    scaleXZ: initialPreset.scaleXZ,
    scaleY: initialPreset.scaleY,
    normal: initialPreset.normal,
    clearcoat: initialPreset.clearcoat
  };

  // Drag & inertia state
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let velX = 0;
  let velY = 0;
  let targetTiltX = withSegments ? 0.14 : 0.10;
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
        targetTiltX = (withSegments ? 0.14 : 0.10) + ny * 0.10;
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
      targetTiltX = withSegments ? 0.14 : 0.10;
      targetTiltZ = 0;
    }
  };

  canvasEl.addEventListener('pointerdown', onPointerDown);
  canvasEl.addEventListener('pointermove', onPointerMove);
  canvasEl.addEventListener('pointerup', onPointerUp);
  canvasEl.addEventListener('pointercancel', onPointerUp);
  wrapper.addEventListener('pointerleave', onPointerLeave);

  // Resize observer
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

  // Pause animation off-screen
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

  // Slight front-facing initial yaw so stem, sweeping leaf & segments read clearly
  turntable.rotation.set(targetTiltX, withSegments ? -0.14 : -0.18, 0);

  const renderFrame = (timeMs) => {
    const t = timeMs * 0.001;

    // Gentle vertical breathing float (subtle so foreground gajos feel grounded)
    const floatY = reducedMotion ? 0 : Math.sin(t * 1.15) * floatAmp;
    turntable.position.y = floatY;

    // Smooth morphing of variety scale, color, normal relief & clearcoat
    const k = 0.085;
    rig.fruitMesh.scale.x = THREE.MathUtils.lerp(rig.fruitMesh.scale.x, target.scaleXZ, k);
    rig.fruitMesh.scale.y = THREE.MathUtils.lerp(rig.fruitMesh.scale.y, target.scaleY, k);
    rig.fruitMesh.scale.z = THREE.MathUtils.lerp(rig.fruitMesh.scale.z, target.scaleXZ, k);
    rig.fruitMat.color.lerp(target.color, k);
    rig.fruitMat.clearcoat = THREE.MathUtils.lerp(rig.fruitMat.clearcoat, target.clearcoat, k);

    const nCurr = THREE.MathUtils.lerp(rig.fruitMat.normalScale.x, target.normal, k);
    rig.fruitMat.normalScale.set(nCurr, nCurr);
    rig.fruitMat.clearcoatNormalScale.set(nCurr * 0.82, nCurr * 0.82);

    // Keep calyx/stem/leaf seated snugly inside the puckered top crater across morphs
    rig.topGroup.position.y = 1.07 * rig.fruitMesh.scale.y;

    // Very subtle botanical leaf breeze
    if (!reducedMotion) {
      rig.leafMesh.rotation.z = Math.sin(t * 1.25) * 0.018;
    }

    // Rotation inertia & calm showcase yaw
    if (!isDragging) {
      velX *= 0.92;
      velY *= 0.92;
      const idleSpin = reducedMotion ? 0 : autoSpinSpeed;
      turntable.rotation.y += idleSpin + velY;
      turntable.rotation.x = THREE.MathUtils.lerp(turntable.rotation.x + velX, targetTiltX, 0.055);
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
    withSegments: true,
    cameraZ: 6.75,
    fov: 35,
    shadowSize: [4.8, 3.8],
    shadowPos: [0.0, -1.16, 0.14],
    autoSpinSpeed: 0.0022,
    floatAmp: 0.032
  });
}

export function initVarietyCitrus3D(canvasEl, fallbackEl) {
  return createCitrusStage(canvasEl, fallbackEl, {
    initialPreset: VARIETY_PRESETS.criolla,
    withSegments: false,
    cameraZ: 5.75,
    fov: 35,
    shadowSize: [3.8, 3.2],
    shadowPos: [-0.30, -1.24, 0.0],
    autoSpinSpeed: 0.0036,
    floatAmp: 0.044
  });
}
