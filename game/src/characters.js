import * as THREE from "../vendor/three.module.min.js";
import { NPCS, SHARD_SPOTS } from "./world-data.js";
import { heightAt } from "./terrain.js";
import { makeLabel } from "./labels.js";

// The lantern keeper, the valley folk, Biscuit the pony and her cart,
// grazing animals and the sunshards that power the beacons.

function material(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.88, ...extra });
}

function limb(radius, length, color) {
  const pivot = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.8, radius, length, 8), material(color));
  mesh.position.y = -length / 2;
  mesh.castShadow = true;
  pivot.add(mesh);
  return pivot;
}

export function buildPerson({ cloak = 0x1f7a8c, scarf = 0xd94f4f, hair = 0x3a2a20, skin = 0xf2c49b, scale = 1 } = {}) {
  const person = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(1.55, 4.6, 12), material(cloak, { flatShading: true }));
  body.position.y = 2.9;
  body.castShadow = true;
  const belt = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.2, 8, 18), material(0x6d4a2a));
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 3.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.02, 18, 14), material(skin));
  head.position.y = 6.05;
  head.castShadow = true;
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(1.08, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), material(hair, { flatShading: true }));
  hairCap.position.y = 6.22;
  hairCap.rotation.x = -0.18;
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.34, 9, 18), material(scarf));
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 5.18;
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.5, 0.22), material(scarf));
  scarfTail.position.set(0.55, 3.9, -1.05);
  scarfTail.rotation.x = 0.32;
  const armL = limb(0.34, 2.7, cloak); armL.position.set(-1.35, 4.85, 0);
  const armR = limb(0.34, 2.7, cloak); armR.position.set(1.35, 4.85, 0);
  const legL = limb(0.42, 2.5, 0x33415c); legL.position.set(-0.62, 2.45, 0);
  const legR = limb(0.42, 2.5, 0x33415c); legR.position.set(0.62, 2.45, 0);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 0.95), material(0x8a5a33));
  pack.position.set(0, 4.05, -1.28);
  pack.castShadow = true;
  const packRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.9, 10), material(0xe8c15a));
  packRoll.rotation.z = Math.PI / 2;
  packRoll.position.set(0, 5.35, -1.3);
  person.add(body, belt, head, hairCap, scarfRing, scarfTail, armL, armR, legL, legR, pack, packRoll);
  person.scale.setScalar(scale);
  person.userData.parts = { armL, armR, legL, legR, scarfTail, body, head };
  return person;
}

export function animatePerson(person, speed, time) {
  const parts = person.userData.parts;
  const swing = Math.min(1, speed / 9) * 0.85;
  const phase = time * (4 + speed * 0.85);
  parts.armL.rotation.x = Math.sin(phase) * swing;
  parts.armR.rotation.x = -Math.sin(phase) * swing;
  parts.legL.rotation.x = -Math.sin(phase) * swing;
  parts.legR.rotation.x = Math.sin(phase) * swing;
  parts.scarfTail.rotation.x = 0.32 + Math.min(0.7, speed * 0.045) + Math.sin(time * 5.2) * 0.08;
  person.position.y += Math.abs(Math.sin(phase)) * 0.08 * Math.min(1, speed / 6);
}

export function buildHero() {
  const hero = buildPerson({ cloak: 0x147d8f, scarf: 0xe4572e, hair: 0x2c211c, scale: 0.84 });
  hero.name = "Lantern keeper";
  // The keeper's own lantern swings from the right hand.
  const lantern = new THREE.Group();
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 1.05, 8), material(0x33415c, { metalness: 0.5, roughness: 0.45 }));
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    material(0xffd98a, { emissive: 0xffa63d, emissiveIntensity: 2.6 }),
  );
  const light = new THREE.PointLight(0xffb35c, 85, 30, 1.8);
  lantern.add(cage, glow, light);
  lantern.position.set(0, -3.05, 0.25);
  hero.userData.parts.armR.add(lantern);
  hero.userData.lantern = lantern;
  const label = makeLabel("LANTERN KEEPER", "", "#ffd166", 0.44);
  label.position.y = 8.6;
  hero.add(label);
  hero.userData.label = label;
  return hero;
}

export function buildVillagers() {
  const group = new THREE.Group();
  group.name = "Valley folk";
  const villagers = NPCS.map((definition, index) => {
    const person = buildPerson({
      cloak: definition.color,
      scarf: [0xffd166, 0xffffff, 0x2e9e8f, 0xff8fab][index % 4],
      hair: [0x2c211c, 0x8a8f98, 0x5a3a22, 0x1f1a17][index % 4],
      scale: 0.76 + (index % 3) * 0.04,
    });
    person.position.set(definition.x, heightAt(definition.x, definition.z), definition.z);
    const label = makeLabel(definition.name.toUpperCase(), definition.role, "#ffd166", 0.46);
    label.position.y = 8.8;
    person.add(label);
    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62),
      material(0xffc857, { emissive: 0xff9f2e, emissiveIntensity: 2.2 }),
    );
    marker.position.y = 11.4;
    marker.visible = definition.name === "Mira";
    person.add(marker);
    person.userData.label = label;
    person.userData.definition = definition;
    person.userData.home = { x: definition.x, z: definition.z };
    person.userData.marker = marker;
    person.userData.phase = index * 1.7;
    group.add(person);
    return person;
  });
  group.userData.villagers = villagers;
  return group;
}

export function buildPonyCart() {
  const cart = new THREE.Group();
  cart.name = "Biscuit and the lantern cart";
  const wood = material(0x8a5a33);
  const woodDark = material(0x6d4a2a);
  // Cart bed, rails, canopy and cargo.
  const bed = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.55, 6.4), wood);
  bed.position.set(0, 2.55, -1.6);
  bed.castShadow = true;
  cart.add(bed);
  for (const side of [-2.2, 2.2]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.7, 6.4), woodDark);
    rail.position.set(side, 3.65, -1.6);
    rail.castShadow = true;
    cart.add(rail);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.7, 0.32), woodDark);
  back.position.set(0, 3.65, -4.7);
  cart.add(back);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 1.5), material(0xd94f6a));
  seat.position.set(0, 4.15, 1.7);
  cart.add(seat);
  for (const [px, pz] of [[-2.05, -4.4], [2.05, -4.4], [-2.05, 0.6], [2.05, 0.6]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 4.6, 7), woodDark);
    pole.position.set(px, 6.4, pz);
    cart.add(pole);
  }
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 5.6, 14, 1, false, 0, Math.PI), material(0x2e9e8f, { side: THREE.DoubleSide, flatShading: true }));
  canopy.rotation.set(0, 0, Math.PI / 2);
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(0, 8.55, -2.7);
  canopy.scale.set(1, 1, 0.72);
  canopy.castShadow = true;
  cart.add(canopy);
  const parcel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.7, 2.2), material(0xe8c15a));
  parcel.position.set(-0.9, 3.75, -3.4);
  parcel.castShadow = true;
  const ribbonA = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.8, 0.4), material(0xd94f6a));
  ribbonA.position.copy(parcel.position);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.9, 12), wood);
  barrel.position.set(1.25, 3.8, -3.2);
  barrel.castShadow = true;
  cart.add(parcel, ribbonA, barrel);
  // Wheels with spokes, turned by travel.
  const wheels = [];
  for (const [wx, wz, r] of [[-2.55, -3.6, 1.75], [2.55, -3.6, 1.75], [-2.45, 0.7, 1.3], [2.45, 0.7, 1.3]]) {
    const wheel = new THREE.Group();
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(r, 0.24, 9, 22), woodDark);
    tyre.castShadow = true;
    wheel.add(tyre);
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.2, r * 1.85, 0.2), wood);
      spoke.rotation.z = (s * Math.PI) / 3;
      wheel.add(spoke);
    }
    wheel.position.set(wx, r, wz);
    wheel.rotation.y = Math.PI / 2;
    wheels.push(wheel);
    cart.add(wheel);
  }
  // Lanterns on the cart corners.
  for (const side of [-2.45, 2.45]) {
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 10),
      material(0xffd98a, { emissive: 0xffa63d, emissiveIntensity: 2.4 }),
    );
    lamp.position.set(side, 5.5, 1.25);
    cart.add(lamp);
  }
  // Biscuit the pony, harnessed ahead of the cart (+z is forward).
  const pony = new THREE.Group();
  const coat = material(0xb07a4a, { flatShading: true });
  const bodyP = new THREE.Mesh(new THREE.CapsuleGeometry(1.25, 2.6, 5, 10), coat);
  bodyP.rotation.x = Math.PI / 2;
  bodyP.position.y = 3.15;
  bodyP.castShadow = true;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1, 2.2, 9), coat);
  neck.position.set(0, 4.25, 2.35);
  neck.rotation.x = 0.72;
  const headP = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 2.3), coat);
  headP.position.set(0, 5.15, 3.55);
  headP.rotation.x = 0.38;
  headP.castShadow = true;
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.9), material(0xe8c9a8));
  muzzle.position.set(0, 4.72, 4.55);
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.7, 1.5), material(0x4a2f1d, { flatShading: true }));
  mane.position.set(0, 4.85, 2.15);
  mane.rotation.x = 0.66;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 8), material(0x4a2f1d, { flatShading: true }));
  tail.position.set(0, 3.4, -2.55);
  tail.rotation.x = -0.5;
  pony.add(bodyP, neck, headP, muzzle, mane, tail);
  for (const side of [-0.42, 0.42]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.95, 7), coat);
    ear.position.set(side, 6.05, 3.05);
    pony.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), material(0x1c1714));
    eye.position.set(side * 1.45, 5.35, 3.95);
    pony.add(eye);
  }
  const ponyLegs = [];
  for (const [lx, lz] of [[-0.78, 1.55], [0.78, 1.55], [-0.78, -1.55], [0.78, -1.55]]) {
    const leg = limb(0.36, 2.9, 0x9a6a3e);
    leg.position.set(lx, 2.9, lz);
    ponyLegs.push(leg);
    pony.add(leg);
  }
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.35, 2.1), material(0xd94f6a));
  blanket.position.set(0, 4.35, -0.25);
  pony.add(blanket);
  pony.position.set(0, 0, 6.4);
  cart.add(pony);
  for (const side of [-1.7, 1.7]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 6.4, 7), woodDark);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(side, 2.9, 3.4);
    cart.add(shaft);
  }
  const label = makeLabel("BISCUIT · PONY CART", "press E to ride", "#ffd166", 0.5);
  label.position.set(0, 11.8, 1);
  cart.add(label);
  cart.userData = { wheels, pony, ponyLegs, label, parcel };
  return cart;
}

export function buildAnimals() {
  const group = new THREE.Group();
  group.name = "Sheep and deer";
  const animals = [];
  const meadows = [[-62, 128], [-44, 142], [118, 96], [150, 74], [-176, 58], [24, -64]];
  meadows.forEach(([cx, cz], herd) => {
    for (let i = 0; i < 4; i++) {
      const sheep = new THREE.Group();
      const wool = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.35, 1),
        material(herd % 2 ? 0xf2ead8 : 0xe4dcc8, { flatShading: true }),
      );
      wool.position.y = 1.75;
      wool.scale.set(1, 0.85, 1.25);
      wool.castShadow = true;
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 1.05), material(0x4a4038));
      face.position.set(0, 1.95, 1.75);
      sheep.add(wool, face);
      for (const [lx, lz] of [[-0.62, 0.85], [0.62, 0.85], [-0.62, -0.85], [0.62, -0.85]]) {
        const leg = limb(0.2, 1.45, 0x4a4038);
        leg.position.set(lx, 1.45, lz);
        sheep.add(leg);
      }
      const x = cx + Math.sin(herd * 7 + i * 2.4) * 13;
      const z = cz + Math.cos(herd * 5 + i * 1.9) * 11;
      sheep.position.set(x, heightAt(x, z), z);
      sheep.rotation.y = herd + i;
      sheep.userData = { home: { x, z }, phase: herd * 2 + i * 1.3 };
      animals.push(sheep);
      group.add(sheep);
    }
  });
  group.userData.animals = animals;
  return group;
}

export function buildSunshards() {
  const group = new THREE.Group();
  group.name = "Sunshards";
  const shards = SHARD_SPOTS.map(([x, z], index) => {
    const shard = new THREE.Group();
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.25),
      material(0xffc857, { emissive: 0xff9f2e, emissiveIntensity: 2.1, flatShading: true }),
    );
    crystal.scale.y = 1.65;
    crystal.castShadow = true;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.14, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.85 }),
    );
    halo.rotation.x = Math.PI / 2.4;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.9, 15, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
    );
    beam.position.y = 7;
    shard.add(crystal, halo, beam);
    shard.position.set(x, heightAt(x, z) + 3.1, z);
    shard.userData = { crystal, halo, baseY: shard.position.y, phase: index * 0.9, taken: false, x, z };
    group.add(shard);
    return shard;
  });
  group.userData.shards = shards;
  return group;
}
