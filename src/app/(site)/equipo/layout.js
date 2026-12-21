// Mismo motivo que en servicios/layout.js: la página de Equipo es
// Client Component y no puede exportar su propia metadata.
//
// noindex a propósito: la web se publica de momento solo con el coming
// soon (ver src/app/page.js) — esta página ya está lista en el código
// pero no debe aparecer en buscadores hasta el lanzamiento completo.
export const metadata = {
  title: "Equipo",
  description:
    "Debajo de la visera: el equipo de Visera, estudio creativo en Valencia especializado en estrategia, identidad y campañas de marca.",
  alternates: {
    canonical: "/equipo",
  },
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: "Equipo | Visera",
    description:
      "Debajo de la visera: el equipo de Visera, estudio creativo en Valencia especializado en estrategia, identidad y campañas de marca.",
  },
};

export default function EquipoLayout({ children }) {
  return children;
}
