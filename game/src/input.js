// Keyboard and mouse state. main.js asks this module what the player
// wants; it never touches the world itself.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.dragging = false;
    this.lookX = 0;
    this.lookY = 0;
    this.zoomDelta = 0;
    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright", "tab"].includes(key)) event.preventDefault();
      if (!event.repeat) this.pressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.key.toLowerCase()));
    window.addEventListener("blur", () => this.keys.clear());
    canvas.addEventListener("pointerdown", (event) => {
      this.dragging = true;
      this.lastX = event.clientX;
      this.lastY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (!this.dragging) return;
      this.lookX += event.clientX - this.lastX;
      this.lookY += event.clientY - this.lastY;
      this.lastX = event.clientX;
      this.lastY = event.clientY;
    });
    const stop = () => { this.dragging = false; };
    canvas.addEventListener("pointerup", stop);
    canvas.addEventListener("pointercancel", stop);
    canvas.addEventListener("wheel", (event) => {
      event.preventDefault();
      this.zoomDelta += Math.sign(event.deltaY);
    }, { passive: false });
  }

  down(...names) {
    return names.some((name) => this.keys.has(name));
  }

  wasPressed(...names) {
    return names.some((name) => this.pressed.has(name));
  }

  axis() {
    return {
      forward: (this.down("w", "arrowup") ? 1 : 0) - (this.down("s", "arrowdown") ? 1 : 0),
      strafe: (this.down("d", "arrowright") ? 1 : 0) - (this.down("a", "arrowleft") ? 1 : 0),
    };
  }

  endFrame() {
    this.pressed.clear();
    this.lookX = 0;
    this.lookY = 0;
    this.zoomDelta = 0;
  }
}
