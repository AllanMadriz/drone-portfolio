// Hero 3D drone (three.js). Modelled in code so it needs no asset licence; if SITE.modelo3d points to a
// .glb, that model is used instead. Scroll through the hero "stage" drives the choreography.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { VignetteShader } from "three/addons/shaders/VignetteShader.js";

const S = window.SITE;
const canvas = document.querySelector("[data-drone3d]");
const stage = document.querySelector("[data-stage]");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Phones and touch tablets get the light path: no ambient occlusion, smaller shadow map
const lite = matchMedia("(pointer: coarse)").matches || (navigator.deviceMemory || 8) <= 4;

// Aerial perspective: distance haze brightens toward the sun, the way real air scatters light.
// Patched into three's fog chunks so every fogged material shares it; the sky dome uses the
// same glow so terrain fades seamlessly into the horizon.
const fogU = { uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunGlow: { value: new THREE.Color(0) } };
const GLOW = "uSunGlow * (pow(sunAmt, 6.0) + 0.6 * pow(sunAmt, 64.0))";
THREE.ShaderChunk.fog_pars_vertex = "#ifdef USE_FOG\n varying float vFogDepth;\n varying vec3 vFogWorld;\n#endif";
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vec4 fogW = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    fogW = instanceMatrix * fogW;
  #endif
  vFogWorld = (modelMatrix * fogW).xyz;
#endif`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  uniform vec3 uSunDir;
  uniform vec3 uSunGlow;
  varying float vFogDepth;
  varying vec3 vFogWorld;
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  float sunAmt = max(dot(normalize(vFogWorld - cameraPosition), uSunDir), 0.0);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + ${GLOW}, fogFactor);
#endif`;
const withFog = (m) => { m.onBeforeCompile = (sh) => Object.assign(sh.uniforms, fogU); };

if (canvas && stage) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Filmic curve: highlights (sun glints, city lights) roll off instead of clipping
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  // Slightly high chase-cam: looks down enough to see the landscape the drone flies over,
  // and aims above the drone so it sits just below centre, under the headline
  camera.position.set(0, 3.4, 8.5);
  camera.lookAt(0, 0.7, 0);

  // Sun (moon at night): the only shadow caster, its frustum kept tight around the drone
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 140 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 4;
  key.shadow.camera.updateProjectionMatrix();
  const ambient = new THREE.AmbientLight(0xffffff, 0.08);
  scene.add(key, key.target, ambient);

  // ---------- Sky dome: gradient + sun glow + stars, also baked into the lighting environment ----------
  const skyU = {
    uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
    uSunDir: fogU.uSunDir, uSunGlow: fogU.uSunGlow, uStars: { value: 0 }
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uZenith, uHorizon, uSunDir, uSunGlow; uniform float uStars;
      varying vec3 vDir;
      float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main() {
        vec3 d = normalize(vDir);
        vec3 col = mix(uHorizon, uZenith, smoothstep(-0.02, 0.45, d.y));
        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += ${GLOW} + uSunGlow * smoothstep(0.9993, 0.9997, sunAmt) * 6.0;
        if (uStars > 0.0 && d.y > 0.0) col += step(0.9985, hash(floor(d * 300.0))) * uStars * smoothstep(0.0, 0.3, d.y) * 1.5;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const skyGeo = new THREE.SphereGeometry(80, 48, 24);
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.renderOrder = -1;
  scene.add(sky);
  // Separate little scene for the environment map: same sky over a ground-coloured floor,
  // so the drone's shell reflects real sky above and land below
  const envScene = new THREE.Scene();
  const envGround = new THREE.Mesh(new THREE.CircleGeometry(60, 32), new THREE.MeshBasicMaterial());
  envGround.rotation.x = -Math.PI / 2;
  envGround.position.y = -3;
  envScene.add(new THREE.Mesh(skyGeo, skyMat), envGround);
  let envRT = null, envKey = -1;
  const bakeEnv = (k) => {
    if (Math.abs(k - envKey) < 0.04) return;
    envKey = k;
    const old = envRT;
    envRT = pmrem.fromScene(envScene, 0.02);
    scene.environment = envRT.texture;
    old?.dispose();
  };

  // ---------- Procedural drone (folding-arm quadcopter) ----------
  const mat = {
    shell: new THREE.MeshPhysicalMaterial({ color: 0xe9ebea, roughness: 0.38, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.35 }),
    panel: new THREE.MeshStandardMaterial({ color: 0xc9cdcc, roughness: 0.55 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1b1d1e, roughness: 0.45, metalness: 0.2 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x5c6063, roughness: 0.32, metalness: 0.75 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0a0c10, roughness: 0.05, metalness: 0.4, clearcoat: 1 }),
    blade: new THREE.MeshStandardMaterial({ color: 0xd8dbdb, roughness: 0.4, transparent: true }),
    disc: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    led: new THREE.MeshBasicMaterial({ color: 0xc2352a })
  };
  // Spinning props read as semi-transparent blades over a faint blur disc
  if (!reduced) { mat.blade.opacity = 0.55; mat.disc.opacity = 0.06; }
  const props = [];

  const buildDrone = () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.42, 1.9, 5, 0.18), mat.shell);
    g.add(body);
    const top = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.08, 1.2, 4, 0.04), mat.panel);
    top.position.set(0, 0.22, 0.1);
    g.add(top);
    // Forward obstacle sensors on the nose
    [-0.2, 0.2].forEach((x) => {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 20), mat.glass);
      s.rotation.x = Math.PI / 2;
      s.position.set(x, 0.05, -0.96);
      g.add(s);
    });
    // Gimbal + camera under the nose
    const yoke = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.2, 0.22, 3, 0.05), mat.dark);
    yoke.position.set(0, -0.28, -0.82);
    const cam = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.26, 0.3, 3, 0.07), mat.dark);
    cam.position.set(0, -0.44, -0.86);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.08, 28), mat.glass);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, -0.44, -1.04);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 10, 32), mat.metal);
    ring.position.set(0, -0.44, -1.075);
    g.add(yoke, cam, lens, ring);

    // Arms, motors, legs and propellers
    const arms = [
      { x: -1.3, z: -0.95, from: [-0.45, -0.75] },
      { x: 1.3, z: -0.95, from: [0.45, -0.75] },
      { x: -1.25, z: 0.95, from: [-0.45, 0.75] },
      { x: 1.25, z: 0.95, from: [0.45, 0.75] }
    ];
    arms.forEach(({ x, z, from }, i) => {
      const dx = x - from[0], dz = z - from[1];
      const len = Math.hypot(dx, dz);
      const arm = new THREE.Mesh(new RoundedBoxGeometry(len + 0.1, 0.13, 0.2, 3, 0.06), mat.shell);
      arm.position.set((x + from[0]) / 2, i < 2 ? 0.06 : -0.04, (z + from[1]) / 2);
      arm.rotation.y = -Math.atan2(dz, dx);
      g.add(arm);
      const y = i < 2 ? 0.12 : 0.02;
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 28), mat.metal);
      motor.position.set(x, y, z);
      g.add(motor);
      // Folding landing feet under each motor, in the shell colour
      const leg = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.3, 0.1, 2, 0.03), mat.shell);
      leg.position.set(x, y - 0.22, z);
      g.add(leg);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), mat.led);
      led.position.set(x, y - 0.06, z + (i < 2 ? -0.16 : 0.16));
      g.add(led);
      const prop = new THREE.Group();
      prop.position.set(x, y + 0.14, z);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 16), mat.dark);
      prop.add(hub);
      [0, Math.PI].forEach((a) => {
        const blade = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8), mat.blade);
        blade.scale.set(0.62, 0.012, 0.07);
        blade.position.set(Math.cos(a) * 0.6, 0.01, Math.sin(a) * 0.6);
        blade.rotation.y = -a;
        prop.add(blade);
      });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(1.22, 48), mat.disc);
      disc.rotation.x = -Math.PI / 2;
      prop.add(disc);
      prop.userData.dir = i % 2 ? 1 : -1;
      props.push(prop);
      g.add(prop);
    });
    // Built nose-forward along −z; turn it so the camera faces the viewer
    g.rotation.y = Math.PI;
    return g;
  };

  const castAll = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const rig = new THREE.Group();
  scene.add(rig);
  // Banking, inertia and wind act on this inner group so the callout anchors on the rig stay put
  const tilt = new THREE.Group();
  rig.add(tilt);
  let drone = buildDrone();
  castAll(drone);
  // Blur discs would cast a solid round shadow
  props.forEach((pr) => pr.traverse((m) => { if (m.material === mat.disc) m.castShadow = false; }));
  tilt.add(drone);

  // Anchor points for the HTML callouts. They live on the rig (not the model) so they also
  // work, approximately, with a swapped-in .glb. Coordinates are in the model's nose-forward
  // frame, turned like the model so they track it.
  const anchorFrame = new THREE.Group();
  anchorFrame.rotation.y = Math.PI;
  rig.add(anchorFrame);
  const anchors = {};
  Object.entries({
    lens: [0, -0.44, -1.1], nose: [0, 0.05, -0.98], top: [0, 0.28, 0.15],
    prop: [-1.3, 0.3, -0.95], rear: [1.25, 0.02, 0.95],
    // Prop tips: only used to measure the drone's width on screen
    e0: [-2.5, 0.3, -0.95], e1: [2.5, 0.3, -0.95], e2: [-2.45, 0.1, 0.95], e3: [2.45, 0.1, 0.95]
  }).forEach(([k, [x, y, z]]) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    anchorFrame.add(o);
    anchors[k] = o;
  });
  const callouts = [...document.querySelectorAll("[data-callout]")];
  const v3 = new THREE.Vector3();

  // Optional real model: replaces the procedural one when SITE.modelo3d is set
  if (S.modelo3d) {
    new GLTFLoader().load(S.modelo3d, (gltf) => {
      const m = gltf.scene;
      const box = new THREE.Box3().setFromObject(m);
      const size = box.getSize(new THREE.Vector3()).length();
      m.scale.setScalar(3.6 / size);
      box.setFromObject(m);
      m.position.sub(box.getCenter(new THREE.Vector3()));
      castAll(m);
      m.traverse((o) => o.material && withFog(o.material));
      tilt.remove(drone);
      drone = m;
      tilt.add(drone);
      props.length = 0; // a real model animates (or not) on its own
    });
  }

  // ---------- Landscape the drone flies over (low-poly, fades into the horizon fog) ----------
  // Laid out along −z: mountains (morning), coast (midday), city (night). Scroll slides the
  // whole world toward the camera, so each beat of the hero flies over its own scenery.
  scene.fog = new THREE.Fog(0xffffff, 24, 70);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb9b6ad, 0.6);
  scene.add(hemi);
  const GY = -5;                   // ground level, well below the drone
  const TRAVEL = 82;               // how far the world slides over the whole hero
  const world = new THREE.Group();
  scene.add(world);
  // Seeded random so the scenery is the same on every visit
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const flat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
  const C = (hex) => new THREE.Color(hex);
  const mix = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
  // Ground patch with per-vertex colour (colorAt gets world x, z and the height)
  const terrain = (w, d, zc, segs, heightAt, colorAt) => {
    const g = new THREE.PlaneGeometry(w, d, segs[0], segs[1]);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i) + zc;
      const y = heightAt(x, z);
      pos.setY(i, y);
      const c = colorAt(x, z, y);
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
    m.position.set(0, GY, zc);
    m.receiveShadow = true;
    return m;
  };
  const edge = (z, z0, z1) => Math.min(1, Math.max(0, Math.min(z - z1, z0 - z) / 6)); // fade relief near a biome's ends

  // --- Mountains (z 15 → −35): distinct peaks either side of a forested valley ---
  const peaks = [
    [-13, -2, 8, 6], [12, -7, 10, 7], [-20, -17, 12, 8], [19, -21, 9, 7],
    [-8, -27, 7, 5.5], [7, -31, 8, 6], [24, 5, 7, 6], [-25, 7, 6, 6], [30, -12, 11, 8], [-31, -8, 10, 8]
  ];
  const mountH = (x, z) => {
    let h = 0.35 * (Math.sin(x * 0.5 + z * 0.3) + Math.sin(z * 0.6 - x * 0.2)) + 0.4;
    peaks.forEach(([px, pz, ph, pr]) => {
      const d2 = ((x - px) ** 2 + (z - pz) ** 2) / (pr * pr);
      h += ph * Math.exp(-d2 * 1.6) * (1 + 0.12 * Math.sin(x * 2.1 + z * 1.7));
    });
    return Math.max(0, h) * edge(z, 15, -35);
  };
  const FOREST = C(0x56744f), ROCK = C(0x8b8c83), CREST = C(0xd6d7cf);
  world.add(terrain(90, 50, -10, [110, 60], mountH, (x, z, y) =>
    y < 2.2 ? mix(FOREST, ROCK, (y - 1.2) / 1) : mix(ROCK, CREST, (y - 4.5) / 3)));
  // Pines dotted over the valley floor and lower slopes
  const pineGeo = new THREE.ConeGeometry(0.32, 1.15, 6);
  pineGeo.translate(0, 0.58, 0);
  const pineSpots = [];
  while (pineSpots.length < 320) {
    const x = (rnd() - 0.5) * 70, z = 13 - rnd() * 46, y = mountH(x, z);
    if (y < 1.6 && Math.abs(x) > 1.2) pineSpots.push([x, y, z]);
  }
  const pines = new THREE.InstancedMesh(pineGeo, flat(0x3f5b3e), pineSpots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  pineSpots.forEach(([x, y, z], i) => {
    const s = 0.7 + rnd() * 0.7;
    pines.setMatrixAt(i, m4.compose(v.set(x, GY + y, z), q, sc.set(s, s * (0.9 + rnd() * 0.5), s)));
  });
  world.add(pines);

  // --- Coast (z −35 → −75): dry sand, wet sand, foam, turquoise shallows, deep water ---
  const coastX = (z) => -1 + 3.5 * Math.sin(z * 0.13);
  const SAND_DRY = C(0xeadfc3), SAND_WET = C(0xc6ad83), SCRUB = C(0x7f9a6c);
  world.add(terrain(90, 40, -55, [90, 40], (x, z) => {
    const d = coastX(z) - x; // >0 on the sand side
    const dunes = 0.25 * Math.sin(x * 0.6 + z * 0.4) * Math.max(0, Math.min(1, d / 6));
    return Math.min(0.35, d * 0.12) + dunes;
  }, (x, z) => {
    const d = coastX(z) - x;
    if (d > 13) return mix(SAND_DRY, SCRUB, (d - 13) / 4);
    return mix(SAND_WET, SAND_DRY, d / 2.5);
  }));
  const waterGeo = new THREE.PlaneGeometry(60, 40, 80, 50);
  waterGeo.rotateX(-Math.PI / 2);
  {
    const pos = waterGeo.attributes.position, cols = new Float32Array(pos.count * 3);
    const FOAM = C(0xf6f7f3), SHALLOW = C(0x74c6bd), DEEP = C(0x3d6d80);
    for (let i = 0; i < pos.count; i++) {
      const d = pos.getX(i) + 28 - coastX(pos.getZ(i) - 55); // distance out from the shoreline
      const c = d < 0.9 ? FOAM : d < 1.6 ? mix(FOAM, SHALLOW, (d - 0.9) / 0.7) : mix(SHALLOW, DEEP, (d - 1.6) / 14);
      cols.set([c.r, c.g, c.b], i * 3);
    }
    waterGeo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  }
  // Tileable ripple normal map, built from integer-frequency sine waves so it repeats seamlessly.
  // Own seed, so the scenery's random sequence (rnd) is unchanged.
  const waterNormals = (() => {
    const N = 256, c = document.createElement("canvas");
    c.width = c.height = N;
    const x = c.getContext("2d"), img = x.createImageData(N, N);
    let s = 3;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const waves = Array.from({ length: 10 }, () => {
      const fx = 1 + Math.floor(r() * 7), fy = Math.floor(r() * 9) - 4;
      return [fx, fy, r() * 6.283, 1 / Math.hypot(fx, fy)];
    });
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        let du = 0, dv = 0;
        waves.forEach(([fx, fy, ph, a]) => {
          const k = a * Math.cos(6.283 * (fx * i + fy * j) / N + ph);
          du += k * fx; dv += k * fy;
        });
        const nx = -du * 0.12, ny = -dv * 0.12, l = Math.hypot(nx, ny, 1), o = (j * N + i) * 4;
        img.data.set([(nx / l * 0.5 + 0.5) * 255, (ny / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255, 255], o);
      }
    }
    x.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(12, 8);
    return t;
  })();
  // Glossy water: Fresnel reflections of the sky and a sun glitter path, over the depth colours
  const water = new THREE.Mesh(waterGeo, new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.07, metalness: 0, ior: 1.33,
    normalMap: waterNormals, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.2
  }));
  water.position.set(28, GY - 0.05, -55);
  water.receiveShadow = true;
  world.add(water);
  const waterBase = Float32Array.from(waterGeo.attributes.position.array);
  // Palm trees leaning toward the sea along the back of the beach
  const trunkMat = flat(0x8a7356), frondMat = flat(0x4f7a4a);
  const trunkGeo = new THREE.CylinderGeometry(0.06, 0.1, 1.7, 5);
  trunkGeo.translate(0, 0.85, 0);
  const frondGeo = new THREE.ConeGeometry(0.16, 1.2, 4);
  frondGeo.rotateZ(-Math.PI / 2);
  frondGeo.translate(0.6, 0, 0);
  for (let i = 0; i < 26; i++) {
    const z = -38 - rnd() * 34, x = coastX(z) - 2.2 - rnd() * 7;
    const palm = new THREE.Group();
    palm.position.set(x, GY + 0.3, z);
    palm.rotation.z = -0.15 - rnd() * 0.2; // lean seaward (+x)
    palm.add(new THREE.Mesh(trunkGeo, trunkMat));
    for (let k = 0; k < 6; k++) {
      const f = new THREE.Mesh(frondGeo, frondMat);
      f.position.y = 1.7;
      f.rotation.set(0, (k / 6) * Math.PI * 2 + rnd() * 0.4, -0.35);
      palm.add(f);
    }
    palm.scale.setScalar(0.8 + rnd() * 0.5);
    world.add(palm);
  }

  // --- City at night (z −75 → −125): blocks with lit windows and street lamps ---
  const cityGround = terrain(90, 50, -100, [1, 1], () => 0, () => C(0x55544f));
  world.add(cityGround);
  const windowsTex = (() => {
    const c = document.createElement("canvas");
    c.width = 32; c.height = 64;
    const x = c.getContext("2d");
    x.fillStyle = "#000";
    x.fillRect(0, 0, 32, 64);
    for (let r = 0; r < 8; r++) {
      for (let k = 0; k < 4; k++) {
        if (rnd() < 0.42) { x.fillStyle = rnd() < 0.8 ? "#ffd690" : "#cfe6ff"; x.fillRect(2 + k * 8, 3 + r * 8, 4, 4); }
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const CITY_DAY = C(0xe7e5e0), CITY_NIGHT = C(0x2b3038);
  const cityMat = new THREE.MeshStandardMaterial({
    color: 0xe7e5e0, roughness: 0.9, flatShading: true,
    emissive: 0xffffff, emissiveMap: windowsTex, emissiveIntensity: 0
  });
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);
  const cells = [], lampSpots = [];
  for (let gx = -14; gx <= 14; gx++) {
    for (let gz = 0; gz < 20; gz++) {
      const x = gx * 2.3, z = -78 - gz * 2.4;
      if (gx % 4 === 0) { lampSpots.push([x - 0.6, z], [x + 0.6, z + 1.2]); continue; } // street
      if (gz % 5 === 0) continue;
      cells.push([x, z]);
    }
  }
  const city = new THREE.InstancedMesh(box, cityMat, cells.length);
  cells.forEach(([x, z], i) => {
    const h = 0.3 + Math.abs(x) * 0.05 + 1.3 * Math.abs(Math.sin(x * 1.7 + z * 0.9));
    city.setMatrixAt(i, m4.compose(v.set(x, GY, z), q, sc.set(1.7, h, 1.8)));
  });
  city.receiveShadow = true;
  world.add(city);
  // Colour above 1 so the bloom pass picks the lamps up as glowing points
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffcf86).multiplyScalar(4), transparent: true, opacity: 0 });
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 8, 6), lampMat, lampSpots.length);
  lampSpots.forEach(([x, z], i) => lamps.setMatrixAt(i, m4.compose(v.set(x, GY + 0.35, z), q, sc.set(1, 1, 1))));
  world.add(lamps);

  // Every fogged material gets the sun-glow haze uniforms (before its first compile)
  scene.traverse((o) => o.material && o.material !== skyMat && withFog(o.material));

  // ---------- Time of day: morning over the mountains, golden hour on the coast, night in the city ----------
  const deg = THREE.MathUtils.degToRad;
  const sunAt = (elev, x, z) => {
    const h = Math.cos(deg(elev)), l = Math.hypot(x, z);
    return new THREE.Vector3(x / l * h, Math.sin(deg(elev)), z / l * h);
  };
  const TOD = [
    { // morning: high sun behind the camera, pale haze
      sun: sunAt(30, 0.95, 0.3), zenith: 0x5f8fbf, horizon: 0xbfd0dc, glow: 0x3a3022,
      light: 0xfff2e2, power: 2.6, hemiSky: 0xd4e3ef, hemiGround: 0x6d6a52, hemi: 0.55, ground: 0x56684b
    },
    { // golden hour: low sun ahead, warm haze and a glitter path on the sea
      sun: sunAt(5, 0.35, -0.94), zenith: 0x4a6a96, horizon: 0xd49a6a, glow: 0x9a4a1c,
      light: 0xffb36e, power: 2.8, hemiSky: 0xf0c8a0, hemiGround: 0x584838, hemi: 0.45, ground: 0x6a5a40
    },
    { // night: cool moonlight from behind-left, stars
      sun: sunAt(28, -0.5, 0.4), zenith: 0x060a11, horizon: 0x141d27, glow: 0x000000,
      light: 0x9db4d8, power: 0.45, hemiSky: 0x2a3a52, hemiGround: 0x0b0d10, hemi: 0.12, ground: 0x0a0d10
    }
  ].map((k) => ({
    ...k, ...Object.fromEntries(["zenith", "horizon", "glow", "light", "hemiSky", "hemiGround", "ground"]
      .map((f) => [f, new THREE.Color(k[f])]))
  }));
  const sunDir = new THREE.Vector3();
  const setTimeOfDay = (g, n) => {
    const [a, b, t] = n > 0 ? [TOD[1], TOD[2], n] : [TOD[0], TOD[1], g];
    const lc = (f) => a[f].clone().lerp(b[f], t);
    sunDir.copy(a.sun).lerp(b.sun, t).normalize();
    fogU.uSunDir.value.copy(sunDir);
    fogU.uSunGlow.value.copy(lc("glow"));
    skyU.uZenith.value.copy(lc("zenith"));
    skyU.uHorizon.value.copy(lc("horizon"));
    skyU.uStars.value = reduced ? n * 0.6 : n;
    scene.fog.color.copy(skyU.uHorizon.value);
    key.color.copy(lc("light"));
    key.intensity = THREE.MathUtils.lerp(a.power, b.power, t);
    hemi.color.copy(lc("hemiSky"));
    hemi.groundColor.copy(lc("hemiGround"));
    hemi.intensity = THREE.MathUtils.lerp(a.hemi, b.hemi, t);
    envGround.material.color.copy(lc("ground"));
    bakeEnv(g + n);
  };

  // ---------- Post-processing: ambient occlusion, bloom, AgX tone mapping, lens vignette ----------
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  let gtao = null;
  if (!lite) {
    gtao = new GTAOPass(scene, camera, 1, 1);
    gtao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1, scale: 1.2 });
    gtao.blendIntensity = 0.9;
    composer.addPass(gtao);
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.15, 0.5, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const vignette = new ShaderPass(VignetteShader);
  vignette.uniforms.offset.value = 0.95;
  vignette.uniforms.darkness.value = 1.15;
  composer.addPass(vignette);

  // ---------- Sizing ----------
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    // Back off until the drone's full span (props included, ~5.4 units) fits the screen width
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    camera.position.z = Math.max(10.5, 5.4 / (2 * halfH));
    // Re-aim after moving back, or a far (phone) camera keeps the near angle and frames too low
    camera.lookAt(0, 0.7, 0);
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
  };
  addEventListener("resize", resize);
  resize();

  // ---------- Scroll + pointer choreography ----------
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const seg = (p, a, b) => ease(Math.min(1, Math.max(0, (p - a) / (b - a))));
  let pointer = { x: 0, y: 0 }, smooth = { x: 0, y: 0 }, prog = 0;
  addEventListener("pointermove", (e) => {
    pointer.x = e.clientX / innerWidth - 0.5;
    pointer.y = e.clientY / innerHeight - 0.5;
  }, { passive: true });
  const progress = () => {
    const r = stage.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
  };

  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(stage);

  const UP = new THREE.Vector3(0, 1, 0), vel = new THREE.Vector3(), lastPos = new THREE.Vector3();
  const bank = { x: 0, z: 0 }, spin = { x: 0, z: 0 };
  const clock = new THREE.Clock();
  const tick = () => {
    requestAnimationFrame(tick);
    // Delta time keeps smoothing and prop spin the same on 60 Hz and 120 Hz screens;
    // clamped so returning from an off-screen pause doesn't jump
    const dt = Math.min(0.05, clock.getDelta());
    if (!visible) return;
    const t = clock.elapsedTime;
    const target = progress();
    prog = reduced ? target : THREE.MathUtils.damp(prog, target, 5, dt);
    smooth.x = THREE.MathUtils.damp(smooth.x, pointer.x, 3, dt);
    smooth.y = THREE.MathUtils.damp(smooth.y, pointer.y, 3, dt);
    const p = prog;

    // 0 → .35: three-quarter front view turns to profile and drifts right
    // .35 → .7: pitches forward like it is cruising, camera pushes in
    // .7 → 1: climbs and leaves frame
    const a = seg(p, 0, 0.35), b = seg(p, 0.35, 0.7), c = seg(p, 0.7, 1);
    rig.rotation.y = lerp(-0.55, 1.05, a) + lerp(0, 0.9, b) + smooth.x * 0.5;
    rig.rotation.x = lerp(0.08, 0.32, b) + smooth.y * 0.25;
    rig.rotation.z = lerp(0, -0.12, b);
    // Sideways drift; kept small on upright phones where the drone already fills the width
    const drift = camera.aspect < 0.8 ? 0.15 : 1.1;
    rig.position.x = lerp(0, drift, a) - lerp(0, drift, b);
    rig.position.y = (reduced ? 0 : Math.sin(t * 1.6) * 0.06) + lerp(0, 0.4, c);
    rig.position.z = lerp(0, 1.6, b) - lerp(0, 2, c);

    // Flight dynamics: a quadcopter tilts into the direction it moves (pitch forward, roll
    // sideways), settles with a little spring overshoot, and is nudged by gusts
    if (dt > 0 && !reduced) {
      vel.set(rig.position.x - lastPos.x, 0, rig.position.z - lastPos.z).divideScalar(dt)
        .applyAxisAngle(UP, -rig.rotation.y);
      const goal = {
        x: THREE.MathUtils.clamp(vel.z * 0.12, -0.35, 0.35),
        z: THREE.MathUtils.clamp(-vel.x * 0.12, -0.35, 0.35)
      };
      ["x", "z"].forEach((k) => {
        spin[k] += ((goal[k] - bank[k]) * 40 - spin[k] * 9) * dt;
        bank[k] += spin[k] * dt;
      });
      tilt.rotation.x = bank.x + 0.015 * Math.sin(t * 1.3 + 2) + 0.008 * Math.sin(t * 3.1);
      tilt.rotation.z = bank.z + 0.02 * Math.sin(t * 0.9) + 0.012 * Math.sin(t * 2.3 + 1);
      tilt.rotation.y = 0.012 * Math.sin(t * 0.6 + 4);
    }
    lastPos.copy(rig.position);

    // Fly the world past: scroll slides the landscape toward the camera, beat by beat
    world.position.z = p * TRAVEL;
    // Golden hour over the coast, then night falls as the city comes in
    const g = seg(target, 0.28, 0.55);
    const n = seg(target, 0.6, 0.76);
    setTimeOfDay(g, n);
    key.target.position.copy(rig.position);
    key.position.copy(rig.position).addScaledVector(sunDir, 30);
    renderer.toneMappingExposure = lerp(1.0, 0.95, n);
    bloom.strength = 0.12 + g * 0.12 + n * 0.8;
    cityMat.emissiveIntensity = n * 1.8;
    // At night the environment must not light the city, or the facades stay day-white.
    // Dim its reflection and the facade colour so only windows glow.
    cityMat.envMapIntensity = cityGround.material.envMapIntensity = lerp(1, 0.04, n);
    cityMat.color.copy(CITY_DAY).lerp(CITY_NIGHT, n);
    lampMat.opacity = n;
    stage.style.setProperty("--night", n.toFixed(3));
    stage.classList.toggle("is-night", n > 0.5);
    // Closing mist that hands over to the showreel (see .stage__mist)
    stage.style.setProperty("--mist", seg(target, 0.86, 1).toFixed(3));
    // Gentle swell on the sea
    if (!reduced) {
      const wp = waterGeo.attributes.position;
      for (let i = 0; i < wp.count; i++) {
        const x = waterBase[i * 3], z = waterBase[i * 3 + 2];
        wp.setY(i, Math.sin(x * 0.7 + t * 1.4) * 0.08 + Math.sin(z * 0.9 - t * 1.1) * 0.06);
      }
      wp.needsUpdate = true;
      waterNormals.offset.x += dt * 0.012;
      waterNormals.offset.y += dt * 0.007;
    }

    // Props always spinning; blur disc fades in as they speed up
    const speed = reduced ? 0 : (33 + b * 15) * dt; // rad/s, ≈ the old 0.55–0.8 rad per 60 Hz frame
    props.forEach((pr) => { pr.rotation.y += speed * pr.userData.dir; });
    composer.render();

    // Pin each callout to its part on screen; show the pair that belongs to this third of the scroll
    // Raw scroll position (not the eased pose) so labels switch with the headline in home.js
    const beat = target < 0.34 ? 0 : target < 0.67 ? 1 : 2;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const toScreen = (o) => {
      o.getWorldPosition(v3).project(camera);
      return [(v3.x + 1) / 2 * w, (1 - v3.y) / 2 * h];
    };
    // Drone's horizontal extent this frame, so labels can clear its silhouette
    const pts = ["e0", "e1", "e2", "e3", "lens"].map((k) => toScreen(anchors[k]));
    const xs = pts.map((q) => q[0]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), midX = (minX + maxX) / 2;
    const bottomY = Math.max(...pts.map((q) => q[1]));
    // Narrow screens: the drone fills the width, so lines drop below it instead of out to the side
    const down = w < 600;
    const seen = {};
    callouts.forEach((el) => {
      const [x, y] = toScreen(anchors[el.dataset.callout]);
      const b = el.dataset.beat;
      const nth = seen[b] = (seen[b] ?? -1) + 1; // 0 or 1 within its beat, used to stagger
      const labelW = el.lastElementChild.lastElementChild.offsetWidth;
      let len;
      if (down) {
        len = bottomY - y + 22 + nth * 30;
        // Keep the label on screen even when its part is near an edge
        const cx = Math.min(w - labelW / 2 - 10, Math.max(labelW / 2 + 10, x));
        el.style.setProperty("--dx", `${(cx - x).toFixed(1)}px`);
      } else {
        // Point away from the drone's centre and run the line past its edge,
        // but never so long that the label leaves the screen
        const left = x < midX;
        const room = (left ? x : w - x) - labelW - 36;
        len = Math.max(20, Math.min((left ? x - minX : maxX - x) + 24, room));
        el.classList.toggle("callout--left", left);
      }
      el.classList.toggle("callout--down", down);
      el.style.setProperty("--len", `${len.toFixed(0)}px`);
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.classList.toggle("is-on", +b === beat);
    });
  };
  tick();
  document.documentElement.classList.add("has-3d");
}
