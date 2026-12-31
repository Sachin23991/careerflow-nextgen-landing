import { Mesh, PerspectiveCamera, Scene, ShaderMaterial, TorusKnotGeometry, WebGLRenderer } from "three";

export function mountKnot(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setSize(600, 424, false);
  const camera = new PerspectiveCamera(32, 600 / 424, .1, 20);
  camera.position.z = 7.6;
  const scene = new Scene();
  const geometry = new TorusKnotGeometry(1, .32, 224, 40, 2, 3);
  geometry.center();
  // Light the curved surface in view space. Fine bands follow the tube around each crossing.
  const material = new ShaderMaterial({
    vertexShader: `
      varying vec3 surface;
      varying vec3 eye;
      varying vec2 ribbon;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.);
        surface = normalize(normalMatrix * normal);
        eye = -view.xyz;
        ribbon = uv;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec3 surface;
      varying vec3 eye;
      varying vec2 ribbon;
      void main() {
        vec3 n = normalize(surface);
        vec3 v = normalize(eye);
        vec3 light = normalize(vec3(-.55, .85, .56));
        float diffuse = .5 + .5 * dot(n, light);
        float rim = pow(1. - max(0., dot(n,v)), 2.2);
        float glint = pow(max(dot(n, normalize(light + v)), 0.), 26.);
        float thread = .5 + .5 * cos(6.283185 * (ribbon.y * 24. + ribbon.x * 12.));
        vec3 jade = mix(vec3(.025,.16,.155), vec3(.24,.78,.61), diffuse * diffuse);
        vec3 gold = vec3(.95,.84,.56);
        float stripe = smoothstep(.96,1.,cos(6.283185 * (ribbon.y * 2. + ribbon.x)));
        vec3 color = mix(jade, gold * (.48 + .65 * diffuse), .84 * stripe);
        color += vec3(.57,.81,.72) * (rim * .65 + .73 * glint + .052 * thread);
        gl_FragColor = vec4(color, 1.);
      }`,
  });
  const mesh = new Mesh(geometry, material);
  scene.add(mesh);
  let tilt = 0;
  let swivel = 0;
  let frame = 0;
  let last = 0;
  let phase = 0;
  function follow(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const bounds = canvas.getBoundingClientRect();
    swivel = (event.clientX - bounds.left) / bounds.width - .5;
    tilt = (event.clientY - bounds.top) / bounds.height - .5;
  }
  function reset() { swivel = tilt = 0; }
  function render(time: number) {
    frame = requestAnimationFrame(render);
    if (time - last < 40) return;
    phase += Math.min(time - last, 80) / 1000;
    last = time;
    mesh.rotation.x += (.36 + Math.sin(phase * .52) * .32 + tilt - mesh.rotation.x) * .12;
    mesh.rotation.y += (.3 * Math.cos(phase * .6) + swivel - mesh.rotation.y) * .12;
    mesh.rotation.z = phase * .24;
    mesh.position.y = .06 * Math.sin(phase * 1.2);
    renderer.render(scene, camera);
  }
  canvas.addEventListener("pointermove", follow);
  canvas.addEventListener("pointerleave", reset);
  render(performance.now());
  return () => {
    cancelAnimationFrame(frame);
    canvas.removeEventListener("pointermove", follow);
    canvas.removeEventListener("pointerleave", reset);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
