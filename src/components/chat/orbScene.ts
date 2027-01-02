import { Mesh, PerspectiveCamera, Scene, ShaderMaterial, SphereGeometry, WebGLRenderer } from "three";

export function mountOrb(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, failIfMajorPerformanceCaveat: true, powerPreference: "low-power" });
  function resize() {
    const width = Math.min(410, Math.ceil(canvas.clientWidth * Math.min(1.5, devicePixelRatio)));
    if (!width || (canvas.width === width && canvas.height === Math.round(width * .72))) return;
    renderer.setSize(width, Math.round(width * .72), false);
    renderer.render(scene, camera);
  }
  const camera = new PerspectiveCamera(35, 1 / .72, .1, 12);
  camera.position.z = 3.65;
  const scene = new Scene();
  const geometry = new SphereGeometry(1, 64, 40);
  const clock = { value: 0 };
  const material = new ShaderMaterial({
    uniforms: { t: clock },
    vertexShader: `
      uniform float t;
      varying vec3 local;
      varying vec3 surface;
      varying vec3 eye;
      void main() {
        local = position;
        float swell = sin(position.y*5. + t)*cos(position.x*4. + t*.65);
        vec4 view = modelViewMatrix * vec4(position * (1. + .032*swell), 1.);
        eye = -view.xyz;
        surface = normalMatrix * normal;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform float t;
      varying vec3 local;
      varying vec3 surface;
      varying vec3 eye;
      void main() {
        vec3 n = normalize(surface);
        vec3 v = normalize(eye);
        float facing = clamp(dot(n,v), 0., 1.);
        float rim = pow(1. - facing, 2.);
        // Refract through the sphere to give the inner layers depth as it turns.
        vec3 p = local + .46 * refract(-v, n, .74);
        float wave = p.y + .28*sin(3.5*p.x + 2.*p.z + t*.66)
                      + .14*cos(5.*p.z - t*.77 + 3.*p.y);
        float fold = sin(wave*5.2 + 1.7*sin(p.x*3. + t*.4) + t*.45);
        float fine = pow(.5 + .5*cos(82.*wave + 7.*p.z), 5.);
        vec3 deep = vec3(.018,.15,.17);
        vec3 jade = vec3(.015,.66,.55);
        vec3 ice = vec3(.72,1.,.89);
        vec3 amber = vec3(1.,.73,.4);
        vec3 color = mix(deep, jade, smoothstep(-1.,.8,fold));
        color = mix(color, ice, .86*smoothstep(.58,1.,fold));
        float glow = smoothstep(.15,1.,-p.y+.32*p.x);
        color = mix(color, amber, glow * (.4+.6*smoothstep(-.7,.9,fold)));
        color += fine * (.09+.14*glow) * ice;
        vec3 light = normalize(vec3(-.42,.64,.62));
        float gloss = max(0.,dot(n, normalize(light + v)));
        color += ice * (.47*pow(gloss,12.) + .78*pow(gloss,86.));
        color = mix(color, ice, rim*.82);
        color += .4*pow(1.-abs(facing-.18),32.);
        gl_FragColor = vec4(color, 1.);
      }`,
  });
  const mesh = new Mesh(geometry, material);
  scene.add(mesh);
  resize();
  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
  observer?.observe(canvas);
  let tilt = 0, swivel = 0, frame = 0, last = 0;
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
    clock.value += Math.min(time - last, 80) / 1000;
    last = time;
    mesh.rotation.x += (.18 * Math.sin(clock.value * .48) + tilt - mesh.rotation.x) * .12;
    mesh.rotation.y += (.38 * Math.cos(clock.value * .6) + swivel - mesh.rotation.y) * .12;
    mesh.rotation.z = -.3 + .15 * Math.sin(clock.value * .75);
    renderer.render(scene, camera);
  }
  canvas.addEventListener("pointermove", follow);
  canvas.addEventListener("pointerleave", reset);
  return {
    setRunning(running: boolean) {
      cancelAnimationFrame(frame);
      if (running) frame = requestAnimationFrame(render);
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      canvas.removeEventListener("pointermove", follow);
      canvas.removeEventListener("pointerleave", reset);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
