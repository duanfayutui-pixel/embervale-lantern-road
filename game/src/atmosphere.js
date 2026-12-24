import * as THREE from "../vendor/three.module.min.js";

// Sky dome, sun, stars, drifting motes and festival fireworks.
// dayPhase runs 0 (dawn) through 0.5 (late afternoon) to 1 (deep night).

const SKY_KEYS = [
  { phase: 0.0, top: new THREE.Color(0x5ea9d6), horizon: new THREE.Color(0xf2d49b), sun: new THREE.Color(0xffe3b3), fog: new THREE.Color(0xcfe0dd), sunIntensity: 2.6, ambient: 0.8 },
  { phase: 0.28, top: new THREE.Color(0x3f97d4), horizon: new THREE.Color(0xcfeef5), sun: new THREE.Color(0xfff3d6), fog: new THREE.Color(0xcfe8e2), sunIntensity: 3.1, ambient: 0.9 },
  { phase: 0.55, top: new THREE.Color(0x5486c4), horizon: new THREE.Color(0xffc98a), sun: new THREE.Color(0xffb35c), fog: new THREE.Color(0xe8d3ae), sunIntensity: 2.7, ambient: 0.78 },
  { phase: 0.72, top: new THREE.Color(0x3d5288), horizon: new THREE.Color(0xe8906b), sun: new THREE.Color(0xff9a66), fog: new THREE.Color(0xa894b0), sunIntensity: 1.8, ambient: 0.62 },
  { phase: 0.88, top: new THREE.Color(0x101c3d), horizon: new THREE.Color(0x33456e), sun: new THREE.Color(0xbdd3ff), fog: new THREE.Color(0x2c3a55), sunIntensity: 0.55, ambient: 0.42 },
  { phase: 1.0, top: new THREE.Color(0x0b1630), horizon: new THREE.Color(0x27365a), sun: new THREE.Color(0xbdd3ff), fog: new THREE.Color(0x24324c), sunIntensity: 0.45, ambient: 0.4 },
];

export function buildAtmosphere(scene) {
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x4f9fd8) },
      horizonColor: { value: new THREE.Color(0xcfeef5) },
      offset: { value: 24 },
      exponent: { value: 0.72 },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
        gl_FragColor = vec4(mix(horizonColor, topColor, pow(max(h, 0.0), exponent)), 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(880, 28, 16), skyMaterial);
  sky.name = "Embervale sky";
  scene.add(sky);
  scene.fog = new THREE.Fog(0xcfe8e2, 320, 1020);

  const hemisphere = new THREE.HemisphereLight(0xbfe3ff, 0x6d8a55, 0.9);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight(0xfff3d6, 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.left = -105;
  sun.shadow.camera.right = 105;
  sun.shadow.camera.top = 105;
  sun.shadow.camera.bottom = -105;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 520;
  sun.shadow.bias = -0.0006;
  scene.add(sun, sun.target);

  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(34, 32),
    new THREE.MeshBasicMaterial({ color: 0xffedb8, fog: false, transparent: true, opacity: 0.96 }),
  );
  scene.add(sunDisc);

  // Stars fade in after dusk.
  const starPositions = [];
  for (let i = 0; i < 700; i++) {
    const angle = Math.random() * Math.PI * 2;
    const elevation = 0.16 + Math.random() * 1.25;
    const radius = 820;
    starPositions.push(
      Math.cos(angle) * Math.cos(elevation) * radius,
      Math.sin(elevation) * radius,
      Math.sin(angle) * Math.cos(elevation) * radius,
    );
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
  const starMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false });
  const stars = new THREE.Points(starGeometry, starMaterial);
  scene.add(stars);

  // Fireflies and drifting petals share one points cloud around the player.
  const moteCount = 340;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 26 + Math.random() * 78;
    motePositions[i * 3] = Math.cos(angle) * radius;
    motePositions[i * 3 + 1] = 1 + Math.random() * 14;
    motePositions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const moteGeometry = new THREE.BufferGeometry();
  moteGeometry.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
  const moteCanvas = document.createElement("canvas");
  moteCanvas.width = 64; moteCanvas.height = 64;
  const moteCtx = moteCanvas.getContext("2d");
  const moteGradient = moteCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  moteGradient.addColorStop(0, "rgba(255,240,200,1)");
  moteGradient.addColorStop(0.45, "rgba(255,214,120,0.75)");
  moteGradient.addColorStop(1, "rgba(255,214,120,0)");
  moteCtx.fillStyle = moteGradient;
  moteCtx.fillRect(0, 0, 64, 64);
  const moteMaterial = new THREE.PointsMaterial({
    color: 0xffe08a, size: 0.62, map: new THREE.CanvasTexture(moteCanvas),
    transparent: true, opacity: 0.4, depthWrite: false,
  });
  const motes = new THREE.Points(moteGeometry, moteMaterial);
  scene.add(motes);

  return { sky, skyMaterial, hemisphere, sun, sunDisc, stars, starMaterial, motes, moteMaterial };
}

function skyAt(phase) {
  let lower = SKY_KEYS[0];
  let upper = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (phase >= SKY_KEYS[i].phase && phase <= SKY_KEYS[i + 1].phase) {
      lower = SKY_KEYS[i];
      upper = SKY_KEYS[i + 1];
      break;
    }
  }
  const t = (phase - lower.phase) / Math.max(0.0001, upper.phase - lower.phase);
  const mix = (a, b) => a.clone().lerp(b, t);
  return {
    top: mix(lower.top, upper.top),
    horizon: mix(lower.horizon, upper.horizon),
    sun: mix(lower.sun, upper.sun),
    fog: mix(lower.fog, upper.fog),
    sunIntensity: lower.sunIntensity + (upper.sunIntensity - lower.sunIntensity) * t,
    ambient: lower.ambient + (upper.ambient - lower.ambient) * t,
  };
}

export function updateAtmosphere(atmosphere, scene, phase, focus, time) {
  const sky = skyAt(phase);
  atmosphere.skyMaterial.uniforms.topColor.value.copy(sky.top);
  atmosphere.skyMaterial.uniforms.horizonColor.value.copy(sky.horizon);
  atmosphere.sky.position.copy(focus);
  atmosphere.stars.position.copy(focus);
  scene.fog.color.copy(sky.fog);
  atmosphere.hemisphere.intensity = sky.ambient;
  atmosphere.hemisphere.color.copy(sky.top).lerp(new THREE.Color(0xffffff), 0.45);
  // The sun arcs east to west; after dusk the same light becomes moonlight.
  const angle = Math.PI * (0.12 + phase * 0.95);
  const elevation = Math.max(0.14, Math.sin(angle));
  const sunDirection = new THREE.Vector3(Math.cos(angle), elevation, 0.42).normalize();
  atmosphere.sun.position.copy(focus).addScaledVector(sunDirection, 260);
  atmosphere.sun.target.position.copy(focus);
  atmosphere.sun.color.copy(sky.sun);
  atmosphere.sun.intensity = sky.sunIntensity;
  atmosphere.sunDisc.position.copy(focus).addScaledVector(sunDirection, 800);
  atmosphere.sunDisc.lookAt(focus);
  atmosphere.sunDisc.material.color.copy(sky.sun);
  atmosphere.sunDisc.material.opacity = phase > 0.84 ? 0.55 : 0.96;
  atmosphere.starMaterial.opacity = Math.max(0, Math.min(0.95, (phase - 0.74) * 5));
  atmosphere.motes.position.set(focus.x, focus.y, focus.z);
  atmosphere.motes.rotation.y = time * 0.018;
  atmosphere.moteMaterial.opacity = phase > 0.62 ? 0.9 : 0.22;
  atmosphere.moteMaterial.color.set(phase > 0.62 ? 0xffd98a : 0xfff3c9);
}

export class Fireworks {
  constructor(scene) {
    this.scene = scene;
    this.bursts = [];
    this.active = false;
    this.nextLaunch = 0;
    const sparkCanvas = document.createElement("canvas");
    sparkCanvas.width = 64; sparkCanvas.height = 64;
    const sparkCtx = sparkCanvas.getContext("2d");
    const sparkGradient = sparkCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
    sparkGradient.addColorStop(0, "rgba(255,255,255,1)");
    sparkGradient.addColorStop(0.4, "rgba(255,255,255,0.8)");
    sparkGradient.addColorStop(1, "rgba(255,255,255,0)");
    sparkCtx.fillStyle = sparkGradient;
    sparkCtx.fillRect(0, 0, 64, 64);
    this.sparkTexture = new THREE.CanvasTexture(sparkCanvas);
  }

  launch(origin, time) {
    const colors = [0xff6b81, 0xffc857, 0x7fe7dc, 0xc39bff, 0x9be7ae];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const count = 130;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 13 + Math.random() * 15;
      velocities.push(new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed,
        Math.sin(phi) * Math.sin(theta) * speed,
      ));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color, size: 2.1, transparent: true, opacity: 1, depthWrite: false,
      map: this.sparkTexture, blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geometry, material);
    this.scene.add(points);
    this.bursts.push({ points, velocities, born: time, life: 2.6 });
  }

  update(time, dt, origin) {
    if (this.active && time > this.nextLaunch) {
      this.nextLaunch = time + 0.55 + Math.random() * 0.7;
      this.launch(new THREE.Vector3(
        origin.x + 18 + (Math.random() - 0.5) * 120,
        origin.y + 40 + Math.random() * 24,
        origin.z - 26 + (Math.random() - 0.5) * 70,
      ), time);
    }
    this.bursts = this.bursts.filter((burst) => {
      const age = time - burst.born;
      if (age > burst.life) {
        this.scene.remove(burst.points);
        burst.points.geometry.dispose();
        burst.points.material.dispose();
        return false;
      }
      const position = burst.points.geometry.attributes.position;
      for (let i = 0; i < burst.velocities.length; i++) {
        const velocity = burst.velocities[i];
        velocity.y -= 7.5 * dt;
        velocity.multiplyScalar(1 - dt * 0.55);
        position.setXYZ(
          i,
          position.getX(i) + velocity.x * dt,
          position.getY(i) + velocity.y * dt,
          position.getZ(i) + velocity.z * dt,
        );
      }
      position.needsUpdate = true;
      burst.points.material.opacity = 1 - age / burst.life;
      return true;
    });
  }
}
