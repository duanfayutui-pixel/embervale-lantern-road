// Embervale's geography and story beats. Coordinates are metres in a
// 760 x 560 valley: +x is east toward the sea, -z is north toward the peaks.

export const WORLD = { minX: -340, maxX: 380, minZ: -280, maxZ: 280, seaLevel: 0.25 };

export const LANDMARKS = [
  { id: "emberwick", name: "EMBERWICK", sub: "lantern town", x: -122, z: 92, icon: "⌂", color: "#ffb35c", radius: 58 },
  { id: "lantern-hill", name: "LANTERN HILL", sub: "west beacon", x: -196, z: -42, icon: "✦", color: "#ffd166", radius: 42 },
  { id: "muse-tree", name: "MUSE TREE", sub: "the whispering oak", x: -22, z: -24, icon: "♣", color: "#9be7ae", radius: 40 },
  { id: "windmill", name: "GOLDWIND MILL", sub: "autumn beacon", x: 42, z: -150, icon: "✿", color: "#ff9f68", radius: 46 },
  { id: "stonewatch", name: "STONEWATCH", sub: "castle of the pass", x: 176, z: -196, icon: "♜", color: "#cfd8ff", radius: 52 },
  { id: "lighthouse", name: "SEAGLASS LIGHT", sub: "coast beacon", x: 282, z: 42, icon: "☀", color: "#8be9ff", radius: 48 },
  { id: "lavender", name: "LAVENDER STEPS", sub: "perfume fields", x: 66, z: 152, icon: "❀", color: "#d7a6ff", radius: 54 },
  { id: "falls", name: "MIRROR FALLS", sub: "lake of echoes", x: -238, z: -188, icon: "≈", color: "#7fe7dc", radius: 50 },
];

export const ROADS = [
  // The Lantern Road itself, west gate to the lighthouse.
  [[-218, 178], [-176, 132], [-142, 104], [-122, 92], [-82, 58], [-38, 24], [8, 10], [52, 12], [84, 18], [132, 26], [188, 34], [238, 40], [276, 44]],
  // North road to the mill and castle.
  [[-38, 24], [-28, -18], [-8, -78], [24, -126], [42, -150], [92, -168], [138, -182], [172, -192]],
  // West road to the hill beacon and falls.
  [[-122, 92], [-152, 42], [-178, -8], [-196, -42], [-214, -104], [-232, -156], [-238, -184]],
  // South loop through the lavender.
  [[-82, 58], [-36, 104], [18, 136], [66, 152], [126, 154], [188, 122], [238, 78], [276, 44]],
];

export const RIVER = [[64, -280], [76, -205], [92, -132], [84, -58], [82, 18], [96, 92], [122, 168], [168, 228], [226, 272]];

export const QUESTS = [
  {
    id: "meet-mira", title: "The Lantern Road",
    text: "Follow the gold route into Emberwick and speak with Mira by the fountain.",
    target: { x: -116, z: 84, label: "Mira" },
    route: [[-196, 158], [-164, 120], [-138, 100], [-116, 84]],
  },
  {
    id: "sunshards", title: "Five Sunshards",
    text: "Gather 5 glowing sunshards scattered along the roads and fields.",
    target: { x: -22, z: -24, label: "Muse Tree" },
    route: [[-116, 84], [-82, 58], [-38, 24], [-24, -8], [-22, -24]],
  },
  {
    id: "beacons", title: "Relight the Beacons",
    text: "Carry the sunshards to Lantern Hill, Goldwind Mill and Seaglass Light. Press E at each beacon.",
    target: { x: -196, z: -42, label: "Lantern Hill" },
    route: [[-22, -24], [-82, 30], [-140, 70], [-178, -8], [-196, -42]],
  },
  {
    id: "parcel", title: "The Festival Parcel",
    text: "Take the pony cart from Emberwick and deliver Mira's parcel to Seaglass Light before dusk.",
    target: { x: 282, z: 42, label: "Seaglass Light" },
    route: [[-122, 92], [-82, 58], [-38, 24], [8, 10], [84, 18], [160, 30], [238, 40], [282, 42]],
  },
  {
    id: "festival", title: "Festival of Lights",
    text: "Return to Emberwick square and ring the festival bell.",
    target: { x: -122, z: 92, label: "Emberwick" },
    route: [[282, 42], [188, 34], [84, 18], [8, 10], [-82, 58], [-122, 92]],
  },
  {
    id: "free", title: "Keeper of Embervale",
    text: "The valley is yours. Find every landmark, chase the sunset, or take the pony for a run.",
    target: { x: -22, z: -24, label: "Muse Tree" },
    route: [[-122, 92], [-82, 58], [-38, 24], [-22, -24]],
  },
];

export const SHARD_SPOTS = [
  [-88, 66], [-30, 2], [-16, -38], [34, -104], [70, 138],
  [112, 34], [196, 48], [-168, 8], [58, 164], [244, 62],
];

export const NPCS = [
  { name: "Mira", role: "lantern keeper", x: -116, z: 84, color: 0xd94f6a, wander: 5, line: "You came! The beacons have been dark for a week, and the festival is tonight." },
  { name: "Old Bram", role: "bridge warden", x: 76, z: 4, color: 0x4f7dd9, wander: 9, line: "Mind the planks, keeper. The river sings louder when a storm is thinking." },
  { name: "Pell", role: "mill hand", x: 54, z: -138, color: 0xe08a2e, wander: 12, line: "Goldwind turns for anyone who brings it a kind word and a full sack." },
  { name: "Sanna", role: "lavender grower", x: 58, z: 142, color: 0x8a5fd6, wander: 11, line: "Walk the purple rows at dusk. That is when Embervale smells like a promise." },
  { name: "Captain Rue", role: "lighthouse keeper", x: 270, z: 58, color: 0x2e9e8f, wander: 8, line: "A lit coast is a kind coast. Bring me light and I will bring you home." },
  { name: "Tomas", role: "cartwright", x: -136, z: 104, color: 0x7a9e43, wander: 7, line: "Biscuit the pony knows every road. Press E beside the cart and hold on." },
];

export const BEACONS = [
  { id: "hill", name: "Lantern Hill beacon", x: -196, z: -42, color: 0xffc857 },
  { id: "mill", name: "Goldwind beacon", x: 42, z: -150, color: 0xff9f68 },
  { id: "coast", name: "Seaglass beacon", x: 282, z: 42, color: 0x8be9ff },
];

export function landmarkById(id) {
  return LANDMARKS.find((place) => place.id === id);
}

// Small deterministic random source so the valley is the same every visit.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function distance2d(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}
