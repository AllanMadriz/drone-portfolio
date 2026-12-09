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
const fogU = { uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunGlow: { value: new THREE.Color(0) }, uZenith: { value: new THREE.Color() } };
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
  uniform vec3 uZenith;
  varying float vFogDepth;
  varying vec3 vFogWorld;
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  vec3 fogDir = normalize(vFogWorld - cameraPosition);
  float sunAmt = max(dot(fogDir, uSunDir), 0.0);
  // Same gradient as the sky dome, so anything far away dissolves into the sky behind it
  vec3 skyCol = mix(fogColor, uZenith, smoothstep(-0.02, 0.45, fogDir.y));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, skyCol + ${GLOW}, fogFactor);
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

  const camera = new THREE.PerspectiveCamera(32, 1, 1, 100);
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
    uZenith: fogU.uZenith, uHorizon: { value: new THREE.Color() },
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
  // Own scene, drawn in its own pass first: kept out of the AO pass, which would shade the dome
  const skyScene = new THREE.Scene();
  skyScene.add(sky);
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
  // Small canvas textures give the plastics real surface: a carbon weave on the dark parts,
  // faint roughness variation on the shell (so highlights break up like moulded plastic)
  const canvasTex = (n, paint, repeat) => {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    paint(c.getContext("2d"), n);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    return t;
  };
  const carbon = canvasTex(32, (x, n) => {
    for (let j = 0; j < n; j += 8) {
      for (let i = 0; i < n; i += 8) {
        const g = x.createLinearGradient(i, j, (i / 8 + j / 8) % 2 ? i + 8 : i, (i / 8 + j / 8) % 2 ? j : j + 8);
        g.addColorStop(0, "#2a2c2e"); g.addColorStop(0.5, "#45484b"); g.addColorStop(1, "#2a2c2e");
        x.fillStyle = g; x.fillRect(i, j, 8, 8);
      }
    }
  }, 6);
  carbon.colorSpace = THREE.SRGBColorSpace;
  const grain = canvasTex(128, (x, n) => {
    let s = 9;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let j = 0; j < n; j += 2) for (let i = 0; i < n; i += 2) { const v = 150 + r() * 60; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, j, 2, 2); }
  }, 3);
  // Prop blur: transparent hub, faint radial streaks, denser ring toward the tips
  const blurTex = (() => {
    const N = 256, c = document.createElement("canvas");
    c.width = c.height = N;
    const x = c.getContext("2d"), h = N / 2;
    const g = x.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.15, "rgba(255,255,255,0.15)");
    g.addColorStop(0.8, "rgba(255,255,255,0.5)"); g.addColorStop(0.93, "rgba(255,255,255,0.85)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, N, N);
    x.globalCompositeOperation = "destination-out";
    for (let k = 0; k < 90; k++) {
      const a = k / 90 * Math.PI * 2;
      x.strokeStyle = `rgba(0,0,0,${0.15 + (k % 3) * 0.12})`;
      x.beginPath(); x.moveTo(h, h); x.lineTo(h + Math.cos(a) * h, h + Math.sin(a) * h); x.stroke();
    }
    return new THREE.CanvasTexture(c);
  })();
  const mat = {
    shell: new THREE.MeshPhysicalMaterial({ color: 0xe9ebea, roughness: 0.42, roughnessMap: grain, metalness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    panel: new THREE.MeshStandardMaterial({ color: 0xc9cdcc, roughness: 0.55, roughnessMap: grain }),
    dark: new THREE.MeshStandardMaterial({ color: 0xffffff, map: carbon, roughness: 0.4, metalness: 0.25 }),
    seam: new THREE.MeshStandardMaterial({ color: 0x55595b, roughness: 0.7 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x5c6063, roughness: 0.3, metalness: 0.8 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0a0c10, roughness: 0.05, metalness: 0.4, clearcoat: 1 }),
    // Multi-coated lens: thin-film iridescence gives the green/purple sheen of real optics
    lens: new THREE.MeshPhysicalMaterial({ color: 0x07080b, roughness: 0.04, metalness: 0.3, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [250, 600] }),
    blade: new THREE.MeshStandardMaterial({ color: 0xd8dbdb, roughness: 0.4, transparent: true, side: THREE.DoubleSide }),
    disc: new THREE.MeshBasicMaterial({ color: 0xd9dcdc, map: blurTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    led: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc2352a).multiplyScalar(2.5) }),
    ledGreen: new THREE.MeshBasicMaterial({ color: new THREE.Color(0x3fbf6a).multiplyScalar(2.5) })
  };
  // Spinning props read as semi-transparent blades over a streaked blur disc
  if (!reduced) { mat.blade.opacity = 0.5; mat.disc.opacity = 0.2; }
  const props = [];
  // Tapered blade outline (root narrow, widest a third out, rounded tip), extruded thin
  const bladeGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0.05, -0.025);
    s.bezierCurveTo(0.35, -0.075, 0.8, -0.06, 1.12, -0.02);
    s.quadraticCurveTo(1.18, 0, 1.12, 0.03);
    s.bezierCurveTo(0.8, 0.05, 0.35, 0.06, 0.05, 0.025);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 12 });
    g.rotateX(Math.PI / 2);
    return g;
  })();
  let gimbal = null;

  const buildDrone = () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.42, 1.9, 5, 0.18), mat.shell);
    g.add(body);
    const top = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.08, 1.2, 4, 0.04), mat.panel);
    top.position.set(0, 0.22, 0.1);
    g.add(top);
    // GPS module bump and the battery's split line and pull tab at the back
    const gps = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.05, 0.3, 3, 0.02), mat.panel);
    gps.position.set(0, 0.27, -0.15);
    g.add(gps);
    [-1, 1].forEach((sx) => {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.3, 1.1), mat.seam);
      seam.position.set(sx * 0.501, 0, 0.25);
      g.add(seam);
      // Cooling vents along each flank
      for (let k = 0; k < 5; k++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.16), mat.dark);
        slat.position.set(sx * 0.5, -0.06 + k * 0.045, -0.45);
        g.add(slat);
      }
    });
    const tab = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.06, 0.05, 2, 0.02), mat.dark);
    tab.position.set(0, 0.05, 0.96);
    g.add(tab);
    // Forward obstacle sensors on the nose, downward sensors underneath, a status LED
    [-0.2, 0.2].forEach((x) => {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 20), mat.glass);
      s.rotation.x = Math.PI / 2;
      s.position.set(x, 0.05, -0.96);
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16), mat.glass);
      d.position.set(x * 0.8, -0.21, 0.1);
      g.add(s, d);
    });
    const status = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), mat.ledGreen);
    status.position.set(0, 0.16, 0.95);
    g.add(status);
    // Gimbal + camera under the nose, on its own pivot so it can stay level (see tick)
    gimbal = new THREE.Group();
    gimbal.position.set(0, -0.24, -0.8);
    const yoke = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.12, 0.22, 3, 0.04), mat.dark);
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.22, 0.12, 2, 0.02), mat.dark);
    arm.position.set(0.2, -0.13, -0.04);
    const cam = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.26, 0.3, 3, 0.07), mat.dark);
    cam.position.set(0, -0.2, -0.06);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.08, 28), mat.lens);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, -0.2, -0.24);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 10, 32), mat.metal);
    ring.position.set(0, -0.2, -0.275);
    gimbal.add(yoke, arm, cam, lens, ring);
    g.add(gimbal);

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
      // Motor: metal bell over a dark stator band with cooling slots
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.12, 28), mat.metal);
      motor.position.set(x, y + 0.03, z);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.06, 28, 1, true), mat.dark);
      band.position.set(x, y - 0.06, z);
      g.add(motor, band);
      // Folding landing feet under each motor, in the shell colour
      const leg = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.3, 0.1, 2, 0.03), mat.shell);
      leg.position.set(x, y - 0.22, z);
      g.add(leg);
      // Navigation lights: red at the front arms, green at the back
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), i < 2 ? mat.led : mat.ledGreen);
      led.position.set(x, y - 0.06, z + (i < 2 ? -0.16 : 0.16));
      g.add(led);
      const prop = new THREE.Group();
      prop.position.set(x, y + 0.14, z);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 16), mat.dark);
      prop.add(hub);
      [0, Math.PI].forEach((a) => {
        const blade = new THREE.Mesh(bladeGeo, mat.blade);
        blade.rotation.set(0.16 * (i % 2 ? 1 : -1), -a, 0, "YXZ"); // pitch, so they read as airfoils
        blade.position.y = 0.01;
        prop.add(blade);
      });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), mat.disc);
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

  // Drone meshes also live on layer 1, the only layer the AO pass looks at
  const castAll = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.layers.enable(1); } });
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
  scene.fog = new THREE.Fog(0xffffff, 30, 88);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb9b6ad, 0.6);
  scene.add(hemi);
  const GY = -5;                   // ground level, well below the drone
  const TRAVEL = 82;               // how far the world slides over the whole hero
  const world = new THREE.Group();
  scene.add(world);
  // Seeded random so the scenery is the same on every visit
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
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

  // --- Real places: Arenal volcano (morning) and Uvita's Whale Tail (golden hour) ---
  // Heights (Int16, metres) and Sentinel-2 imagery are baked into the scene's local frame
  // (1 unit = 160 m, same scale vertically). Meshes exist from the start and get their relief
  // and photo when the files arrive.
  const realTerrain = (name, w, d, zc, [sx, sz], toY) => {
    const g = new THREE.PlaneGeometry(w, d, sx, sz);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4d6446, roughness: 0.95 }));
    m.position.set(0, GY, zc);
    m.receiveShadow = true;
    world.add(m);
    const ready = Promise.all([
      fetch(`assets/terrain/${name}.height.bin`).then((r) => r.arrayBuffer()),
      new THREE.TextureLoader().loadAsync(`assets/terrain/${name}.jpg`)
    ]).then(([buf, tex]) => {
      const h = new Int16Array(buf), pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setY(i, toY(h[i], pos.getX(i), pos.getZ(i) + zc));
      pos.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      m.material.map = tex;
      m.material.color.set(0xffffff);
      m.material.needsUpdate = true;
      return h;
    });
    return { mesh: m, ready };
  };

  // Mountains (z 15 → −35): flying west from the La Fortuna plain toward Arenal, the cone ahead-left.
  // Relief at 0.75 so the summit stays near the drone's altitude.
  realTerrain("arenal", 90, 50, -10, [180, 100], (h, x, z) => Math.max(0, (h - 300) / 160) * 0.75 * edge(z, 15, -35));

  // Coast (z −35 → −75): flying NW along Uvita, sea and the Whale Tail on the left.
  // Sea floor sits just under a semi-transparent sea, so the sandbar and shallows in the photo show through.
  const uvita = realTerrain("uvita", 90, 40, -55, [180, 80], (h, x, z) => (h > 0 ? h / 160 * edge(z, -35, -75) + 0.03 : -0.03));
  const waterGeo = new THREE.PlaneGeometry(90, 40, 90, 40);
  waterGeo.rotateX(-Math.PI / 2);
  const waterCols = new Float32Array(waterGeo.attributes.position.count * 4).fill(0.6);
  waterGeo.setAttribute("color", new THREE.BufferAttribute(waterCols, 4));
  uvita.ready.then((h) => {
    // Tint and opacity by real depth: clear turquoise over the shallows, deep blue offshore
    const SHALLOW = C(0x5fb8b0), DEEP = C(0x1d4a5e);
    for (let iz = 0; iz <= 40; iz++) {
      for (let ix = 0; ix <= 90; ix++) {
        const depth = -h[iz * 2 * 181 + ix * 2], t = Math.min(1, Math.max(0, depth / 40));
        const c = mix(SHALLOW, DEEP, t);
        waterCols.set([c.r, c.g, c.b, depth <= 0 ? 0 : 0.22 + t * 0.5], (iz * 91 + ix) * 4);
      }
    }
    waterGeo.attributes.color.needsUpdate = true;
  });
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
  // Glossy water: Fresnel reflections of the sky and a sun glitter path over the real seabed
  const water = new THREE.Mesh(waterGeo, new THREE.MeshPhysicalMaterial({
    vertexColors: true, transparent: true, roughness: 0.07, metalness: 0, ior: 1.33,
    normalMap: waterNormals, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.2
  }));
  water.position.set(0, GY, -55);
  water.receiveShadow = true;
  world.add(water);
  const waterBase = Float32Array.from(waterGeo.attributes.position.array);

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
  const CITY_DAY = C(0x8f8a82), CITY_NIGHT = C(0x2b3038);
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

  // ---------- Clouds: soft billboard banks the drone flies through between places ----------
  // Instanced quads with a procedural puff texture; lit from the sun's side, fading into the
  // haze far away and dissolving as they reach the camera. The banks also hide the seams
  // between Arenal, Uvita and the city.
  const puffTex = (() => {
    const N = 128, c = document.createElement("canvas");
    c.width = c.height = N;
    const x = c.getContext("2d"), img = x.createImageData(N, N);
    let s = 11;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const G = 16, grid = Array.from({ length: (G + 1) ** 2 }, r);
    const noise = (u, v) => { // tileless value noise on a 16x16 lattice
      const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, sm = (t) => t * t * (3 - 2 * t);
      const at = (a, b) => grid[(b % G) * (G + 1) + (a % G)];
      const top = at(i, j) + (at(i + 1, j) - at(i, j)) * sm(fu), bot = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * sm(fu);
      return top + (bot - top) * sm(fv);
    };
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const u = i / N * 4, v = j / N * 4;
        const n = noise(u, v) * 0.5 + noise(u * 2, v * 2) * 0.3 + noise(u * 4, v * 4) * 0.2;
        const d = Math.hypot(i / N - 0.5, j / N - 0.5) * 2;
        const a = Math.max(0, Math.min(1, (1 - d * d) * 1.6 * (0.45 + n) - 0.35));
        img.data.set([n * 255, n * 255, n * 255, a * 255], (j * N + i) * 4);
      }
    }
    x.putImageData(img, 0, 0);
    return new THREE.CanvasTexture(c);
  })();
  const cloudU = {
    uTex: { value: puffTex }, uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() },
    uFog: { value: new THREE.Color() }, uSunDirV: { value: new THREE.Vector3() }, uOpacity: { value: 1 },
    uFogNear: { value: 30 }, uFogFar: { value: 80 }
  };
  const puffs = [];
  {
    let s = 5;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // Thin over the flight path (a short pass through mist, not a whiteout), dense either side
    const bank = (zc, n, top) => {
      for (let i = 0; i < n; i++) {
        const x = (r() - 0.5) * 80, open = Math.min(1, Math.abs(x) / 10);
        puffs.push([x, GY + 2.5 + r() * top, zc + (r() - 0.5) * 7, 5 + r() * 7, r() * 6.28, (0.12 + r() * 0.3) * (0.35 + open * 0.65)]);
      }
    };
    const k = lite ? 0.5 : 1;
    bank(-35, 70 * k, 5.5);
    // Taller wall in front of the city, so its skyline only appears as night falls
    bank(-75, 80 * k, 9);
    // Loose cumulus drifting over the volcano and the coast, above the drone
    for (let i = 0; i < 26 * k; i++) puffs.push([(r() - 0.5) * 80, 2 + r() * 5, 10 - r() * 80, 4 + r() * 6, r() * 6.28, 0.25 + r() * 0.3]);
  }
  const cloudGeo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  cloudGeo.instanceCount = puffs.length;
  cloudGeo.setAttribute("aOffset", new THREE.InstancedBufferAttribute(new Float32Array(puffs.flatMap((p) => p.slice(0, 3))), 3));
  cloudGeo.setAttribute("aScaleRot", new THREE.InstancedBufferAttribute(new Float32Array(puffs.flatMap((p) => [p[3], p[4]])), 2));
  cloudGeo.setAttribute("aAlpha", new THREE.InstancedBufferAttribute(new Float32Array(puffs.map((p) => p[5])), 1));
  const clouds = new THREE.Mesh(cloudGeo, new THREE.ShaderMaterial({
    uniforms: cloudU, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 aOffset; attribute vec2 aScaleRot; attribute float aAlpha;
      uniform vec3 uSunDirV;
      varying vec2 vUv; varying float vAlpha, vLit, vDepth;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(aOffset, 1.0);
        float c = cos(aScaleRot.y), s = sin(aScaleRot.y);
        vec2 corner = mat2(c, -s, s, c) * position.xy;
        mv.xy += corner * aScaleRot.x;
        vLit = dot(normalize(vec3(corner, 0.35)), uSunDirV) * 0.5 + 0.5;
        vAlpha = aAlpha; vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D uTex; uniform vec3 uLit, uShade, uFog; uniform float uOpacity, uFogNear, uFogFar;
      varying vec2 vUv; varying float vAlpha, vLit, vDepth;
      void main() {
        vec4 t = texture2D(uTex, vUv);
        float a = t.a * vAlpha * uOpacity * smoothstep(3.0, 14.0, vDepth);
        if (a < 0.003) discard;
        vec3 col = mix(uShade, uLit, clamp(vLit * 0.75 + t.r * 0.45, 0.0, 1.0));
        col = mix(col, uFog, smoothstep(uFogNear, uFogFar, vDepth) * 0.85);
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  clouds.frustumCulled = false;
  world.add(clouds);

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
    { // golden hour: low sun ahead-left over the sea, warm haze and a glitter path
      sun: sunAt(5, -0.4, -0.92), zenith: 0x4a6a96, horizon: 0xd49a6a, glow: 0x9a4a1c,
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
    // Clouds: sunlit side takes the key light, shade side the sky fill; dimmer and thinner at night
    cloudU.uLit.value.copy(key.color).multiplyScalar(0.45 + key.intensity * 0.28);
    cloudU.uShade.value.copy(hemi.color).multiplyScalar(0.3 + hemi.intensity * 0.6).lerp(skyU.uHorizon.value, 0.35);
    cloudU.uFog.value.copy(skyU.uHorizon.value);
    cloudU.uSunDirV.value.copy(sunDir).transformDirection(camera.matrixWorldInverse);
    cloudU.uOpacity.value = 1 - n * 0.45;
    bakeEnv(g + n);
  };

  // ---------- Post-processing: ambient occlusion, bloom, AgX tone mapping, lens vignette ----------
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(skyScene, camera));
  const mainPass = new RenderPass(scene, camera);
  mainPass.clear = false;
  composer.addPass(mainPass);
  // AO only on the drone (its joints and crevices): over the far landscape it leaves halos
  const aoCamera = camera.clone();
  let gtao = null;
  if (!lite) {
    gtao = new GTAOPass(scene, aoCamera, 1, 1);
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
    aoCamera.copy(camera);
    aoCamera.layers.set(1);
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
      // Stabilised gimbal: the camera cancels the body's tilt and stays level
      if (gimbal && drone.children.includes(gimbal)) gimbal.rotation.set(tilt.rotation.x, 0, tilt.rotation.z);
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
    // Closing cloud bank that hands over to Vuelos (see .stage__mist)
    stage.style.setProperty("--mist", seg(target, 0.86, 1).toFixed(3));
    // Gentle swell on the sea
    if (!reduced) {
      const wp = waterGeo.attributes.position;
      for (let i = 0; i < wp.count; i++) {
        const x = waterBase[i * 3], z = waterBase[i * 3 + 2];
        wp.setY(i, Math.sin(x * 0.7 + t * 1.4) * 0.008 + Math.sin(z * 0.9 - t * 1.1) * 0.006);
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
