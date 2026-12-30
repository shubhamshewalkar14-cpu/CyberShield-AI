import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree, invalidate } from "@react-three/fiber";
import * as T from "three";
import { site, sitePins, type Point } from "./site";
import { disk, diskPins } from "./disk";
import { scenery, hallTargets, vault, vaultTargets } from "./plates";

export type View = {
  turn: number;
  pitch: number;
  zoom: number;
  pan: number;
  height: number;
};
export function initial(): View {
  return { turn: 0, pitch: 0, zoom: 1, pan: 0, height: 0 };
}
type Params = {
  kind: string;
  work: boolean;
  focus: number;
  motion: boolean;
  links: boolean;
  spread: number;
  view: View;
  quality?: "low" | "balanced" | "high";
  vaultModel?: boolean;
  onFailure?: () => void;
};
const clamp = T.MathUtils.clamp;
function dispose(group: T.Group) {
  const resources = new Set<
    T.Material | T.BufferGeometry | T.Texture | T.LightShadow
  >();
  group.traverse((o) => {
    if (o instanceof T.InstancedMesh) o.dispose();
    if (o instanceof T.Mesh || o instanceof T.Line) {
      resources.add(o.geometry);
      for (const m of [o.material].flat()) {
        resources.add(m);
        for (const texture of [
          m.map,
          m.envMap,
          m.bumpMap,
          m.normalMap,
          m.roughnessMap,
          m.metalnessMap,
          m.aoMap,
          m.emissiveMap,
        ]) {
          if (texture) resources.add(texture);
        }
      }
    }
    if (o instanceof T.DirectionalLight) resources.add(o.shadow);
  });
  resources.forEach((r) => r.dispose());
}
function ContextLoss({ onFailure }: { onFailure?: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    if (!onFailure) return;
    const onLost = (event: Event) => { event.preventDefault(); onFailure(); };
    gl.domElement.addEventListener("webglcontextlost", onLost);
    return () => gl.domElement.removeEventListener("webglcontextlost", onLost);
  }, [gl, onFailure]);
  return null;
}
function Rendering({ kind, work, focus, motion, links, spread, view, vaultModel }: Params) {
  const a = kind === "a",
    b = kind === "b",
    c = kind === "c",
    modeledVault = b && vaultModel === true;
  const model = useMemo(
    () => {
      if (c) return disk();
      if (a && work) return site();
      if (modeledVault) {
        try {
          return vault();
        } catch {
          // Keep the original, locally bundled photo-projected aisle available
          // as a recovery path while the modeled environment is exercised.
          return scenery(true);
        }
      }
      return scenery(false);
    },
    [kind, a && work, modeledVault],
  );
  const smooth = useRef({
    ...initial(),
    depth: 0,
    look: new T.Vector3(),
    time: 0,
    snap: true,
  });
  useEffect(() => () => dispose(model.world), [model]);
  useEffect(() => invalidate());
  useFrame(({ camera, size: { width: w, height: h }, gl }, delta) => {
    const narrow = w / h <= 1,
      dt = Math.min(delta, 0.08),
      s = smooth.current;
    // Deep Vault's perspective inspection was noticeably slower to settle
    // than the other rooms. Keep this tuning local to the modeled server hall.
    const cameraFollowRate = modeledVault ? 12 : 7;
    let pending = false;
    function mix(from: number, to: number) {
      if (!motion || s.snap || Math.abs(from - to) < 0.0001) return to;
      pending = true;
      return T.MathUtils.lerp(from, to, 1 - Math.exp(-cameraFollowRate * dt));
    }
    const follow = (aim: T.Vector3) => {
      const gap = s.look.distanceTo(aim);
      if (gap > 0) s.look.lerp(aim, mix(0, gap) / gap);
    };
    if (motion) s.time += dt;
    const drift = motion ? Math.sin(s.time * 0.22) : 0;
    s.turn = mix(s.turn, view.turn);
    s.pitch = mix(s.pitch, view.pitch);
    s.zoom = mix(s.zoom, view.zoom);
    s.pan = mix(s.pan, view.pan);
    s.height = mix(s.height, view.height);
    const cam = camera as T.PerspectiveCamera | T.OrthographicCamera;
    const anchor = focus !== -1;
    let pins: Point[] = [];
    if ("animate" in model && cam instanceof T.PerspectiveCamera) {
      const productMobile = narrow && view.height > 0;
      if (motion) model.animate(dt);
      const aspect = w / h,
        fit = Math.min(1, 1672 / 941 / aspect);
      cam.fov = modeledVault
        ? productMobile
          ? work && anchor
            ? 59
            : 76
          : work && anchor
            ? 52
            : 64
        : productMobile
          ? 72
          : (2 * Math.atan(0.5 * fit) * 180) / Math.PI;
      cam.aspect = aspect;
      if (modeledVault) {
        pins = vaultTargets();
        model.tags.forEach((tag, i) => {
          const [x, y, z] = pins[i];
          tag.visible = work && anchor && i === focus;
          tag.position.set(x - 0.38, y + 0.16, z);
          tag.rotation.y = Math.PI / 2;
          tag.scale.setScalar(0.62);
        });
        const target = anchor ? pins[focus] : null;
        const aim = target
          ? new T.Vector3(target[0], target[1], target[2])
          : new T.Vector3(0, 1.42, -13.2);
        const distance = target ? 4.65 / s.zoom : 17.8 / s.zoom;
        const verticalShift = productMobile
          ? (view.height / h) * 2 * distance * Math.tan(T.MathUtils.degToRad(cam.fov / 2))
          : 0;
        aim.y -= verticalShift;
        follow(aim);
        const orbit = s.turn + drift * (work ? 0 : 0.025);
        const desiredX = target
          ? target[0] + Math.sin(orbit) * 1.9 + 2.4
          : Math.sin(orbit) * 1.1;
        const desiredY = target ? aim.y + 0.72 + s.pitch : aim.y + 1.13 + s.pitch;
        const desiredZ = target ? target[2] + Math.cos(orbit) * distance : 4.4;
        cam.position.set(
          mix(cam.position.x, desiredX),
          mix(cam.position.y, desiredY),
          mix(cam.position.z, desiredZ),
        );
        cam.lookAt(s.look);
        cam.rotateX(productMobile ? -0.14 : -0.055);
      } else if (b) {
        pins = hallTargets(aspect);
        model.tags.forEach((tag, i) => {
          tag.visible = work;
          const [x, y, z] = pins[i];
          tag.position.set(x * 0.91, y - (narrow ? 0.73 : 0.34), z);
          tag.scale.setScalar(0.77);
        });
        const target = anchor ? pins[focus] : null;
        s.depth = mix(
          s.depth,
          work
            ? target
              ? Math.min(2.05, -target[2] * 0.45)
              : 0.77
            : 0.06 + drift * 0.043,
        );
        const step = s.depth + (work ? clamp((s.zoom - 1) * 2, -0.32, 1.1) : 0);
        const x = target ? target[0] * 0.3 : 0;
        const aim = target
          ? new T.Vector3(target[0] * 0.87, target[1], target[2])
          : new T.Vector3(0, -step * 0.177, -8);
        const desiredZoom =
          (work ? (productMobile ? 0.94 : 1.26) : 1.04) * (anchor ? 1.13 : 1);
        const verticalShift = productMobile
          ? (view.height / h) * 2 * step * Math.tan(T.MathUtils.degToRad(cam.fov / 2)) / desiredZoom
          : 0;
        aim.y -= verticalShift;
        follow(aim);
        cam.position.set(mix(cam.position.x, x), -step * 0.177 - verticalShift, -step);
        cam.lookAt(s.look);
        cam.rotateY(-s.turn * (work ? 0.46 : 0.05));
        cam.rotateX(s.pitch * (work ? 0.28 : 0.045));
        if (productMobile) cam.rotateX(-0.34);
        cam.zoom = mix(cam.zoom, desiredZoom);
      } else {
        cam.position.set(
          drift * 0.036 + s.turn * 0.17,
          s.pitch * 0.2,
          -0.12 - 0.038 * drift,
        );
        cam.rotation.set(0, 0, 0);
        cam.zoom = 1.027;
        if (narrow) cam.setViewOffset(w, h, w * 0.32, 0, w, h);
        else cam.clearViewOffset();
      }
      if (model.world.userData.loaded) {
        gl.domElement.dataset.ready = "yes";
        if (model.world.userData.stats) {
          gl.domElement.dataset.geometryStats = JSON.stringify(model.world.userData.stats);
        }
      }
    } else if (cam instanceof T.OrthographicCamera) {
      cam.left = -w / 2;
      cam.right = w / 2;
      cam.top = h / 2;
      cam.bottom = -h / 2;
      if ("layers" in model) {
        const gap = work ? spread : 1.02;
        const heights = [
          -1.34 * gap - 0.42,
          -0.46 * gap,
          0.28 * gap + 0.32,
          1.28 * gap + 0.57,
        ];
        model.layers.forEach((layer, i) => {
          layer.position.y = mix(
            layer.position.y,
            heights[i] + (anchor && i > [0, 2, 3][focus] ? 11 : 0),
          );
        });
        pins = diskPins.map(([x, y, z], i) => [
          x,
          y + model.layers[[0, 2, 3][i]].position.y,
          z,
        ]);
      }
      if ("route" in model) {
        pins = sitePins;
        model.route.visible = links;
      }
      const yaw = (a ? 0.57 : -0.64) + s.turn + (work ? 0 : drift * 0.078);
      const pitch = clamp((a ? 0.65 : 0.56) + s.pitch, 0.12, 1.43);
      const dest = new T.Vector3(
        ...(anchor ? pins[focus] : [0, a ? 0.59 : 0, 0]),
      );
      if (c && anchor) {
        dest.x = 0;
        dest.z = 0;
        dest.y = pins[focus][1] - 0.4;
      }
      follow(dest);
      cam.position
        .set(
          Math.sin(yaw) * Math.cos(pitch),
          Math.sin(pitch),
          Math.cos(yaw) * Math.cos(pitch),
        )
        .multiplyScalar(23)
        .add(s.look);
      cam.lookAt(s.look);
      const unit = a
        ? Math.min(w / (narrow ? 16.6 : 16.15), h / 13.8)
        : Math.min(
            w / (narrow ? 7.7 : work ? 11.7 : 12.3),
            h / (narrow ? (work ? 16 : 18.6) : work ? 11.65 : 10),
          );
      cam.zoom = mix(
        cam.zoom,
        unit *
          s.zoom *
          (anchor ? (a ? 1.78 : focus === 0 && !narrow ? 1.6 : 1.1) : 1),
      );
      const dx = a
        ? anchor && !narrow
          ? 0.127
          : 0
        : narrow
          ? 0
          : work
            ? 0.15
            : 0.197;
      const dy = narrow
        ? anchor
          ? 0.12
          : c && !work
            ? 0.191
            : c
              ? -0.043
              : 0.012
        : a
          ? 0.01
          : c && work
            ? 0.025
            : 0;
      cam.setViewOffset(w, h, w * dx + s.pan, h * dy + s.height, w, h);
      gl.domElement.dataset.ready = "yes";
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    if (model.world.userData.stats) {
      gl.domElement.dataset.geometryStats = JSON.stringify(model.world.userData.stats);
    }
    if (work) {
      const used: number[][] = [];
      const seq = [0, 1, 2].sort((i, j) =>
        i === focus ? -1 : j === focus ? 1 : 0,
      );
      for (const i of seq) {
        const el = document.getElementById("pin" + i);
        if (!el || !pins[i]) continue;
        const pt = new T.Vector3(...pins[i]).project(cam);
        const x = (pt.x + 1) * w * 0.5,
          y = (1 - pt.y) * h * 0.5;
        const outside =
          (anchor && i !== focus) ||
          x < 20 ||
          x > w - 20 ||
          y < 76 ||
          y > h - 65 ||
          pt.z > 1 ||
          pt.z < -1;
        const clash = used.some(
          ([u, v]) =>
            Math.abs(x - u) < (narrow ? 58 : 122) && Math.abs(y - v) < 54,
        );
        el.style.visibility = outside || clash ? "hidden" : "visible";
        if (!outside && !clash) used.push([x, y]);
        el.style.left = x + "px";
        el.style.top = y + "px";
      }
    }
    s.snap = false;
    if (pending || (motion && (!work || b))) invalidate();
  });
  return <primitive object={model.world} />;
}
export default function Scene(props: Params) {
  const { kind, work, view } = props;
  const quality = props.quality ?? "balanced";
  const hall = kind === "b",
    ortho = kind === "c" || (work && !hall);
  const drag = useRef<[number, number, boolean] | null>(null);
  return (
    <div
      className="scene"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = [e.clientX, e.clientY, e.button === 2 || e.shiftKey];
      }}
      onPointerUp={() => (drag.current = null)}
      onLostPointerCapture={() => (drag.current = null)}
      onPointerMove={(e) => {
        const pos = drag.current;
        if (!pos) return;
        invalidate();
        const dx = e.clientX - pos[0],
          dy = e.clientY - pos[1];
        if (pos[2] && ortho) {
          view.pan -= dx;
          view.height -= dy;
        } else {
          view.turn = ortho
            ? view.turn - dx * 0.007
            : clamp(
                view.turn - dx * (hall ? 0.0048 : 0.003),
                hall ? -0.34 : -0.5,
                hall ? 0.34 : 0.5,
              );
          view.pitch = clamp(
            view.pitch + dy * (hall ? 0.0065 : 0.005),
            ortho ? -0.48 : -0.23,
            ortho ? 0.75 : 0.23,
          );
        }
        drag.current = [e.clientX, e.clientY, pos[2]];
      }}
      onWheel={(e) => {
        invalidate();
        if (work) view.zoom = clamp(view.zoom - e.deltaY * (hall ? 0.0015 : 0.001), 0.85, 1.62);
      }}
    >
      <Canvas
        frameloop="demand"
        key={String(ortho)}
        orthographic={ortho}
        dpr={quality === "low" ? 1 : quality === "high" ? [1, 1.7] : [1, 1.35]}
        shadows={
          ((work && kind === "a") || kind === "b") && quality !== "low"
            ? "percentage"
            : false
        }
        camera={{ near: 0.01, far: 105, position: [0, 0, 0] }}
        gl={{
          antialias: true,
          alpha: true,
          toneMapping: T.ACESFilmicToneMapping,
          toneMappingExposure: 1.02,
        }}
      >
        <ContextLoss onFailure={props.onFailure} />
        <Rendering {...props} />
      </Canvas>
    </div>
  );
}
