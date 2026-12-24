import * as THREE from "../vendor/three.module.min.js";
import { LANDMARKS, ROADS, seededRandom } from "./world-data.js";
import { heightAt, riverCenterX } from "./terrain.js";

// Forests, meadows, lantern posts and sky life. Instancing keeps the
// valley dense without drowning the frame rate.

const ROAD_POINTS = ROADS.flatMap((road) => {
  const points = [];
  for (let i = 0; i < road.length - 1; i++) {
    const [ax, az] = road[i];
    const [bx, bz] = road[i + 1];
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 9);
    for (let s = 0; s <= steps; s++) points.push([ax + ((bx - ax) * s) / steps, az + ((bz - az) * s) / steps]);
  }
  return points;
});

function clearOfRoads(x, z, margin) {
  for (const [rx, rz] of ROAD_POINTS) {
    if (Math.abs(rx - x) < margin && Math.abs(rz - z) < margin && Math.hypot(rx - x, rz - z) < margin) return false;
  }
  return true;
}

function plantable(x, z, margin = 10) {
  const h = heightAt(x, z);
  if (h < 1.4 || h > 21) return false;
  if (Math.abs(x - riverCenterX(z)) < 15) return false;
  if (Math.hypot(x + 238, z + 188) < 46) return false;
  for (const place of LANDMARKS) {
    if (Math.hypot(x - place.x, z - place.z) < place.radius * 0.62) return false;
  }
  return clearOfRoads(x, z, margin);
}

function scatter(count, seed, margin, accept = () => true) {
  const rand = seededRandom(seed);
  const spots = [];
  let guard = count * 40;
  while (spots.length < count && guard-- > 0) {
    const x = -325 + rand() * 650;
    const z = -262 + rand() * 524;
    if (!plantable(x, z, margin) || !accept(x, z, rand)) continue;
    spots.push({ x, z, y: heightAt(x, z), scale: 0.58 + rand() * 0.58, turn: rand() * Math.PI * 2, tint: rand() });
  }
  return spots;
}

function instanced(geometry, material, spots, place) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  spots.forEach((spot, i) => {
    place(dummy, spot, color, i);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (color) mesh.setColorAt(i, color);
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

export function buildForest() {
  const forest = new THREE.Group();
  forest.name = "Forests and meadows";
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x6d4a2a, roughness: 1 });
  const pines = scatter(210, 4102, 15, (x, z) => z < -40 || x < -190);
  const oaks = scatter(190, 5203, 15, (x, z) => Math.hypot(x - 42, z + 150) > 70);
  const autumns = scatter(120, 6304, 13, (x, z) => Math.hypot(x - 42, z + 150) < 118);
  const allTrees = [...pines, ...oaks, ...autumns];

  forest.add(instanced(new THREE.CylinderGeometry(0.42, 0.68, 4.6, 7), trunkMaterial, allTrees, (dummy, spot, color) => {
    dummy.position.set(spot.x, spot.y + 2.1 * spot.scale, spot.z);
    dummy.rotation.set(0, spot.turn, 0);
    dummy.scale.setScalar(spot.scale);
    color.setHSL(0.07, 0.42, 0.24 + spot.tint * 0.08);
  }));
  forest.add(instanced(
    new THREE.ConeGeometry(2.7, 8.6, 8),
    new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }),
    pines,
    (dummy, spot, color) => {
      dummy.position.set(spot.x, spot.y + 7.4 * spot.scale, spot.z);
      dummy.rotation.set(0, spot.turn, 0);
      dummy.scale.setScalar(spot.scale);
      color.setHSL(0.36, 0.48, 0.2 + spot.tint * 0.1);
    },
  ));
  forest.add(instanced(
    new THREE.IcosahedronGeometry(3.6, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }),
    oaks,
    (dummy, spot, color) => {
      dummy.position.set(spot.x, spot.y + 7.4 * spot.scale, spot.z);
      dummy.rotation.set(spot.tint, spot.turn, 0);
      dummy.scale.set(spot.scale, spot.scale * 0.88, spot.scale);
      color.setHSL(0.3 + spot.tint * 0.05, 0.52, 0.27 + spot.tint * 0.11);
    },
  ));
  forest.add(instanced(
    new THREE.IcosahedronGeometry(3.5, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }),
    autumns,
    (dummy, spot, color) => {
      dummy.position.set(spot.x, spot.y + 7.2 * spot.scale, spot.z);
      dummy.rotation.set(spot.tint, spot.turn, 0);
      dummy.scale.setScalar(spot.scale);
      color.set(["#d97742", "#e39a3b", "#b8542f", "#e8c15a"][Math.floor(spot.tint * 4) % 4]);
    },
  ));
  // The Muse Tree: one giant oak the whole valley navigates by.
  const museTree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.6, 17, 9), trunkMaterial);
  trunk.position.y = 8.5; trunk.castShadow = true;
  museTree.add(trunk);
  const canopyColors = [0x4e9e57, 0x67b35e, 0x3d8a52, 0x86c46a];
  [[0, 21, 0, 11], [-7, 17, 3, 7.5], [7, 18, -3, 8], [1, 17, 7, 7]].forEach(([x, y, z, r], i) => {
    const blob = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 1),
      new THREE.MeshStandardMaterial({ color: canopyColors[i], roughness: 0.95, flatShading: true }),
    );
    blob.position.set(x, y, z);
    blob.castShadow = true;
    museTree.add(blob);
  });
  // Lanterns hang in its branches like low stars.
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffa63d, emissiveIntensity: 2 }),
    );
    lantern.position.set(Math.cos(angle) * 9.5, 14.5 + Math.sin(i * 2.3) * 2.2, Math.sin(angle) * 9.5);
    museTree.add(lantern);
  }
  museTree.position.set(-22, heightAt(-22, -24), -24);
  forest.add(museTree);

  const rocks = scatter(130, 7405, 8);
  forest.add(instanced(
    new THREE.DodecahedronGeometry(1.7, 0),
    new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }),
    rocks,
    (dummy, spot, color) => {
      dummy.position.set(spot.x, spot.y + 0.5 * spot.scale, spot.z);
      dummy.rotation.set(spot.tint * 3, spot.turn, spot.tint * 2);
      dummy.scale.set(spot.scale, spot.scale * 0.72, spot.scale);
      color.setHSL(0.6, 0.05, 0.42 + spot.tint * 0.18);
    },
  ));
  const flowers = scatter(900, 8506, 6);
  const flowerMesh = instanced(
    new THREE.ConeGeometry(0.42, 1.25, 6),
    new THREE.MeshStandardMaterial({ roughness: 0.8, emissiveIntensity: 0.25 }),
    flowers,
    (dummy, spot, color) => {
      dummy.position.set(spot.x, spot.y + 0.42, spot.z);
      dummy.rotation.set(0, spot.turn, 0);
      dummy.scale.setScalar(0.42 + spot.scale * 0.3);
      color.set(["#ff8fab", "#ffd166", "#ffffff", "#c39bff", "#ff9f68"][Math.floor(spot.tint * 5) % 5]);
    },
  );
  flowerMesh.castShadow = false;
  forest.add(flowerMesh);
  const grass = scatter(1100, 9607, 5);
  const grassMesh = instanced(
    new THREE.ConeGeometry(0.55, 1.7, 5),
    new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }),
    grass,
    (dummy, spot, color) => {
      dummy.position.set(spot.x, spot.y + 0.55, spot.z);
      dummy.rotation.set((spot.tint - 0.5) * 0.35, spot.turn, 0);
      dummy.scale.setScalar(spot.scale * 0.68);
      color.setHSL(0.3, 0.55, 0.3 + spot.tint * 0.14);
    },
  );
  grassMesh.castShadow = false;
  forest.add(grassMesh);
  return forest;
}

export function buildLanternPosts() {
  const group = new THREE.Group();
  group.name = "Road lanterns";
  const postMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3520, roughness: 1 });
  const glowMaterial = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffa63d, emissiveIntensity: 2.2 });
  const posts = [];
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, az] = road[i];
      const [bx, bz] = road[i + 1];
      const length = Math.hypot(bx - ax, bz - az);
      const steps = Math.floor(length / 34);
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        const x = ax + (bx - ax) * t + ((posts.length % 2) ? 5.4 : -5.4);
        const z = az + (bz - az) * t + ((posts.length % 2) ? -3 : 3);
        posts.push({ x, z, y: heightAt(x, z), scale: 1, turn: 0, tint: 0.5 });
      }
    }
  }
  group.add(instanced(new THREE.CylinderGeometry(0.22, 0.3, 5.6, 7), postMaterial, posts, (dummy, spot, color) => {
    dummy.position.set(spot.x, spot.y + 2.8, spot.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    color.set(0x4a3520);
  }));
  const bulbs = instanced(new THREE.SphereGeometry(0.72, 12, 10), glowMaterial, posts, (dummy, spot, color) => {
    dummy.position.set(spot.x, spot.y + 5.9, spot.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    color.set(0xffd98a);
  });
  bulbs.castShadow = false;
  group.add(bulbs);
  group.userData.bulbs = bulbs;
  return group;
}

export function buildSkyLife() {
  const group = new THREE.Group();
  group.name = "Clouds and birds";
  const rand = seededRandom(1123);
  const cloudMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdfeaf2, emissiveIntensity: 0.55, roughness: 1, transparent: true, opacity: 0.94, flatShading: true });
  const clouds = [];
  for (let i = 0; i < 26; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + Math.floor(rand() * 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + rand() * 7, 1), cloudMaterial);
      puff.position.set(p * 8 - puffs * 4, rand() * 3, (rand() - 0.5) * 7);
      puff.scale.y = 0.48;
      cloud.add(puff);
    }
    cloud.position.set(-380 + rand() * 820, 92 + rand() * 42, -330 + rand() * 620);
    cloud.userData.speed = 0.7 + rand() * 1.1;
    clouds.push(cloud);
    group.add(cloud);
  }
  const birds = [];
  const birdMaterial = new THREE.MeshBasicMaterial({ color: 0x274156, side: THREE.DoubleSide });
  for (let i = 0; i < 16; i++) {
    const bird = new THREE.Group();
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.85), birdMaterial);
      wing.position.x = side * 1.3;
      wing.rotation.z = side * 0.45;
      wing.userData.side = side;
      bird.add(wing);
    }
    bird.userData = { angle: rand() * Math.PI * 2, radius: 90 + rand() * 190, height: 55 + rand() * 35, speed: 0.018 + rand() * 0.02, cx: -40 + rand() * 140, cz: -60 + rand() * 140 };
    birds.push(bird);
    group.add(bird);
  }
  // Distant snow peaks ring the horizon beyond the playable valley.
  const peakMaterial = new THREE.MeshStandardMaterial({ color: 0x5f7fa8, roughness: 1, flatShading: true });
  const snowMaterial = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9, flatShading: true });
  for (let i = 0; i < 15; i++) {
    // Peaks ring the north and west only, so the eastern sea stays open.
    const angle = Math.PI * (0.92 + (i / 14) * 0.72);
    const radius = 680 + rand() * 170;
    const height = 105 + rand() * 85;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(125 + rand() * 75, height, 6), peakMaterial);
    peak.position.set(Math.cos(angle) * radius, height / 2 - 14, Math.sin(angle) * radius - 40);
    const snow = new THREE.Mesh(new THREE.ConeGeometry(30, height * 0.3, 6), snowMaterial);
    snow.position.set(peak.position.x, height - height * 0.15 - 14, peak.position.z);
    group.add(peak, snow);
  }
  group.userData = { clouds, birds };
  return group;
}
