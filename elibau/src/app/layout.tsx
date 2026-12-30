import type { Metadata, Viewport } from "next";
import { Figtree, Literata } from "next/font/google";
import { RegistraApp } from "@/components/registra-app";
import { Vida } from "@/components/vida";
import "./globals.css";

const titulo = Literata({ subsets: ["latin"], variable: "--fonte-titulo" });
const texto = Figtree({ subsets: ["latin"], variable: "--fonte-texto" });

export const metadata: Metadata = {
  title: { default: "ELIBAU | Escola de Liderança IBAU", template: "%s | ELIBAU" },
  description: "Plataforma da Escola de Liderança IBAU: crer, viver e liderar.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "ELIBAU", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function Raiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable}`}>
      <body>
        {children}
        <RegistraApp />
        <Vida />
      </body>
    </html>
  );
}
