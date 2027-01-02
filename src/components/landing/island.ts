import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, Color, ConeGeometry,
  CylinderGeometry, DodecahedronGeometry, Float32BufferAttribute, Group, InstancedMesh,
  Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, ShaderMaterial, SphereGeometry,
  Sprite, SpriteMaterial, TorusGeometry, Vector3,
} from "three";

export const spacing = 14;
const tau = 2 * Math.PI;
const brass = "#ce8c42";
const stone = "#cbc6a9";
const iron = "#203340";
const pine = ["#12393c", "#16504d", "#246456", "#0c3633", "#286158"];
const rock = ["#455263", "#223847", "#405154", "#324955", "#546369"];

export function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "white");
  gradient.addColorStop(.15, "#ffffff8c");
  gradient.addColorStop(.5, "#ffffff21");
  gradient.addColorStop(1, "#ffffff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

// Build the static parts in batches, including the many hundreds of fir branches.
export function island(index: number, glow: CanvasTexture) {
  const group = new Group();
  group.position.x = index * spacing;
  const shapes = {
    cube: new BoxGeometry(),
    rock: new DodecahedronGeometry(.55),
    cone: new ConeGeometry(.5, 1, 7),
    pillar: new CylinderGeometry(.5, .5, 1, 24),
    slope: new CylinderGeometry(.36, .5, 1, 12),
    bead: new SphereGeometry(.5, 8, 6),
  };
  const lit = new MeshLambertMaterial({ flatShading: true });
  const unlit = new MeshBasicMaterial();
  const batches = new Map<BufferGeometry, { matrix: Matrix4; color: Color }[]>();
  const dummy = new Object3D();
  let seed = index + 251;
  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = (colors: string[]) => colors[Math.floor(rand() * colors.length)];
  function part(kind: keyof typeof shapes, color: string, x: number, y: number, z: number,
    w: number, h: number, d: number, yaw = 0, roll = 0, pitch = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(pitch, yaw, roll, "YXZ");
    dummy.updateMatrix();
    const shape = shapes[kind];
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape)!.push({ matrix: dummy.matrix.clone(), color: new Color(color) });
  }
  function halo(x: number, y: number, z: number, size: number, color = "#ffad44", opacity = .95) {
    const sprite = new Sprite(new SpriteMaterial({ map: glow, color, opacity, blending: AdditiveBlending, depthWrite: false }));
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    group.add(sprite);
    return sprite;
  }
  function disk(radius: number, y: number, height: number, color: string) {
    part("pillar", color, 0, y, 0, radius * 2, height, radius * 2);
  }
  function lantern(x: number, y: number, z: number) {
    part("cube", iron, x, y + .21, z, .04, .42, .04);
    part("bead", "#fff1aa", x, y + .48, z, .13, .19, .13);
    part("cone", brass, x, y + .61, z, .23, .15, .23);
    halo(x, y + .48, z, 1.16);
  }

  // Uneven turf on a faceted, tapering basalt outcrop.
  const radius = 4.05;
  const lip = (a: number) => radius + .21 * Math.sin(a * 5 + index) + .13 * Math.cos(9 * a);
  const ground = (x: number, z: number) =>
    Math.max(0, Math.hypot(x, z) - 1.65) * (.12 + .11 * Math.cos(x * 1.6) - .09 * z);
  const pathX = (z: number) => .62 * Math.sin(z * 1.5 + index) + .35;
  const grass = ["#346354", "#416f52", "#235451", "#306958", "#527154"];
  const vertices: number[] = [], colors: number[] = [];
  function triangle(a: Vector3, b: Vector3, c: Vector3, shade: string) {
    vertices.push(...a.toArray(), ...b.toArray(), ...c.toArray());
    const color = new Color(shade);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  const rings = 12, segments = 64;
  let prev: Vector3[] = Array(segments).fill(new Vector3());
  for (let r = 1; r <= rings; r++) {
    const ring = Array.from({ length: segments }, (_, i) => {
      const a = i * tau / segments, dist = lip(a) * r / rings;
      const x = dist * Math.sin(a), z = dist * Math.cos(a);
      return new Vector3(x, ground(x, z), z);
    });
    ring.forEach((p, i) => {
      const j = (i + 1) % segments;
      const shade = () => p.z > 1 && Math.abs(p.x - pathX(p.z)) < .43 ? "#d9a568" : pick(grass);
      triangle(prev[i], p, ring[j], shade());
      if (r > 1) triangle(prev[i], ring[j], prev[j], shade());
    });
    prev = ring;
  }
  const terrain = new BufferGeometry();
  terrain.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  terrain.setAttribute("color", new Float32BufferAttribute(colors, 3));
  terrain.computeVertexNormals();
  group.add(new Mesh(terrain, new MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  disk(3.64, -1.24, 1.35, "#243947");
  part("rock", "#263645", 0, -1.98, 0, 6.7, 2.8, 6.7);
  for (let i = 0; i < segments; i++) {
    const p = prev[i], h = 1.4 + rand() * 1.6;
    part("rock", pick(rock), p.x * .91, p.y - h * .51, p.z * .91, 1.47, h * 1.12, 1.42, rand(), rand() * .2);
    part("rock", pick(rock), p.x * .67, -1.9, p.z * .67, 1.7, 1.4 + rand() * 1.55, 1.55, rand(), -p.x * .12, p.z * .12);
    part("rock", pick(grass), p.x * .97, p.y - .07, p.z * .97, .83, .42, .75, rand());
  }
  for (let i = 0; i < 260; i++) {
    const a = rand() * tau, dist = 1.9 + rand() * (lip(a) - 2.08);
    const x = Math.sin(a) * dist, z = Math.cos(a) * dist, y = ground(x, z);
    if (z > .7 && Math.abs(x - pathX(z)) < .74) continue;
    if (i > 98 || (z > 1.4 && Math.abs(x) < 2.1)) {
      const s = .07 + rand() * .25;
      if (i % 4 === 0) {
        part("cone", "#a6a966", x, y + .07, z, .07, .24, .07, 0, .3);
        part("bead", "#ffe29b", x - .04, y + .18, z, .06, .06, .06);
      }
      part("rock", rand() < .7 ? pick(grass) : pick(rock), x, y, z, s, s, s, rand());
    } else {
      const h = (.54 + rand() * 1.65) * (z > .7 ? .57 : 1);
      part("cube", "#67432b", x, y + h * .15, z, h * .056, h * .43, h * .056);
      for (let k = 0; k < 4; k++) {
        const w = h * (.44 - k * .065);
        part("cone", pick(pine), x, y + h * (.37 + k * .155), z, w, h * .43, w, rand());
      }
    }
  }
  for (let i = 0; i < 14; i++) {
    const z = 1.36 + i * .19, x = pathX(z);
    part("rock", "#dbb77b", x, ground(x, z) + .055, z, .63, .12, .31, rand() * .3);
    if (i % 3 === 1) {
      const lx = x + (i % 2 ? .48 : -.48);
      lantern(lx, ground(lx, z), z);
    }
  }

  // The three destinations share a circular foundation.
  disk(1.9, .08, .16, "#756456");
  disk(1.78, .2, .1, brass);
  disk(1.68, .31, .16, stone);
  const moving = new Group();
  group.add(moving);
  if (index === 0) {
    // Open observatory, with an armillary sphere turning above the dais.
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12;
      const x = Math.sin(a) * 1.5, z = Math.cos(a) * 1.5;
      if (z > .9) continue;
      const h = 1.45 - z * .72;
      part("slope", stone, x, .4 + h / 2, z, .23, h, .23);
      part("pillar", brass, x, .43 + h, z, .32, .12, .32);
      part("cone", "#193a48", x, .72 + h, z, .29, .5, .29);
      part("bead", "#ffe69a", x, 1 + h, z, .09, .09, .09);
    }
    disk(.96, .51, .23, iron);
    disk(.8, .65, .08, brass);
    moving.position.y = 2.04;
    for (let i = 0; i < 3; i++) {
      const orbit = new Mesh(new TorusGeometry(1.12 + i * .14, .024, 8, 96),
        new MeshLambertMaterial({ color: "#ffcd68", emissive: "#784316" }));
      orbit.rotation.set(.43 + i * .77, i * .81, 0);
      moving.add(orbit);
      const moon = new Mesh(new SphereGeometry(.095, 10, 10), new MeshBasicMaterial({ color: "#fff0b1" }));
      moon.position.x = 1.12 + i * .14;
      orbit.add(moon);
    }
    // Fine latitude lines and a luminous rim turn with the brass rings.
    const core = new Mesh(new SphereGeometry(.74, 48, 32), new ShaderMaterial({
      vertexShader: `
        varying vec3 surface;
        varying vec3 local;
        void main() {
          local = normal;
          surface = normalMatrix * normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `,
      fragmentShader: `
        varying vec3 surface;
        varying vec3 local;
        void main() {
          vec3 n = normalize(surface);
          float edge = pow(1. - abs(n.z), 2.);
          float light = smoothstep(-.85, .95, dot(n, normalize(vec3(-.5,.7,.4))));
          float lines = smoothstep(.92, 1., cos(local.y * 45. + sin(local.x * 5.) * 2.));
          vec3 body = mix(vec3(.002,.045,.10), vec3(.022,.49,.38), light);
          gl_FragColor = vec4(body + (edge * 2. + lines * .26) * vec3(.46,1.,.87), 1.);
          #include <colorspace_fragment>
        }
      `,
    }));
    moving.add(core);
    halo(0, 2.05, 0, 5.7, "#58ffdf", .78);
    halo(-.24, 2.36, .72, .88, "#ffffff", .68);
  } else if (index === 1) {
    // Alpine archive with lit windows, a clock and pitched copper roofs.
    function house(x: number, z: number, w: number, h: number, d: number) {
      part("cube", "#e7c598", x, h / 2 + .4, z, w, h, d);
      for (const sign of [-1, 1]) {
        part("cube", "#963828", x + sign * w * .26, .4 + h + w * .25, z, w * .86, .14, d + .31, 0, -sign * .79);
        part("cube", "#654335", x + sign * w * .47, .4 + h / 2, z + d / 2, .075, h, .08);
        for (let i = 0; i < 3; i++) {
          const wx = x + sign * w / 2;
          part("cube", "#784635", wx, .4 + h * .55, z + (i - 1) * d * .28, .05, .78, .39);
          part("bead", "#ffcc66", wx + sign * .03, .4 + h * .55, z + (i - 1) * d * .28, .05, .7, .28);
        }
        const wx = x + sign * w * .27;
        part("cube", "#5e312b", wx, .4 + h * .57, z + d * .5, .37, .8, .07);
        part("bead", "#ffdf8b", wx, .4 + h * .57, z + d * .5 + .04, .26, .67, .12);
        halo(wx, .4 + h * .57, z + d * .5 + .1, 1.1, "#f79737", .55);
      }
      part("cube", "#d1a878", x, .4 + h, z, w * .7, w * .7, d - .015, 0, Math.PI / 4);
      part("cube", "#513128", x, .84, z + d / 2, .39, .92, .08);
      part("cube", "#603c26", x, .38 + h, z + d / 2, w, .07, .11);
      part("cube", "#603c26", x, .38 + h + w * .21, z + d / 2, .06, .42 * w, .08);
      part("bead", "#f6c363", x + .11, .8, z + d / 2 + .06, .055, .055, .055);
    }
    house(-.72, -.15, 1.5, 1.43, 1.83);
    house(.76, .16, 1.42, 1.87, 1.78);
    part("cube", "#ded2af", -.34, 2.01, -.76, .8, 3.3, .8);
    part("cube", "#66402d", -.34, 3.57, -.76, .97, .18, .97);
    part("cone", iron, -.34, 4.3, -.76, 1.55, 1.41, 1.55);
    part("bead", "#ffcf76", -.34, 3.19, -.32, .5, .5, .07);
    part("cube", iron, -.34, 3.27, -.26, .035, .18, .035);
    part("cube", iron, -.28, 3.19, -.26, .15, .035, .035);
    for (let i = 0; i < 8; i++) {
      const page = new Mesh(shapes.cube, new MeshLambertMaterial({ color: "#fff0bf" }));
      const theta = tau * i / 8;
      page.position.set(1.96 * Math.sin(theta), 2.64 + .64 * Math.sin(theta * 3), 1.96 * Math.cos(theta));
      page.scale.set(.26, .016, .36);
      page.rotation.set(.52, theta, .68);
      moving.add(page);
    }
  } else {
    // A striped expedition balloon and a small departure tower.
    const profile = [ .28,.44,.76,1.05,1.19,1.2,1.1,.9,.61,.29,.05 ];
    const fabric = new BufferGeometry();
    const cloth: number[] = [], stripes: number[] = [];
    const point = (i: number, j: number) => {
      const a = tau * i / 48, r = profile[j] * (i % 3 ? 1 : .947);
      return [Math.sin(a) * r, j * .292, Math.cos(a) * r];
    };
    for (let i = 0; i < 48; i++) {
      const color = new Color(Math.floor(i / 3) % 2 ? "#eb4e24" : "#ffdda0");
      for (let j = 0; j < 10; j++) {
        cloth.push(...point(i,j), ...point(i+1,j), ...point(i+1,j+1), ...point(i,j), ...point(i+1,j+1), ...point(i,j+1));
        for (let k = 0; k < 6; k++) stripes.push(color.r, color.g, color.b);
      }
    }
    fabric.setAttribute("position", new Float32BufferAttribute(cloth, 3));
    fabric.setAttribute("color", new Float32BufferAttribute(stripes, 3));
    fabric.computeVertexNormals();
    moving.add(new Mesh(fabric, new MeshLambertMaterial({vertexColors:true, emissive:"#5e2109", flatShading:true})));
    const basket = new Mesh(shapes.cube, new MeshLambertMaterial({ color: "#9e5436" }));
    basket.scale.set(.43,.34,.43);
    basket.position.y = -.62;
    moving.add(basket);
    for (const side of [-1, 1]) {
      const rope = new Mesh(shapes.cube, lit);
      rope.scale.set(.012, .62, .012);
      rope.position.set(.19 * side, -.27, 0);
      moving.add(rope);
    }
    moving.position.y = 1.95;
    for (let i = 0; i < 10; i++) {
      const a = tau * i / 10;
      lantern(1.38 * Math.sin(a), .4, 1.38 * Math.cos(a));
    }
    halo(0, 1.9, .34, 1.7);
  }
  for (const [geometry, entries] of batches) {
    const mesh = new InstancedMesh(geometry, geometry === shapes.bead ? unlit : lit, entries.length);
    entries.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    group.add(mesh);
  }
  return { group, moving };
}
