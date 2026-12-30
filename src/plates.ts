import * as T from "three";
import { invalidate } from "@react-three/fiber";
import { drawing, type Point } from "./site";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// Project the source photograph once onto a corridor shell. The two walls, floor
// and ceiling meet along the vanishing lines; marks use the same world space.
const aspect = 1672 / 941;
export function aislePoint(u: number, v: number): Point {
  const d =
    1 /
    Math.max(
      Math.abs(u - 0.5) / 1.25,
      (v - 0.677) / 0.735,
      (0.677 - v) / 1.92,
      0.024,
    );
  return [(u - 0.5) * aspect * d, (0.5 - v) * d, -d];
}
export function hallTargets(ratio: number) {
  // Photo-projection landmarks retained for the original B concept prototype.
  const f = Math.min(1, ratio / aspect);
  return [
    aislePoint(0.5 - 0.235 * f, 0.55),
    aislePoint(0.5 + 0.124 * f, 0.55 - 0.045 * f),
    aislePoint(0.5 + 0.247 * f, 0.606),
  ];
}
export function vaultTargets(): Point[] {
  // Three existing interaction bays on the modeled aisle. Keep them to the
  // visible corridor slice beside the command panel.
  return [
    [-2.8, 1.64, -4.4],
    [-2.8, 1.64, -10.2],
    [-2.8, 1.64, -16],
  ];
}
// Rack-mounted identification plates stand proud of the projected doors.
function rackTag(i: number) {
  const tag = new T.Group();
  const surface = drawing(768, 208, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 208);
    g.addColorStop(0, "#443a2e");
    g.addColorStop(0.24, "#2a251d");
    g.addColorStop(1, "#100f0c");
    c.fillStyle = g;
    c.fillRect(0, 0, 768, 208);
    c.fillStyle = "#0a0907";
    c.fillRect(20, 17, 728, 174);
    c.fillStyle = i === 0 ? "#ffbf62" : "#fbe1b5";
    c.font = "bold 95px monospace";
    c.fillText(["MX - 01", "PX - 04", "EV - 02"][i], 62, 132);
    for (let j = 0; j < 4; j++) c.fillRect(563 + j * 39, 71, 16, 64);
  });
  const housing = new T.Mesh(
    new T.BoxGeometry(0.96, 0.275, 0.09),
    new T.MeshBasicMaterial({ color: 0x26231e }),
  );
  const face = new T.Mesh(
    new T.PlaneGeometry(0.95, 0.26),
    new T.MeshBasicMaterial({ map: surface }),
  );
  face.position.z = 0.046;
  tag.add(housing, face);
  tag.rotation.y = i === 0 ? 1.02 : -1.02;
  return tag;
}

/** Procedural, physically modeled data-center aisle. Repeated rack modules,
 * tray faces, vents and fan components are instanced to keep draw calls modest.
 * `scenery(true)` remains intact below as the pre-upgrade visual fallback. */
export function vault() {
  const world = new T.Group();
  const unit = new T.BoxGeometry(1, 1, 1);
  // One bevel segment preserves a machined edge profile while avoiding the
  // large tessellation cost of smooth curves on thousands of repeated parts.
  const rounded = new RoundedBoxGeometry(1, 1, 1, 1, 0.035);
  const boxes: { matrix: T.Matrix4; color: T.Color; rounded: boolean }[] = [];
  const fanMatrices: T.Matrix4[] = [];
  const hubMatrices: T.Matrix4[] = [];
  const bladeMatrices: T.Matrix4[] = [];
  const v = new T.Vector3();
  const q = new T.Quaternion();
  const s = new T.Vector3();
  const matrix = new T.Matrix4();
  const rackPositions: number[] = [];
  const brushed = drawing(192, 192, (ctx) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 192, 192);
    for (let y = 0; y < 192; y++) {
      const value = 104 + ((y * 37 + (y % 11) * 13) % 54);
      ctx.strokeStyle = `rgb(${value},${value},${value})`;
      ctx.lineWidth = y % 7 === 0 ? 1.4 : 0.55;
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(192, y + 0.5);
      ctx.stroke();
    }
  });
  brushed.colorSpace = T.NoColorSpace;
  brushed.wrapS = brushed.wrapT = T.RepeatWrapping;
  brushed.repeat.set(1.8, 1.8);
  const powder = drawing(128, 128, (ctx) => {
    ctx.fillStyle = "#828282";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      const x = (i * 73) % 128;
      const y = (i * 47 + Math.floor(i / 9) * 11) % 128;
      const value = 92 + ((i * 29) % 88);
      ctx.fillStyle = `rgba(${value},${value},${value},0.22)`;
      ctx.fillRect(x, y, 1, 1);
    }
  });
  powder.colorSpace = T.NoColorSpace;
  powder.wrapS = powder.wrapT = T.RepeatWrapping;
  powder.repeat.set(2.2, 2.2);
  const studio = drawing(512, 256, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, "#252c30");
    sky.addColorStop(0.36, "#7c8582");
    sky.addColorStop(0.52, "#343b3d");
    sky.addColorStop(1, "#111719");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 256);
    for (const [x, color, w] of [
      [70, "rgba(221,229,223,0.72)", 25],
      [182, "rgba(184,204,211,0.48)", 14],
      [328, "rgba(241,221,188,0.48)", 20],
      [450, "rgba(218,228,224,0.34)", 11],
    ] as [number, string, number][]) {
      const glow = ctx.createLinearGradient(x - w * 2, 0, x + w * 2, 0);
      glow.addColorStop(0, "rgba(255,255,255,0)");
      glow.addColorStop(0.5, color);
      glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(x - w * 2, 36, w * 4, 180);
    }
  });
  studio.mapping = T.EquirectangularReflectionMapping;
  const metal = new T.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.48,
    roughness: 0.52,
    envMapIntensity: 0.75,
    envMap: studio,
    roughnessMap: brushed,
    bumpMap: brushed,
    bumpScale: 0.012,
  });
  const darkMetal = new T.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.24,
    roughness: 0.72,
    envMap: studio,
    envMapIntensity: 0.26,
    roughnessMap: powder,
    bumpMap: powder,
    bumpScale: 0.008,
  });
  const fanMat = new T.MeshStandardMaterial({
    color: 0x7f8c91,
    metalness: 0.68,
    roughness: 0.32,
  });
  const hubMat = new T.MeshStandardMaterial({ color: 0x141b1e, roughness: 0.6 });
  const bladeMat = new T.MeshStandardMaterial({
    color: 0x58666c,
    metalness: 0.42,
    roughness: 0.48,
  });
  function addBox(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    roundedEdges = false,
    yaw = 0,
  ) {
    q.setFromAxisAngle(new T.Vector3(0, 1, 0), yaw);
    v.set(x, y, z);
    s.set(w, h, d);
    boxes.push({ matrix: matrix.compose(v, q, s).clone(), color: new T.Color(color), rounded: roundedEdges });
  }
  function instanced(
    geometry: T.BufferGeometry,
    material: T.Material,
    items: { matrix: T.Matrix4; color?: T.Color }[],
  ) {
    const mesh = new T.InstancedMesh(geometry, material, items.length);
    items.forEach((item, i) => {
      mesh.setMatrixAt(i, item.matrix);
      if (item.color) mesh.setColorAt(i, item.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = mesh.receiveShadow = true;
    world.add(mesh);
    return mesh;
  }
  function point(side: number, z: number, lx: number, ly: number, lz: number) {
    const yaw = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    const x = side * 4.05 + lx * Math.cos(yaw) + lz * Math.sin(yaw);
    const depth = z - lx * Math.sin(yaw) + lz * Math.cos(yaw);
    return [x, ly, depth, yaw] as const;
  }
  function hardware(
    side: number,
    z: number,
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    color: string,
    bevel = false,
  ) {
    const [x, y, depth, yaw] = point(side, z, lx, ly, lz);
    addBox(x, y, depth, w, h, d, color, bevel, yaw);
  }
  function hardwarePoint(side: number, z: number, lx: number, ly: number, lz: number) {
    return point(side, z, lx, ly, lz);
  }
  // Raised access floor, service plenum edge, and modular anti-slip panels.
  addBox(0, -0.22, -12.5, 11.2, 0.42, 29, "#172126", true);
  addBox(0, -0.015, -12.5, 11, 0.035, 28.8, "#566067");
  addBox(0, 0.008, -12.5, 10.8, 0.028, 28.6, "#303b40");
  const concrete = drawing(256, 256, (ctx) => {
    ctx.fillStyle = "#9b9d98";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3600; i++) {
      const x = (i * 97) % 256;
      const y = (i * 151 + Math.floor(i / 17) * 23) % 256;
      const value = 70 + ((i * 31) % 100);
      ctx.fillStyle = `rgba(${value},${value},${value},0.15)`;
      ctx.fillRect(x, y, 1 + (i % 3), 1);
    }
    ctx.fillStyle = "rgba(34,40,39,0.16)";
    ctx.fillRect(126, 0, 2, 256);
    ctx.fillRect(0, 126, 256, 2);
  });
  concrete.colorSpace = T.SRGBColorSpace;
  concrete.wrapS = concrete.wrapT = T.RepeatWrapping;
  concrete.repeat.set(5, 14);
  const concreteRoughness = concrete.clone();
  concreteRoughness.colorSpace = T.NoColorSpace;
  const floor = new T.Mesh(
    new T.PlaneGeometry(10.8, 28.5),
    new T.MeshStandardMaterial({
      color: 0xb0b3ae,
      map: concrete,
      roughnessMap: concreteRoughness,
      bumpMap: concrete,
      bumpScale: 0.026,
      roughness: 0.88,
      metalness: 0.08,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.026, -12.5);
  floor.receiveShadow = true;
  world.add(floor);
  for (let z = -0.5; z >= -26.5; z -= 2) {
    addBox(0, 0.03, z, 10.7, 0.012, 0.018, "#819093");
    addBox(0, 0.035, z, 10.7, 0.007, 0.045, "#222d31");
  }
  for (let x = -4; x <= 4; x += 2) {
    addBox(x, 0.031, -12.5, 0.014, 0.004, 27.8, "#737a78");
    for (let z = -0.8; z > -27; z -= 4)
      addBox(x + 0.035, 0.035, z, 0.026, 0.008, 0.018, "#aaa9a0", true);
  }
  // Structural walls, sealed ceiling and service bulkheads.
  addBox(-5.45, 1.95, -13, 0.18, 4, 29, "#293439", true);
  addBox(5.45, 1.95, -13, 0.18, 4, 29, "#293439", true);
  addBox(0, 3.98, -13, 10.95, 0.16, 29, "#202a2e", true);
  // Sealed service bulkhead and double acoustic door at the far end.
  addBox(0, 1.95, -28.65, 10.9, 3.9, 0.24, "#30383a", true);
  addBox(0, 3.82, -28.47, 4.45, 0.16, 0.12, "#88908d", true);
  for (const side of [-1, 1]) {
    addBox(side * 0.91, 1.82, -28.43, 1.72, 3.25, 0.13, "#48504f", true);
    addBox(side * 0.91, 1.82, -28.345, 1.48, 3.02, 0.025, "#343d3e", true);
    addBox(side * 0.91, 1.82, -28.326, 0.72, 2.56, 0.018, "#3d4647", true);
    addBox(side * 1.48, 1.75, -28.31, 0.1, 0.44, 0.045, "#a4a49a", true);
    for (const y of [0.38, 3.25])
      addBox(side * 1.57, y, -28.32, 0.045, 0.07, 0.055, "#c1bda9", true);
  }
  addBox(-2.05, 1.36, -28.31, 0.28, 0.46, 0.06, "#20282a", true);
  addBox(-2.05, 1.45, -28.27, 0.12, 0.09, 0.012, "#87a99a", true);
  for (let key = 0; key < 6; key++)
    addBox(-2.1 + (key % 3) * 0.05, 1.3 - Math.floor(key / 3) * 0.07, -28.26, 0.018, 0.018, 0.012, "#afb6ae", true);
  addBox(0, 0.16, -28.35, 4, 0.12, 0.4, "#596260", true);
  addBox(0, 3.65, -28.28, 1.08, 0.13, 0.04, "#d1c6a4", true);
  for (const z of [-0.7, -8.4, -16.1, -23.8]) {
    addBox(0, 3.55, z, 10.7, 0.12, 0.16, "#596367", true);
    for (const x of [-5.2, 5.2]) addBox(x, 1.95, z, 0.18, 3.9, 0.22, "#586267", true);
  }
  // Ceiling cable ladders, cross-members and perforated cable-support rails.
  for (const x of [-1.2, 1.2]) {
    addBox(x, 3.63, -13, 0.075, 0.08, 28, "#839095", true);
    for (let z = -0.6; z >= -26; z -= 0.72)
      addBox(x, 3.59, z, 2.5, 0.045, 0.045, "#69767b", true);
  }
  // Cabinet shells and detailed hot-swap equipment on both sides of the aisle.
  const rackZ = [-2.1, -6.8, -11.5, -16.2, -20.9, -25.6];
  for (const side of [-1, 1]) {
    for (let rack = 0; rack < rackZ.length; rack++) {
      const z = rackZ[rack];
      const rackId = rackPositions.length / 3;
      rackPositions.push(side, z, rackId);
      hardware(side, z, 0, 1.78, 0, 1.54, 3.42, 1.48, "#141b1e", true);
      // Front/rear uprights and rack-unit rails, finished with recessed fasteners.
      for (const lx of [-0.72, 0.72]) {
        hardware(side, z, lx, 1.78, 0.76, 0.07, 3.28, 0.09, "#778287", true);
        hardware(side, z, lx, 1.78, -0.72, 0.055, 3.24, 0.07, "#48555a", true);
        for (let u = 0; u < 28; u++)
          hardware(side, z, lx, 0.32 + u * 0.108, 0.815, 0.026, 0.035, 0.018, "#aab1ad", false);
      }
      // Cabinet side skins have inset service panels, stamped louvers and
      // access fasteners; these are visible in the long aisle perspective.
      for (const lx of [-0.776, 0.776]) {
        hardware(side, z, lx, 1.79, 0, 0.028, 2.83, 1.2, "#20292d", true);
        hardware(side, z, lx + Math.sign(lx) * 0.018, 1.8, 0, 0.012, 2.54, 0.94, "#303b3f", true);
        for (let vent = 0; vent < 18; vent++)
          hardware(side, z, lx + Math.sign(lx) * 0.027, 0.69 + vent * 0.128, 0, 0.01, 0.022, 0.82, "#12191c", true);
        for (const end of [-0.49, 0.49])
          for (const yy of [0.43, 3.12])
            hardware(side, z, lx + Math.sign(lx) * 0.035, yy, end, 0.012, 0.026, 0.026, "#aeb4b0", true);
      }
      // Layered bezel and individually mounted server trays.
      hardware(side, z, 0, 3.42, 0.73, 1.43, 0.08, 1.35, "#4c575b", true);
      hardware(side, z, 0, 0.14, 0.73, 1.43, 0.08, 1.35, "#4c575b", true);
      for (let u = 0; u < 14; u++) {
        const y = 0.32 + u * 0.216;
        const shellColor = u % 5 === 0 ? "#526065" : "#303b40";
        hardware(side, z, 0, y, 0.79, 1.29, 0.19, 0.12, shellColor, true);
        hardware(side, z, 0, y + 0.009, 0.858, 1.18, 0.148, 0.022, "#101719", true);
        // Parallel intake/exhaust slots are real recessed-scale geometry.
        for (let slot = 0; slot < 13; slot++)
          hardware(side, z, -0.49 + slot * 0.052, y, 0.873, 0.012, 0.086, 0.009, "#647176", false);
        for (let led = 0; led < 2; led++)
          hardware(side, z, 0.48 + led * 0.045, y, 0.881, 0.018, 0.018, 0.012,
            (rack + u + led) % 7 === 0 ? "#d4a35d" : "#8eb8a5", false);
        // Fan assemblies: rings and five blades are batched into shared instances.
        if (u % 3 === 1) {
          for (const lx of [-0.34, 0.34]) {
            const [x, yy, depth, yaw] = hardwarePoint(side, z, lx, y, 0.89);
            const rot = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw);
            fanMatrices.push(new T.Matrix4().compose(new T.Vector3(x, yy, depth), rot, new T.Vector3(0.031, 0.031, 0.031)));
            hubMatrices.push(new T.Matrix4().compose(new T.Vector3(x + Math.sin(yaw) * 0.003, yy, depth + Math.cos(yaw) * 0.003), rot, new T.Vector3(0.0065, 0.0065, 0.0065)));
            for (let blade = 0; blade < 5; blade++) {
              const bladeQ = rot.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), blade * Math.PI / 5));
              bladeMatrices.push(new T.Matrix4().compose(new T.Vector3(x, yy, depth + 0.004), bladeQ, new T.Vector3(0.003, 0.048, 0.0015)));
            }
          }
        }
      }
      // Switch/PDU rails and tactile port/connector modules.
      hardware(side, z, 0, 2.99, 0.91, 1.25, 0.18, 0.16, "#59666a", true);
      for (let port = 0; port < 24; port++) {
        const lx = -0.54 + port * 0.047;
        hardware(side, z, lx, 2.99, 1.0, 0.027, 0.055, 0.018, "#111719", true);
        if (port % 4 === 0)
          hardware(side, z, lx, 3.07, 1.005, 0.014, 0.014, 0.012, "#92b9a5");
      }
      hardware(side, z, side < 0 ? -0.61 : 0.61, 1.78, 0.88, 0.075, 2.55, 0.1, "#1b2428", true);
      for (let pdu = 0; pdu < 10; pdu++)
        hardware(side, z, side < 0 ? -0.61 : 0.61, 0.72 + pdu * 0.23, 0.94, 0.03, 0.065, 0.016,
          pdu % 3 === 0 ? "#a0b4b2" : "#596a70", true);
      // Perforated door frame is offset into the aisle; the open grille keeps
      // the server fronts visible instead of hiding them behind a solid slab.
      for (const lx of [-0.73, 0.73]) hardware(side, z, lx, 1.78, 0.98, 0.055, 3.25, 0.07, "#889397", true);
      for (const y of [0.18, 3.38]) hardware(side, z, 0, y, 0.98, 1.5, 0.06, 0.07, "#889397", true);
      for (const lx of [-0.68, 0.68])
        for (let fastener = 0; fastener < 12; fastener++)
          hardware(side, z, lx, 0.32 + fastener * 0.26, 0.997, 0.024, 0.024, 0.014, "#c0c2ba", true);
    }
  }
  // In-row overhead power and fiber bundles. Curved tube runs follow the rack
  // edges and drop into each cabinet; only a handful of shared-material tubes.
  const cableColors = [0x9b6b43, 0x526c78, 0x687f71, 0x242c30];
  for (let cable = 0; cable < 8; cable++) {
    const side = cable < 4 ? -1 : 1;
    const offset = (cable % 4) * 0.07;
    const pts = [
      new T.Vector3(side * (1.5 + offset), 3.35, -0.8),
      new T.Vector3(side * (2.5 + offset), 3.32, -4),
      new T.Vector3(side * (3.17 + offset), 3.2, -8),
      new T.Vector3(side * (3.17 + offset), 2.7, -8.5),
      new T.Vector3(side * (3.17 + offset), 2.25, -9.15),
    ];
    const curve = new T.CatmullRomCurve3(pts);
    const wire = new T.Mesh(
      new T.TubeGeometry(curve, 48, cable % 4 === 0 ? 0.027 : 0.014, 6, false),
      new T.MeshStandardMaterial({ color: cableColors[cable % 4], roughness: 0.74, metalness: 0.12 }),
    );
    wire.castShadow = true;
    world.add(wire);
  }
  // Soft contact occlusion is baked into one batched transparent decal layer,
  // so rack feet sit into the floor without a costly full-screen AO pass.
  const contact = drawing(128, 128, (ctx) => {
    const gradient = ctx.createRadialGradient(64, 64, 5, 64, 64, 63);
    gradient.addColorStop(0, "rgba(4,8,10,0.54)");
    gradient.addColorStop(0.52, "rgba(5,9,11,0.22)");
    gradient.addColorStop(1, "rgba(6,10,12,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  });
  const shadowInstances = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: contact, transparent: true, depthWrite: false, toneMapped: false }),
    rackPositions.length / 3,
  );
  for (let i = 0; i < rackPositions.length; i += 3) {
    const side = rackPositions[i];
    const z = rackPositions[i + 1];
    const shadowMatrix = new T.Matrix4()
      .makeRotationX(-Math.PI / 2)
      .scale(new T.Vector3(2.45, 2.05, 1))
      .setPosition(side * 4.05, 0.045, z);
    shadowInstances.setMatrixAt(i / 3, shadowMatrix);
  }
  shadowInstances.instanceMatrix.needsUpdate = true;
  world.add(shadowInstances);
  // Cold-aisle floor drains and raised grille panels.
  for (let z = -2; z >= -25; z -= 4.6) {
    addBox(0, 0.025, z, 0.9, 0.022, 1.35, "#101619", true);
    for (let slot = 0; slot < 12; slot++)
      addBox(-0.38 + slot * 0.069, 0.039, z, 0.018, 0.008, 1.22, "#8a9696", true);
  }
  // Photometric-looking ceiling fixtures: emissive diffuser plus restrained
  // point lights so cabinets receive real illumination and soft value contrast.
  for (const z of [-2.3, -7, -11.7, -16.4, -21.1, -25.8]) {
    const fixture = new T.Mesh(
      new RoundedBoxGeometry(0.34, 0.075, 2.55, 2, 0.035),
      new T.MeshStandardMaterial({ color: 0xd9e1df, emissive: 0x59645d, emissiveIntensity: 0.5, roughness: 0.32 }),
    );
    fixture.position.set(0, 3.72, z);
    world.add(fixture);
    const light = new T.PointLight(z < -13 ? 0xffe7cc : 0xd5e7f1, 2.15, 8, 2);
    light.position.set(0, 3.35, z);
    world.add(light);
  }
  for (const side of [-1, 1]) {
    for (const z of [-4.5, -13.9, -23.3]) {
      const rackFill = new T.PointLight(side < 0 ? 0xd7e6ed : 0xe9ddc9, 1.7, 5.8, 2);
      rackFill.position.set(side * 3.13, 2.45, z);
      world.add(rackFill);
    }
  }
  for (const side of [-1, 1]) {
    for (let z = -0.7; z >= -26; z -= 4.7) {
      const wallWash = new T.Mesh(
        new T.BoxGeometry(0.045, 1.9, 0.13),
        new T.MeshStandardMaterial({ color: 0x68716c, emissive: 0x18211d, emissiveIntensity: 0.35, roughness: 0.5 }),
      );
      wallWash.position.set(side * 5.28, 2.65, z);
      world.add(wallWash);
    }
  }
  // Instanced physical components grouped by bevel profile and finish.
  for (const profile of [false, true]) {
    const items = boxes.filter((item) => item.rounded === profile).map((item) => ({ matrix: item.matrix, color: item.color }));
    instanced(profile ? rounded : unit, profile ? metal : darkMetal, items);
  }
  const fan = new T.InstancedMesh(new T.TorusGeometry(1, 0.12, 5, 16), fanMat, fanMatrices.length);
  fanMatrices.forEach((m, i) => fan.setMatrixAt(i, m));
  fan.castShadow = true;
  world.add(fan);
  const hubs = new T.InstancedMesh(new T.CircleGeometry(1, 12), hubMat, hubMatrices.length);
  hubMatrices.forEach((m, i) => hubs.setMatrixAt(i, m));
  world.add(hubs);
  instanced(new T.BoxGeometry(1, 1, 1), bladeMat, bladeMatrices.map((m) => ({ matrix: m })));
  // Area illumination, cooler fill and warm practical accent; no bloom pass.
  const key = new T.DirectionalLight(0xe7eee9, 1.1);
  key.position.set(-3, 7, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.00025;
  world.add(key, new T.HemisphereLight(0xd8e2df, 0x283033, 1.25));
  const tags = [0, 1, 2].map(rackTag);
  tags.forEach((tag) => world.add(tag));
  const stats = { meshes: 0, instancedMeshes: 0, instances: 0, triangles: 0 };
  world.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    stats.meshes++;
    if (object instanceof T.InstancedMesh) {
      stats.instancedMeshes++;
      stats.instances += object.count;
    }
    const geometry = object.geometry;
    stats.triangles += ((geometry.index?.count ?? geometry.attributes.position.count) / 3) *
      (object instanceof T.InstancedMesh ? object.count : 1);
  });
  world.userData.stats = stats;
  world.userData.loaded = true;
  return { world, tags, animate: () => {} };
}
export function scenery(hall: boolean) {
  const world = new T.Group();
  const map = new T.TextureLoader().load(
    hall ? "/aisle.webp" : "/station.webp",
    () => {
      world.userData.loaded = true;
      invalidate();
    },
  );
  map.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry(1, 1, 256, 144);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = 1 - uv.getY(i);
    if (hall) position.setXYZ(i, ...aislePoint(u, v));
    else {
      const hill = T.MathUtils.smoothstep(v + 0.65 * u, 0.78, 0.96);
      const d = 22 - hill * 13 - T.MathUtils.smoothstep(v, 0.71, 1) * 5;
      position.setXYZ(i, (u - 0.5) * aspect * d, (0.5 - v) * d, -d);
    }
  }
  world.add(new T.Mesh(geo, new T.MeshBasicMaterial({ map })));
  const n = hall ? 270 : 850;
  const points = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const z = -(Math.random() * 3 + 0.68);
    const x = (Math.random() - 0.5) * -z * aspect,
      y = (Math.random() - 0.5) * -z;
    points.set(
      [x, y, z, x + (hall ? 0 : 0.006), y + (hall ? 0.002 : 0.028), z],
      i * 6,
    );
  }
  const drops = new T.BufferGeometry();
  drops.setAttribute("position", new T.BufferAttribute(points, 3));
  world.add(
    new T.LineSegments(
      drops,
      new T.LineBasicMaterial({
        color: hall ? 0xffebbc : 0xd4f3ff,
        transparent: true,
        opacity: hall ? 0.41 : 0.12,
        depthWrite: false,
      }),
    ),
  );
  function animate(dt: number) {
    for (let i = 0; i < points.length; i += 6) {
      const dy = (hall ? 0.036 : -1.34) * dt;
      points[i + 1] += dy;
      points[i + 4] += dy;
      if (Math.abs(points[i + 1]) > -0.52 * points[i + 2]) {
        const y = points[i + 2] * (hall ? 0.49 : -0.49);
        points[i + 1] = y;
        points[i + 4] = y + (hall ? 0.002 : 0.028);
      }
    }
    drops.attributes.position.needsUpdate = true;
  }
  const tags = hall ? [0, 1, 2].map(rackTag) : [];
  tags.forEach((t) => world.add(t));
  return { world, animate, tags };
}
