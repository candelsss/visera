import { Header } from "@/components/header/Header";
import { Hero } from "@/components/hero/Hero";
import { Footer } from "@/components/footer/Footer";

// Layout propio de las páginas "normales" del sitio (Servicios, Equipo).
// La home vive fuera de este grupo de rutas porque es el coming soon:
// no lleva ni el header con la navegación ni el slider de proyectos.
export default function SiteLayout({ children }) {
  return (
    <>
      <Header />
      <Hero>{children}</Hero>
      <Footer />
    </>
  );
}
