import { SITE_URL } from "@/config/site";

// Mientras la web esté publicada solo con el coming soon, el sitemap
// únicamente anuncia la home. /servicios y /equipo ya están listas en
// el código pero se mantienen fuera (ver noindex en sus layouts) hasta
// que se publique el sitio completo.
export default function sitemap() {
  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
    },
  ];
}
