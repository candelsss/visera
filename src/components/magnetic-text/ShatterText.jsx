"use client";

import { useLayoutEffect, useRef } from "react";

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
 * errático una vez desplazada. Además, cada vez que el efecto se
 * reactiva (p.ej. al cambiar de tema) se limpia cualquier letra que
 * hubiera quedado desplazada de antes — si no, su desplazamiento en
 * píxeles se queda fijo mientras el tamaño de letra cambia alrededor,
 * y se ve como un salto brusco justo al cambiar de escala.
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
  className,
  style,
}) {
  const hostRef = useRef(null);

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    function splitTextNodes(root) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          if (node.parentElement?.closest("[data-mag-skip]")) {
            return NodeFilter.FILTER_REJECT;
          }
          // Ya es una letra partida de una pasada anterior (el efecto
          // se puede volver a ejecutar, p.ej. al activar/desactivar
          // `disabled`, sin que el componente se desmonte) — no volver
          // a envolverla, o quedaría una letra dentro de otra.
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
          span.style.transition =
            "transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.5s ease";
          span.dataset.magChar = "";
          if (isIntro) span.dataset.magIntro = "";
          frag.appendChild(span);
        }
        textNode.parentNode.replaceChild(frag, textNode);
      });
    }

    splitTextNodes(host);
    const chars = Array.from(host.querySelectorAll("[data-mag-char]"));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Por si el efecto se reactiva (cambio de tema) con alguna letra
    // todavía desplazada de una interacción anterior: la devuelve a su
    // sitio ya mismo, antes de que el tamaño de letra empiece a
    // animar — si no, ese desplazamiento en píxeles se queda fijo
    // mientras el texto de alrededor cambia de escala, y se ve como un
    // salto brusco.
    for (const el of chars) {
      if (el.style.transform) el.style.transform = "";
    }

    // --- Entrada (una vez, solo en el primer montaje real) ----------
    // El retraso vive en el propio transition-delay de CSS, no en un
    // setTimeout: React (en desarrollo) invoca este efecto dos veces
    // seguidas (StrictMode), y un setTimeout de la primera pasada se
    // cancela en su cleanup antes de disparar — dejando las letras
    // congeladas a medias. Con el retraso en CSS, repetir esta
    // asignación no tiene ese riesgo.
    const introChars = playIntro && !reduceMotion
      ? chars.filter((el) => el.dataset.magIntro !== undefined)
      : [];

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
      // Fuerza un reflow para que el estado "de la nada" quede pintado
      // antes de poner, ya en el mismo instante, el estado final — el
      // hueco hasta que se vea lo pone transition-delay, no el JS.
      void host.offsetWidth;
      for (const el of introChars) {
        el.style.transition = `transform ${introDuration}ms cubic-bezier(0.22, 1, 0.36, 1) ${introDelay}ms, opacity ${introDuration}ms ease ${introDelay}ms`;
        el.style.opacity = "1";
        el.style.transform = "";
      }
    }

    if (reduceMotion || disabled) return;

    // Posición de reposo de cada letra, medida UNA vez (antes de que
    // ninguna se haya desplazado) — así la distancia al cursor sigue
    // siendo correcta pase lo que pase con el transform actual. Si hay
    // entrada en marcha, se espera a que termine del todo: si no, la
    // "casa" de cada letra se mediría en su posición dispersa inicial,
    // no en la real.
    const homes = new Map();
    function measureHomes() {
      for (const el of chars) {
        const r = el.getBoundingClientRect();
        const prevShattered = homes.get(el)?.shattered ?? false;
        homes.set(el, {
          cx: r.left + r.width / 2,
          cy: r.top + r.height / 2,
          shattered: prevShattered,
        });
      }
    }

    function shatter(el, home, spreadAmount, rotateAmount) {
      home.shattered = true;
      const dx = (Math.random() - 0.5) * 2 * spreadAmount;
      const dy = (Math.random() - 0.5) * 2 * spreadAmount;
      const rot = (Math.random() - 0.5) * 2 * rotateAmount;
      el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg)`;
    }

    // Escritorio (ratón, con hover real): la letra se separa al
    // acercarse el cursor y vuelve exactamente cuando se aleja.
    function onMove(e) {
      if (e.pointerType === "touch") return; // el táctil va por onTouchDown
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

    // Móvil/tablet (sin hover): un toque cercano rompe las letras y,
    // sin esperar a que el dedo se aparte, vuelven solas a su sitio
    // enseguida (con la misma transición suave de siempre).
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

    const activate = () => {
      measureHomes();
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onTouchDown, { passive: true });
    };

    // Hasta que la entrada no haya terminado de verdad (transitionend,
    // no un plazo calculado a mano) no se mide la "casa" de cada
    // letra — si no, se mediría a medio camino del viaje.
    let introSettleTimer = null;
    let onIntroEnd = null;
    if (introChars.length) {
      let activated = false;
      const finish = () => {
        if (activated) return;
        activated = true;
        activate();
      };
      onIntroEnd = (e) => {
        if (e.target === introChars[0] && e.propertyName === "opacity") finish();
      };
      introChars[0].addEventListener("transitionend", onIntroEnd);
      // Red de seguridad por si transitionend no llegara a disparar.
      introSettleTimer = setTimeout(finish, introDelay + introDuration + 150);
    } else {
      activate();
    }

    const ro = new ResizeObserver(() => {
      clearTimeout(host._resizeTimer);
      host._resizeTimer = setTimeout(measureHomes, 150);
    });
    ro.observe(host);

    return () => {
      ro.disconnect();
      clearTimeout(host._resizeTimer);
      clearTimeout(introSettleTimer);
      for (const t of touchTimers) clearTimeout(t);
      if (onIntroEnd) introChars[0].removeEventListener("transitionend", onIntroEnd);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onTouchDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dep, radius, spread, rotateRange, disabled]);

  return (
    <div ref={hostRef} className={className} style={style}>
      {children}
    </div>
  );
}
