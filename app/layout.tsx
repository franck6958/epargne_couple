import type { Metadata, Viewport } from "next";
import "./globals.css";
import ServiceWorkerRegister from "./components/ServiceWorkerRegister";
import NativeShell from "./components/NativeShell";
import OfflineBanner from "./components/OfflineBanner";

export const metadata: Metadata = {
  title: "Épargne à Deux",
  description: "Suivi transparent de l'épargne du couple, avec validation croisée et rappels.",
  applicationName: "Épargne à Deux",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Épargne" },
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full">
        <OfflineBanner />
        {children}
        <ServiceWorkerRegister />
        <NativeShell />
      </body>
    </html>
  );
}
