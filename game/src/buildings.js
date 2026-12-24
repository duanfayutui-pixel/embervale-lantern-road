import * as THREE from "../vendor/three.module.min.js";
import { BEACONS, LANDMARKS, seededRandom } from "./world-data.js";
import { heightAt } from "./terrain.js";
import { makeLabel, makeSignBoard } from "./labels.js";

// Every landmark a traveller navigates by: town, mill, castle, lighthouse,
// bridge, beacons, market and the little Muse shrine.

const MAT = {
  wall: new THREE.MeshStandardMaterial({ color: 0xf3e3c2, roughness: 0.9 }),
  wallPink: new THREE.MeshStandardMaterial({ color: 0xf2c9b8, roughness: 0.9 }),
  wallBlue: new THREE.MeshStandardMaterial({ color: 0xc7d8e8, roughness: 0.9 }),
  timber: new THREE.MeshStandardMaterial({ color: 0x6d4a2a, roughness: 0.95 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 1 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x6f757f, roughness: 1 }),
  window: new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffa63d, emissiveIntensity: 1.5 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.85 }),
  red: new THREE.MeshStandardMaterial({ color: 0xc94f4f, roughness: 0.85 }),
};

function roofMaterial(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true });
}

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function prismRoof(w, h, d, material) {
  // A four-sided cone squashed into a cottage roof reads cleanly at range.
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2, h, 4), material);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.hypot(w, d), 1, d / Math.hypot(w, d));
  roof.castShadow = true;
  return roof;
}

export function buildHouse(x, z, rotation, wall, roofColor, scale = 1) {
  const house = new THREE.Group();
  const w = 9 * scale, d = 8 * scale, h = 6.5 * scale;
  house.add(box(w, h, d, wall, 0, h / 2, 0));
  const roof = prismRoof(w * 1.28, 4.6 * scale, d * 1.28, roofMaterial(roofColor));
  roof.position.y = h + 2.2 * scale;
  house.add(roof);
  house.add(box(1.8 * scale, 3.4 * scale, 0.3, MAT.timber, 0, 1.7 * scale, d / 2 + 0.12));
  for (const wx of [-w * 0.28, w * 0.28]) {
    house.add(box(1.5 * scale, 1.7 * scale, 0.18, MAT.window, wx, h * 0.58, d / 2 + 0.1));
    house.add(box(1.5 * scale, 1.7 * scale, 0.18, MAT.window, wx, h * 0.58, -d / 2 - 0.1));
  }
  house.add(box(1.1 * scale, 3 * scale, 1.1 * scale, MAT.stone, w * 0.3, h + 3.4 * scale, 0));
  house.position.set(x, heightAt(x, z), z);
  house.rotation.y = rotation;
  return house;
}

function buildTown() {
  const town = new THREE.Group();
  town.name = "Emberwick town";
  const rand = seededRandom(7101);
  const walls = [MAT.wall, MAT.wallPink, MAT.wallBlue];
  const roofs = [0xb8542f, 0x8a4b6d, 0x2e7d8f, 0xc47b16, 0x5f7d43];
  const plots = [
    [-148, 66, 0.5], [-140, 118, -0.4], [-104, 62, 2.8], [-96, 116, 3.4],
    [-154, 92, 1.5], [-90, 88, -1.6], [-132, 52, 0.1], [-112, 132, 3.0],
    [-162, 122, 0.9], [-84, 128, 2.4], [-150, 142, 0.2], [-100, 40, 3.1],
  ];
  plots.forEach(([x, z, r], i) => {
    town.add(buildHouse(x, z, r + (rand() - 0.5) * 0.2, walls[i % 3], roofs[i % roofs.length], 0.95 + rand() * 0.45));
  });
  // Fountain at the square's heart, where Mira waits.
  const fountain = new THREE.Group();
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.8, 1.5, 24), MAT.stone);
  basin.position.y = 0.75; basin.castShadow = true;
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(4.7, 24),
    new THREE.MeshPhongMaterial({ color: 0x54c8e8, transparent: true, opacity: 0.85, shininess: 160 }),
  );
  water.rotation.x = -Math.PI / 2; water.position.y = 1.45;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 4.6, 10), MAT.stone);
  pillar.position.y = 3.4; pillar.castShadow = true;
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 18, 14),
    new THREE.MeshStandardMaterial({ color: 0xffc857, emissive: 0xff9f2e, emissiveIntensity: 1.6 }),
  );
  orb.position.y = 6.4;
  fountain.add(basin, water, pillar, orb);
  fountain.position.set(-122, heightAt(-122, 92), 92);
  town.add(fountain);
  town.userData.fountainOrb = orb;
  // Market stalls with striped awnings.
  const awningColors = [0xd94f6a, 0x2e9e8f, 0xe08a2e, 0x8a5fd6];
  [[-108, 76, -0.7], [-136, 76, 0.7], [-108, 108, -2.4], [-136, 108, 2.4]].forEach(([x, z, r], i) => {
    const stall = new THREE.Group();
    stall.add(box(6, 1.1, 3.4, MAT.timber, 0, 1.5, 0));
    for (const px of [-2.7, 2.7]) for (const pz of [-1.4, 1.4]) stall.add(box(0.28, 4.4, 0.28, MAT.timber, px, 2.2, pz));
    const awning = box(7, 0.22, 4.6, roofMaterial(awningColors[i]), 0, 4.6, 0);
    awning.rotation.z = 0.14;
    stall.add(awning);
    for (let c = 0; c < 5; c++) {
      const crate = box(0.95, 0.95, 0.95, roofMaterial([0xe4572e, 0xf2c14e, 0x7fb069][c % 3]), -2 + c, 2.55, (rand() - 0.5) * 1.4);
      stall.add(crate);
    }
    stall.position.set(x, heightAt(x, z), z);
    stall.rotation.y = r;
    town.add(stall);
  });
  // Festival bell arch over the square's east entrance.
  const arch = new THREE.Group();
  arch.add(box(1.2, 11, 1.2, MAT.timber, -5, 5.5, 0));
  arch.add(box(1.2, 11, 1.2, MAT.timber, 5, 5.5, 0));
  arch.add(box(12.5, 1.3, 1.5, MAT.timber, 0, 11, 0));
  const bell = new THREE.Mesh(
    new THREE.ConeGeometry(1.7, 2.6, 14),
    new THREE.MeshStandardMaterial({ color: 0xffc857, metalness: 0.75, roughness: 0.3, emissive: 0x7a4a00, emissiveIntensity: 0.35 }),
  );
  bell.position.y = 9.2; bell.castShadow = true;
  arch.add(bell);
  arch.position.set(-102, heightAt(-102, 92), 92);
  arch.rotation.y = Math.PI / 2;
  town.add(arch);
  town.userData.bell = bell;
  return town;
}

function buildWindmill() {
  const mill = new THREE.Group();
  mill.name = "Goldwind Mill";
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 6.4, 19, 14), MAT.wall);
  tower.position.y = 9.5; tower.castShadow = true;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(5.6, 5.5, 14), roofMaterial(0xb8542f));
  cap.position.y = 21.5; cap.castShadow = true;
  mill.add(tower, cap);
  const blades = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    const spar = box(0.45, 15, 0.45, MAT.timber, 0, 7.5, 0);
    const sail = box(3.4, 11.5, 0.16, MAT.white, 1.9, 8.2, 0);
    arm.add(spar, sail);
    arm.rotation.z = (i * Math.PI) / 2;
    blades.add(arm);
  }
  blades.position.set(0, 18.5, 5.6);
  mill.add(blades);
  mill.add(box(2.2, 4, 0.35, MAT.timber, 0, 2, 6.1));
  mill.add(box(1.6, 1.9, 0.2, MAT.window, 0, 12, 5.15));
  mill.position.set(42, heightAt(42, -150), -150);
  mill.rotation.y = 0.5;
  mill.userData.blades = blades;
  return mill;
}

function buildCastle() {
  const castle = new THREE.Group();
  castle.name = "Stonewatch Castle";
  castle.add(box(30, 13, 24, MAT.stone, 0, 6.5, 0));
  castle.add(box(17, 22, 16, MAT.stone, 0, 11, 0));
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(13.5, 9, 4), roofMaterial(0x3d5a80));
  keepRoof.rotation.y = Math.PI / 4;
  keepRoof.position.y = 26.5; keepRoof.castShadow = true;
  castle.add(keepRoof);
  for (const [tx, tz] of [[-15, -12], [15, -12], [-15, 12], [15, 12]]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 21, 12), MAT.stoneDark);
    tower.position.set(tx, 10.5, tz); tower.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(5.4, 7, 12), roofMaterial(0x3d5a80));
    cap.position.set(tx, 24.5, tz); cap.castShadow = true;
    castle.add(tower, cap);
  }
  for (let i = -2; i <= 2; i++) castle.add(box(1.5, 2.2, 0.25, MAT.window, i * 5.4, 15.5, 8.15));
  castle.add(box(5.5, 8, 0.5, MAT.timber, 0, 4, 12.2));
  const banner = box(4.6, 7, 0.18, roofMaterial(0xd94f6a), 0, 17, 8.3);
  castle.add(banner);
  castle.position.set(176, heightAt(176, -196), -196);
  castle.rotation.y = -0.35;
  return castle;
}

function buildLighthouse() {
  const light = new THREE.Group();
  light.name = "Seaglass Light";
  for (let i = 0; i < 5; i++) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4 - i * 0.42, 4.85 - i * 0.42, 5.4, 16),
      i % 2 ? MAT.red : MAT.white,
    );
    band.position.y = 2.7 + i * 5.4;
    band.castShadow = true;
    light.add(band);
  }
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.8, 16), MAT.stoneDark);
  gallery.position.y = 27.4;
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(2.15, 18, 14),
    new THREE.MeshStandardMaterial({ color: 0xbdf3ff, emissive: 0x54c8e8, emissiveIntensity: 1.2, transparent: true, opacity: 0.92 }),
  );
  lamp.position.y = 30;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.6, 16), roofMaterial(0x274156));
  cap.position.y = 33.4; cap.castShadow = true;
  light.add(gallery, lamp, cap);
  light.add(buildHouse(13, 12, -0.8, MAT.wallBlue, 0xc94f4f, 0.85));
  light.position.set(282, heightAt(282, 42), 42);
  light.userData.lamp = lamp;
  return light;
}

function buildBridge() {
  const bridge = new THREE.Group();
  bridge.name = "Singing Bridge";
  const deckMaterial = new THREE.MeshStandardMaterial({ color: 0xa97c50, roughness: 0.95 });
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const x = 58 + t * 52;
    const z = 18 + Math.sin(t * Math.PI) * 1.5;
    const y = 4.6 + Math.sin(t * Math.PI) * 2.6;
    const plank = box(4.1, 0.55, 8.6, deckMaterial, x, y, z);
    plank.rotation.z = Math.cos(t * Math.PI) * 0.16;
    bridge.add(plank);
    for (const side of [-4.1, 4.1]) {
      bridge.add(box(0.35, 2.2, 0.35, MAT.timber, x, y + 1.2, z + side));
    }
  }
  for (const side of [-4.1, 4.1]) {
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const rail = box(8.6, 0.32, 0.32, MAT.timber, 62 + t * 44, 7.6 + Math.sin(t * Math.PI) * 2.2, 18 + side);
      rail.rotation.z = Math.cos(t * Math.PI) * 0.18;
      bridge.add(rail);
    }
  }
  for (const px of [70, 98]) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3, 8, 10), MAT.stone);
    pier.position.set(px, 1.6, 18);
    bridge.add(pier);
  }
  return bridge;
}

export function buildBeacon(definition) {
  const beacon = new THREE.Group();
  beacon.name = definition.name;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.4, 2.2, 8), MAT.stoneDark);
  base.position.y = 1.1; base.castShadow = true;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 9, 8), MAT.timber);
  post.position.y = 6.2; post.castShadow = true;
  const cage = new THREE.Mesh(new THREE.ConeGeometry(2.7, 2.6, 6), roofMaterial(0x274156));
  cage.position.y = 13.4; cage.castShadow = true;
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 18, 14),
    new THREE.MeshStandardMaterial({ color: 0x554b3a, emissive: 0x000000, roughness: 0.6 }),
  );
  flame.position.y = 11.2;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 2.6, 46, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: definition.color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
  );
  beam.position.y = 34;
  const light = new THREE.PointLight(definition.color, 0, 55, 1.6);
  light.position.y = 11.5;
  beacon.add(base, post, cage, flame, beam, light);
  beacon.position.set(definition.x, heightAt(definition.x, definition.z), definition.z);
  beacon.userData = { ...definition, flame, beam, light, lit: false };
  return beacon;
}

function buildMuseShrine() {
  // The promised easter egg: a tiny shrine under the Muse Tree.
  const shrine = new THREE.Group();
  shrine.name = "Muse shrine";
  const board = makeSignBoard(["MUSE", "was here ✦", "keep exploring"], "#ffd166");
  board.position.y = 4.6;
  shrine.add(board);
  shrine.add(box(0.5, 4.4, 0.5, MAT.timber, -2.6, 2.2, -0.2));
  shrine.add(box(0.5, 4.4, 0.5, MAT.timber, 2.6, 2.2, -0.2));
  const spark = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.85),
    new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f2e, emissiveIntensity: 2 }),
  );
  spark.position.y = 8.2;
  shrine.add(spark);
  shrine.position.set(-14, heightAt(-14, -14), -14);
  shrine.rotation.y = 0.65;
  shrine.userData.spark = spark;
  return shrine;
}

function buildWaterfall() {
  const falls = new THREE.Group();
  falls.name = "Mirror Falls";
  const cliff = new THREE.Mesh(new THREE.ConeGeometry(26, 34, 7), MAT.stoneDark);
  cliff.position.set(-268, 12, -214);
  cliff.castShadow = true;
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 30, 1, 8),
    new THREE.MeshPhongMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.66, shininess: 180, side: THREE.DoubleSide }),
  );
  sheet.position.set(-250, 13, -200);
  sheet.rotation.set(-0.18, 0.72, 0);
  const foam = new THREE.Mesh(
    new THREE.CircleGeometry(10, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }),
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(-242, 1.35, -192);
  falls.add(cliff, sheet, foam);
  falls.userData.sheet = sheet;
  return falls;
}

export function buildLandmarks() {
  const group = new THREE.Group();
  group.name = "Landmarks";
  const town = buildTown();
  const mill = buildWindmill();
  const lighthouse = buildLighthouse();
  group.add(town, mill, buildCastle(), lighthouse, buildBridge(), buildMuseShrine(), buildWaterfall());
  const beacons = BEACONS.map((definition) => {
    const beacon = buildBeacon(definition);
    // Nudge each beacon beside its landmark so both stay in frame.
    if (definition.id === "mill") beacon.position.set(56, heightAt(56, -138), -138);
    if (definition.id === "coast") beacon.position.set(268, heightAt(268, 30), 30);
    group.add(beacon);
    return beacon;
  });
  // A few farmhouses so the roads never feel empty.
  group.add(buildHouse(-58, 118, 0.4, MAT.wall, 0x5f7d43, 1));
  group.add(buildHouse(96, 132, -0.7, MAT.wallPink, 0x8a4b6d, 0.95));
  group.add(buildHouse(150, -70, 1.2, MAT.wallBlue, 0x2e7d8f, 1.05));
  group.add(buildHouse(-176, -112, 0.8, MAT.wall, 0xb8542f, 0.9));
  // Name plates float over every destination.
  const labels = [];
  for (const place of LANDMARKS) {
    const label = makeLabel(place.name, place.sub, place.color, 1.0);
    const lift = place.id === "lighthouse" ? 42 : place.id === "stonewatch" ? 40 : place.id === "windmill" ? 34 : 24;
    label.position.set(place.x, heightAt(place.x, place.z) + lift, place.z);
    label.userData.place = place;
    labels.push(label);
    group.add(label);
  }
  group.userData = { town, mill, lighthouse, beacons, labels };
  return group;
}

export function lightBeacon(beacon) {
  beacon.userData.lit = true;
  beacon.userData.flame.material = new THREE.MeshStandardMaterial({
    color: beacon.userData.color, emissive: beacon.userData.color, emissiveIntensity: 2.4, roughness: 0.3,
  });
  beacon.userData.beam.material.opacity = 0.34;
  beacon.userData.light.intensity = 380;
}
