import * as THREE from './vendor/three.module.min.js';

const VARIETY_PRESETS = {
  criolla: { color: '#F28E1C', scaleXZ: 1.00, scaleY: 0.83, bump: 0.040, clearcoat: 0.45 },
  murcott: { color: '#EE7414', scaleXZ: 1.07, scaleY: 0.85, bump: 0.024, clearcoat: 0.72 },
  nova:    { color: '#DC4E18', scaleXZ: 1.04, scaleY: 0.91, bump: 0.028, clearcoat: 0.68 },
  dancy:   { color: '#F58216', scaleXZ: 0.98, scaleY: 0.76, bump: 0.032, clearcoat: 0.55 },
  encore:  { color: '#F36212', scaleXZ: 1.08, scaleY: 0.80, bump: 0.020, clearcoat: 0.84 }
};

const FRUIT_RADIUS = 1.38;

/**
 * Deterministic PRNG so the procedural rind texture is consistent across loads.
 */
function createRng(seed = 4207) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Generates procedural oil-gland dimpled bump & warm color variation textures.
 */
function createPeelTextures() {
  const size = 512;
  const rng = createRng(1998);

  // Bump map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Soft larger cellular undulations
  for (let i = 0; i < 180; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 14 + rng() * 26;
    const g = bctx.createRadialGradient(x, y, 0, x, y, r);
    const bright = rng() > 0.5;
    g.addColorStop(0, bright ? 'rgba(175,175,175,0.16)' : 'rgba(90,90,90,0.16)');
    g.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.fillStyle = g;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  // Micro-pores (oil glands) — stronger relief so peel reads tactile & organic
  for (let i = 0; i < 6000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1.0 + rng() * 1.5;
    const g = bctx.createRadialGradient(x, y, 0, x, y, r * 1.55);
    g.addColorStop(0, 'rgba(18,18,18,0.92)');
    g.addColorStop(0.58, 'rgba(60,60,60,0.62)');
    g.addColorStop(0.84, 'rgba(215,215,215,0.44)');
    g.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.fillStyle = g;
    bctx.beginPath();
    bctx.arc(x, y, r * 1.55, 0, Math.PI * 2);
    bctx.fill();
  }

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(3, 2);

  // Seamless organic color gradient map (repeat 1x1 avoids any equatorial seam)
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d');
  const grad = cctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0.0, '#f2dfb8');
  grad.addColorStop(0.22, '#fffaf0');
  grad.addColorStop(0.55, '#ffffff');
  grad.addColorStop(0.82, '#fae9cf');
  grad.addColorStop(1.0, '#ebd0a8');
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, size, size);

  // Subtle organic mottling wrapped horizontally for seamlessness
  for (let i = 0; i < 900; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 4 + rng() * 14;
    const warm = rng() > 0.45;
    const col0 = warm ? 'rgba(255,244,218,0.11)' : 'rgba(195,135,72,0.08)';
    for (const ox of [0, x < r ? size : x > size - r ? -size : 0]) {
      if (ox === 0 && x >= r && x <= size - r) {
        const cg = cctx.createRadialGradient(x, y, 0, x, y, r);
        cg.addColorStop(0, col0);
        cg.addColorStop(1, 'rgba(255,255,255,0)');
        cctx.fillStyle = cg;
        cctx.beginPath();
        cctx.arc(x, y, r, 0, Math.PI * 2);
        cctx.fill();
      } else {
        const cg = cctx.createRadialGradient(x + ox, y, 0, x + ox, y, r);
        cg.addColorStop(0, col0);
        cg.addColorStop(1, 'rgba(255,255,255,0)');
        cctx.fillStyle = cg;
        cctx.beginPath();
        cctx.arc(x + ox, y, r, 0, Math.PI * 2);
        cctx.fill();
      }
    }
  }

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.wrapT = THREE.ClampToEdgeWrapping;
  colorTex.repeat.set(1, 1);

  return { bumpTex, colorTex };
}

/**
 * Generates a soft elliptical dark-emerald contact shadow texture.
 */
function createContactShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(10, 26, 17, 0.72)');
  g.addColorStop(0.35, 'rgba(12, 32, 20, 0.34)');
  g.addColorStop(0.7, 'rgba(12, 32, 20, 0.08)');
  g.addColorStop(1.0, 'rgba(12, 32, 20, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates subtle leaf vein texture so the citrus leaves have organic structure.
 */
function createLeafVeinTexture() {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);

  // Midrib
  ctx.strokeStyle = '#c8c8c8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w / 2, h);
  ctx.lineTo(w / 2, 6);
  ctx.stroke();

  // Lateral veins
  ctx.strokeStyle = '#a6a6a6';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 7; i++) {
    const y = h - i * 30;
    ctx.beginPath();
    ctx.moveTo(w / 2, y);
    ctx.quadraticCurveTo(w / 2 - 28, y - 10, 6, y - 24);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w / 2, y - 6);
    ctx.quadraticCurveTo(w / 2 + 28, y - 16, w - 6, y - 30);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds an extruded, organically arched 3D citrus leaf geometry.
 */
function createCurvedLeafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.34, 0.28, 0.28, 0.72, 0, 0.95);
  shape.bezierCurveTo(-0.28, 0.72, -0.34, 0.28, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 24
  });

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const curvedZ = z - (y * y) * 0.28 + Math.abs(x) * 0.08;
    pos.setZ(i, curvedZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a complete sculpted 3D mandarin rig (body + calyx + stem + 2 curved leaves).
 */
function buildMandarinRig(textures, leafBumpTex, initialPreset) {
  const rootGroup = new THREE.Group();
  rootGroup.rotation.z = -0.12;
  rootGroup.rotation.x = 0.14;

  // Sculpted fruit sphere
  const fruitGeo = new THREE.SphereGeometry(FRUIT_RADIUS, 96, 96);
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

    // Subtle 10-segment equatorial lobing + natural asymmetry
    const radialScale =
      1 +
      0.013 * Math.cos(theta * 10) * Math.pow(sinPhi, 2) +
      0.007 * Math.sin(theta * 3 + phi * 2);

    x *= radialScale;
    z *= radialScale;

    // Top calyx depression & bottom blossom dimple
    const rTop = Math.hypot(nx, nz) * (ny > 0 ? 1 : 2.5);
    const rBottom = Math.hypot(nx, nz) * (ny < 0 ? 1 : 2.5);
    if (ny > 0.35) {
      y -= Math.exp(-rTop * rTop * 16) * 0.15;
    }
    if (ny < -0.35) {
      y += Math.exp(-rBottom * rBottom * 18) * 0.07;
    }

    pos.setXYZ(i, x, y, z);
  }
  fruitGeo.computeVertexNormals();

  const fruitMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialPreset.color),
    map: textures.colorTex,
    bumpMap: textures.bumpTex,
    bumpScale: initialPreset.bump * 1.45,
    roughness: 0.44,
    metalness: 0.0,
    clearcoat: initialPreset.clearcoat * 0.78,
    clearcoatRoughness: 0.34,
    sheen: 0.28,
    sheenColor: new THREE.Color('#ffbe78')
  });

  const fruitMesh = new THREE.Mesh(fruitGeo, fruitMat);
  fruitMesh.scale.set(initialPreset.scaleXZ, initialPreset.scaleY, initialPreset.scaleXZ);
  rootGroup.add(fruitMesh);

  // Calyx, woody stem & two curved glossy citrus leaves
  const topGroup = new THREE.Group();
  topGroup.position.set(0, 1.23 * initialPreset.scaleY, 0);

  const calyxMat = new THREE.MeshStandardMaterial({
    color: '#4E7314',
    roughness: 0.62,
    metalness: 0.0
  });

  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.18;
    const sepalGeo = new THREE.ConeGeometry(0.085, 0.24, 6);
    sepalGeo.scale(1, 1, 0.38);
    const sepal = new THREE.Mesh(sepalGeo, calyxMat);
    sepal.position.set(Math.cos(angle) * 0.11, 0.02, Math.sin(angle) * 0.11);
    sepal.rotation.y = -angle + Math.PI / 2;
    sepal.rotation.x = Math.PI * 0.44;
    topGroup.add(sepal);
  }

  // Short central disk under stem
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.055, 16), calyxMat);
  disk.position.y = 0.01;
  topGroup.add(disk);

  // Slightly curved woody stem
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(0.015, 0.16, 0.01),
    new THREE.Vector3(-0.025, 0.31, 0.03)
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 10, 0.038, 12, false);
  const stemMat = new THREE.MeshStandardMaterial({
    color: '#556B1E',
    roughness: 0.72,
    metalness: 0.0
  });
  const stem = new THREE.Mesh(stemGeo, stemMat);
  topGroup.add(stem);

  // Leaf material
  const leafGeo = createCurvedLeafGeometry();
  const leafMat = new THREE.MeshPhysicalMaterial({
    color: '#82B81E',
    bumpMap: leafBumpTex,
    bumpScale: 0.014,
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: 0.62,
    clearcoatRoughness: 0.2,
    sheen: 0.25,
    sheenColor: new THREE.Color('#c6f06e')
  });

  // Primary leaf
  const leaf1 = new THREE.Mesh(leafGeo, leafMat);
  leaf1.scale.setScalar(1.0);
  leaf1.position.set(0.01, 0.18, 0.02);
  leaf1.rotation.set(1.22, 0.22, -0.78);
  topGroup.add(leaf1);

  // Secondary leaf rotated ~115°
  const leaf2 = new THREE.Mesh(leafGeo, leafMat);
  leaf2.scale.setScalar(0.68);
  leaf2.position.set(-0.01, 0.14, 0.0);
  leaf2.rotation.set(1.18, -0.4, -0.78 + THREE.MathUtils.degToRad(115));
  topGroup.add(leaf2);

  rootGroup.add(topGroup);

  return { rootGroup, fruitMesh, fruitMat, topGroup, leaf1, leaf2 };
}

/**
 * Creates orbiting glossy dew & citrus essence spheres around the hero fruit.
 */
function buildOrbitingDroplets() {
  const dropletsGroup = new THREE.Group();
  const items = [
    { r: 2.02, a: 0.35, y: 0.58, s: 0.095, amber: true,  speed: 0.34 },
    { r: 1.88, a: 1.75, y: -0.35, s: 0.068, amber: false, speed: 0.28 },
    { r: 2.18, a: 2.85, y: 0.22, s: 0.056, amber: true,  speed: 0.42 },
    { r: 1.95, a: 3.92, y: 0.72, s: 0.072, amber: false, speed: 0.25 },
    { r: 2.12, a: 5.05, y: -0.58, s: 0.088, amber: true,  speed: 0.31 },
    { r: 1.82, a: 0.98, y: -0.82, s: 0.048, amber: false, speed: 0.38 },
    { r: 2.24, a: 4.48, y: 0.08, s: 0.062, amber: false, speed: 0.22 }
  ];

  const amberMat = new THREE.MeshPhysicalMaterial({
    color: '#ff9c38',
    roughness: 0.12,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    emissive: new THREE.Color('#803200'),
    emissiveIntensity: 0.18
  });

  const dewMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.78,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05
  });

  const sphereGeo = new THREE.SphereGeometry(1, 24, 24);
  const droplets = items.map((cfg) => {
    const mesh = new THREE.Mesh(sphereGeo, cfg.amber ? amberMat : dewMat);
    mesh.scale.setScalar(cfg.s);
    mesh.position.set(Math.cos(cfg.a) * cfg.r, cfg.y, Math.sin(cfg.a) * cfg.r * 0.62);
    dropletsGroup.add(mesh);
    return { mesh, ...cfg };
  });

  return { dropletsGroup, droplets };
}

/**
 * Shared studio scene + renderer + lighting + pointer interaction factory.
 */
function createCitrusStage(canvasEl, fallbackEl, options) {
  const {
    initialPreset = VARIETY_PRESETS.murcott,
    withDroplets = false,
    cameraZ = 5.4,
    shadowOpacity = 0.38,
    autoSpinSpeed = 0.0042,
    floatAmp = 0.085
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
    if (wrapper) wrapper.classList.add('is-fallback');
    if (fallbackEl) fallbackEl.hidden = false;
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const initialW = wrapper.clientWidth || 360;
  const initialH = wrapper.clientHeight || 360;
  const camera = new THREE.PerspectiveCamera(36, initialW / initialH, 0.1, 50);
  camera.position.set(0, 0.15, cameraZ);
  renderer.setSize(initialW, initialH, false);

  // Studio lighting
  const hemi = new THREE.HemisphereLight(0xfff7eb, 0x132e1e, 0.95);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.7);
  keyLight.position.set(4, 5, 5);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xbef2cb, 1.1);
  fillLight.position.set(-4, -2, 3);
  scene.add(fillLight);

  const rimLight = new THREE.PointLight(0xff8c24, 3.0, 14);
  rimLight.position.set(-3, 2.8, -3.2);
  scene.add(rimLight);

  // Shared textures & rig
  const textures = createPeelTextures();
  const leafBumpTex = createLeafVeinTexture();
  const rig = buildMandarinRig(textures, leafBumpTex, initialPreset);
  scene.add(rig.rootGroup);

  // Contact shadow
  const shadowTex = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: shadowOpacity,
    depthWrite: false
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, -1.55, 0);
  scene.add(shadowMesh);

  let dropletsObj = null;
  if (withDroplets) {
    dropletsObj = buildOrbitingDroplets();
    scene.add(dropletsObj.dropletsGroup);
  }

  // Morph target state
  const target = {
    color: new THREE.Color(initialPreset.color),
    scaleXZ: initialPreset.scaleXZ,
    scaleY: initialPreset.scaleY,
    bump: initialPreset.bump,
    clearcoat: initialPreset.clearcoat
  };

  // Drag & inertia state
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let velX = 0;
  let velY = 0;
  let targetTiltX = 0.14;
  let targetTiltZ = -0.12;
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
      // ignore if capture unsupported
    }
  };

  const onPointerMove = (e) => {
    if (isDragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.0085;
      velX = dy * 0.0065;
      rig.rootGroup.rotation.y += velY;
      rig.rootGroup.rotation.x = THREE.MathUtils.clamp(rig.rootGroup.rotation.x + velX, -0.58, 0.72);
    } else {
      const rect = wrapper.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        targetTiltX = 0.14 + ny * 0.14;
        targetTiltZ = -0.12 - nx * 0.08;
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
      targetTiltX = 0.14;
      targetTiltZ = -0.12;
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

  // Visibility observer to pause loop off-screen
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

  const renderFrame = (timeMs) => {
    const t = timeMs * 0.001;

    // Gentle levitation float
    const floatY = reducedMotion ? 0 : Math.sin(t * 1.35) * floatAmp;
    rig.rootGroup.position.y = floatY;

    // Inverse contact shadow breathing
    const shadowScale = 1 - floatY * 0.9;
    shadowMesh.scale.set(shadowScale, shadowScale, 1);
    shadowMat.opacity = shadowOpacity * (1 - floatY * 1.2);

    // Smooth morphing of fruit scale, color, bump & clearcoat
    const lerpSpeed = 0.085;
    rig.fruitMesh.scale.x = THREE.MathUtils.lerp(rig.fruitMesh.scale.x, target.scaleXZ, lerpSpeed);
    rig.fruitMesh.scale.y = THREE.MathUtils.lerp(rig.fruitMesh.scale.y, target.scaleY, lerpSpeed);
    rig.fruitMesh.scale.z = THREE.MathUtils.lerp(rig.fruitMesh.scale.z, target.scaleXZ, lerpSpeed);
    rig.fruitMat.color.lerp(target.color, lerpSpeed);
    rig.fruitMat.bumpScale = THREE.MathUtils.lerp(rig.fruitMat.bumpScale, target.bump * 1.45, lerpSpeed);
    rig.fruitMat.clearcoat = THREE.MathUtils.lerp(rig.fruitMat.clearcoat, target.clearcoat * 0.78, lerpSpeed);

    // Keep calyx/leaves docked right inside top polar dimple as fruit morphs
    rig.topGroup.position.y = 1.21 * rig.fruitMesh.scale.y;

    // Subtle organic leaf sway
    if (!reducedMotion) {
      rig.leaf1.rotation.z = -0.78 + Math.sin(t * 1.6) * 0.035;
      rig.leaf2.rotation.z = -0.78 + THREE.MathUtils.degToRad(115) + Math.cos(t * 1.45) * 0.03;
    }

    // Rotation inertia & idle gentle spin
    if (!isDragging) {
      velX *= 0.93;
      velY *= 0.93;
      const idleSpin = reducedMotion ? 0 : autoSpinSpeed;
      rig.rootGroup.rotation.y += idleSpin + velY;
      rig.rootGroup.rotation.x = THREE.MathUtils.lerp(rig.rootGroup.rotation.x + velX, targetTiltX, 0.055);
      rig.rootGroup.rotation.z = THREE.MathUtils.lerp(rig.rootGroup.rotation.z, targetTiltZ, 0.055);
    }

    // Orbiting dew droplets (Hero scene)
    if (dropletsObj) {
      dropletsObj.droplets.forEach((d, idx) => {
        const ang = d.a + (reducedMotion ? 0 : t * d.speed);
        d.mesh.position.x = Math.cos(ang) * d.r;
        d.mesh.position.z = Math.sin(ang) * d.r * 0.62;
        d.mesh.position.y = d.y + (reducedMotion ? 0 : Math.sin(t * 1.5 + idx * 1.1) * 0.14);
      });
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

  // Initial synchronous frame so canvas is populated immediately
  renderFrame(performance.now());
  rafId = window.requestAnimationFrame(renderLoop);

  return {
    setVariety(key) {
      const preset = VARIETY_PRESETS[key];
      if (!preset) return;
      target.color.set(preset.color);
      target.scaleXZ = preset.scaleXZ;
      target.scaleY = preset.scaleY;
      target.bump = preset.bump;
      target.clearcoat = preset.clearcoat;
      // Playful 360 spin impulse so user immediately sees morph & luster shift
      velY += 0.16;
    }
  };
}

export function initHeroCitrus3D(canvasEl, fallbackEl) {
  return createCitrusStage(canvasEl, fallbackEl, {
    initialPreset: VARIETY_PRESETS.murcott,
    withDroplets: true,
    cameraZ: 5.4,
    shadowOpacity: 0.36,
    autoSpinSpeed: 0.0046,
    floatAmp: 0.095
  });
}

export function initVarietyCitrus3D(canvasEl, fallbackEl) {
  return createCitrusStage(canvasEl, fallbackEl, {
    initialPreset: VARIETY_PRESETS.criolla,
    withDroplets: false,
    cameraZ: 4.85,
    shadowOpacity: 0.44,
    autoSpinSpeed: 0.0052,
    floatAmp: 0.065
  });
}
