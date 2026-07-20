import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Application mobile = coquille native (WebView) qui charge l'app Next.js EN DIRECT.
 * On garde ainsi 100 % des fonctionnalités serveur : NextAuth, Prisma/PostgreSQL,
 * Server Actions, /api/cron, push… (un export statique les casserait toutes).
 *
 * L'URL du serveur est configurable via la variable d'environnement CAP_SERVER_URL.
 * Exemples :
 *   - Appareil physique sur le même Wi-Fi : http://192.168.1.130:3000
 *   - Émulateur Android (mappe l'hôte)      : http://10.0.2.2:3000
 *   - Simulateur iOS                        : http://localhost:3000
 *   - Production                            : https://epargne-couple-cyan.vercel.app
 *
 * Après avoir changé l'URL : `npm run cap:sync`.
 */
const serverUrl = process.env.CAP_SERVER_URL?.trim() || "http://192.168.1.130:3000";
const isHttp = serverUrl.startsWith("http://");

const config: CapacitorConfig = {
  appId: "com.gmail.franckjuniormenounga.epargne",
  appName: "Épargne à Deux",
  // Dossier de secours (écran de chargement) embarqué dans l'app ; le contenu réel
  // vient de `server.url`. Ce dossier doit exister pour `cap add` / `cap sync`.
  webDir: "mobile/www",
  server: {
    url: serverUrl,
    // Autorise le HTTP en clair (LAN de dev). En production HTTPS, mettre false.
    cleartext: isHttp,
  },
  ios: {
    contentInset: "always",
  },
  plugins: {
    SplashScreen: {
      // On masque le splash par code une fois l'app chargée (voir NativeShell).
      launchAutoHide: false,
      backgroundColor: "#052e2b", // teal-950, cohérent avec l'écran de secours
      showSpinner: true,
      spinnerColor: "#2dd4bf", // brand-400
      androidSpinnerStyle: "large",
    },
  },
};

export default config;
