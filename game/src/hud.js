import { LANDMARKS, QUESTS, RIVER, ROADS, WORLD } from "./world-data.js";

// Minimap, atlas and quest panel. The map is drawn from the same data
// that builds the world, so what the atlas promises the valley keeps.

export function worldToMap(x, z, width, height) {
  return [
    ((x - WORLD.minX) / (WORLD.maxX - WORLD.minX)) * width,
    ((z - WORLD.minZ) / (WORLD.maxZ - WORLD.minZ)) * height,
  ];
}

export function mapToWorld(px, py, width, height) {
  return {
    x: WORLD.minX + (px / width) * (WORLD.maxX - WORLD.minX),
    z: WORLD.minZ + (py / height) * (WORLD.maxZ - WORLD.minZ),
  };
}

function paintValley(ctx, width, height, detailed) {
  const sx = width / (WORLD.maxX - WORLD.minX);
  const sy = height / (WORLD.maxZ - WORLD.minZ);
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#5d9e63");
  gradient.addColorStop(0.55, "#79b364");
  gradient.addColorStop(1, "#a9bd67");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  const blob = (x, z, radius, color) => {
    const [px, py] = worldToMap(x, z, width, height);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(px, py, radius * sx, radius * sy, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  blob(42, -150, 92, "rgba(217,119,66,0.55)");      // autumn grove
  blob(8, -118, 58, "rgba(227,154,59,0.5)");
  blob(84, -178, 62, "rgba(184,84,47,0.45)");
  blob(66, 152, 74, "rgba(150,105,205,0.62)");       // lavender
  blob(28, 128, 48, "rgba(170,130,220,0.5)");
  blob(108, 172, 52, "rgba(130,90,190,0.45)");
  blob(-238, -188, 54, "#54c8e8");                    // mirror lake
  blob(-122, 92, 56, "rgba(201,168,106,0.8)");       // town earth
  // Sea in the east with a sandy shore.
  const [shoreX] = worldToMap(252, 0, width, height);
  ctx.fillStyle = "#e4cf9a";
  ctx.fillRect(shoreX, 0, width - shoreX, height);
  const [seaX] = worldToMap(278, 0, width, height);
  const sea = ctx.createLinearGradient(seaX, 0, width, 0);
  sea.addColorStop(0, "#54b8d8");
  sea.addColorStop(1, "#1f6f9e");
  ctx.fillStyle = sea;
  ctx.fillRect(seaX, 0, width - seaX, height);
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = detailed ? 3 : 1.6;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    const y = (height / 7) * i + 12;
    ctx.moveTo(seaX + 14 + (i % 3) * 18, y);
    ctx.quadraticCurveTo(seaX + 52, y - 7, seaX + 92, y);
    ctx.stroke();
  }
  // Northern peaks.
  ctx.fillStyle = "rgba(105,120,150,0.62)";
  for (const [x, z, r] of [[-285, -245, 72], [-120, -268, 62], [60, -272, 60], [230, -250, 64], [176, -196, 38]]) {
    const [px, py] = worldToMap(x, z, width, height);
    ctx.beginPath();
    ctx.moveTo(px - r * sx, py + r * sy * 0.55);
    ctx.lineTo(px, py - r * sy * 0.8);
    ctx.lineTo(px + r * sx, py + r * sy * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f4f8ff";
    ctx.beginPath();
    ctx.moveTo(px - r * sx * 0.3, py - r * sy * 0.38);
    ctx.lineTo(px, py - r * sy * 0.8);
    ctx.lineTo(px + r * sx * 0.3, py - r * sy * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(125,135,155,0.9)";
  }
  // River.
  ctx.strokeStyle = "#3fa9cf";
  ctx.lineWidth = detailed ? 13 : 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  RIVER.forEach(([x, z], i) => {
    const [px, py] = worldToMap(x, z, width, height);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  // Roads.
  for (const road of ROADS) {
    ctx.strokeStyle = "#e8d3a0";
    ctx.lineWidth = detailed ? 7 : 4;
    ctx.beginPath();
    road.forEach(([x, z], i) => {
      const [px, py] = worldToMap(x, z, width, height);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.strokeStyle = "rgba(138,111,69,0.75)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function paintRoute(ctx, route, width, height, pulse) {
  if (!route || route.length < 2) return;
  ctx.strokeStyle = "#ffc857";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.setLineDash([13, 10]);
  ctx.lineDashOffset = -pulse * 26;
  ctx.shadowColor = "#ff9f2e";
  ctx.shadowBlur = 7;
  ctx.beginPath();
  route.forEach(([x, z], i) => {
    const [px, py] = worldToMap(x, z, width, height);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;
}

function paintPlaces(ctx, width, height, detailed, discovered) {
  ctx.textAlign = "center";
  for (const place of LANDMARKS) {
    const [px, py] = worldToMap(place.x, place.z, width, height);
    const known = discovered.has(place.id);
    ctx.fillStyle = known ? place.color : "rgba(255,255,255,0.55)";
    ctx.strokeStyle = "#173d42";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(px, py, detailed ? 15 : 10, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#173d42";
    ctx.font = `800 ${detailed ? 17 : 12}px Arial, sans-serif`;
    ctx.fillText(place.icon, px, py + (detailed ? 6 : 4));
    if (detailed) {
      ctx.font = "800 19px Arial, sans-serif";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(10,34,40,0.82)";
      const label = known ? place.name : "UNDISCOVERED";
      ctx.strokeText(label, px, py - 24);
      ctx.fillStyle = "#fff7e6";
      ctx.fillText(label, px, py - 24);
    }
  }
}

function paintPlayer(ctx, state, width, height, detailed) {
  const [px, py] = worldToMap(state.player.x, state.player.z, width, height);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(state.player.heading);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#173d42";
  ctx.lineWidth = 2.6;
  const s = detailed ? 15 : 11;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.72, s * 0.85);
  ctx.lineTo(0, s * 0.42);
  ctx.lineTo(-s * 0.72, s * 0.85);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  if (state.waypoint) {
    const [wx, wy] = worldToMap(state.waypoint.x, state.waypoint.z, width, height);
    ctx.fillStyle = "#ff6b81";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(wx, wy, detailed ? 10 : 7, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  const quest = QUESTS[state.questIndex];
  if (quest) {
    const [tx, ty] = worldToMap(quest.target.x, quest.target.z, width, height);
    const pulse = 1 + Math.sin(state.time * 4) * 0.22;
    ctx.fillStyle = "#ffc857";
    ctx.strokeStyle = "#7a4a00";
    ctx.lineWidth = 2.4;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(pulse, pulse);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const radius = i % 2 ? (detailed ? 7 : 5) : (detailed ? 16 : 11);
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

export class Hud {
  constructor() {
    this.minimap = document.getElementById("minimap");
    this.atlas = document.getElementById("atlas");
    this.questTitle = document.getElementById("quest-title");
    this.questText = document.getElementById("quest-text");
    this.questDistance = document.getElementById("quest-distance");
    this.questProgress = document.getElementById("quest-progress");
    this.questFill = document.getElementById("quest-fill");
    this.shards = document.getElementById("shards");
    this.discovered = document.getElementById("discovered");
    this.staminaFill = document.getElementById("stamina-fill");
    this.prompt = document.getElementById("context-prompt");
    this.clock = document.getElementById("clock");
    this.compassDir = document.getElementById("compass-dir");
    this.speedometer = document.getElementById("speedometer");
    this.speed = document.getElementById("speed");
    this.toast = document.getElementById("toast");
    this.toastUntil = 0;
  }

  showToast(text, seconds = 3.2) {
    this.toast.textContent = text;
    this.toast.classList.remove("hidden");
    this.toastUntil = performance.now() / 1000 + seconds;
  }

  update(state) {
    const quest = QUESTS[state.questIndex];
    this.questTitle.textContent = quest.title;
    this.questText.textContent = quest.text;
    const distance = Math.round(Math.hypot(state.player.x - quest.target.x, state.player.z - quest.target.z));
    this.questDistance.textContent = `★ ${quest.target.label} · ${distance} m`;
    this.questProgress.textContent = `Beacons ${state.beaconsLit}/3 · ◆ ${state.shards}/5`;
    const progress = [0.08, 0.16 + state.shards * 0.055, 0.45 + state.beaconsLit * 0.11, 0.8, 0.92, 1][state.questIndex];
    this.questFill.style.width = `${Math.round(progress * 100)}%`;
    this.shards.textContent = String(state.shards);
    this.discovered.textContent = String(state.discovered.size);
    this.staminaFill.style.width = `${Math.round(state.stamina * 100)}%`;
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    const heading = ((state.cameraYaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    this.compassDir.textContent = dirs[Math.round(heading / (Math.PI / 4)) % 8];
    const phase = state.dayPhase;
    const label = phase < 0.22 ? "Morning" : phase < 0.48 ? "Afternoon" : phase < 0.66 ? "Golden hour" : phase < 0.82 ? "Dusk" : "Night";
    this.clock.textContent = `${label} · Day ${state.day}`;
    this.speedometer.classList.toggle("hidden", !state.driving);
    if (state.driving) this.speed.textContent = String(Math.round(Math.abs(state.cartSpeed) * 3.2));
    if (performance.now() / 1000 > this.toastUntil) this.toast.classList.add("hidden");
    this.drawMap(this.minimap, state, false);
  }

  drawMap(canvas, state, detailed) {
    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    paintValley(ctx, width, height, detailed);
    paintRoute(ctx, QUESTS[state.questIndex].route, width, height, state.time);
    paintPlaces(ctx, width, height, detailed, state.discovered);
    paintPlayer(ctx, state, width, height, detailed);
    // North arrow and frame.
    ctx.fillStyle = "rgba(10,34,40,0.85)";
    ctx.beginPath(); ctx.arc(width - 30, 30, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffc857";
    ctx.font = "800 19px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("N", width - 30, 37);
    if (detailed) {
      ctx.fillStyle = "rgba(10,34,40,0.88)";
      ctx.fillRect(18, 16, 452, 52);
      ctx.strokeStyle = "#ffc857"; ctx.strokeRect(18, 16, 452, 52);
      ctx.fillStyle = "#fff7e6";
      ctx.font = "800 25px Georgia, serif";
      ctx.textAlign = "left";
      ctx.fillText("EMBERVALE · THE LANTERN ROAD", 34, 50);
    }
  }

  refreshAtlasList(state) {
    const list = document.getElementById("atlas-quests");
    list.innerHTML = "";
    QUESTS.slice(0, 5).forEach((quest, index) => {
      const item = document.createElement("li");
      item.textContent = `${index < state.questIndex ? "✓" : index === state.questIndex ? "★" : "○"} ${quest.title}`;
      item.className = index < state.questIndex ? "done" : index === state.questIndex ? "active" : "";
      list.appendChild(item);
    });
    const places = document.createElement("li");
    places.textContent = `Places discovered: ${state.discovered.size} / ${LANDMARKS.length}`;
    list.appendChild(places);
  }
}
