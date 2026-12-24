// Deterministic scenes for the entry screenshots. Each one is the real
// game, posed: ?shot=cover, ?shot=map, ?shot=drive, ?shot=festival.

export const SHOT_PRESETS = {
  cover: {
    questIndex: 0, shards: 1, beaconsLit: [], dayPhase: 0.14,
    player: { x: -206, z: 174 }, cart: { x: -186, z: 170, heading: 1.3 },
    cameraYaw: 2.42, cameraPitch: 0.24, cameraDistance: 38,
    discovered: ["emberwick", "lantern-hill", "muse-tree"],
    prompt: "WASD walk · E ride Biscuit · follow the gold route to Mira",
  },
  map: {
    questIndex: 2, shards: 5, beaconsLit: ["hill"], dayPhase: 0.34,
    player: { x: -122, z: 92 }, cart: { x: -108, z: 104, heading: 1.2 },
    cameraYaw: 2.6, cameraPitch: 0.4, cameraDistance: 42,
    discovered: ["emberwick", "lantern-hill", "muse-tree", "windmill", "stonewatch", "lighthouse", "lavender", "falls"],
    mapOpen: true,
    prompt: "M close atlas · click the map to set a waypoint",
  },
  drive: {
    questIndex: 3, shards: 5, beaconsLit: ["hill", "mill", "coast"], dayPhase: 0.6,
    player: { x: 132, z: 27 }, cart: { x: 132, z: 27, heading: 1.02 },
    cameraYaw: 2.05, cameraPitch: 0.18, cameraDistance: 42,
    discovered: ["emberwick", "lantern-hill", "muse-tree", "windmill", "lavender", "lighthouse"],
    driving: true, cartSpeed: 8.2,
    prompt: "W/S drive · A/D steer · deliver Mira's parcel to Seaglass Light",
    toast: "Golden hour — the coast beacon is in sight",
  },
  festival: {
    questIndex: 5, shards: 5, beaconsLit: ["hill", "mill", "coast"], dayPhase: 0.69,
    player: { x: -124, z: 98 }, cart: { x: -100, z: 118, heading: -1.1 },
    cameraYaw: 1.95, cameraPitch: 0.22, cameraDistance: 62,
    discovered: ["emberwick", "lantern-hill", "muse-tree", "windmill", "stonewatch", "lighthouse", "lavender", "falls"],
    fireworks: true, gatherVillagers: true,
    prompt: "The valley glows again · M atlas · keep exploring",
    toast: "✦ All three beacons lit — Festival of Lights!",
  },
};

export function readShotName(search) {
  const name = new URLSearchParams(search).get("shot");
  return name && SHOT_PRESETS[name] ? name : null;
}
