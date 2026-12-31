import { useEffect, useRef } from "react";

// Each contour follows one turn of a twisted ribbon. Draw once at high resolution.
export function SancaraMark() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (typeof CanvasRenderingContext2D === "undefined") return;
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 680, 480);
    const ink = ctx.createLinearGradient(140, 60, 560, 420);
    ink.addColorStop(0, "#077c69");
    ink.addColorStop(.36, "#40b494");
    ink.addColorStop(.62, "#006554");
    ink.addColorStop(1, "#8fbc67");
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.75;
    for (let line = 0; line < 110; line++) {
      const offset = line / 109 - .5;
      ctx.beginPath();
      for (let step = 0; step <= 360; step++) {
        const angle = step * Math.PI / 180;
        const twist = 2 * angle + 1.45 * offset;
        const radius = 169 + 78 * offset + 39 * Math.sin(3 * angle + 3.5 * offset);
        const x = radius * Math.cos(angle);
        const y = .66 * radius * Math.sin(angle) + 66 * Math.sin(twist);
        ctx.lineTo(305 + x + .27 * y, 240 + y - .22 * x);
      }
      ctx.globalAlpha = .28 + .45 * Math.cos(offset * Math.PI);
      ctx.stroke();
    }
  }, []);
  return <canvas ref={canvas} className="sancara-mark" width="680" height="480" aria-hidden="true" />;
}
