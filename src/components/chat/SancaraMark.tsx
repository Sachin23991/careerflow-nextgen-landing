import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

// Each contour follows one turn of a twisted ribbon. Draw once at high resolution.
export function SancaraMark() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const container = host.current;
    if (!container || !window.matchMedia || !window.WebGLRenderingContext ||
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = typeof IntersectionObserver === "undefined";
    let active = false;
    let failed = false;
    let dispose: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let surface: HTMLCanvasElement | undefined;

    function stop() {
      clearTimeout(timer);
      active = false;
      surface?.removeEventListener("webglcontextlost", unavailable);
      surface?.remove();
      surface = undefined;
      dispose?.();
      dispose = undefined;
    }
    function unavailable() {
      failed = true;
      stop();
      setAvailable(false);
    }
    function update() {
      if (!visible || document.hidden || reduced.matches || paused || failed) {
        if (reduced.matches) setAvailable(false);
        stop();
        return;
      }
      if (active) return;
      active = true;
      timer = setTimeout(async () => {
        try {
          const { mountKnot } = await import("./knotScene");
          if (!active || !container || surface) return;
          surface = document.createElement("canvas");
          surface.addEventListener("webglcontextlost", unavailable);
          dispose = mountKnot(surface);
          container.appendChild(surface);
          setAvailable(true);
        } catch {
          unavailable();
        }
      }, 220);
    }
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }) : null;
    observer?.observe(container);
    reduced.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
      stop();
    };
  }, [paused]);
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
  return (
    <div className="sancara-mark">
      <canvas ref={canvas} width="680" height="480" aria-hidden="true" />
      <div className="sancara-knot" ref={host} aria-hidden="true" />
      {available && (
        <button type="button" aria-label={paused ? "Play 3D animation" : "Pause 3D animation"} onClick={() => setPaused(!paused)}>
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
      )}
    </div>
  );
}
