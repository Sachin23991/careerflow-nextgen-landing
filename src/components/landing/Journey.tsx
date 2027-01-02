import { useEffect, useRef, useState, type ReactNode } from "react";
const stops = [
  ["features", "Sancara", "I"],
  ["how-it-works", "Resume", "II"],
  ["explore", "Opportunities", "III"],
];

export function Journey({ paused, children }: { paused: boolean; children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const refresh = useRef<() => void>();
  const [current, setCurrent] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = host.current!;
    const surface = canvas.current!;
    const stills = element.querySelectorAll<HTMLImageElement>(".journey-stills img");
    const chapters = Array.from(element.querySelectorAll<HTMLElement>(".landing-chapter"));
    let centers: number[] = [];
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const lowData = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData;
    let worker: Worker | undefined;
    let busy = false, painted = false, currentStop = 0;
    let width = 0, height = 0;
    let idle = 0;
    let startTimer = 0;
    let lastScrollFrame = 0, slowFrames = 0;
    let active = false, disposed = false, failed = false;
    let frame = 0, last = 0, time = 0, progress = 0, pointerX = 0, pointerY = 0;
    let sizeChanged = true, scrollChanged = true;
    const staticView = () => reduced?.matches || element.hasAttribute("data-still");

    function measure() {
      // Measure real chapter centers so text zoom, wrapping and small screens
      // change the travel distances without altering normal scrolling.
      centers = chapters.map((chapter) => {
        const rect = chapter.getBoundingClientRect();
        const offset = parseFloat(getComputedStyle(chapter).scrollMarginTop) || 0;
        return scrollY + rect.top + rect.height / 2 - (innerHeight + offset) / 2;
      });
      width = surface.clientWidth;
      height = surface.clientHeight;
      sizeChanged = false;
    }
    function updatePosition() {
      if (sizeChanged) measure();
      const from = centers[1] <= scrollY ? 1 : 0;
      const t = Math.min(1, Math.max(0, (scrollY - centers[from]) / Math.max(1, centers[from + 1] - centers[from])));
      const next = from + Math.round(t);
      if (next !== currentStop) {
        currentStop = next;
        setCurrent(next);
      }
      const fraction = Math.min(1, Math.max(0, (t - .16) / .68));
      progress = centers[0] > scrollY ? -Math.min(1, (centers[0] - scrollY) / innerHeight) :
        from + fraction * fraction * (3 - 2 * fraction);
      if (!painted || staticView()) {
        // Keep the camera path visible while the renderer starts or on a slow device.
        const still = staticView();
        stills.forEach((image, i) => {
          const delta = Math.min(1, Math.max(-1, i - Math.max(0, progress)));
          const scale = 1 - .42 * Math.sin(Math.PI * Math.max(0, progress)) ** 2;
          image.style.transform = still ? "" : `translate3d(${delta * 68}%,0,0) scale(${scale})`;
          image.style.opacity = still ? "" : String(Math.min(1, (1 - Math.abs(delta)) * 3));
        });
      }
      scrollChanged = false;
    }
    function render(now: number) {
      frame = 0;
      if (!active || document.hidden || disposed) return;
      if (scrollChanged && !worker && !failed) {
        // When compositing the illustrated trail already strains the device,
        // keep that camera path instead of adding a WebGL workload.
        const gap = now - lastScrollFrame;
        lastScrollFrame = now;
        if (gap > 45 && gap < 250) slowFrames++;
        else if (gap < 26) slowFrames = Math.max(0, slowFrames - 1);
        if (slowFrames >= 4) {
          failed = true;
          clearTimeout(startTimer);
        }
      }
      if (scrollChanged || sizeChanged) updatePosition();
      if (!worker || busy || staticView() || !width || !height) return;
      // Send only the latest camera pose. Never queue stale frames behind the GPU.
      if (now > idle && now - last < 30) { queue(); return; }
      busy = true;
      time += Math.min(70, now - last) / 1000;
      last = now;
      worker.postMessage({ width, height, ratio: devicePixelRatio, progress, time, pointerX, pointerY });
    }
    function queue() {
      if (!frame && active && !document.hidden) frame = requestAnimationFrame(render);
    }
    function scroll() {
      if (!active || document.hidden) return;
      scrollChanged = true;
      idle = performance.now() + 180;
      if (!worker && !failed && !lowData && !staticView()) {
        clearTimeout(startTimer);
        // Avoid competing with the first scroll for GPU time and shader compilation.
        startTimer = window.setTimeout(load, 320);
      }
      queue();
    }
    function resize() { sizeChanged = true; queue(); }
    function aim(event: PointerEvent) {
      if (!active || event.pointerType === "touch" || staticView()) return;
      idle = performance.now() + 180;
      pointerX = event.clientX / innerWidth - .5;
      pointerY = event.clientY / innerHeight - .5;
    }
    function fallback() {
      failed = true;
      worker?.terminate();
      worker = undefined;
      painted = false;
      scrollChanged = true;
      queue();
      if (!disposed) setReady(false);
    }
    function load() {
      if (!active || document.hidden || failed || worker || lowData || staticView() || disposed || !window.Worker ||
        !surface.transferControlToOffscreen || !window.WebGL2RenderingContext) return;
      try {
        worker = new Worker(new URL("./journey.worker.ts", import.meta.url), { type: "module" });
        worker.onerror = fallback;
        worker.onmessage = ({ data }) => {
          if (disposed || failed) return;
          if (data === "failed") return fallback();
          busy = false;
          if (!painted && data === "painted") {
            painted = true;
            setReady(!staticView());
          }
          if (!staticView()) queue();
        };
        const offscreen = surface.transferControlToOffscreen();
        busy = true;
        worker.postMessage({ canvas: offscreen }, [offscreen]);
      } catch { fallback(); }
    }
    function sync() {
      setReady(painted && !staticView());
      if (active && !document.hidden) {
        sizeChanged = true;
        scroll();
      } else {
        clearTimeout(startTimer);
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }
    refresh.current = sync;
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting && entry.intersectionRatio >= .001;
      sync();
    }, { threshold: .001 });
    if (observer) observer.observe(element);
    else { active = true; sync(); }
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    resizeObserver?.observe(surface);
    if (element.previousElementSibling) resizeObserver?.observe(element.previousElementSibling);
    chapters.forEach((chapter) => resizeObserver?.observe(chapter));
    surface.addEventListener("webglcontextlost", fallback);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", aim, { passive: true });
    document.addEventListener("visibilitychange", sync);
    reduced?.addEventListener("change", sync);
    return () => {
      disposed = true;
      clearTimeout(startTimer);
      refresh.current = undefined;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      resizeObserver?.disconnect();
      surface.removeEventListener("webglcontextlost", fallback);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", aim);
      document.removeEventListener("visibilitychange", sync);
      reduced?.removeEventListener("change", sync);
      worker?.terminate();
    };
  }, []);
  useEffect(() => { refresh.current?.(); }, [paused]);

  return (
    <div ref={host} className="journey" data-ready={ready || undefined} data-still={paused || undefined} data-stop={current}>
      <div className="journey-stage">
        <div className="journey-sky" aria-hidden="true" />
        <div className="journey-stills" aria-hidden="true">
          {stops.map(([id], i) => (
            <img key={id} src={"/journey-" + ["sancara", "resume", "balloon"][i] + ".webp"}
              alt="" decoding="async" loading="lazy" data-active={current === i || undefined} />
          ))}
        </div>
        <canvas ref={canvas} aria-hidden="true" />
        <nav aria-label="Journey chapters" className="journey-route">
          {stops.map(([id, title, number], i) => (
            <a key={id} href={"#" + id} aria-label={title} aria-current={i === current ? "step" : undefined}>
              <span>{number}</span><small>{title}</small>
            </a>
          ))}
        </nav>
      </div>
      <div className="journey-content">{children}</div>
    </div>
  );
}
