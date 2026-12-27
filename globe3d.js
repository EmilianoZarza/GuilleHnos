/**
 * Guille Hnos. — Globo 3D interactivo de logística y exportación (Three.js).
 *
 * Muestra el origen en Villa del Rosario (Entre Ríos), el tramo nacional hacia el
 * Mercado Central de Buenos Aires / puertos, y rutas ilustrativas de exportación
 * animadas como cometas sobre un globo de puntos generado a partir de una máscara
 * de tierra liviana (assets/land-mask.png, ~4 KB).
 */
import * as THREE from './vendor/three.module.min.js';

const DEG = Math.PI / 180;

const PALETTE = {
  ocean: 0x0c2418,
  oceanEmissive: 0x061710,
  land: new THREE.Color(0xf3ead9),
  orange: 0xee7616,
  leaf: 0x8dbe22,
  cream: 0xfaf6ef,
  atmosphere: new THREE.Color(0x9fd36b)
};

const PLACES = {
  vdr: { lat: -30.8, lon: -58.3 },     // Villa del Rosario, Entre Ríos
  ba: { lat: -34.66, lon: -58.5 },      // Mercado Central / Puerto de Buenos Aires
  brazil: { lat: -23.5, lon: -46.6 },
  northAmerica: { lat: 39.9, lon: -75.2 },
  europe: { lat: 51.9, lon: 4.5 },
  middleEast: { lat: 25.2, lon: 55.3 }
};

/* Rutas: tramo nacional + rutas ilustrativas de exportación desde el puerto. */
const ROUTES = [
  { from: 'vdr', to: 'ba', color: PALETTE.orange, lift: 0.16, speed: 0.42, delay: 0, domestic: true },
  { from: 'ba', to: 'brazil', color: PALETTE.leaf, lift: 0.18, speed: 0.34, delay: 0.9 },
  { from: 'ba', to: 'northAmerica', color: PALETTE.cream, lift: 0.3, speed: 0.22, delay: 1.6 },
  { from: 'ba', to: 'europe', color: PALETTE.leaf, lift: 0.34, speed: 0.2, delay: 2.3 },
  { from: 'ba', to: 'middleEast', color: PALETTE.cream, lift: 0.36, speed: 0.19, delay: 3.1 }
];

const HOME = { lon: -42, lat: -20 };

function latLonToVector(lat, lon, radius = 1) {
  const phi = (90 - lat) * DEG;
  const theta = (lon + 180) * DEG;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function loadImageData(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      resolve(ctx.getImageData(0, 0, canvas.width, canvas.height));
    };
    img.onerror = reject;
    img.src = src;
  });
}

/* Distribución Fibonacci sobre la esfera, filtrada por la máscara de tierra. */
function buildLandPoints(imageData, count) {
  const { width, height, data } = imageData;
  const positions = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = golden * i;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;

    const lat = 90 - Math.acos(y) / DEG;
    let lon = Math.atan2(z, -x) / DEG - 180;
    if (lon < -180) lon += 360;

    const px = Math.min(width - 1, Math.max(0, Math.floor(((lon + 180) / 360) * width)));
    const py = Math.min(height - 1, Math.max(0, Math.floor(((90 - lat) / 180) * height)));
    if (data[(py * width + px) * 4] > 127) {
      positions.push(x * 1.004, y * 1.004, z * 1.004);
    }
  }
  return new Float32Array(positions);
}

function createDotsMaterial(pixelRatio) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: PALETTE.land },
      uAccent: { value: new THREE.Color(PALETTE.leaf) },
      uSize: { value: 2.35 * pixelRatio },
      uFocus: { value: latLonToVector(PLACES.vdr.lat, PLACES.vdr.lon) }
    },
    vertexShader: /* glsl */ `
      uniform float uSize;
      uniform vec3 uFocus;
      varying float vFacing;
      varying float vNear;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normalize(position));
        vFacing = clamp(dot(n, normalize(-mvPosition.xyz)), 0.0, 1.0);
        vNear = smoothstep(0.86, 0.995, dot(normalize(position), normalize(uFocus)));
        gl_PointSize = uSize * (3.2 / -mvPosition.z) * (0.75 + vFacing * 0.35);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uAccent;
      varying float vFacing;
      varying float vNear;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        float alpha = smoothstep(0.5, 0.32, d) * (0.18 + vFacing * 0.82);
        vec3 col = mix(uColor, uAccent, vNear * 0.85);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
}

function createAtmosphere() {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.BackSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: PALETTE.atmosphere } },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float rim = pow(1.0 - abs(dot(vNormal, vView)), 3.4);
        gl_FragColor = vec4(uColor, rim * 0.42);
      }
    `
  });
  return new THREE.Mesh(new THREE.SphereGeometry(1.085, 64, 48), material);
}

function createMarker(place, color, size) {
  const group = new THREE.Group();
  const normal = latLonToVector(place.lat, place.lon).normalize();
  group.position.copy(normal.clone().multiplyScalar(1.006));
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);

  const core = new THREE.Mesh(
    new THREE.CircleGeometry(size, 32),
    new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false })
  );
  core.position.z = 0.002;
  group.add(core);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(size * 1.25, size * 1.6, 48),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide })
  );
  group.add(ring);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.12, size * 0.12, size * 3.4, 8),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })
  );
  stem.rotation.x = Math.PI / 2;
  stem.position.z = size * 1.7;
  group.add(stem);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(size * 0.42, 16, 12),
    new THREE.MeshBasicMaterial({ color })
  );
  head.position.z = size * 3.4;
  group.add(head);

  return { group, ring, normal, phase: Math.random() * Math.PI * 2 };
}

function createRoute(route) {
  const a = latLonToVector(PLACES[route.from].lat, PLACES[route.from].lon);
  const b = latLonToVector(PLACES[route.to].lat, PLACES[route.to].lon);
  const h = 1 + route.lift;
  const c1 = a.clone().lerp(b, 0.25).normalize().multiplyScalar(h);
  const c2 = a.clone().lerp(b, 0.75).normalize().multiplyScalar(h);
  const curve = new THREE.CubicBezierCurve3(a.clone().multiplyScalar(1.004), c1, c2, b.clone().multiplyScalar(1.004));

  const tubular = 140;
  const radial = 6;
  const radius = route.domestic ? 0.0075 : 0.0055;

  const ghost = new THREE.Mesh(
    new THREE.TubeGeometry(curve, tubular, radius * 0.55, radial, false),
    new THREE.MeshBasicMaterial({ color: route.color, transparent: true, opacity: 0.16, depthWrite: false })
  );

  const cometGeometry = new THREE.TubeGeometry(curve, tubular, radius, radial, false);
  const comet = new THREE.Mesh(
    cometGeometry,
    new THREE.MeshBasicMaterial({ color: route.color, transparent: true, opacity: 0.95, depthWrite: false })
  );

  const spark = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 2.6, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })
  );

  return { ...route, curve, ghost, comet, spark, tubular, perSegment: radial * 6 };
}

function updateRoute(r, time, reducedMotion) {
  const total = r.tubular * r.perSegment;
  if (reducedMotion) {
    r.comet.geometry.setDrawRange(0, total);
    r.spark.visible = false;
    return;
  }
  const cycle = 1 / r.speed + 1.4;
  const t = ((time - r.delay) % cycle + cycle) % cycle;
  const p = Math.min(1, (t * r.speed));
  const head = Math.min(1, p / 0.62);
  const tail = Math.max(0, (p - 0.42) / 0.58);
  const start = Math.floor(tail * r.tubular) * r.perSegment;
  const end = Math.floor(head * r.tubular) * r.perSegment;
  r.comet.geometry.setDrawRange(start, Math.max(0, end - start));
  r.comet.visible = time > r.delay && end > start;
  r.spark.visible = r.comet.visible && head < 1;
  if (r.spark.visible) r.spark.position.copy(r.curve.getPoint(head));
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLElement} wrap contenedor con labels [data-globe-label]
 */
export function initExportGlobe3D(canvas, wrap) {
  if (!canvas || !wrap) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch (err) {
    wrap.classList.add('is-fallback');
    return null;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 4.5);

  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xfff1dc, 1.6);
  key.position.set(-3, 2.5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb8e07a, 0.9);
  rim.position.set(3.5, -1, -2);
  scene.add(rim);

  const tiltGroup = new THREE.Group();
  const spinGroup = new THREE.Group();
  tiltGroup.add(spinGroup);
  scene.add(tiltGroup);
  scene.add(createAtmosphere());

  const ocean = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 72),
    new THREE.MeshStandardMaterial({
      color: PALETTE.ocean,
      emissive: PALETTE.oceanEmissive,
      roughness: 0.62,
      metalness: 0.08
    })
  );
  spinGroup.add(ocean);

  const markers = [
    createMarker(PLACES.vdr, PALETTE.orange, 0.024),
    createMarker(PLACES.ba, PALETTE.cream, 0.018),
    createMarker(PLACES.brazil, PALETTE.leaf, 0.013),
    createMarker(PLACES.northAmerica, PALETTE.leaf, 0.013),
    createMarker(PLACES.europe, PALETTE.leaf, 0.013),
    createMarker(PLACES.middleEast, PALETTE.leaf, 0.013)
  ];
  markers.forEach((m) => spinGroup.add(m.group));

  const routes = ROUTES.map(createRoute);
  routes.forEach((r) => spinGroup.add(r.ghost, r.comet, r.spark));

  loadImageData(new URL('./assets/land-mask.png', import.meta.url).href)
    .then((imageData) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(buildLandPoints(imageData, 26000), 3));
      spinGroup.add(new THREE.Points(geometry, createDotsMaterial(pixelRatio)));
      requestRender();
    })
    .catch(() => {
      /* Sin máscara: el globo se muestra igual con rutas y marcadores. */
    });

  /* Etiquetas HTML ancladas a puntos del globo. */
  const labels = Array.from(wrap.querySelectorAll('[data-globe-label]'))
    .map((el) => {
      const place = PLACES[el.dataset.globeLabel];
      return place ? { el, local: latLonToVector(place.lat, place.lon, 1.02) } : null;
    })
    .filter(Boolean);

  /* Orientación: hogar centrado en el Atlántico Sur, mostrando Argentina. */
  const homeYaw = (() => {
    const v = latLonToVector(HOME.lat, HOME.lon);
    return -Math.atan2(v.x, v.z);
  })();
  const homeTilt = HOME.lat * DEG; // latitud sur (negativa) => el hemisferio sur sube al centro
  const state = {
    yaw: homeYaw + 0.5,
    tilt: homeTilt,
    vYaw: 0,
    vTilt: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    lastInteraction: -10
  };

  const clock = new THREE.Clock();
  let width = 0;
  let height = 0;
  let visible = true;
  let frameId = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = camera.aspect < 1 ? 4.5 / Math.max(camera.aspect, 0.6) : 4.5;
    camera.updateProjectionMatrix();
    requestRender();
  }

  const tmp = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  function updateLabels() {
    for (const label of labels) {
      tmp.copy(label.local);
      spinGroup.localToWorld(tmp);
      camDir.copy(camera.position).sub(tmp).normalize();
      const facing = tmp.clone().normalize().dot(camDir);
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * width;
      const y = (-tmp.y * 0.5 + 0.5) * height;
      label.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      label.el.classList.toggle('is-hidden', facing < 0.22);
    }
  }

  function step() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;

    if (!state.dragging) {
      state.yaw += state.vYaw;
      state.tilt += state.vTilt;
      state.vYaw *= 0.93;
      state.vTilt *= 0.9;
      if (time - state.lastInteraction > 2.6) {
        const sway = reducedMotion ? 0 : Math.sin(time * 0.22) * 0.32;
        state.yaw += (homeYaw + sway - state.yaw) * Math.min(1, dt * 0.9);
        state.tilt += (homeTilt - state.tilt) * Math.min(1, dt * 1.2);
      }
    }
    state.tilt = Math.max(-0.9, Math.min(0.9, state.tilt));
    spinGroup.rotation.y = state.yaw;
    tiltGroup.rotation.x = state.tilt;

    routes.forEach((r) => updateRoute(r, time, reducedMotion));
    markers.forEach((m, i) => {
      const s = reducedMotion ? 1.2 : 1 + ((time * 0.8 + m.phase) % 1) * 1.4;
      m.ring.scale.setScalar(s);
      m.ring.material.opacity = reducedMotion ? 0.5 : Math.max(0, 0.8 - (s - 1) / 1.6);
      if (i === 0) m.ring.material.opacity *= 1.15;
    });

    updateLabels();
    renderer.render(scene, camera);
  }

  function loop() {
    frameId = 0;
    if (!visible) return;
    step();
    frameId = requestAnimationFrame(loop);
  }

  function requestRender() {
    if (!frameId && visible) frameId = requestAnimationFrame(loop);
  }

  /* Interacción: arrastrar para girar con inercia. */
  canvas.addEventListener('pointerdown', (e) => {
    state.dragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.vYaw = 0;
    state.vTilt = 0;
    canvas.setPointerCapture?.(e.pointerId);
    wrap.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.lastX;
    const dy = e.clientY - state.lastY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    const k = 3.2 / Math.max(width, 1);
    state.yaw += dx * k;
    state.tilt += dy * k;
    state.vYaw = dx * k;
    state.vTilt = dy * k;
    state.lastInteraction = clock.elapsedTime;
  });
  const endDrag = () => {
    if (!state.dragging) return;
    state.dragging = false;
    state.lastInteraction = clock.elapsedTime;
    wrap.classList.remove('is-dragging');
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', endDrag);

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      if (visible) {
        clock.getDelta();
        requestRender();
      }
    },
    { rootMargin: '120px' }
  ).observe(canvas);

  resize();
  wrap.classList.add('is-ready');
  requestRender();

  return { renderer };
}
