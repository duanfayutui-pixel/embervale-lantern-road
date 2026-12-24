import * as THREE from "../vendor/three.module.min.js";
import { LANDMARKS, RIVER, ROADS, WORLD, seededRandom } from "./world-data.js";

// Height field, painted ground, roads, river and sea. Everything the
// player can cross is built here from the same heightAt() the feet use.

function smoothstep(edge0, edge1, value) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function bump(x, z, cx, cz, radius, height) {
  const d2 = (x - cx) * (x - cx) + (z - cz) * (z - cz);
  return height * Math.exp(-d2 / (radius * radius));
}

export function riverCenterX(z) {
  // Matches the RIVER polyline closely enough to carve its channel.
  return 84 + 18 * Math.sin(z * 0.008 + 0.4) + Math.max(0, z - 120) * 0.55;
}

const FLAT_PADS = [
  { x: -122, z: 92, radius: 62, height: 4.4 },
  { x: -196, z: -42, radius: 34, height: 13.5 },
  { x: 42, z: -150, radius: 40, height: 9.5 },
  { x: 282, z: 42, radius: 38, height: 5.2 },
  { x: 176, z: -196, radius: 46, height: 17 },
  { x: -22, z: -24, radius: 30, height: 5.4 },
  { x: 66, z: 152, radius: 48, height: 4.8 },
];

export function heightAt(x, z) {
  let h = 4.2
    + 2.1 * Math.sin(x * 0.013 + 1.7) * Math.cos(z * 0.011)
    + 1.3 * Math.sin((x + z) * 0.021)
    + 0.55 * Math.sin(x * 0.055) * Math.sin(z * 0.047);
  // Northern peaks and named hills.
  h += bump(x, z, -285, -245, 120, 30);
  h += bump(x, z, -120, -268, 105, 24);
  h += bump(x, z, 60, -272, 110, 21);
  h += bump(x, z, 230, -250, 105, 25);
  h += bump(x, z, -205, -52, 72, 10);
  h += bump(x, z, 176, -200, 78, 13);
  h += bump(x, z, -300, 150, 95, 9);
  // The coast falls away to the sea in the east.
  h -= 13 * smoothstep(238, 345, x);
  // River channel and the mirror lake.
  const riverDistance = Math.abs(x - riverCenterX(z));
  h -= 5.2 * Math.exp(-(riverDistance * riverDistance) / 210);
  h -= bump(x, z, -238, -188, 52, 7.5);
  // Gentle pads keep towns and beacons buildable.
  for (const pad of FLAT_PADS) {
    const d = Math.hypot(x - pad.x, z - pad.z);
    const blend = 1 - smoothstep(pad.radius * 0.55, pad.radius, d);
    h = h * (1 - blend) + pad.height * blend;
  }
  return h;
}

function groundColor(x, z, h, rand) {
  const meadow = new THREE.Color().setHSL(0.3 + 0.04 * Math.sin(x * 0.02 + z * 0.013), 0.46, 0.27 + 0.1 * rand);
  const color = meadow;
  // Patchwork farm cells in the south-west.
  if (z > 105 && x < 20) {
    const cell = Math.abs(Math.floor(x / 46) * 7 + Math.floor(z / 40) * 13) % 4;
    color.set(["#7fae4c", "#a8b84e", "#5f9e57", "#c2a653"][cell]);
  }
  // Autumn grove around Goldwind Mill.
  const autumn = 1 - smoothstep(48, 105, Math.hypot(x - 42, z + 150));
  if (autumn > 0) {
    const leaf = new THREE.Color(["#d97742", "#e39a3b", "#b8542f", "#e8c15a"][Math.floor(rand * 4) % 4]);
    color.lerp(leaf, autumn * 0.82);
  }
  // Lavender rows.
  const lavender = 1 - smoothstep(38, 82, Math.hypot(x - 66, z - 152));
  if (lavender > 0) {
    const row = 0.5 + 0.5 * Math.sin(x * 0.42 + z * 0.08);
    color.lerp(new THREE.Color().setHSL(0.76, 0.48, 0.34 + row * 0.17), lavender * 0.9);
  }
  // Town earth, sand, rock and snow by height.
  const town = 1 - smoothstep(34, 62, Math.hypot(x + 122, z - 92));
  color.lerp(new THREE.Color("#9a7d55"), town * 0.55);
  if (h < 1.5) color.lerp(new THREE.Color("#e4cf9a"), smoothstep(1.5, 0.1, h));
  if (h > 15) color.lerp(new THREE.Color("#7d7f88"), smoothstep(15, 23, h) * 0.85);
  if (h > 25) color.lerp(new THREE.Color("#f4f8ff"), smoothstep(25, 33, h));
  const riverDistance = Math.abs(x - riverCenterX(z));
  if (riverDistance < 17) color.lerp(new THREE.Color("#d9c08a"), (1 - riverDistance / 17) * 0.65);
  return color;
}

export function buildTerrain() {
  const width = WORLD.maxX - WORLD.minX;
  const depth = WORLD.maxZ - WORLD.minZ;
  const geometry = new THREE.PlaneGeometry(width, depth, 190, 150);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const rand = seededRandom(20261224);
  const patchNoise = new Map();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) + (WORLD.minX + WORLD.maxX) / 2;
    const z = position.getZ(i) + (WORLD.minZ + WORLD.maxZ) / 2;
    const h = heightAt(x, z);
    position.setXYZ(i, x, h, z);
    const key = `${Math.floor(x / 18)},${Math.floor(z / 18)}`;
    if (!patchNoise.has(key)) patchNoise.set(key, rand());
    const color = groundColor(x, z, h, patchNoise.get(key));
    colors[i * 3] = color.r; colors[i * 3 + 1] = color.g; colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  ground.receiveShadow = true;
  ground.name = "Embervale terrain";
  return ground;
}

function ribbon(points, width, yOffset, material, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, "catmullrom", 0.35);
  const samples = Math.max(24, points.length * 14);
  const vertices = [];
  const indices = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const point = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize().multiplyScalar(width / 2);
    const left = point.clone().add(side);
    const right = point.clone().sub(side);
    vertices.push(left.x, heightAt(left.x, left.z) + yOffset, left.z);
    vertices.push(right.x, heightAt(right.x, right.z) + yOffset, right.z);
    if (i < samples) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

export function buildRoads() {
  const group = new THREE.Group();
  group.name = "Lantern roads";
  const roadMaterial = new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 1, side: THREE.DoubleSide });
  const edgeMaterial = new THREE.MeshStandardMaterial({ color: 0x8a6f45, roughness: 1, side: THREE.DoubleSide });
  for (const road of ROADS) {
    group.add(ribbon(road, 7.4, 0.1, edgeMaterial));
    group.add(ribbon(road, 6.2, 0.17, roadMaterial));
  }
  // Town square plaza.
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(19, 40),
    new THREE.MeshStandardMaterial({ color: 0xb99a68, roughness: 1 }),
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(-122, heightAt(-122, 92) + 0.16, 92);
  plaza.receiveShadow = true;
  group.add(plaza);
  return group;
}

export function buildWater() {
  const group = new THREE.Group();
  group.name = "River, lake and sea";
  const waterMaterial = new THREE.MeshPhongMaterial({
    color: 0x2e9fc4, transparent: true, opacity: 0.78, shininess: 140, specular: 0xbdf3ff,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(360, 640), waterMaterial);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(430, WORLD.seaLevel, 0);
  group.add(sea);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(43, 42), waterMaterial.clone());
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(-238, 1.15, -188);
  lake.scale.set(1.15, 0.82, 1);
  group.add(lake);
  // River surface follows its channel at a fixed, readable height.
  const riverPoints = RIVER.map(([x, z]) => [x, z]);
  const river = ribbon(riverPoints, 17, 0, waterMaterial.clone());
  const pos = river.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, 0.55);
  river.geometry.computeVertexNormals();
  group.add(river);
  group.userData.materials = [waterMaterial, lake.material, river.material];
  return group;
}

export function buildRouteLine(routePoints) {
  // A glowing gold ribbon on the ground plus floating chevrons above it:
  // the route is readable from any camera angle, near or far.
  const group = new THREE.Group();
  group.name = "Gold quest route";
  const ribbonMaterial = new THREE.MeshBasicMaterial({ color: 0xff9f1c, transparent: true, opacity: 0.95, toneMapped: false, side: THREE.DoubleSide });
  group.add(ribbon(routePoints, 2.7, 0.42, ribbonMaterial));
  const material = new THREE.MeshBasicMaterial({ color: 0xff9f1c, toneMapped: false });
  const cone = new THREE.ConeGeometry(0.95, 3.1, 5);
  const chevrons = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let s = 0; s < routePoints.length - 1; s++) {
    const [ax, az] = routePoints[s];
    const [bx, bz] = routePoints[s + 1];
    const length = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(1, Math.floor(length / 13));
    const direction = new THREE.Vector3(bx - ax, 0, bz - az).normalize();
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      const marker = new THREE.Mesh(cone, material);
      marker.position.set(x, heightAt(x, z) + 4.1, z);
      marker.quaternion.setFromUnitVectors(up, direction);
      marker.userData.baseY = marker.position.y;
      marker.userData.phase = chevrons.length * 0.45;
      chevrons.push(marker);
      group.add(marker);
    }
  }
  group.userData.chevrons = chevrons;
  return group;
}

export function nearestLandmark(x, z) {
  let best = null;
  let bestDistance = Infinity;
  for (const place of LANDMARKS) {
    const d = Math.hypot(x - place.x, z - place.z);
    if (d < bestDistance) { best = place; bestDistance = d; }
  }
  return { place: best, distance: bestDistance };
}
