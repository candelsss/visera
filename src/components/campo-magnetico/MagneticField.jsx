import { useEffect, useRef } from "react";

/**
 * MagneticField
 * A field of small particles (short "compass needle" lines, or repeated text)
 * that orbit the pointer in a spiral, like iron filings around a magnet.
 *
 * Usage:
 *   <div style={{ position: "relative", height: 600 }}>
 *     <MagneticField mode="lines" style={{ position: "absolute", inset: 0 }} />
 *     <h1 style={{ position: "relative" }}>Your content on top</h1>
 *   </div>
 */

const DEFAULTS = {
  mode: "lines",          // "lines" | "text"
  text: "Fe",             // used when mode === "text"
  density: 190,           // target particle count on a desktop-sized container
  radius: 260,            // pointer influence radius, in px
  attract: false,         // false = field lines push outward, true = pulls inward
  swirlStrength: 2.3,     // radians added to the angle at maximum proximity
  baseColor: "#5b1414",
  accentColor: "#2a0a0a",
  baseOpacity: 0.22,
  accentOpacityBoost: 0.55,
  lineLength: 13,
  lineWidth: 1.6,
  fontFamily: "'Oswald', sans-serif",
  fontSize: 11,
  avoidRects: [],         // [{ x, y, width, height }] in % of the container, kept sparse
  fillChance: 0.82,
  onBuild: null,          // (particleCount) => void — fires after the grid is (re)built
};

function hexToRgb(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export default function MagneticField(props) {
  const opts = { ...DEFAULTS, ...props };
  const {
    mode, text, density, avoidRects, fillChance,
    lineLength, lineWidth, fontFamily, fontSize,
    className, style, onBuild,
  } = opts;

  const hostRef = useRef(null);
  const liveRef = useRef(null);
  if (!liveRef.current) liveRef.current = {};
  Object.assign(liveRef.current, {
    radius: opts.radius,
    attract: opts.attract,
    swirlStrength: opts.swirlStrength,
    baseRGB: hexToRgb(opts.baseColor),
    accentRGB: hexToRgb(opts.accentColor),
    baseOpacity: opts.baseOpacity,
    accentOpacityBoost: opts.accentOpacityBoost,
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = { mouseX: -99999, mouseY: -99999, particles: [], raf: null };

    function inAvoidZone(xPct, yPct) {
      return avoidRects.some(
        (r) => xPct >= r.x && xPct <= r.x + r.width && yPct >= r.y && yPct <= r.y + r.height
      );
    }

    function makeParticle(x, y, w, h) {
      const el = document.createElement("div");
      el.style.position = "absolute";
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.style.pointerEvents = "none";
      el.style.willChange = "transform, opacity, background, color";

      const baseAngle = Math.random() * 360;

      if (mode === "text") {
        el.textContent = text;
        el.style.fontFamily = fontFamily;
        el.style.fontSize = fontSize + Math.random() * 3 + "px";
        el.style.fontWeight = "500";
        el.style.whiteSpace = "nowrap";
        el.style.userSelect = "none";
      } else {
        const len = lineLength * (0.7 + Math.random() * 0.6);
        el.style.width = len + "px";
        el.style.height = lineWidth + "px";
        el.style.borderRadius = lineWidth + "px";
        el.dataset.len = String(len);
      }

      host.appendChild(el);

      return {
        el,
        baseX: x,
        baseY: y,
        baseAngle,
        baseOpacity: liveRef.current.baseOpacity * (0.6 + Math.random() * 0.8),
        curX: 0, curY: 0, curRot: baseAngle, curAlpha: 0, curGlow: 0,
      };
    }

    function build() {
      host.innerHTML = "";
      state.particles = [];

      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      const target = w < 560 ? Math.round(density * 0.55) : density;
      const area = Math.max(w * h, 1);
      const cell = Math.sqrt(area / target);
      const cols = Math.ceil(w / cell) + 1;
      const rows = Math.ceil(h / cell) + 1;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = c * cell + cell * 0.5 + (Math.random() - 0.5) * cell * 0.6;
          const cy = r * cell + cell * 0.5 + (Math.random() - 0.5) * cell * 0.6;
          if (cx < -20 || cx > w + 20 || cy < -20 || cy > h + 20) continue;

          const xPct = (cx / w) * 100;
          const yPct = (cy / h) * 100;
          const chance = inAvoidZone(xPct, yPct) ? fillChance * 0.12 : fillChance;
          if (Math.random() > chance) continue;

          state.particles.push(makeParticle(cx, cy));
        }
      }

      if (typeof onBuild === "function") onBuild(state.particles.length);
    }

    function onMove(e) {
      const rect = host.getBoundingClientRect();
      state.mouseX = e.clientX - rect.left;
      state.mouseY = e.clientY - rect.top;
    }
    function onLeave() {
      state.mouseX = -99999;
      state.mouseY = -99999;
    }

    function tick() {
      const live = liveRef.current;
      const dir = live.attract ? -1 : 1;

      for (const p of state.particles) {
        const dx = p.baseX - state.mouseX;
        const dy = p.baseY - state.mouseY;
        const dist = Math.hypot(dx, dy);

        let targetOX = 0, targetOY = 0, targetRot = p.baseAngle, targetAlpha = p.baseOpacity, targetGlow = 0;

        if (dist < live.radius) {
          let factor = 1 - dist / live.radius;
          factor = Math.pow(factor, 1.15);
          const angle = Math.atan2(dy, dx);
          const swirl = angle + dir * factor * live.swirlStrength;
          const pull = live.attract ? dist * (1 - factor * 0.45) : dist * (1 + factor * 0.55);
          const nx = state.mouseX + Math.cos(swirl) * pull;
          const ny = state.mouseY + Math.sin(swirl) * pull;

          targetOX = nx - p.baseX;
          targetOY = ny - p.baseY;
          targetRot = mode === "lines" ? (swirl + Math.PI / 2) * (180 / Math.PI) : p.baseAngle + dir * factor * 110;
          targetAlpha = p.baseOpacity + (1 - p.baseOpacity) * factor * live.accentOpacityBoost * 1.7;
          targetGlow = factor;
        }

        p.curX = lerp(p.curX, targetOX, 0.16);
        p.curY = lerp(p.curY, targetOY, 0.16);
        p.curRot = lerp(p.curRot, targetRot, 0.16);
        p.curAlpha = lerp(p.curAlpha, targetAlpha, 0.16);
        p.curGlow = lerp(p.curGlow, targetGlow, 0.12);

        const rr = Math.round(lerp(live.baseRGB[0], live.accentRGB[0], p.curGlow));
        const gg = Math.round(lerp(live.baseRGB[1], live.accentRGB[1], p.curGlow));
        const bb = Math.round(lerp(live.baseRGB[2], live.accentRGB[2], p.curGlow));
        const color = `rgb(${rr}, ${gg}, ${bb})`;

        p.el.style.transform = `translate(${p.curX.toFixed(1)}px, ${p.curY.toFixed(1)}px) rotate(${p.curRot.toFixed(1)}deg)`;
        p.el.style.opacity = p.curAlpha.toFixed(3);
        if (mode === "lines") p.el.style.background = color;
        else p.el.style.color = color;
      }

      state.raf = requestAnimationFrame(tick);
    }

    build();
    // En window/document, no en host: así el campo sigue reaccionando
    // aunque el puntero esté sobre contenido real por encima (texto
    // seleccionable, enlaces...) que de otro modo se quedaría con el
    // hit-test y el host nunca llegaría a recibir el evento.
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave, { passive: true });

    const ro = new ResizeObserver(() => {
      clearTimeout(state.resizeTimer);
      state.resizeTimer = setTimeout(build, 150);
    });
    ro.observe(host);

    if (!reduceMotion) state.raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(state.raf);
      clearTimeout(state.resizeTimer);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      host.innerHTML = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, text, density, lineLength, lineWidth, fontFamily, fontSize, JSON.stringify(avoidRects), fillChance]);

  return (
    <div
      ref={hostRef}
      className={className}
      style={{ position: "relative", overflow: "hidden", touchAction: "none", ...style }}
      aria-hidden="true"
    />
  );
}
