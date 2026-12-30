import { useEffect, useRef } from "react";

type Drop = {
  x: number;
  y: number;
  length: number;
  speed: number;
  alpha: number;
};

const random = (min: number, max: number) => min + Math.random() * (max - min);

/** Landing-only weather treatment. The transparent canvas is decorative and
 * pointer-inert; unmounting the entry screen releases its RAF and listeners. */
export default function Weather({ motion }: { motion: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !host || !ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let previous = 0;
    let visible = true;
    let flashStart = -1;
    let nextFlash = performance.now() + random(14000, 28000);
    let rainStrength = 0.72;
    let targetStrength = 0.72;
    let nextStrengthChange = performance.now() + random(8000, 16000);
    let drops: Drop[][] = [];

    const createDrops = (count: number, layer: number): Drop[] =>
      Array.from({ length: count }, () => ({
        x: random(0, width),
        y: random(-height, height),
        length: random(7 + layer * 5, 15 + layer * 12),
        speed: random(240 + layer * 125, 390 + layer * 190),
        alpha: random(0.15, 0.38 + layer * 0.11),
      }));

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, width < 600 ? 1.15 : 1.45);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const areaScale = Math.min(1, (width * height) / (1440 * 900));
      const base = width < 600 ? 175 : 520;
      drops = [0, 1, 2].map((layer) =>
        createDrops(Math.max(32, Math.round(base * areaScale * [0.42, 0.34, 0.24][layer])), layer),
      );
      drawStill();
    };

    const drawStill = () => {
      ctx.clearRect(0, 0, width, height);
      // Fixed fine rain remains visible with reduced motion, but never moves.
      for (const layer of drops) {
        ctx.beginPath();
        for (const drop of layer) {
          ctx.moveTo(drop.x, drop.y);
          ctx.lineTo(drop.x - 1.8, drop.y + drop.length * 0.72);
        }
        ctx.strokeStyle = "rgba(207,225,232,0.17)";
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }
    };

    const drawMist = (time: number, strength: number) => {
      const drift = Math.sin(time * 0.000035) * width * 0.07;
      for (let band = 0; band < 3; band++) {
        const x = width * (0.2 + band * 0.29) + drift * (band % 2 ? -1 : 1);
        const y = height * (0.79 + band * 0.045);
        const mist = ctx.createRadialGradient(x, y, 0, x, y, width * 0.34);
        mist.addColorStop(0, `rgba(179,199,203,${0.036 * strength})`);
        mist.addColorStop(0.54, `rgba(153,174,181,${0.018 * strength})`);
        mist.addColorStop(1, "rgba(153,174,181,0)");
        ctx.fillStyle = mist;
        ctx.fillRect(0, height * 0.62, width, height * 0.38);
      }
    };

    const drawLightning = (time: number, strength: number) => {
      if (flashStart < 0 && time >= nextFlash) flashStart = time;
      if (flashStart < 0) return;
      const age = time - flashStart;
      if (age > 620) {
        flashStart = -1;
        nextFlash = time + random(16000, 34000);
        return;
      }
      const envelope = age < 55 ? age / 55 : Math.exp(-(age - 55) / 145);
      const power = Math.max(0, envelope) * 0.18 * strength;
      if (power < 0.003) return;

      // Diffuse sky glow and a thin, branching bolt stay distant and restrained.
      const glow = ctx.createRadialGradient(width * 0.7, height * 0.26, 0, width * 0.7, height * 0.26, width * 0.42);
      glow.addColorStop(0, `rgba(221,233,239,${power * 0.42})`);
      glow.addColorStop(1, "rgba(221,233,239,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height * 0.66);

      const originX = width * 0.68;
      const originY = height * 0.12;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX - width * 0.025, height * 0.2);
      ctx.lineTo(originX + width * 0.012, height * 0.25);
      ctx.lineTo(originX - width * 0.018, height * 0.34);
      ctx.strokeStyle = `rgba(225,237,242,${power * 2.8})`;
      ctx.lineWidth = 1.15;
      ctx.shadowColor = "rgba(211,229,238,0.5)";
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;
    };

    const render = (time: number) => {
      frame = 0;
      if (!visible || document.visibilityState === "hidden") return;
      const dt = Math.min(0.04, Math.max(0, (time - (previous || time)) / 1000));
      previous = time;
      ctx.clearRect(0, 0, width, height);

      if (!motion) {
        drawStill();
        return;
      }

      if (time >= nextStrengthChange) {
        targetStrength = random(0.53, 1);
        nextStrengthChange = time + random(7000, 15000);
      }
      rainStrength += (targetStrength - rainStrength) * Math.min(1, dt * 0.09);
      drawMist(time, rainStrength);
      drawLightning(time, rainStrength);

      const wind = 62;
      drops.forEach((layer, layerIndex) => {
        const foreground = layerIndex === 2;
        const streaks = Array.from({ length: 4 }, () => [] as Drop[]);
        for (const drop of layer) {
          drop.x -= wind * dt;
          drop.y += drop.speed * dt;
          if (drop.y > height + drop.length || drop.x < -20) {
            drop.x = random(0, width + 80);
            drop.y = random(-height * 0.35, -drop.length);
            drop.length = random(7 + layerIndex * 5, 15 + layerIndex * 12);
            drop.speed = random(240 + layerIndex * 125, 390 + layerIndex * 190);
            drop.alpha = random(0.15, 0.38 + layerIndex * 0.11);
          }
          const opacityBand = Math.max(0, Math.min(3, Math.floor((drop.alpha - 0.12) * 6.2)));
          streaks[opacityBand].push(drop);
        }
        streaks.forEach((band, index) => {
          if (!band.length) return;
          ctx.beginPath();
          for (const drop of band) {
            ctx.moveTo(drop.x, drop.y);
            ctx.lineTo(drop.x - drop.length * 0.075, drop.y + drop.length);
          }
          const opacity = (0.12 + index * 0.075) * rainStrength;
          ctx.strokeStyle = foreground
            ? `rgba(215,231,239,${opacity})`
            : `rgba(190,213,224,${opacity * 0.74})`;
          ctx.globalAlpha = foreground ? 0.85 : 0.72;
          ctx.lineWidth = 0.52 + layerIndex * 0.16 + index * 0.09;
          if (foreground) {
            ctx.shadowColor = "rgba(201,223,235,0.26)";
            ctx.shadowBlur = 2.5;
          }
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.globalAlpha = 1;
        });
      });

      frame = requestAnimationFrame(render);
    };

    const onVisibility = () => {
      visible = document.visibilityState !== "hidden";
      if (!visible && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (visible && motion && !frame) {
        previous = 0;
        frame = requestAnimationFrame(render);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (visible && motion && !frame) {
        previous = 0;
        frame = requestAnimationFrame(render);
      }
    });
    observer.observe(host);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    document.addEventListener("visibilitychange", onVisibility);
    resize();
    if (motion && visible) frame = requestAnimationFrame(render);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      ctx.clearRect(0, 0, width, height);
    };
  }, [motion]);

  return <canvas ref={ref} className="arrival-weather" aria-hidden="true" />;
}
