import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { drawing, type Point } from "./site";

export const diskPins: Point[] = [
  [-1.16, 0.08, 1.78],
  [-1.36, 0.07, 0.09],
  [1.52, 0.17, 1.57],
];
export function disk() {
  const world = new T.Group(),
    layers = Array.from({ length: 4 }, () => new T.Group());
  world.add(...layers);
  const studio = drawing(512, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    [
      "#252b2d",
      "#fcfcfc",
      "#353b41",
      "#111519",
      "#b4b0a4",
      "#fafafa",
      "#242626",
    ].forEach((v, i) => g.addColorStop(i / 6, v));
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#fff";
    c.fillRect(44, 42, 75, 130);
    c.fillRect(322, 30, 20, 95);
  });
  studio.mapping = T.EquirectangularReflectionMapping;
  function steel(color: string, roughness = 0.44, metalness = 0.65) {
    return new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      envMap: studio,
      envMapIntensity: 1.05,
    });
  }
  const body = steel("#292b2e"),
    edge = steel("#535555"),
    silver = steel("#c9c9c5", 0.29),
    dark = steel("#131515", 0.68, 0.2),
    cu = steel("#ca7941", 0.29),
    pcb = steel("#153c36", 0.5, 0.32);
  const unit = new T.BoxGeometry();
  function add(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const obj = new T.Mesh(geo, mat);
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function rect(
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    const part = add(
      p,
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : unit,
      m,
      x,
      y,
      z,
    );
    if (!r) part.scale.set(w, h, d);
    return part;
  }
  function circle(
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    n = 72,
  ) {
    return add(p, new T.CylinderGeometry(r, r, h, n), m, x, y, z);
  }
  function ring(
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
  ) {
    const rim = add(p, new T.TorusGeometry(r, t, 8, 100), m, x, y, z);
    rim.rotation.x = Math.PI / 2;
  }
  function screw(p: T.Object3D, x: number, y: number, z: number, r = 0.084) {
    circle(p, dark, x, y, z, r * 1.33, 0.014, 24);
    circle(p, silver, x, y + 0.018, z, r, 0.031, 20);
    circle(p, dark, x, y + 0.035, z, r * 0.52, 0.006, 6);
  }
  const [board, base, disc, lid] = layers;
  rect(board, pcb, 0, 0, 0.28, 3.71, 0.08, 4.82, 0.08);
  const lines = drawing(512, 768, (c) => {
    c.fillStyle = "#194239";
    c.fillRect(0, 0, 512, 768);
    for (let i = 0; i < 108; i++) {
      c.strokeStyle = i % 4 ? "#376557" : "#6f8763";
      c.lineWidth = 1.2;
      c.beginPath();
      const x = i * 4.6;
      c.moveTo(x, 0);
      c.lineTo(x, 120 + Math.sin(i * 0.35) * 55);
      c.lineTo(x + 60, 238);
      c.lineTo(x + 60, 478);
      c.lineTo(x, 545);
      c.lineTo(x, 768);
      c.stroke();
    }
    // Solder-mask registration and small plated via pads make the generated
    // copper routing read as a manufactured PCB instead of a flat decal.
    for (let i = 0; i < 58; i++) {
      const x = 18 + ((i * 83) % 476), y = 22 + ((i * 127) % 722);
      c.fillStyle = "#a58a55"; c.beginPath(); c.arc(x,y,2.8,0,Math.PI*2); c.fill();
      c.fillStyle = "#183b34"; c.beginPath(); c.arc(x,y,1.2,0,Math.PI*2); c.fill();
    }
  });
  rect(
    board,
    new T.MeshBasicMaterial({ map: lines }),
    0,
    0.046,
    0.28,
    3.6,
    0.005,
    4.72,
  );
  for (const x of [-1.14, 0.07, 1.12])
    for (const z of [-1.27, 0.04, 1.14]) {
      rect(board, dark, x, 0.133, z, 0.71, 0.13, 0.76, 0.022);
      for (const s of [-1, 1])
        for (let i = 0; i < 12; i++)
          rect(
            board,
            silver,
            x + s * 0.39,
            0.093,
            z - 0.32 + i * 0.057,
            0.105,
            0.055,
            0.023,
          );
    }
  for (let j = 0; j < 36; j++)
    rect(board, cu, 1.56 - j * 0.087, 0.075, 2.47, 0.062, 0.043, 0.31);
  rect(base, body, 0, -0.19, 0, 4, 0.46, 5.66, 0.138);
  rect(base, edge, 0, 0.04, 0, 3.97, 0.041, 5.61, 0.02);
  rect(base, dark, 0, 0.073, 0, 3.8, 0.055, 5.43, 0.027);
  circle(base, body, 0, 0.11, -0.74, 1.85, 0.095);
  circle(base, silver, 0, 0.18, -0.74, 0.66, 0.075);
  circle(base, body, 0, 0.26, -0.74, 0.49, 0.18);
  circle(base, silver, 0, 0.37, -0.74, 0.27, 0.15);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const z = -2.43 + 2.42 * j;
      rect(base, body, s * 1.85, 0.123, z, 0.27, 0.18, 0.42, 0.047);
      screw(base, s * 1.845, 0.213, z);
      circle(base, edge, s * 2, -0.18, z, 0.098, 0.024, 20).rotation.z =
        Math.PI / 2;
      circle(base, dark, s * 2.015, -0.18, z, 0.064, 0.03, 20).rotation.z =
        Math.PI / 2;
    }
    for (let j = 0; j < 17; j++)
      rect(base, edge, s * 1.989, -0.19, -2.14 + j * 0.12, 0.028, 0.24, 0.03);
    rect(base, dark, s * 0.91, -0.23, 2.81, 1.61, 0.216, 0.08, 0.028);
    for (let j = 0; j < 16; j++)
      rect(
        base,
        cu,
        s * 0.91 - 0.678 + j * 0.088,
        -0.23,
        2.858,
        0.052,
        0.075,
        0.02,
      );
  }

  const platter = new T.ShaderMaterial({
    vertexShader: `varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v;
    void main(){
      vec2 p=v.xz;
      float a=atan(p.y,p.x)+cameraPosition.x*.12;
      float r=length(p);
      float brush=fract(sin(floor(r*1030.))*2715.15);
      float bands=.43+.22*sin(4.*a)+.15*cos(6.*a)+.14*sin(2.*a+.3);
      vec3 col=vec3(.96,1.,1.04)*(bands+.065*brush)+.093*cos(7.*a+vec3(2.,0.,4.));
      col+=vec3(.42)*pow(abs(sin(a+.32)),38.);
      gl_FragColor=vec4(col,1.);
    }`,
  });
  circle(disc, silver, 0, 0, -0.74, 1.78, 0.083, 144);
  circle(disc, platter, 0, 0.044, -0.74, 1.765, 0.004, 144);
  for (const r of [0.6, 0.63, 1.708, 1.752])
    ring(disc, edge, 0, 0.048, -0.74, r, 0.006);
  circle(disc, dark, 0, 0.06, -0.74, 0.581, 0.055);
  circle(disc, silver, 0, 0.108, -0.74, 0.516, 0.082);
  circle(disc, edge, 0, 0.151, -0.74, 0.247, 0.02);
  circle(disc, dark, 0, 0.166, -0.74, 0.186, 0.025);
  for (let i = 0; i < 6; i++)
    screw(
      disc,
      0.379 * Math.cos((i * Math.PI) / 3),
      0.155,
      -0.74 + 0.379 * Math.sin((i * Math.PI) / 3),
      0.053,
    );
  // Machined spacer stack and center bearing are separate parts, not a single
  // flat disc: visible in the exploded inspection angle beneath the platter.
  for (const [radius, y, thickness, material] of [
    [0.72, 0.07, 0.035, edge], [0.69, 0.11, 0.025, silver],
    [0.56, 0.12, 0.018, dark],
  ] as const) ring(disc, material, 0, y, -0.74, radius, thickness);
  // Voice-coil magnet pack: steel pole plates enclosing two ceramic magnet
  // blocks, attached to the pivot end of the actuator assembly.
  rect(disc, edge, 1.26, 0.19, 0.77, 0.48, 0.09, 0.69, 0.025);
  rect(disc, dark, 1.26, 0.25, 0.77, 0.4, 0.09, 0.55, 0.02);
  for (const side of [-1, 1]) {
    rect(disc, steel("#4a5152",0.5,0.42), 1.26, 0.31, 0.77 + side*0.17, 0.34, 0.08, 0.18, 0.025);
    for (const dx of [-0.13,0.13]) screw(disc,1.26+dx,0.37,0.77+side*0.17,0.035);
  }
  // SATA connector bodies, keyed separator and plated contacts on the PCB.
  for (const [x,width,count] of [[-1.16,0.82,7],[0.05,0.62,15]] as const) {
    rect(board,dark,x,0.16,2.55,width,0.22,0.42,0.04);
    rect(board,edge,x,0.275,2.55,width*0.92,0.055,0.33,0.025);
    for(let pin=0;pin<count;pin++) rect(board,cu,x-width*0.38+pin*width*0.76/(count-1),0.31,2.55,0.022,0.025,0.26,0.004);
  }
  const arm = new T.Group();
  arm.position.set(-1.125, 0.16, 1.45);
  arm.rotation.y = -0.45;
  disc.add(arm);
  rect(arm, edge, 0, 0, 0.3, 0.94, 0.19, 0.83, 0.09);
  rect(arm, silver, 0, 0.114, -0.48, 0.325, 0.065, 1.57, 0.03);
  rect(arm, silver, 0, 0.109, -1.41, 0.164, 0.04, 0.49);
  // Head sliders and suspension tips at the actuator end, with small ceramic
  // pads that meet the recording surface without crossing the platter plane.
  for (const side of [-1, 1]) {
    const slider = rect(arm, silver, side * 0.082, 0.115, -1.56, 0.095, 0.026, 0.12, 0.009);
    slider.rotation.y = side * -0.12;
    rect(arm, dark, side * 0.082, 0.099, -1.59, 0.045, 0.009, 0.055, 0.004);
  }
  for (let j = 0; j < 3; j++)
    circle(arm, dark, 0, 0.15, -0.45 - j * 0.274, 0.08, 0.01, 20);
  circle(arm, body, 0, 0.128, 0, 0.32, 0.135);
  circle(arm, silver, 0, 0.207, 0, 0.258, 0.06);
  screw(arm, 0, 0.24, 0);
  for (let i = 0; i < 7; i++)
    ring(arm, cu, 0, 0.123, 0.519, 0.265 + i * 0.017, 0.011);
  for (let j = 0; j < 8; j++) {
    const curve = new T.CatmullRomCurve3(
      [
        [-0.76, 0.17, 1.51],
        [-0.29, 0.17, 1.92],
        [0.39, 0.36, 1.95],
        [0.72, 0.34, 1.46],
        [1.28, 0.19, 1.46],
      ].map(([x, y, z]) => new T.Vector3(x, y + j * 0.031, z)),
    );
    add(
      disc,
      new T.TubeGeometry(curve, 36, 0.018, 7),
      j % 2 ? cu : edge,
      0,
      0,
      0,
    );
  }
  rect(disc, body, 1.37, 0.13, 1.57, 0.76, 0.25, 1.21, 0.06);
  for (let j = 0; j < 11; j++)
    rect(disc, edge, 1.37, 0.272, 1.09 + j * 0.093, 0.6, 0.042, 0.042);
  rect(lid, body, 0, 0, 0, 4, 0.152, 5.66, 0.076);
  rect(lid, edge, 0, 0.082, 0, 3.88, 0.037, 5.53, 0.018);
  rect(lid, body, 0, 0.108, 0, 3.76, 0.042, 5.39, 0.02);
  circle(lid, dark, 0, 0.134, -0.74, 1.808, 0.04);
  ring(lid, edge, 0, 0.16, -0.74, 1.779, 0.034);
  for (const s of [-1, 1])
    for (const z of [-2.47, 0, 2.47]) screw(lid, s * 1.805, 0.144, z);
  const label = drawing(740, 850, (c) => {
    c.fillStyle = "#e8e6da";
    c.fillRect(0, 0, 740, 850);
    c.fillStyle = "#191c1c";
    c.font = "900 86px Arial";
    c.fillText("CS / 01", 45, 116);
    c.font = "bold 27px monospace";
    c.fillText("FORENSIC COPY", 460, 75);
    c.fillText("READ ONLY", 460, 112);
    c.fillRect(45, 151, 650, 7);
    c.font = "bold 32px monospace";
    c.fillText("NORTHSTAR   —   WS-14", 45, 222);
    for (let j = 0; j < 2; j++) {
      const z = 265 + j * 220;
      for (let i = 0; i < 132; i++)
        c.fillRect(46 + 4.9 * i, z, 1 + ((i * 31) % 7) * 0.56, 87);
      c.font = "24px monospace";
      c.fillText(
        j ? "CUSTODY   /   EVIDENCE LAB" : "SERIAL    /   NS-00-140-07",
        45,
        z + 124,
      );
    }
    c.fillRect(45, 673, 650, 3);
    c.font = "bold 26px Arial";
    c.fillText("01    SYNTHETIC MEDIA     /     SATA", 45, 731);
    for (let i = 0; i < 18; i++) c.fillRect(44 + i * 36, 772, 22, 32);
  });
  const sticker = add(
    lid,
    new T.PlaneGeometry(2.98, 3.55),
    new T.MeshBasicMaterial({ map: label }),
    0,
    0.203,
    -0.39,
  );
  sticker.rotation.x = -Math.PI / 2;
  for (let j = 0; j < 26; j++)
    rect(lid, dark, 0.25 + j * 0.054, 0.14, 2.06, 0.024, 0.035, 0.63);
  const shadow = drawing(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "#1a211f91");
    g.addColorStop(0.54, "#262d2c48");
    g.addColorStop(1, "#21282700");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  layers.slice(0, 3).forEach((layer, i) => {
    const shade = add(
      layer,
      new T.PlaneGeometry(6.2, 7.4),
      new T.MeshBasicMaterial({
        map: shadow,
        transparent: true,
        depthWrite: false,
      }),
      0,
      i === 0 ? -0.14 : 0.32,
      0,
    );
    shade.rotation.x = -Math.PI / 2;
  });
  const key = new T.DirectionalLight(0xfff9f0, 2.45);
  key.position.set(-4, 7, 3);
  const rim = new T.DirectionalLight(0xdcefff, 3);
  rim.position.set(2, 4, -5);
  world.add(key, rim, new T.HemisphereLight(0xffffff, 0xb1afa7, 1.32));
  const stats = { meshes: 0, instancedMeshes: 0, instances: 0, triangles: 0 };
  world.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    stats.meshes++;
    if (object instanceof T.InstancedMesh) { stats.instancedMeshes++; stats.instances += object.count; }
    const position = object.geometry.getAttribute("position");
    if (position) stats.triangles += (object.geometry.index?.count ?? position.count) / 3;
  });
  world.userData.stats = stats;
  return { world, layers };
}
