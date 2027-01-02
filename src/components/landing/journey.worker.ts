import { createJourney } from "./journeyScene";

interface Pose {
  width: number;
  height: number;
  ratio: number;
  progress: number;
  time: number;
  pointerX: number;
  pointerY: number;
}

let stage: ReturnType<typeof createJourney> | undefined;
let lastSize = "";
let lastFrame = 0;
let slow = 0;

self.onmessage = ({ data }: MessageEvent<{ canvas: OffscreenCanvas } | Pose>) => {
  try {
    if ("canvas" in data) {
      data.canvas.addEventListener("webglcontextlost", () => self.postMessage("failed"));
      stage = createJourney(data.canvas);
      self.postMessage("initialized");
      return;
    }
    if (!stage) return;
    const { width, height, ratio, progress, time, pointerX, pointerY } = data;
    const size = width + "/" + height + "/" + ratio;
    if (size !== lastSize) {
      stage.resize(width, height, ratio);
      lastSize = size;
    }
    const now = performance.now();
    const elapsed = now - lastFrame;
    lastFrame = now;
    slow = elapsed > 105 && elapsed < 1500 ? slow + 1 : 0;
    // Switch to the pre-rendered views if lowering resolution wasn't enough.
    if (slow >= 12) {
      stage.dispose();
      self.postMessage("failed");
      return;
    }
    stage.draw(progress, time, pointerX, pointerY);
    self.postMessage("painted");
  } catch {
    self.postMessage("failed");
  }
};
