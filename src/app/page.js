"use client";

import { useEffect, useRef } from "react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useLanguage } from "@/components/language/LanguageProvider";
import { servicios, footer } from "@/content/translations";
import ShatterText from "@/components/magnetic-text/ShatterText";
import style from "./page.module.css";

export default function Home() {
  const { lang } = useLanguage();
  const { theme } = useTheme();
  const isLight = theme === "light";

  // La animación de entrada de la lista/meta solo debe verse la
  // primera vez que se monta la página — no en cada cambio de idioma
  // (que remonta <ShatterText> por su key). Home no se remonta por
  // eso, así que esta ref sobrevive a esos remontajes.
  const hasPlayedIntroRef = useRef(false);
  const playIntro = !hasPlayedIntroRef.current;
  useEffect(() => {
    hasPlayedIntroRef.current = true;
  }, []);

  return (
    <div className={style.page}>
      {/* Decorativa: el texto real "Hacemos brillar tu marca." ya vive
          en la marca (y en el resto del sitio); aquí es solo imagen. */}
      <img src="/img/visera.png" alt="" aria-hidden="true" className={style.shine} />

      <header className={style.toggle}>
        <ThemeToggle />
      </header>

      <main className={style.center}>
        <ShatterText
          key={lang}
          dep={lang}
          disabled={isLight}
          playIntro={playIntro}
          // El paso más largo de la secuencia de tamaño en page.module.css
          // es 0.8s de retraso + 0.45s de duración (lista/meta). Mientras
          // dure ese cambio, las letras se recomponen en texto normal
          // (ver ShatterText) para que no vaya a trompicones en el móvil.
          resyncDelay={1300}
          className={style.content}
          radius={80}
          spread={40}
          rotateRange={35}
        >
          {/* El logo ES el h1 de la página (es lo único que hay, visual y
              semánticamente). El punto de la tipografía es cuadrado, así
              que se dibuja a mano con un span redondo (decorativo, no
              forma parte del texto); el segundo span añade, solo para
              buscadores y lectores de pantalla, el contexto que el logo
              por sí solo no da (data-mag-skip: ese texto oculto no se
              rompe en letras). */}
          <h1 className={style.logo}>
            Visera
            <span className={style.dot} aria-hidden="true" />
            <span className={style.srOnly} data-mag-skip>
              . | Estudio creativo en Valencia
            </span>
          </h1>

          <div className={style.row} data-mag-intro>
            <ol className={style.list}>
              {servicios.items.map((servicio, index) => (
                <li key={servicio.nombre.es}>
                  [0{index + 1}] {servicio.nombre[lang]}
                </li>
              ))}
            </ol>

            <div className={style.meta}>
              <span>Estudio creativo</span>
              <span className={style.metaLocation}>Valencia, 2026</span>
            </div>
          </div>
        </ShatterText>
      </main>

      <footer className={style.footer}>
        <a
          href="https://www.instagram.com/viseraestudio/"
          target="_blank"
          rel="noopener noreferrer"
        >
          [instagram]
        </a>
        <a href="mailto:hola@viseraestudio.es">{footer.correo[lang]}</a>
      </footer>
    </div>
  );
}
