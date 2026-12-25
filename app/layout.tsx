import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "ORION IA — O futuro da inteligência começa aqui",
  description: "Seu espaço para conversar, criar e construir com inteligência artificial."
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}