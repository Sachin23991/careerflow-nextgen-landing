import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight,
  FogExp2, HemisphereLight, InstancedMesh, Material, Mesh, PerspectiveCamera,
  PointLight, Points, PointsMaterial, Scene, Sprite, WebGLRenderer,
} from "three";
import { glowTexture, island, spacing } from "./island";

export function createJourney(canvas: OffscreenCanvas) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, failIfMajorPerformanceCaveat: true, powerPreference: "low-power" });
  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 1, .1, 85);
  const fog = new FogExp2(0x0a2938, .015);
  scene.fog = fog;
  const glow = glowTexture();
  const places = [0, 1, 2].map((index) => island(index, glow));
  for (const place of places) scene.add(place.group);

  // A trail of gold arcs between the islands. Its shape is easiest to see
  // halfway through a move, when the camera pulls back from the landmarks.
  const trail: number[] = [];
  for (let bridge = 0; bridge < 2; bridge++) {
    for (let i = 0; i < 47; i++) {
      const t = i / 46;
      trail.push(bridge * spacing + 3.45 + (spacing - 6.9) * t,
        .5 + 1.15 * Math.sin(Math.PI * t), 1.1 + Math.sin(Math.PI * t) * 1.5);
    }
  }
  function sparks(positions: number[], size: number, color: number) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
    const points = new Points(geometry, new PointsMaterial({
      color, size, map: glow, transparent: true, blending: AdditiveBlending, depthWrite: false,
    }));
    scene.add(points);
    return points;
  }
  sparks(trail, .32, 0xffb935);
  const dust = sparks(Array.from({ length: 1080 }, (_, i) =>
    Math.sin(i * 351.7) * (i % 3 === 0 ? 23 : 5) + (i % 3 === 0 ? 14 : 0)), .135, 0xffdc8f);
  const sun = new DirectionalLight(0xffd9a2, 1.88);
  sun.position.set(-6, 10, 4);
  const rim = new DirectionalLight(0x82e9ff, 2.15);
  rim.position.set(4, 3, -5);
  const lamp = new PointLight(0x65ffcf, 8, 6, 1.5);
  scene.add(new HemisphereLight(0xb7d4ed, 0x21283b, .87), sun, rim, lamp);

  let distance = 18;
  let x = 0;
  let y = 0;
  let pixelLimit = 1024;
  let slowFrames = 0;
  let lastDraw = 0;
  let width = 0, height = 0, densityLimit = 1;
  function resize(w = width, h = height, ratio = densityLimit) {
    width = w;
    height = h;
    densityLimit = ratio;
    if (!width || !height) return;
    const density = Math.min(densityLimit, 1.5, pixelLimit / Math.max(width, height));
    const wPixels = Math.round(width * density), hPixels = Math.round(height * density);
    if (canvas.width !== wPixels || canvas.height !== hPixels) renderer.setSize(wPixels, hPixels, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    distance = Math.max(18.8, 19.1 / camera.aspect);
  }
  const mint = new Color("#43ffe0"), amber = new Color("#ffbe62");
  function draw(progress: number, time: number, pointerX: number, pointerY: number) {
    // Back off on slower GPUs, ignoring isolated pauses such as tab switches.
    const now = performance.now();
    const elapsed = now - lastDraw;
    lastDraw = now;
    slowFrames = elapsed > 64 && elapsed < 1000 ? slowFrames + 1 : 0;
    if (slowFrames >= 5 && pixelLimit > 540) {
      slowFrames = 0;
      pixelLimit = Math.max(540, Math.round(pixelLimit * .75));
      resize();
    }
    const p = Math.min(2, Math.max(0, progress));
    const between = Math.sin(Math.PI * p) ** 2;
    const arrival = Math.max(0, -progress);
    const target = spacing * p;
    x += (pointerX - x) * .065;
    y += (pointerY - y) * .065;
    const yaw = -.32 * Math.cos(p * Math.PI) + x * .28 + .055 * Math.sin(time * .23) - arrival * .7;
    const pitch = .33 + y * .13 + between * .22 + arrival * .27;
    const d = distance * (1 + .62 * between + .72 * arrival);
    const focus = -.47 + .52 * Math.min(p, 1);
    camera.position.set(target + d * Math.sin(yaw) * Math.cos(pitch), focus + d * Math.sin(pitch),
      d * Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(target, focus, 0);
    fog.density = .43 / d;
    lamp.position.set(target, 2.08, .76 + 1.3 * Math.sin(p * Math.PI / 2) ** 2);
    lamp.color.copy(mint).lerp(amber, Math.min(p, 1));
    dust.position.y = Math.sin(time * .36) * .24;
    dust.rotation.z = .038 * Math.sin(time * .17);
    places.forEach(({ group }, i) => {
      group.visible = Math.abs(i - p) < 1.24;
      group.position.y = .064 * Math.sin(i * 2 + time * .62);
    });
    places[0].moving.rotation.set(time * .19, time * .38 + p * 2, .2);
    places[1].moving.rotation.y = time * .36 + p;
    places[2].moving.position.y = 1.94 + .22 * Math.sin(time * .87);
    places[2].moving.rotation.set(.04 * Math.sin(time), time * .12, .09 * Math.sin(time * .65));
    renderer.render(scene, camera);
  }
  return {
    draw, resize,
    dispose() {
      const materials = new Set<Material>(), geometries = new Set<BufferGeometry>();
      scene.traverse((object) => {
        if (object instanceof InstancedMesh) object.dispose();
        if (object instanceof Mesh || object instanceof Points || object instanceof Sprite) {
          geometries.add(object.geometry);
          const list = Array.isArray(object.material) ? object.material : [object.material];
          list.forEach((material) => materials.add(material));
        }
      });
      materials.forEach((item) => item.dispose());
      geometries.forEach((item) => item.dispose());
      glow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
