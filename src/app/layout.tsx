import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nexum - Plataforma de Trámites Digitales",
  description: "Gestiona todos tus trámites y documentos en un solo lugar. Actas, constancias, IMSS, Infonavit, streaming y más.",
  keywords: ["Nexum", "Trámites Digitales", "Actas", "IMSS", "Infonavit", "Documentos", "México"],
  authors: [{ name: "Nexum Digital" }],
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    title: "Nexum - Trámites Digitales",
    description: "Tu plataforma #1 de trámites digitales en México",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
