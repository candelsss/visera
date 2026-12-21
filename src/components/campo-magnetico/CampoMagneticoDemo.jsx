import { useState } from "react";
import MagneticField from "./MagneticField";
import "./campo-magnetico.css";

export default function CampoMagneticoDemo() {
  const [radius, setRadius] = useState(220);
  const [attract, setAttract] = useState(false);
  const [count, setCount] = useState(null);

  return (
    <main className="cm-page">
      <MagneticField
        mode="text"
        text="Fe"
        radius={radius}
        attract={attract}
        swirlStrength={2.2}
        baseColor="#8d949e"
        accentColor="#ff8a3d"
        fontFamily="'IBM Plex Mono', ui-monospace, monospace"
        fontSize={10}
        onBuild={setCount}
        className="cm-field"
      />

      {/* Static poles — decorative, independent of the field itself */}
      <span className="cm-pole" style={{ left: "8%", top: "14%" }}>N</span>
      <span className="cm-pole" style={{ left: "92%", top: "86%" }}>S</span>

      <header className="cm-hud">
        <div className="cm-wordmark">
          Campo<span className="cm-unit"> · </span>Magnético
        </div>
        <p className="cm-tagline">
          limaduras de <b>Fe</b> orientándose alrededor del cursor
        </p>
      </header>

      <div className="cm-panel">
        <p className="cm-panel-title">Parámetros del campo</p>

        <div className="cm-readout">
          <span>Radio</span>
          <span className="cm-value">{radius} px</span>
        </div>
        <input
          type="range"
          min={80}
          max={380}
          step={10}
          value={radius}
          onChange={(e) => setRadius(Number(e.target.value))}
          aria-label="Radio del campo magnético en píxeles"
        />

        <div className="cm-readout">
          <span>Modo</span>
          <button
            type="button"
            className="cm-mode-toggle"
            aria-pressed={attract}
            onClick={() => setAttract((a) => !a)}
          >
            {attract ? "atraer" : "repeler"}
          </button>
        </div>

        <div className="cm-readout">
          <span>Partículas</span>
          <span className="cm-value">{count ?? "—"}</span>
        </div>
      </div>

      <div className="cm-caption">
        técnica: rejilla de texto + rotación/traslación
        <br />
        por proximidad al puntero sobre un <b>requestAnimationFrame</b>
        <br />
        cursor = polo magnético
      </div>
    </main>
  );
}
