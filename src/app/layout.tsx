import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const body = Archivo({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = { title: "Administración | Aborigen Styles", robots: { index: false, follow: false } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={body.className}>{children}</body>
    </html>
  );
}
