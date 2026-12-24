import * as THREE from "../vendor/three.module.min.js";
import { BEACONS, LANDMARKS, QUESTS, WORLD } from "./world-data.js";
import { buildRoads, buildRouteLine, buildTerrain, buildWater, heightAt, nearestLandmark } from "./terrain.js";
import { buildLandmarks, lightBeacon } from "./buildings.js";
import { buildForest, buildLanternPosts, buildSkyLife } from "./nature.js";
import { animatePerson, buildAnimals, buildHero, buildPonyCart, buildSunshards, buildVillagers } from "./characters.js";
import { Fireworks, buildAtmosphere, updateAtmosphere } from "./atmosphere.js";
import { Hud, mapToWorld } from "./hud.js";
import { Input } from "./input.js";
import { ValleyAudio } from "./audio.js";
import { SHOT_PRESETS, readShotName } from "./shots.js";

// Embervale — The Lantern Road. A complete open world in the browser:
// walk or drive the valley, gather sunshards, relight three beacons,
// deliver the festival parcel and ring the bell.

const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1900);

const atmosphere = buildAtmosphere(scene);
const terrain = buildTerrain();
const roads = buildRoads();
const water = buildWater();
const landmarks = buildLandmarks();
const forest = buildForest();
const lanternPosts = buildLanternPosts();
const skyLife = buildSkyLife();
const hero = buildHero();
const villagersGroup = buildVillagers();
const cart = buildPonyCart();
const animalsGroup = buildAnimals();
const shardsGroup = buildSunshards();
scene.add(terrain, roads, water, landmarks, forest, lanternPosts, skyLife, hero, villagersGroup, cart, animalsGroup, shardsGroup);
const fireworks = new Fireworks(scene);

const hud = new Hud();
const input = new Input(canvas);
const audio = new ValleyAudio();

const state = {
  started: false,
  frozen: false,
  time: 0,
  day: 1,
  dayPhase: 0.14,
  questIndex: 0,
  shards: 0,
  beaconsLit: 0,
  stamina: 1,
  driving: false,
  cartSpeed: 0,
  cartHeading: 2.35,
  player: { x: -196, z: 158, y: 0, vy: 0, heading: 0, speed: 0, grounded: true },
  cartPos: { x: -184, z: 146 },
  cameraYaw: 2.38,
  cameraPitch: 0.36,
  cameraDistance: 34,
  discovered: new Set(["emberwick"]),
  waypoint: null,
  mapOpen: false,
  dialogue: null,
  museSpark: false,
  stepTimer: 0,
  hoofTimer: 0,
};
state.player.y = groundHeight(state.player.x, state.player.z);
cart.position.set(state.cartPos.x, groundHeight(state.cartPos.x, state.cartPos.z), state.cartPos.z);
cart.rotation.y = state.cartHeading;

let routeLine = null;
let targetBeam = null;
function refreshRoute() {
  if (routeLine) scene.remove(routeLine);
  routeLine = buildRouteLine(QUESTS[state.questIndex].route);
  scene.add(routeLine);
  if (targetBeam) scene.remove(targetBeam);
  const target = QUESTS[state.questIndex].target;
  targetBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 2.8, 42, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xff9f1c, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
  );
  targetBeam.position.set(target.x, heightAt(target.x, target.z) + 21, target.z);
  scene.add(targetBeam);
}
refreshRoute();

const COLLIDERS = [
  { x: -122, z: 92, r: 6.5 }, { x: 42, z: -150, r: 7.5 }, { x: 282, z: 42, r: 6 },
  { x: 176, z: -196, r: 19 }, { x: -22, z: -24, r: 4.6 }, { x: -196, z: -42, r: 4.6 },
  { x: 56, z: -138, r: 4.6 }, { x: 268, z: 30, r: 4.6 }, { x: -102, z: 92, r: 2 },
  ...[[-148, 66], [-140, 118], [-104, 62], [-96, 116], [-154, 92], [-90, 88], [-132, 52], [-112, 132]]
    .map(([x, z]) => ({ x, z, r: 7.5 })),
];

function groundHeight(x, z) {
  // The Singing Bridge deck carries feet and wheels over the river.
  if (x > 56 && x < 112 && Math.abs(z - 18) < 5.2) {
    const t = (x - 58) / 52;
    if (t >= 0 && t <= 1) return 4.9 + Math.sin(t * Math.PI) * 2.6;
  }
  return heightAt(x, z);
}

function resolveCollisions(position, radius) {
  for (const collider of COLLIDERS) {
    const dx = position.x - collider.x;
    const dz = position.z - collider.z;
    const distance = Math.hypot(dx, dz);
    const minimum = collider.r + radius;
    if (distance > 0.001 && distance < minimum) {
      position.x = collider.x + (dx / distance) * minimum;
      position.z = collider.z + (dz / distance) * minimum;
    }
  }
  position.x = Math.min(WORLD.maxX - 18, Math.max(WORLD.minX + 14, position.x));
  position.z = Math.min(WORLD.maxZ - 14, Math.max(WORLD.minZ + 14, position.z));
}

function setQuest(index, toastText) {
  state.questIndex = Math.min(index, QUESTS.length - 1);
  refreshRoute();
  if (toastText) hud.showToast(toastText, 4.2);
  document.getElementById("status").textContent = `Quest: ${QUESTS[state.questIndex].title}. ${QUESTS[state.questIndex].text}`;
}

function showDialogue(name, lines, onDone) {
  state.dialogue = { name, lines, index: 0, onDone };
  const box = document.getElementById("dialogue");
  document.getElementById("dialogue-name").textContent = name;
  document.getElementById("dialogue-text").textContent = lines[0];
  box.classList.remove("hidden");
}

function advanceDialogue() {
  if (!state.dialogue) return false;
  state.dialogue.index += 1;
  if (state.dialogue.index >= state.dialogue.lines.length) {
    const done = state.dialogue.onDone;
    state.dialogue = null;
    document.getElementById("dialogue").classList.add("hidden");
    if (done) done();
  } else {
    document.getElementById("dialogue-text").textContent = state.dialogue.lines[state.dialogue.index];
  }
  return true;
}

function talkTo(villager) {
  const definition = villager.userData.definition;
  audio.chime();
  if (definition.name === "Mira" && state.questIndex === 0) {
    villager.userData.marker.visible = false;
    showDialogue("Mira · lantern keeper", [
      definition.line,
      "Sunshards power the beacons. Gather five — they glow along the roads. Then light Lantern Hill, Goldwind Mill and Seaglass Light.",
      "Biscuit and the cart are yours whenever your feet get tired. Follow the gold route, keeper.",
    ], () => {
      if (state.shards >= 5) setQuest(2, "✦ Five sunshards gathered — relight the beacons!");
      else setQuest(1, "◆ Quest updated: gather 5 sunshards");
    });
  } else if (definition.name === "Mira" && state.questIndex === 4) {
    showDialogue("Mira · lantern keeper", [
      "You did it. Every road home is lit tonight.",
      "Ring the festival bell by the arch, keeper. Let the whole valley hear it.",
    ]);
  } else {
    showDialogue(`${definition.name} · ${definition.role}`, [definition.line]);
  }
}

function collectShard(shard) {
  shard.userData.taken = true;
  shard.visible = false;
  state.shards += 1;
  audio.chime();
  hud.showToast(`◆ Sunshard gathered — ${state.shards} / 5`, 2.6);
  if (state.shards >= 5 && state.questIndex === 1) {
    setQuest(2, "✦ Five sunshards! Relight the three beacons");
  }
}

function igniteBeacon(beacon) {
  if (beacon.userData.lit) return;
  lightBeacon(beacon);
  state.beaconsLit += 1;
  audio.beacon();
  hud.showToast(`✦ ${beacon.userData.name} lit — ${state.beaconsLit} / 3`, 3.6);
  if (state.beaconsLit >= 3 && state.questIndex <= 2) {
    setQuest(3, "✦ Quest updated: deliver Mira's parcel by pony cart");
  }
}

function ringFestivalBell() {
  audio.bell();
  fireworks.active = true;
  setQuest(5, "✦ Festival of Lights — the valley glows again!");
  document.getElementById("win-text").textContent =
    `Every beacon is lit, the parcel delivered, and ${state.discovered.size} of ${LANDMARKS.length} places discovered. Embervale thanks its lantern keeper.`;
  document.getElementById("win-overlay").classList.remove("hidden");
}

function nearestInteractable() {
  const p = state.player;
  const options = [];
  if (state.driving) options.push({ kind: "exit-cart", label: "E — hop down from the cart", distance: 0 });
  else {
    const cartDistance = Math.hypot(p.x - state.cartPos.x, p.z - state.cartPos.z);
    if (cartDistance < 11) options.push({ kind: "enter-cart", label: "E — ride Biscuit's pony cart", distance: cartDistance });
  }
  for (const villager of villagersGroup.userData.villagers) {
    const distance = Math.hypot(p.x - villager.position.x, p.z - villager.position.z);
    if (distance < 10) options.push({ kind: "talk", label: `E — talk to ${villager.userData.definition.name}`, distance, villager });
  }
  for (const beacon of landmarks.userData.beacons) {
    const distance = Math.hypot(p.x - beacon.position.x, p.z - beacon.position.z);
    if (distance < 12 && !beacon.userData.lit) {
      const ready = state.shards >= 5 || state.questIndex >= 2;
      options.push({
        kind: ready ? "beacon" : "beacon-locked",
        label: ready ? `E — light the ${beacon.userData.name}` : `${beacon.userData.name} needs 5 sunshards (${state.shards}/5)`,
        distance, beacon,
      });
    }
  }
  const bellDistance = Math.hypot(p.x + 102, p.z - 92);
  if (bellDistance < 13 && state.questIndex === 4) {
    options.push({ kind: "bell", label: "E — ring the festival bell", distance: bellDistance });
  }
  const shrineDistance = Math.hypot(p.x + 14, p.z + 14);
  if (shrineDistance < 9 && !state.museSpark) {
    options.push({ kind: "muse", label: "E — touch the Muse spark ✦", distance: shrineDistance });
  }
  options.sort((a, b) => a.distance - b.distance);
  return options[0] || null;
}

function useInteractable(option) {
  if (!option) return;
  if (option.kind === "enter-cart") {
    state.driving = true;
    audio.chime();
    hud.showToast("✦ Biscuit is ready — W/S drive, A/D steer", 2.8);
  } else if (option.kind === "exit-cart") {
    state.driving = false;
    state.cartSpeed = 0;
    const side = state.cartHeading + Math.PI / 2;
    state.player.x = state.cartPos.x + Math.sin(side) * 7;
    state.player.z = state.cartPos.z + Math.cos(side) * 7;
    state.player.y = groundHeight(state.player.x, state.player.z);
  } else if (option.kind === "talk") talkTo(option.villager);
  else if (option.kind === "beacon") igniteBeacon(option.beacon);
  else if (option.kind === "bell") ringFestivalBell();
  else if (option.kind === "muse") {
    state.museSpark = true;
    audio.beacon();
    hud.showToast("✦ Muse spark found — a little light for the road", 3.6);
  }
}

function updatePlayer(dt) {
  const p = state.player;
  if (state.driving) {
    const axis = input.axis();
    const throttle = axis.forward;
    const targetSpeed = throttle > 0 ? 15.5 : throttle < 0 ? -5.5 : 0;
    const rate = throttle !== 0 ? 5.2 : 3.4;
    state.cartSpeed += Math.sign(targetSpeed - state.cartSpeed) * Math.min(Math.abs(targetSpeed - state.cartSpeed), rate * dt);
    const steer = axis.strafe * Math.min(1, Math.abs(state.cartSpeed) / 6) * 0.85 * Math.sign(state.cartSpeed || 1);
    state.cartHeading -= steer * dt;
    state.cartPos.x += Math.sin(state.cartHeading) * state.cartSpeed * dt;
    state.cartPos.z += Math.cos(state.cartHeading) * state.cartSpeed * dt;
    resolveCollisions(state.cartPos, 3.4);
    const cartY = groundHeight(state.cartPos.x, state.cartPos.z);
    cart.position.set(state.cartPos.x, cartY, state.cartPos.z);
    cart.rotation.y = state.cartHeading;
    cart.rotation.z = THREE.MathUtils.clamp(-steer * 0.05, -0.05, 0.05);
    for (const wheel of cart.userData.wheels) wheel.rotation.x += (state.cartSpeed * dt) / 1.6;
    const trot = Math.min(1, Math.abs(state.cartSpeed) / 11);
    cart.userData.ponyLegs.forEach((leg, i) => {
      leg.rotation.x = Math.sin(state.time * (5 + Math.abs(state.cartSpeed)) + (i % 2) * Math.PI) * 0.62 * trot;
    });
    cart.userData.pony.position.y = Math.abs(Math.sin(state.time * 8)) * 0.16 * trot;
    if (Math.abs(state.cartSpeed) > 2) {
      state.hoofTimer -= dt;
      if (state.hoofTimer <= 0) { audio.hoof(); state.hoofTimer = 0.42 - trot * 0.18; }
    }
    // The keeper rides on the seat.
    const seatLocal = new THREE.Vector3(0, 4.45, 1.7).applyAxisAngle(new THREE.Vector3(0, 1, 0), state.cartHeading);
    p.x = state.cartPos.x + seatLocal.x;
    p.z = state.cartPos.z + seatLocal.z;
    p.y = cartY + seatLocal.y;
    p.heading = Math.atan2(Math.sin(state.cartHeading), -Math.cos(state.cartHeading));
    p.speed = Math.abs(state.cartSpeed);
    hero.position.set(p.x, p.y, p.z);
    hero.rotation.y = state.cartHeading;
    animatePerson(hero, 0, state.time);
    hero.userData.parts.legL.rotation.x = -1.15;
    hero.userData.parts.legR.rotation.x = -1.15;
    // Parcel delivery check.
    if (state.questIndex === 3 && Math.hypot(state.cartPos.x - 282, state.cartPos.z - 42) < 30) {
      audio.beacon();
      setQuest(4, "✦ Parcel delivered! Return to Emberwick for the festival");
    }
    return;
  }

  const axis = input.axis();
  const forward = new THREE.Vector2(Math.sin(state.cameraYaw), Math.cos(state.cameraYaw));
  const right = new THREE.Vector2(-forward.y, forward.x);
  const wish = new THREE.Vector2(
    forward.x * axis.forward + right.x * axis.strafe,
    forward.y * axis.forward + right.y * axis.strafe,
  );
  const moving = wish.lengthSq() > 0.001;
  const sprinting = moving && input.down("shift") && state.stamina > 0.02;
  if (sprinting) state.stamina = Math.max(0, state.stamina - dt * 0.24);
  else state.stamina = Math.min(1, state.stamina + dt * 0.16);
  const inWater = groundHeight(p.x, p.z) < 0.7;
  const speed = (sprinting ? 17.5 : 11) * (inWater ? 0.55 : 1);
  p.speed = moving ? speed : 0;
  if (moving) {
    wish.normalize();
    p.x += wish.x * speed * dt;
    p.z += wish.y * speed * dt;
    const targetRotation = Math.atan2(wish.x, wish.y);
    let turn = targetRotation - hero.rotation.y;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    hero.rotation.y += turn * Math.min(1, dt * 11);
    p.heading = Math.atan2(wish.x, -wish.y);
    state.stepTimer -= dt;
    if (state.stepTimer <= 0 && p.grounded) {
      audio.step();
      state.stepTimer = sprinting ? 0.27 : 0.38;
    }
  }
  resolveCollisions(p, 1.4);
  const floor = groundHeight(p.x, p.z);
  if (input.wasPressed(" ") && p.grounded && !state.dialogue) {
    p.vy = 10.5;
    p.grounded = false;
  }
  if (!p.grounded || p.y > floor) {
    p.vy -= 27 * dt;
    p.y += p.vy * dt;
    if (p.y <= floor) { p.y = floor; p.vy = 0; p.grounded = true; }
  } else {
    p.y += (floor - p.y) * Math.min(1, dt * 14);
  }
  hero.position.set(p.x, p.y, p.z);
  animatePerson(hero, p.speed, state.time);
  // Sunshards are gathered by walking through their glow.
  for (const shard of shardsGroup.userData.shards) {
    if (!shard.userData.taken && Math.hypot(p.x - shard.userData.x, p.z - shard.userData.z) < 5.2) {
      collectShard(shard);
    }
  }
}

function updateWorld(dt) {
  const t = state.time;
  landmarks.userData.mill.userData.blades.rotation.z += dt * 0.55;
  landmarks.userData.town.userData.fountainOrb.position.y = 6.4 + Math.sin(t * 2.1) * 0.28;
  landmarks.userData.town.userData.bell.rotation.z = Math.sin(t * 1.7) * 0.09;
  const lamp = landmarks.userData.lighthouse.userData.lamp;
  lamp.material.emissiveIntensity = state.dayPhase > 0.6 ? 2.6 : 1.1;
  for (const beacon of landmarks.userData.beacons) {
    if (beacon.userData.lit) {
      const flicker = 1 + Math.sin(t * 7 + beacon.position.x) * 0.12;
      beacon.userData.flame.scale.setScalar(flicker);
      beacon.userData.beam.material.opacity = 0.28 + Math.sin(t * 2.4) * 0.07;
    }
  }
  for (const shard of shardsGroup.userData.shards) {
    if (shard.userData.taken) continue;
    shard.position.y = shard.userData.baseY + Math.sin(t * 2.2 + shard.userData.phase) * 0.55;
    shard.userData.crystal.rotation.y += dt * 1.7;
    shard.userData.halo.rotation.z += dt * 0.9;
  }
  for (const villager of villagersGroup.userData.villagers) {
    const definition = villager.userData.definition;
    if (!state.gathered) {
      const angle = t * 0.11 + villager.userData.phase;
      const x = villager.userData.home.x + Math.cos(angle) * definition.wander * 0.55;
      const z = villager.userData.home.z + Math.sin(angle * 1.3) * definition.wander * 0.55;
      const dx = x - villager.position.x;
      const dz = z - villager.position.z;
      if (Math.hypot(dx, dz) > 0.05) villager.rotation.y = Math.atan2(dx, dz);
      villager.position.set(x, groundHeight(x, z), z);
      animatePerson(villager, 2.2, t + villager.userData.phase);
    } else {
      animatePerson(villager, 0, t + villager.userData.phase);
      villager.userData.parts.armL.rotation.x = -2.5 + Math.sin(t * 5 + villager.userData.phase) * 0.45;
      villager.userData.parts.armR.rotation.x = -2.5 - Math.sin(t * 5 + villager.userData.phase) * 0.45;
    }
    if (villager.userData.marker.visible) {
      villager.userData.marker.position.y = 11.4 + Math.sin(t * 3.2) * 0.45;
      villager.userData.marker.rotation.y += dt * 2.4;
    }
  }
  for (const animal of animalsGroup.userData.animals) {
    const { home, phase } = animal.userData;
    const x = home.x + Math.sin(t * 0.07 + phase) * 6;
    const z = home.z + Math.cos(t * 0.09 + phase) * 5;
    animal.position.set(x, groundHeight(x, z), z);
    animal.rotation.y = Math.atan2(Math.cos(t * 0.07 + phase), -Math.sin(t * 0.09 + phase));
    animal.children[1].position.y = 1.95 + Math.max(0, Math.sin(t * 0.5 + phase)) * -0.55;
  }
  for (const cloud of skyLife.userData.clouds) {
    cloud.position.x += cloud.userData.speed * dt;
    if (cloud.position.x > 480) cloud.position.x = -480;
  }
  for (const bird of skyLife.userData.birds) {
    const data = bird.userData;
    data.angle += data.speed * dt * 3.2;
    bird.position.set(
      data.cx + Math.cos(data.angle) * data.radius,
      data.height + Math.sin(t * 0.8 + data.radius) * 3,
      data.cz + Math.sin(data.angle) * data.radius,
    );
    bird.rotation.y = -data.angle;
    bird.children.forEach((wing) => {
      wing.rotation.z = wing.userData.side * (0.25 + Math.sin(t * 9 + data.radius) * 0.55);
    });
  }
  if (routeLine) {
    for (const chevron of routeLine.userData.chevrons) {
      chevron.position.y = chevron.userData.baseY + Math.sin(t * 3.4 + chevron.userData.phase) * 0.42;
      const pulse = 1 + Math.sin(t * 3.4 + chevron.userData.phase) * 0.16;
      chevron.scale.setScalar(pulse);
    }
  }
  if (targetBeam) targetBeam.rotation.y += dt * 0.7;
  water.userData.materials.forEach((material, i) => {
    material.opacity = 0.72 + Math.sin(t * 1.4 + i * 2) * 0.07;
  });
  // Name plates fade with distance so the horizon stays clean.
  for (const label of landmarks.userData.labels) {
    const distance = Math.hypot(state.player.x - label.position.x, state.player.z - label.position.z);
    label.material.opacity = distance > 460 ? 0 : distance > 340 ? 0.5 : 0.96;
    const shrink = THREE.MathUtils.clamp(distance / 165, 0.52, 1.18);
    label.scale.copy(label.userData.baseScale).multiplyScalar(shrink);
  }
  for (const villager of villagersGroup.userData.villagers) {
    const distance = Math.hypot(state.player.x - villager.position.x, state.player.z - villager.position.z);
    villager.userData.label.material.opacity = distance > 95 ? 0 : distance > 65 ? 0.5 : 0.96;
  }
  const cartDistance = Math.hypot(state.player.x - state.cartPos.x, state.player.z - state.cartPos.z);
  cart.userData.label.material.opacity = state.driving || cartDistance > 120 ? 0 : 0.96;
  const focus = new THREE.Vector3(state.player.x, state.player.y + 4, state.player.z);
  updateAtmosphere(atmosphere, scene, state.dayPhase, focus, t);
  fireworks.update(t, dt, new THREE.Vector3(-122, heightAt(-122, 92), 92));
  audio.update(t, state.dayPhase);
}

function checkDiscovery() {
  const { place, distance } = nearestLandmark(state.player.x, state.player.z);
  if (place && distance < place.radius * 0.82 && !state.discovered.has(place.id)) {
    state.discovered.add(place.id);
    audio.chime();
    hud.showToast(`✦ Discovered: ${place.name} — ${place.sub} (${state.discovered.size}/${LANDMARKS.length})`, 3.8);
  }
}

function updateCamera(dt) {
  if (!state.frozen) {
    state.cameraYaw -= input.lookX * 0.0052;
    state.cameraPitch = THREE.MathUtils.clamp(state.cameraPitch + input.lookY * 0.004, 0.08, 1.05);
    state.cameraDistance = THREE.MathUtils.clamp(state.cameraDistance + input.zoomDelta * 3.2, 17, 62);
    if (state.driving && Math.abs(state.cartSpeed) > 3 && !input.dragging) {
      let align = state.cartHeading - state.cameraYaw;
      while (align > Math.PI) align -= Math.PI * 2;
      while (align < -Math.PI) align += Math.PI * 2;
      state.cameraYaw += align * Math.min(1, dt * 0.85);
    }
  }
  const focus = state.driving
    ? new THREE.Vector3(state.cartPos.x, groundHeight(state.cartPos.x, state.cartPos.z) + 5, state.cartPos.z)
    : new THREE.Vector3(state.player.x, state.player.y + 4.6, state.player.z);
  const forward = new THREE.Vector3(Math.sin(state.cameraYaw), 0, Math.cos(state.cameraYaw));
  const back = state.cameraDistance * Math.cos(state.cameraPitch);
  const up = state.cameraDistance * Math.sin(state.cameraPitch) + 3;
  const desired = focus.clone().addScaledVector(forward, -back).add(new THREE.Vector3(0, up, 0));
  desired.y = Math.max(desired.y, groundHeight(desired.x, desired.z) + 3.2);
  if (state.frozen || camera.position.lengthSq() === 0) camera.position.copy(desired);
  else camera.position.lerp(desired, Math.min(1, dt * 5.5));
  camera.lookAt(focus.clone().addScaledVector(forward, 13).add(new THREE.Vector3(0, 1.2, 0)));
  state.compass = Math.atan2(forward.x, -forward.z);
}

function startGame() {
  if (state.started) return;
  state.started = true;
  audio.start();
  document.getElementById("start-overlay").classList.add("hidden");
  document.getElementById("hud").classList.remove("hidden");
  hud.showToast("✦ Follow the gold route to Mira in Emberwick", 4);
}

function toggleMap(force) {
  state.mapOpen = force !== undefined ? force : !state.mapOpen;
  document.getElementById("map-overlay").classList.toggle("hidden", !state.mapOpen);
  document.getElementById("hud").classList.toggle("hidden", state.mapOpen);
  if (state.mapOpen) {
    hud.refreshAtlasList(state);
    hud.drawMap(hud.atlas, state, true);
  }
}

document.getElementById("play-button").addEventListener("click", startGame);
document.getElementById("roam-button").addEventListener("click", () => {
  document.getElementById("win-overlay").classList.add("hidden");
});
function mapClick(canvasElement, event) {
  const rect = canvasElement.getBoundingClientRect();
  const px = ((event.clientX - rect.left) / rect.width) * canvasElement.width;
  const py = ((event.clientY - rect.top) / rect.height) * canvasElement.height;
  state.waypoint = mapToWorld(px, py, canvasElement.width, canvasElement.height);
  hud.showToast("✦ Waypoint set — follow the pink marker on your map", 2.6);
  audio.chime();
}
hud.minimap.addEventListener("click", (event) => mapClick(hud.minimap, event));
hud.atlas.addEventListener("click", (event) => {
  mapClick(hud.atlas, event);
  hud.drawMap(hud.atlas, state, true);
});

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

function applyShotPreset(name) {
  const preset = SHOT_PRESETS[name];
  state.frozen = true;
  state.started = true;
  state.questIndex = preset.questIndex;
  state.shards = preset.shards;
  state.dayPhase = preset.dayPhase;
  state.player.x = preset.player.x;
  state.player.z = preset.player.z;
  state.player.y = groundHeight(preset.player.x, preset.player.z);
  state.cartPos = { x: preset.cart.x, z: preset.cart.z };
  state.cartHeading = preset.cart.heading;
  state.driving = Boolean(preset.driving);
  state.cartSpeed = preset.cartSpeed || 0;
  state.cameraYaw = preset.cameraYaw;
  state.cameraPitch = preset.cameraPitch;
  state.cameraDistance = preset.cameraDistance;
  state.discovered = new Set(preset.discovered);
  state.gathered = Boolean(preset.gatherVillagers);
  for (const beacon of landmarks.userData.beacons) {
    if (preset.beaconsLit.includes(beacon.userData.id)) {
      lightBeacon(beacon);
      state.beaconsLit += 1;
    }
  }
  let taken = 0;
  for (const shard of shardsGroup.userData.shards) {
    if (taken < preset.shards || preset.shards >= 5) {
      shard.userData.taken = true;
      shard.visible = false;
      taken += 1;
    }
  }
  cart.position.set(state.cartPos.x, groundHeight(state.cartPos.x, state.cartPos.z), state.cartPos.z);
  cart.rotation.y = state.cartHeading;
  if (state.driving) {
    const seatLocal = new THREE.Vector3(0, 4.45, 1.7).applyAxisAngle(new THREE.Vector3(0, 1, 0), state.cartHeading);
    state.player.x = state.cartPos.x + seatLocal.x;
    state.player.z = state.cartPos.z + seatLocal.z;
    state.player.y = cart.position.y + seatLocal.y;
    hero.rotation.y = state.cartHeading;
  } else {
    hero.rotation.y = preset.cameraYaw;
  }
  hero.position.set(state.player.x, state.player.y, state.player.z);
  if (preset.gatherVillagers) {
    const spots = [[-112, 82], [-133, 82], [-110, 102], [-134, 100], [-122, 78], [-120, 108]];
    villagersGroup.userData.villagers.forEach((villager, i) => {
      const [x, z] = spots[i % spots.length];
      villager.position.set(x, groundHeight(x, z), z);
      villager.rotation.y = Math.atan2(-122 - x, 92 - z);
    });
  }
  if (preset.fireworks) {
    fireworks.active = true;
    for (let i = 0; i < 5; i++) {
      fireworks.launch(new THREE.Vector3(-96 + i * 22, 44 + (i % 3) * 10, 58 + (i % 2) * 22), -i * 0.35);
    }
  }
  refreshRoute();
  document.getElementById("start-overlay").classList.add("hidden");
  document.getElementById("hud").classList.remove("hidden");
  if (preset.prompt) hud.prompt.textContent = preset.prompt;
  if (preset.toast) {
    hud.showToast(preset.toast, 600);
  }
  if (preset.mapOpen) toggleMap(true);
  updateCamera(0);
  updateWorld(0);
}

const shotName = readShotName(window.location.search);
if (shotName) applyShotPreset(shotName);
else {
  hero.position.set(state.player.x, state.player.y, state.player.z);
  hero.rotation.y = state.cameraYaw;
  updateCamera(0);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.001, (now - (frame.last || now)) / 1000));
  frame.last = now;
  state.time += dt;
  if (!state.started && input.wasPressed("enter")) startGame();
  if (state.started && !state.frozen) {
    if (input.wasPressed("m")) toggleMap();
    if (input.wasPressed("escape") && state.mapOpen) toggleMap(false);
    if (input.wasPressed("n")) hud.showToast(audio.toggleMute() ? "Sound off" : "Sound on", 1.8);
    if (!state.mapOpen) {
      if (input.wasPressed("e")) {
        if (!advanceDialogue()) useInteractable(nearestInteractable());
      }
      if (!state.dialogue) updatePlayer(dt);
      checkDiscovery();
      state.dayPhase += dt / 420;
      if (state.dayPhase >= 1) { state.dayPhase -= 1; state.day += 1; }
    }
  }
  updateWorld(dt);
  updateCamera(dt);
  if (state.started) {
    const option = state.frozen ? null : nearestInteractable();
    if (option) hud.prompt.textContent = option.label;
    else if (!state.frozen) {
      hud.prompt.textContent = state.driving
        ? "W/S drive · A/D steer · E hop down · M atlas"
        : "WASD walk · Shift sprint · Space hop · E interact · M atlas";
    }
    state.cameraYawForHud = state.compass || 0;
    hud.update({ ...state, cameraYaw: state.compass || 0, player: { ...state.player, heading: state.player.heading } });
    if (state.mapOpen) hud.drawMap(hud.atlas, state, true);
  }
  renderer.render(scene, camera);
  input.endFrame();
}
requestAnimationFrame(frame);

// A scripted smoke test (?test=1) walks the whole quest chain through
// the same functions a player triggers, then reports into #status.
function runSmokeTest() {
  const results = [];
  const check = (name, condition) => results.push(`${condition ? "PASS" : "FAIL"} ${name}`);
  startGame();
  state.player.x = -116; state.player.z = 84;
  const mira = villagersGroup.userData.villagers[0];
  talkTo(mira);
  advanceDialogue(); advanceDialogue(); advanceDialogue();
  check("talk to Mira advances quest", state.questIndex === 1);
  for (const shard of shardsGroup.userData.shards.slice(0, 5)) collectShard(shard);
  check("five sunshards advance quest", state.shards === 5 && state.questIndex === 2);
  for (const beacon of landmarks.userData.beacons) igniteBeacon(beacon);
  check("three beacons advance quest", state.beaconsLit === 3 && state.questIndex === 3);
  state.player.x = state.cartPos.x; state.player.z = state.cartPos.z;
  useInteractable({ kind: "enter-cart" });
  check("enter cart", state.driving === true);
  state.cartPos.x = 270; state.cartPos.z = 42;
  input.keys.add("w");
  updatePlayer(0.5);
  input.keys.delete("w");
  check("parcel delivery advances quest", state.questIndex === 4);
  useInteractable({ kind: "exit-cart" });
  ringFestivalBell();
  check("festival bell completes game", state.questIndex === 5);
  check("route line has chevrons", routeLine.userData.chevrons.length > 8);
  check("landmarks labelled", landmarks.userData.labels.length === LANDMARKS.length);
  const report = results.join(" · ");
  document.getElementById("status").textContent = report;
  document.body.dataset.test = results.every((line) => line.startsWith("PASS")) ? "pass" : "fail";
  return report;
}
if (new URLSearchParams(window.location.search).has("test")) {
  setTimeout(runSmokeTest, 350);
}

window.EMBERVALE = { state, scene, camera, renderer, setQuest, runSmokeTest, QUESTS, LANDMARKS, BEACONS };
