import type { MetadataRoute } from "next";

/** Manifiesto PWA: permite instalar la aplicación desde el navegador en iOS, Android, Windows, macOS y Linux. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Social Media Auditor",
    short_name: "SM Auditor",
    description: "Auditorías profesionales de redes sociales con puntuación por criterios, plan de acción e informes PDF.",
    lang: "es",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#F8F9FA",
    theme_color: "#172033",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
