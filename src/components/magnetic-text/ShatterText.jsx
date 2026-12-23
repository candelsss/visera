"use client";

import { useLayoutEffect, useRef } from "react";

const DEFAULT_CHAR_TRANSITION =
  "transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.5s ease";

/**
 * ShatterText
 * Envuelve texto real (no uno sintético de fondo): parte cada carácter
 * visible en su propio <span>. En escritorio (ratón, con hover real):
 * al acercar el cursor, la letra más próxima se separa con un
 * desplazamiento/giro aleatorio y vuelve a su sitio exacto al
 * alejarse. En móvil/tablet (sin hover) un toque cercano rompe las
 * letras de alrededor y, sin esperar nada más, vuelven solas a su
 * sitio enseguida.
 *
 * El desplazamiento se calcula siempre respecto a la posición de
 * reposo (medida una vez, antes de mover nada) para que no se vuelva
 * errático una vez desplazada.
 *
 * Importante — por qué se "recompone" el texto en cada cambio de tema:
 * si el tamaño de letra del contenedor cambia (p.ej. al cambiar de
 * tema) mientras el texto sigue partido en ~90 <span> individuales, el
 * navegador tiene que recalcular el diseño de cada uno de esos <span>
 * en cada fotograma de la transición — en un móvil real no da tiempo,
 * y la animación se ve a trompicones. Por eso, justo antes de que esa
 * transición de tamaño empiece, las letras se desarman (vuelven a ser
 * texto normal, barato de reflotar) y se vuelven a partir en piezas
 * sueltas en cuanto la transición termina de verdad.
 *
 * El texto de los elementos marcados con data-mag-skip (p.ej. el
 * span .srOnly accesible) no se toca.
 *
 * Entrada (solo cuando playIntro=true, pensado para el primer montaje
 * de la página): las letras dentro de un elemento marcado con
 * data-mag-intro arrancan dispersas y casi transparentes, y tras
 * introDelay se juntan en su sitio con un fundido — el resto del
 * texto (p.ej. el logo) se ve normal desde el primer fotograma.
 */
export default function ShatterText({
  children,
  radius = 70,
  spread = 40,
  rotateRange = 35,
  dep,
  disabled = false,
  playIntro = false,
  introDelay = 500,
  introDuration = 550,
  introSpread = 60,
  introRotateRange = 55,
  touchReturnDelay = 220,
  resyncDelay = 0,
  className,
  style,
}) {
  const hostRef = useRef(null);

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const cleanupFns = [];

    function splitTextNodes(root) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          if (node.parentElement?.closest("[data-mag-skip]")) {
            return NodeFilter.FILTER_REJECT;
          }
          if (node.parentElement?.dataset.magChar !== undefined) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      });

      const textNodes = [];
      let node;
      while ((node = walker.nextNode())) textNodes.push(node);

      textNodes.forEach((textNode) => {
        const isIntro = !!textNode.parentElement?.closest("[data-mag-intro]");
        const frag = document.createDocumentFragment();
        for (const ch of textNode.nodeValue) {
          if (ch === " ") {
            frag.appendChild(document.createTextNode(" "));
            continue;
          }
          const span = document.createElement("span");
          span.textContent = ch;
          span.style.display = "inline-block";
          span.style.transition = DEFAULT_CHAR_TRANSITION;
          span.dataset.magChar = "";
          if (isIntro) span.dataset.magIntro = "";
          frag.appendChild(span);
        }
        textNode.parentNode.replaceChild(frag, textNode);
      });
    }

    // Deshace splitTextNodes: cada <span data-mag-char> vuelve a ser un
    // nodo de texto normal. Mucho más barato de reflotar. Los
    // data-mag-static (p.ej. las letras SVG del logo) no son texto —
    // no hay nada que "reflotar" en ellos, así que se dejan tal cual.
    function unsplitTextNodes(root) {
      const spans = Array.from(root.querySelectorAll("[data-mag-char]:not([data-mag-static])"));
      for (const span of spans) {
        span.replaceWith(document.createTextNode(span.textContent));
      }
    }

    function setupInteractive() {
      const chars = Array.from(host.querySelectorAll("[data-mag-char]"));
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // --- Entrada (una vez, solo en el primer montaje real) --------
      const introChars = playIntro && !reduceMotion
        ? chars.filter((el) => el.dataset.magIntro !== undefined)
        : [];

      const homes = new Map();
      function measureHomes(targets = chars) {
        for (const el of targets) {
          const r = el.getBoundingClientRect();
          const prevShattered = homes.get(el)?.shattered ?? false;
          homes.set(el, {
            cx: r.left + r.width / 2,
            cy: r.top + r.height / 2,
            shattered: prevShattered,
          });
        }
      }

      // Se mide ANTES de dispersar nada para la entrada: en este punto
      // cada letra ya está en su posición de reposo real (React la
      // pintó ahí), así que no hace falta esperar a que la animación
      // de entrada termine para saber dónde "vive" cada una — eso
      // dejaba el efecto magnético/táctil sin activar varios segundos
      // (o indefinidamente, si por lo que sea nunca se detectaba el
      // final de esa transición) mientras la entrada seguía en marcha.
      if (!reduceMotion && !disabled) measureHomes();

      if (introChars.length) {
        for (const el of introChars) {
          el.style.transition = "none";
          el.style.opacity = "0";
          const dx = (Math.random() - 0.5) * 2 * introSpread;
          const dy = (Math.random() - 0.5) * 2 * introSpread;
          const rot = (Math.random() - 0.5) * 2 * introRotateRange;
          const scale = (0.3 + Math.random() * 0.2).toFixed(2);
          el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${scale})`;
        }
        void host.offsetWidth;
        for (const el of introChars) {
          el.style.transition = `transform ${introDuration}ms cubic-bezier(0.22, 1, 0.36, 1) ${introDelay}ms, opacity ${introDuration}ms ease ${introDelay}ms`;
          el.style.opacity = "1";
          el.style.transform = "";
        }
      }

      if (reduceMotion || disabled) return;

      function shatter(el, home, spreadAmount, rotateAmount) {
        home.shattered = true;
        const dx = (Math.random() - 0.5) * 2 * spreadAmount;
        const dy = (Math.random() - 0.5) * 2 * spreadAmount;
        const rot = (Math.random() - 0.5) * 2 * rotateAmount;
        el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg)`;
      }

      function onMove(e) {
        if (e.pointerType === "touch") return;
        for (const el of chars) {
          const home = homes.get(el);
          if (!home) continue;
          const dist = Math.hypot(home.cx - e.clientX, home.cy - e.clientY);
          if (dist < radius && !home.shattered) {
            shatter(el, home, spread, rotateRange);
          } else if (dist >= radius && home.shattered) {
            home.shattered = false;
            el.style.transform = "";
          }
        }
      }

      const touchTimers = new Set();
      function onTouchDown(e) {
        if (e.pointerType !== "touch") return;
        for (const el of chars) {
          const home = homes.get(el);
          if (!home || home.shattered) continue;
          const dist = Math.hypot(home.cx - e.clientX, home.cy - e.clientY);
          if (dist >= radius) continue;
          shatter(el, home, spread, rotateRange);
          const timer = setTimeout(() => {
            home.shattered = false;
            el.style.transform = "";
            touchTimers.delete(timer);
          }, touchReturnDelay);
          touchTimers.add(timer);
        }
      }

      // Las posiciones de reposo ya están medidas (de antes de
      // dispersar nada para la entrada), así que el efecto magnético y
      // táctil queda activo para TODAS las letras desde ya, sin
      // esperar a que la entrada termine.
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onTouchDown, { passive: true });

      // Mientras dura la entrada, las letras usan una transición propia
      // (más lenta, con retraso) para el fundido/asentado. Si alguien
      // las toca durante ese rato, se nota: el efecto táctil hereda esa
      // misma transición hasta que se les devuelve la de siempre — esto
      // es solo estético (el efecto en sí ya funciona desde el primer
      // fotograma), así que si por lo que sea nunca se detecta el
      // final, el único coste es que esas letras tarden un poco más en
      // sentirse "normales" al tocarlas, no que dejen de reaccionar.
      let introSettleTimer = null;
      let onIntroEnd = null;
      if (introChars.length) {
        let settled = false;
        const finishIntro = () => {
          if (settled) return;
          settled = true;
          for (const el of introChars) el.style.transition = DEFAULT_CHAR_TRANSITION;
        };
        onIntroEnd = (e) => {
          if (e.target === introChars[0] && e.propertyName === "opacity") finishIntro();
        };
        introChars[0].addEventListener("transitionend", onIntroEnd);
        introSettleTimer = setTimeout(finishIntro, introDelay + introDuration + 150);
      }

      const ro = new ResizeObserver(() => {
        clearTimeout(host._resizeTimer);
        host._resizeTimer = setTimeout(() => measureHomes(), 150);
      });
      ro.observe(host);

      cleanupFns.push(() => {
        ro.disconnect();
        clearTimeout(host._resizeTimer);
        clearTimeout(introSettleTimer);
        for (const t of touchTimers) clearTimeout(t);
        if (onIntroEnd) introChars[0]?.removeEventListener("transitionend", onIntroEnd);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerdown", onTouchDown);
      });
    }

    const alreadySplit = host.querySelector("[data-mag-char]:not([data-mag-static])") !== null;

    if (alreadySplit && !playIntro && resyncDelay > 0) {
      // No es el montaje inicial: ya había letras partidas de una
      // pasada anterior (p.ej. justo antes de este cambio de tema).
      // Se desarman YA MISMO, antes de que el tamaño de letra empiece
      // a animar, y se vuelven a partir cuando la transición de
      // tamaño (controlada desde el CSS) haya terminado de verdad.
      unsplitTextNodes(host);
      const resyncTimer = setTimeout(() => {
        splitTextNodes(host);
        setupInteractive();
      }, resyncDelay);
      cleanupFns.push(() => clearTimeout(resyncTimer));
    } else {
      splitTextNodes(host);
      setupInteractive();
    }

    return () => {
      for (const fn of cleanupFns) fn();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dep, radius, spread, rotateRange, disabled]);

  return (
    <div ref={hostRef} className={className} style={style}>
      {children}
    </div>
  );
}
