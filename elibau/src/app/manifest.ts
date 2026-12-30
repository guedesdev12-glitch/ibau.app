import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ELIBAU | Escola de Liderança IBAU", short_name: "ELIBAU", description: "Crer, viver e liderar.", lang: "pt-BR",
    start_url: "/entrar", scope: "/", display: "standalone", background_color: "#ffffff", theme_color: "#ffffff",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icone-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
