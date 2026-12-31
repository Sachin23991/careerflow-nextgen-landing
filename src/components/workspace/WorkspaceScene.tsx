import { useEffect, useRef } from "react";
import {
  BufferGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, PerspectiveCamera,
  Points, PointsMaterial, Scene, WebGLRenderer,
} from "three";

function ribbonLines(material: LineBasicMaterial, layer: number) {
  const positions: number[] = [];
  const indices: number[] = [];
  const divisions = 100;
  for (let line = 0; line < 28; line++) {
    const offset = (line / 27 - 0.5);
    const start = positions.length / 3;
    for (let i = 0; i <= divisions; i++) {
      if (i > 0) indices.push(start + i - 1, start + i);
      const t = i / divisions;
      const angle = -2.3 + t * 4.6 + layer * 0.28;
      const radius = 2.17 + 0.42 * Math.sin(t * 4 + layer) + offset * 0.68 + layer * 0.22;
      positions.push(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius * 0.7 + 0.44 * Math.cos(t * 7 + layer + offset * 2),
        Math.sin(t * 6.4 + offset * 3.3) * 0.74 + layer * 0.4,
      );
    }
  }
  // Each ribbon shares a transform and material, so its contours can use one draw call.
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return new LineSegments(geometry, material);
}

export default function WorkspaceScene({ onUnavailable }: { onUnavailable: () => void }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    if (typeof ResizeObserver !== "function") {
      onUnavailable();
      return;
    }
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      onUnavailable();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.4));
    renderer.setClearColor(0x142b22, 0);
    container.appendChild(renderer.domElement);
    const scene = new Scene();
    const camera = new PerspectiveCamera(34, 1, 0.1, 35);
    camera.position.set(0, 0, 10.6);
    const art = new Group();
    const mint = new LineBasicMaterial({ color: 0x9ff2b1, transparent: true, opacity: 0.31, depthWrite: false });
    const blue = new LineBasicMaterial({ color: 0x96d8d6, transparent: true, opacity: 0.22, depthWrite: false });
    const layers = [ribbonLines(mint, 0), ribbonLines(blue, 1), ribbonLines(mint, 2)];
    for (const layer of layers) art.add(layer);
    scene.add(art);
    const points = new BufferGeometry();
    const dots = Array.from({ length: 78 }, (_, index) => {
      const angle = index * 2.39996;
      const radius = Math.sqrt(index / 78) * 4.7;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius, Math.sin(index) * 2 - 1];
    }).flat();
    points.setAttribute("position", new Float32BufferAttribute(dots, 3));
    const pointMaterial = new PointsMaterial({ color: 0xcbfac4, size: 0.026, transparent: true, opacity: 0.65 });
    const particles = new Points(points, pointMaterial);
    scene.add(particles);
    let goalX = 0;
    let goalY = 0;
    const move = (event: PointerEvent) => {
      const bounds = container.getBoundingClientRect();
      goalX = (event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5;
      goalY = (event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5;
    };
    const resetPointer = () => { goalX = goalY = 0; };
    const hero = container.closest<HTMLElement>(".work-hero");
    hero?.addEventListener("pointermove", move);
    hero?.addEventListener("pointerleave", resetPointer);
    const resize = () => {
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      art.position.x = camera.aspect > 1.5 ? 1.25 : 0.42;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    let frame = 0;
    const first = performance.now();
    let last = 0;
    function render(time: number) {
      frame = requestAnimationFrame(render);
      if (time - last < 32) return;
      last = time;
      const seconds = (time - first) / 1000;
      art.rotation.x += (0.22 + Math.sin(seconds * 0.46) * 0.23 + goalY * 0.33 - art.rotation.x) * 0.08;
      art.rotation.y += (-0.36 + Math.cos(seconds * 0.4) * 0.29 + goalX * 0.42 - art.rotation.y) * 0.08;
      art.rotation.z = Math.sin(seconds * 0.28) * 0.14;
      layers[1].rotation.z = Math.sin(seconds * 0.48) * 0.23;
      particles.rotation.z = seconds * 0.045;
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(render);
    const lost = (event: Event) => { event.preventDefault(); onUnavailable(); };
    renderer.domElement.addEventListener("webglcontextlost", lost);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      hero?.removeEventListener("pointermove", move);
      hero?.removeEventListener("pointerleave", resetPointer);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      for (const layer of layers) layer.geometry.dispose();
      points.dispose();
      mint.dispose();
      blue.dispose();
      pointMaterial.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [onUnavailable]);

  return <div ref={host} className="work-motion-scene" />;
}
