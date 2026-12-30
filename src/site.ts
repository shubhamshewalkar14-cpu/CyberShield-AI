import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Point = [number, number, number];
export const sitePins: Point[] = [
  [-2.85, 1.14, 1.44],
  [2.36, 2.16, -1.81],
  [4.33, 1.32, 1.34],
];
export function drawing(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function site() {
  const world = new T.Group(),
    boxes: T.Matrix4[] = [],
    colors: T.Color[] = [],
    lit: T.BufferGeometry[] = [];
  const metal = "#273541",
    black = "#111a22",
    white = "#cbd5d8",
    ice = "#8dd6ff";
  const deskFinish = new T.MeshStandardMaterial({ color: 0x59646b, metalness: 0.34, roughness: 0.48 });
  const housingFinish = new T.MeshStandardMaterial({ color: 0x11191e, metalness: 0.18, roughness: 0.38 });
  function roundedPart(x:number,y:number,z:number,w:number,h:number,d:number,material:T.Material,r=0.025) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r), material);
    mesh.position.set(x,y,z); world.add(mesh); return mesh;
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    glow = false,
    angle = 0,
  ) {
    const mat = new T.Matrix4()
      .makeRotationY(angle)
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    if (glow) {
      const geo = new T.BoxGeometry().applyMatrix4(mat),
        c = new T.Color(color);
      const array = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < array.length; i += 3) c.toArray(array, i);
      geo.setAttribute("color", new T.BufferAttribute(array, 3));
      lit.push(geo);
    } else {
      boxes.push(mat);
      colors.push(new T.Color(color));
    }
  }
  const soft = drawing(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#000c");
    g.addColorStop(0.55, "#0005");
    g.addColorStop(1, "#0000");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const shadowMat = new T.MeshBasicMaterial({
    map: soft,
    transparent: true,
    depthWrite: false,
  });
  const plane = new T.PlaneGeometry();
  function shade(x: number, z: number, w: number, d: number, y = 0.012) {
    const m = new T.Mesh(plane, shadowMat);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(w, d, 1);
    m.position.set(x, y, z);
    world.add(m);
  }
  function decal(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    map: T.Texture,
    flat = false,
  ) {
    const m = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({ map, transparent: true }),
    );
    if (flat) m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.scale.set(w, h, 1);
    world.add(m);
  }
  function sign(str: string, color: string, size = 72) {
    return drawing(512, 128, (c) => {
      c.font = "bold " + size + "px Arial";
      c.fillStyle = color;
      c.fillText(str, 10, 94);
    });
  }
  const frosted = drawing(128, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#7b9db6");
    g.addColorStop(0.52, "#d5e9f3");
    g.addColorStop(1, "#597993");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 256);
    for (let j = 0; j < 10; j++) {
      c.fillStyle = "#42617a45";
      c.fillRect((j * 67) % 130, 170 + Math.sin(j * 15) * 42, 19 + j * 3, 162);
    }
    for (let j = 0; j < 10; j++) {
      c.fillStyle = "#26313794";
      c.fillRect(0, j * 8, 128, 3);
    }
    c.fillStyle = "#e9ffff66";
    c.beginPath();
    c.moveTo(10, 0);
    c.lineTo(67, 0);
    c.lineTo(127, 256);
    c.lineTo(77, 256);
    c.fill();
  });
  const mail = drawing(384, 208, (c) => {
    c.fillStyle = "#263743";
    c.fillRect(0, 0, 384, 208);
    c.fillStyle = "#f2b65c";
    c.fillRect(0, 0, 384, 23);
    c.lineWidth = 9;
    c.strokeStyle = "#f2b65c";
    c.strokeRect(134, 76, 116, 76);
    c.beginPath();
    c.moveTo(134, 76);
    c.lineTo(192, 119);
    c.lineTo(250, 76);
    c.stroke();
  });
  const screen = drawing(384, 208, (c) => {
    c.fillStyle = "#101b23"; c.fillRect(0,0,384,208);
    c.fillStyle = "#314a57"; c.fillRect(0,0,384,23);
    c.font = "bold 13px monospace"; c.fillStyle = "#d4e0e2"; c.fillText("NORTHSTAR  /  SIEM",10,16);
    c.font = "11px monospace"; c.fillStyle="#91a8ad"; c.fillText("TRAINING GRID  ?  09:41 UTC",12,40);
    c.fillStyle="#95b7a3"; c.fillRect(12,51,7,7); c.fillStyle="#bfd0ca"; c.fillText("INGEST NORMAL",25,59);
    c.fillStyle="#d5a35b"; c.fillRect(12,72,5,5); c.fillStyle="#d4dbd9"; c.fillText("WS-14  suspicious invoice",23,79);
    c.fillStyle="#92aab1"; c.fillText("203.0.113.44  /  TCP 443",23,96);
    c.fillStyle="#7e9caa"; c.fillText("CASE M01  ?  REVIEW REQUIRED",12,120);
    c.strokeStyle="#496575"; c.lineWidth=1; c.beginPath(); c.moveTo(12,139); c.lineTo(370,139); c.stroke();
    c.fillStyle="#93aeb8"; c.fillText("ENDPOINTS",12,158); c.fillStyle="#d5a35b"; c.fillText("01 ALERT",112,158);
    c.fillStyle="#879da3"; c.fillText("QUEUE 04     SENSOR HEALTH 99.8%",12,190);
  });
  // Floating foundation and raised access floor
  box(0, -0.26, 0, 12.4, 0.48, 8.15, black);
  box(0, -0.12, 0, 12.43, 0.06, 8.17, "#586f80");
  box(0, -0.047, 0, 12.32, 0.08, 8.1, metal);
  for (let a = 0; a < 24; a++)
    for (let b = 0; b < 16; b++) {
      const tile =
        a >= 14 && b < 9 ? "#445366" : a < 14 ? "#87919a" : "#a9b4b9";
      box(a * 0.5 - 5.75, -0.02, b * 0.5 - 3.75, 0.492, 0.04, 0.492, tile);
    }
  for (let j = 0; j < 12; j++) {
    box(-5.5 + j, -0.32, 4.08, 0.94, 0.2, 0.04, metal);
    box(
      -5.5 + j,
      -0.31,
      4.11,
      0.68,
      0.022,
      0.01,
      j % 4 === 0 ? ice : black,
      j % 4 === 0,
    );
  }
  // Exterior piers, clerestory, integrated wall washes
  box(0, 1.12, -4, 12.25, 2.26, 0.18, metal);
  box(-6, 1.12, 0, 0.18, 2.26, 8, metal);
  for (let i = 0; i < 7; i++) {
    const x = -5.5 + i;
    box(x, 1.35, -3.88, 0.94, 1.58, 0.04, "#84aec7", true);
    decal(x, 1.35, -3.855, 0.94, 1.58, frosted);
    box(x, 1.22, -3.844, 0.94, 0.032, 0.04, metal);
    box(x - 0.48, 1.17, -3.84, 0.04, 2.2, 0.1, black);
    box(x, 0.48, -3.8, 0.96, 0.085, 0.26, white);
    const z = -3.45 + i;
    box(-5.89, 1.32, z, 0.06, 1.64, 0.95, "#acd9ee", true);
    const pane = new T.Mesh(plane, new T.MeshBasicMaterial({ map: frosted }));
    pane.scale.set(0.95, 1.64, 1);
    pane.position.set(-5.856, 1.32, z);
    pane.rotation.y = Math.PI / 2;
    world.add(pane);
    box(-5.83, 1.24, z, 0.08, 0.05, 0.95, metal);
    box(-5.86, 0.46, z, 0.22, 0.09, 0.96, white);
  }
  for (const z of [-3.8, -1, 1.8, 3.79])
    box(-5.85, 1.18, z, 0.33, 2.36, 0.34, "#687881");
  box(-6, 2.32, 0, 0.26, 0.12, 8.1, white);
  box(0, 2.32, -4, 12.26, 0.12, 0.26, white);
  box(3.48, 2.12, -3.85, 4.82, 0.05, 0.09, ice, true);
  decal(1.9, 1.48, -3.88, 1.7, 0.53, sign("07   /   IT", "#d2e5eb"));
  // Room frames and low partitions
  for (const [x, z, w, d] of [
    [1, -2.42, 0.12, 3.15],
    [1, 1.22, 0.12, 1.65],
    [1, 3.74, 0.12, 0.5],
    [3.49, 0.38, 5.1, 0.12],
    [6, -1.78, 0.14, 4.48],
    [-5.19, 3.97, 1.66, 0.12],
    [4, 3.97, 4, 0.12],
  ]) {
    box(x, 0.32, z, w, 0.64, d, "#53616d");
    box(x, 0.66, z, w + 0.012, 0.06, d + 0.012, white);
    shade(x, z, w + 1, d + 1);
  }
  for (const [x, z] of [
    [1, -0.87],
    [1, -3.72],
    [1, 0.38],
    [3.5, 0.38],
    [5.93, 0.38],
    [5.93, -3.73],
  ]) {
    box(x, 1.12, z, 0.11, 2.24, 0.11, black);
    box(x, 2.22, z, 0.15, 0.06, 0.15, white);
  }
  box(3.5, 2.22, 0.38, 5.06, 0.08, 0.09, metal);
  box(1, 2.22, -1.77, 0.09, 0.08, 4.39, metal);
  box(5.93, 2.22, -1.77, 0.09, 0.08, 4.39, metal);
  const glass = new T.Mesh(
    new T.BoxGeometry(4.9, 1.52, 0.02),
    new T.MeshPhongMaterial({
      color: ice,
      transparent: true,
      opacity: 0.095,
      depthWrite: false,
    }),
  );
  glass.position.set(3.5, 1.44, 0.38);
  world.add(glass);
  // Benches, monitor arms, keyboards, task chairs
  function desk(x: number, z: number, highlight = false) {
    shade(x, z, 2.6, 1.54);
    roundedPart(x, 0.74, z, 1.87, 0.075, 0.83, deskFinish, 0.035);
    for (const s of [-1, 1]) {
      box(x + 0.82 * s, 0.36, z, 0.055, 0.72, 0.69, metal);
      box(x + 0.82 * s, 0.06, z, 0.1, 0.1, 0.77, black);
    }
    box(x, 0.39, z - 0.3, 1.71, 0.19, 0.05, metal);
    box(x - 0.56, 0.37, z, 0.36, 0.67, 0.66, "#43525d");
    for (let i = 0; i < 3; i++)
      box(x - 0.56, 0.58 - i * 0.2, z + 0.34, 0.31, 0.17, 0.018, "#71828b");
    for (const dx of [-0.38, 0.38]) {
      box(x + dx, 0.795, z - 0.19, 0.24, 0.03, 0.18, black);
      box(x + dx, 0.99, z - 0.19, 0.045, 0.36, 0.045, metal);
      box(x + dx, 1.11, z - 0.19, 0.095, 0.035, 0.09, black);
      box(x + dx, 1.01, z - 0.19, 0.025, 0.18, 0.025, "#6d7e84");
      roundedPart(x + dx, 1.155, z - 0.17, 0.73, 0.414, 0.065, housingFinish, 0.028);
      decal(
        x + dx,
        1.155,
        z - 0.135,
        0.69,
        0.375,
        highlight && dx > 0 ? mail : screen,
      );
      const glass = new T.Mesh(new T.PlaneGeometry(0.674,0.354), new T.MeshStandardMaterial({ color: 0xa8c6d4, metalness: 0.08, roughness: 0.22, emissive: 0x263f49, emissiveIntensity: 0.16 }));
      glass.position.set(x + dx,1.155,z - 0.133); world.add(glass);
      roundedPart(x + dx,0.934,z - 0.17,0.21,0.025,0.11,housingFinish,0.01);
      box(x + dx + 0.31, 0.962, z - 0.13, 0.02, 0.009, 0.007, ice, true);
    }
    roundedPart(x, 0.798, z + 0.185, 0.54, 0.033, 0.176, housingFinish, 0.012);
    for (let k = 0; k < 5; k++)
      box(x, 0.817, z + 0.121 + 0.031 * k, 0.49, 0.006, 0.009, "#9ba7a8");
    roundedPart(x + 0.44, 0.8, z + 0.18, 0.086, 0.043, 0.13, deskFinish, 0.02);
    box(x,0.69,z-0.11,0.055,0.16,0.045,black);
    box(
      x + 0.77,
      0.865,
      z + 0.1,
      0.116,
      0.18,
      0.116,
      highlight ? "#cf8a35" : white,
    );
    const cz = z + 0.76;
    shade(x, cz, 1.13, 1.01);
    box(x, 0.25, cz, 0.078, 0.41, 0.078, metal);
    for (let i = 0; i < 3; i++)
      box(x, 0.094, cz, 0.64, 0.054, 0.052, black, false, (i * Math.PI) / 3);
    roundedPart(x, 0.46, cz, 0.55, 0.111, 0.49, housingFinish, 0.045);
    box(x, 0.49, cz, 0.47, 0.085, 0.44, "#354454");
    for (let k = 0; k < 6; k++)
      box(x, 0.59 + k * 0.061, cz + 0.29, 0.46, 0.024, 0.02, "#415565");
    roundedPart(x, 0.78, cz + 0.24, 0.5, 0.59, 0.093, housingFinish, 0.04);
    box(x, 0.76, cz + 0.298, 0.18, 0.4, 0.043, "#41505d");
    for (const s of [-1, 1]) {
      box(x + s * 0.29, 0.61, cz, 0.045, 0.19, 0.29, metal);
      roundedPart(x + s*0.29,0.71,cz+0.03,0.095,0.035,0.34,housingFinish,0.016);
      const wheel = new T.Mesh(new T.TorusGeometry(0.037,0.012,6,12),new T.MeshStandardMaterial({color:0x151b1f,roughness:0.86}));
      wheel.rotation.y=Math.PI/2; wheel.position.set(x+s*0.32,0.065,cz+0.22); world.add(wheel);
    }
    for (let spoke=0;spoke<5;spoke++) {
      const a=spoke*Math.PI*2/5;
      box(x+Math.cos(a)*0.19,0.1,cz+Math.sin(a)*0.19,0.25,0.035,0.045,metal,false,-a);
    }
    // Visible under-desk cable trough and restrained bundled drops.
    roundedPart(x,0.65,z-0.32,0.72,0.055,0.11,housingFinish,0.018);
    for(let cable=0;cable<3;cable++) {
      const pts=[new T.Vector3(x-0.48+cable*0.06,0.69,z-0.3),new T.Vector3(x-0.48+cable*0.06,0.4,z-0.34),new T.Vector3(x-0.48+cable*0.06,0.12,z-0.42)];
      const wire=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),8,0.009,5,false),new T.MeshStandardMaterial({color:[0x202a2f,0x485057,0x6d5843][cable],roughness:0.83})); world.add(wire);
    }
  }
  for (const z of [-1.61, 1.61])
    for (const x of [-4.75, -2.85, -0.95]) desk(x, z, x === -2.85 && z > 0);
  // Cable runs, edge lighting and equipment partitions
  for (const z of [-2.06, 1.16]) {
    box(-2.85, 0.69, z, 5.75, 0.22, 0.09, "#495f6b");
    box(-2.85, 0.804, z, 5.68, 0.021, 0.08, "#b1e4ef", true);
  }
  for (const z of [-3.64, -0.73]) {
    for (let i = 0; i < 3; i++)
      box(
        3.5,
        0.045,
        z + i * 0.052,
        4.58,
        0.045,
        0.038,
        i === 1 ? "#4678a2" : black,
      );
  }
  for (let j = 0; j < 30; j++) {
    box(1.08 + j * 0.167, 0.345, 0.451, 0.073, 0.55, 0.042, metal);
    box(-5.78 + j * 0.19, 0.37, -3.8, 0.13, 0.31, 0.065, "#364451");
  }
  box(3.52, 0.655, 0.472, 4.95, 0.036, 0.039, ice, true);
  box(6.01, 0.37, -1.81, 0.061, 0.36, 3.9, black);
  decal(3.6, 0.34, 0.49, 1.45, 0.34, sign("RACK    /    01", "#f7fdff", 62));
  // Storage racks
  for (const z of [-3.02, -1.46])
    for (const x of [2.05, 2.86, 4.13, 4.94]) {
      shade(x, z, 1.65, 2);
      box(x, 1.01, z, 0.755, 2.02, 0.92, black);
      box(x, 2.03, z, 0.72, 0.02, 0.88, "#37434f");
      for (let i = 0; i < 11; i++)
        box(x, 2.047, z - 0.32 + i * 0.061, 0.54, 0.012, 0.028, black);
      for (const s of [-1, 1])
        box(x + s * 0.351, 1, z + 0.47, 0.029, 2, 0.065, "#657582");
      for (let j = 0; j < 14; j++) {
        const y = 0.13 + j * 0.135;
        box(x, y, z + 0.473, 0.66, 0.111, 0.04, j % 4 ? "#344250" : "#576777");
        box(x - 0.07, y, z + 0.496, 0.42, 0.056, 0.012, "#101921");
        for (let i = 0; i < 3; i++)
          box(
            x + 0.184 + i * 0.041,
            y,
            z + 0.501,
            0.022,
            0.021,
            0.013,
            (i + j) % 4 ? "#92efff" : "#66a4cc",
            true,
          );
        // Real fan housings on selected hot-swap units. The small annular
        // chassis, recessed hub and radial spokes read as hardware at close
        // inspection while keeping the repeated rack population inexpensive.
        if (j % 4 === 1) {
          const fan = new T.Group();
          fan.position.set(x - 0.07, y, z + 0.509);
          const rim = new T.Mesh(
            new T.TorusGeometry(0.026, 0.0045, 5, 20),
            new T.MeshStandardMaterial({
              color: 0x82939d,
              metalness: 0.72,
              roughness: 0.34,
            }),
          );
          fan.add(rim);
          const hub = new T.Mesh(
            new T.CircleGeometry(0.0065, 12),
            new T.MeshStandardMaterial({
              color: 0x18232b,
              metalness: 0.35,
              roughness: 0.5,
            }),
          );
          fan.add(hub);
          for (let blade = 0; blade < 5; blade++) {
            const spoke = new T.Mesh(
              new T.BoxGeometry(0.003, 0.039, 0.0015),
              new T.MeshStandardMaterial({ color: 0x596a74, roughness: 0.58 }),
            );
            spoke.rotation.z = (blade * Math.PI) / 5;
            fan.add(spoke);
          }
          world.add(fan);
        }
      }
    }
  for (const x of [1.45, 3.49, 5.54])
    box(x, 0.014, -1.86, 0.035, 0.013, 3.62, "#8db6c6", true);
  desk(4.36, 1.57);
  desk(2.46, 1.57);
  for (const [x, z] of [
    [-5.32, 3.33],
    [-5.37, -3.32],
    [0.38, -3.35],
    [5.45, 3.41],
  ]) {
    shade(x, z, 1.12, 1.1);
    box(x, 0.235, z, 0.39, 0.47, 0.39, "#d8d9cf");
    for (let i = 0; i < 21; i++) {
      const t = i * 2.4,
        reach = 0.09 + 0.107 * (1 + Math.sin(i * 5)),
        h = 0.75 + 0.16 * Math.sin(i);
      const leaf = new T.Mesh(
        new T.OctahedronGeometry(1, 0),
        new T.MeshStandardMaterial({
          color: ["#396056", "#5c8269", "#2b5349"][i % 3],
        }),
      );
      leaf.scale.set(0.076, 0.4, 0.034);
      leaf.position.set(x + reach * Math.cos(t), h, z + reach * Math.sin(t));
      leaf.rotation.order = "YXZ";
      leaf.rotation.y = -t;
      leaf.rotation.z = -reach * 2.4;
      world.add(leaf);
    }
  }
  decal(-2.9, 0.017, 0.42, 2.05, 0.48, sign("OPERATIONS", "#e3f0f3", 64), true);
  decal(3.39, 0.017, 3.31, 1.96, 0.46, sign("SECURITY", "#394b56", 67), true);
  const leaves = world.children.filter(
    (o): o is T.Mesh<T.OctahedronGeometry, T.MeshStandardMaterial> =>
      o instanceof T.Mesh && o.geometry instanceof T.OctahedronGeometry,
  );
  const foliage = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial(),
    leaves.length,
  );
  leaves.forEach((o, i) => {
    o.updateMatrix();
    foliage.setMatrixAt(i, o.matrix);
    foliage.setColorAt(i, o.material.color);
    world.remove(o);
    o.geometry.dispose();
    o.material.dispose();
  });
  foliage.castShadow = true;
  world.add(foliage);
  // Separate architectural surfaces from the small hardware details. A restrained
  // PBR finish gives the steel housings and workstation frames readable highlights
  // without turning the whole operations floor into a chrome/neon set.
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({
      roughness: 0.54,
      metalness: 0.24,
      envMapIntensity: 0.7,
    }),
    boxes.length,
  );
  boxes.forEach((b, i) => {
    mesh.setMatrixAt(i, b);
    mesh.setColorAt(i, colors[i]);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = mesh.receiveShadow = true;
  world.add(
    mesh,
    new T.Mesh(
      mergeGeometries(lit),
      new T.MeshBasicMaterial({ vertexColors: true }),
    ),
  );
  const sun = new T.DirectionalLight(0xfff7ed, 2.45);
  sun.position.set(-5, 9, -4);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -8,
    right: 8,
    top: 8,
    bottom: -8,
    near: 0.1,
    far: 28,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = 0.012;
  const fill = new T.DirectionalLight(0xb3dcff, 1.12);
  fill.position.set(6, 4, 5);
  world.add(sun, fill, new T.HemisphereLight(0xd7ecff, 0x7390aa, 1.18));
  const route = new T.Group();
  const track = [
    [-2.85, 0.86, 1.44],
    [-2.85, 0.06, 0.85],
    [0.48, 0.06, 0.85],
    [0.48, 0.06, -0.46],
    [2.36, 0.06, -0.46],
    [2.36, 1.38, -0.96],
    [2.36, 0.08, -0.46],
    [4.33, 0.08, -0.46],
    [4.33, 1.22, 1.34],
  ];
  for (let i = 1; i < track.length; i++) {
    const line = new T.LineCurve3(
      new T.Vector3(...track[i - 1]),
      new T.Vector3(...track[i]),
    );
    route.add(
      new T.Mesh(
        new T.TubeGeometry(line, 1, 0.021, 6),
        new T.MeshBasicMaterial({
          color: 0x79eeff,
          depthTest: false,
          transparent: true,
          opacity: 0.95,
        }),
      ),
    );
  }
  world.add(route);
  return { world, route };
}
