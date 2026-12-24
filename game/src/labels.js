import * as THREE from "../vendor/three.module.min.js";

// Floating name plates. Landmarks must read at a glance, even shrunk
// into a contact sheet, so the type is large and the plate is dark.

export function makeLabel(text, sub = "", accent = "#ffc857", scale = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = 640; canvas.height = sub ? 150 : 104;
  const ctx = canvas.getContext("2d");
  const radius = 34;
  ctx.fillStyle = "rgba(8,32,38,0.82)";
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, radius);
  ctx.fill(); ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff7e6";
  ctx.font = "800 54px Arial, sans-serif";
  ctx.fillText(text, canvas.width / 2, sub ? 68 : 70);
  if (sub) {
    ctx.fillStyle = accent;
    ctx.font = "700 34px Arial, sans-serif";
    ctx.fillText(sub, canvas.width / 2, 118);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, toneMapped: false }));
  sprite.scale.set(30 * scale, (canvas.height / canvas.width) * 30 * scale, 1);
  sprite.userData.baseScale = sprite.scale.clone();
  sprite.renderOrder = 20;
  return sprite;
}

export function makeSignBoard(lines, accent = "#ffc857") {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 300;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#6d4a2a";
  ctx.fillRect(0, 0, 512, 300);
  ctx.strokeStyle = "#3f2a16"; ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 494, 282);
  ctx.fillStyle = "#fff3d6";
  ctx.textAlign = "center";
  lines.forEach((line, index) => {
    ctx.font = index === 0 ? "800 58px Georgia, serif" : "700 38px Arial, sans-serif";
    ctx.fillStyle = index === 0 ? accent : "#fff3d6";
    ctx.fillText(line, 256, 92 + index * 66);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.BoxGeometry(7.5, 4.4, 0.35),
    [null, null, null, null, new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 }), null]
      .map((m) => m || new THREE.MeshStandardMaterial({ color: 0x6d4a2a, roughness: 0.95 })),
  );
}
