"use client";

import { useEffect } from "react";

/**
 * Réglages natifs appliqués uniquement quand l'app tourne dans la coquille
 * Capacitor (iOS/Android). Dans un navigateur web classique, tout est ignoré.
 *
 * - Barre d'état aux couleurs de la marque (teal, contenu clair)
 * - Masquage du splash screen une fois l'app prête
 * - Bouton retour matériel Android : revient en arrière, ou quitte à la racine
 */
export default function NativeShell() {
  useEffect(() => {
    let cleanup: (() => void) | undefined;

    (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (!Capacitor.isNativePlatform()) return;

      const [{ StatusBar, Style }, { SplashScreen }, { App }] = await Promise.all([
        import("@capacitor/status-bar"),
        import("@capacitor/splash-screen"),
        import("@capacitor/app"),
      ]);

      // Barre d'état : icônes/texte clairs sur fond teal profond.
      try {
        await StatusBar.setStyle({ style: Style.Dark }); // Style.Dark = contenu clair
        if (Capacitor.getPlatform() === "android") {
          await StatusBar.setBackgroundColor({ color: "#0f766e" }); // brand-700
        }
      } catch {
        /* plugin absent ou non supporté : on ignore */
      }

      // L'app est chargée : on retire le splash.
      try {
        await SplashScreen.hide();
      } catch {
        /* ignore */
      }

      // Bouton retour Android.
      try {
        const handle = await App.addListener("backButton", ({ canGoBack }) => {
          if (canGoBack) {
            window.history.back();
          } else {
            App.exitApp();
          }
        });
        cleanup = () => handle.remove();
      } catch {
        /* ignore */
      }
    })();

    return () => cleanup?.();
  }, []);

  return null;
}
