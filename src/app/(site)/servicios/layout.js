// Server Component "al lado" de la página de Servicios (que es Client
// Component y por eso no puede exportar metadata ella misma). Sin esto,
// /servicios heredaba el mismo title/description/canonical que la home.
//
// noindex a propósito: la web se publica de momento solo con el coming
// soon (ver src/app/page.js) — esta página ya está lista en el código
// pero no debe aparecer en buscadores hasta el lanzamiento completo.
export const metadata = {
  title: "Servicios",
  description:
    "Estrategia, identidad verbal, identidad visual, campañas, digital y eventos: los servicios con los que Visera hace brillar tu marca.",
  alternates: {
    canonical: "/servicios",
  },
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: "Servicios | Visera",
    description:
      "Estrategia, identidad verbal, identidad visual, campañas, digital y eventos: los servicios con los que Visera hace brillar tu marca.",
  },
};

export default function ServiciosLayout({ children }) {
  return children;
}
