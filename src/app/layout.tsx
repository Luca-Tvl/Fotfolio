import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
});

export const metadata: Metadata = {
  title: "Fotfolio — Portfolios fotográficos con grilla personalizable",
  description:
    "Creá múltiples portfolios fotográficos, personalizá el tamaño y ubicación de cada imagen en una grilla Bento y compartí tu trabajo con el mundo.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-screen flex flex-col font-sans bg-zinc-950 text-zinc-100">
        <Navbar />
        <main className="flex-1 w-full overflow-x-hidden">{children}</main>
        <footer className="border-t border-zinc-900 bg-zinc-950 py-6 text-center text-xs text-zinc-500">
          <p>Fotfolio · Plataforma de portfolios fotográficos personalizables</p>
          <p className="mt-1 text-[11px] text-zinc-600">
            Desarrollado por Luca Trincavelli
          </p>
        </footer>
      </body>
    </html>
  );
}
