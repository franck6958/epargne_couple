import { GooglePlayLogo, AppleLogo } from "@phosphor-icons/react/ssr";

/**
 * Liens de téléchargement de l'application mobile.
 *
 * - Android : tant que l'app n'est pas sur le Play Store, on distribue l'APK
 *   en direct. Le badge télécharge `/epargne.apk` (fichier dans `public/`),
 *   généré par `npm run cap:apk`. `apkReady` est calculé côté serveur selon la
 *   présence du fichier (voir `app/(auth)/login/page.tsx`).
 * - iOS : REMPLACER `XXXXXXXXXX` par l'identifiant numérique App Store après
 *   publication (iOS n'autorise pas le sideload d'un IPA par simple lien web).
 */
const APK_HREF = "/epargne.apk";
const IOS_LINK = "https://apps.apple.com/app/idXXXXXXXXXX";

function Badge({
  href,
  ready,
  download,
  Icon,
  top,
  bottom,
}: {
  href: string;
  ready: boolean;
  download?: string;
  Icon: typeof AppleLogo;
  top: string;
  bottom: string;
}) {
  const inner = (
    <>
      <Icon size={26} weight="fill" className="shrink-0 text-white" />
      <span className="flex flex-col leading-none">
        <span className="text-[10px] font-medium uppercase tracking-wide text-white/70">
          {ready ? top : "Bientôt"}
        </span>
        <span className="mt-0.5 text-base font-semibold text-white">{bottom}</span>
      </span>
    </>
  );

  const base =
    "flex items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 backdrop-blur transition";

  if (!ready) {
    return (
      <div className={`${base} cursor-not-allowed opacity-55`} aria-disabled>
        {inner}
      </div>
    );
  }

  return (
    <a
      href={href}
      download={download}
      target={download ? undefined : "_blank"}
      rel="noopener noreferrer"
      className={`${base} hover:border-white/30 hover:bg-black/55 active:translate-y-px`}
    >
      {inner}
    </a>
  );
}

/** Badges de téléchargement Play Store / App Store pour l'écran de connexion. */
export default function StoreBadges({ apkReady }: { apkReady: boolean }) {
  const iosReady = !IOS_LINK.includes("XXXX");

  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center gap-3 text-brand-100/70">
        <span className="h-px flex-1 bg-white/15" />
        <span className="text-[11px] uppercase tracking-wider">Télécharger l&apos;application</span>
        <span className="h-px flex-1 bg-white/15" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Badge
          href={APK_HREF}
          ready={apkReady}
          download="Epargne-a-Deux.apk"
          Icon={GooglePlayLogo}
          top="Télécharger pour"
          bottom="Android"
        />
        <Badge
          href={IOS_LINK}
          ready={iosReady}
          Icon={AppleLogo}
          top="Télécharger dans l'"
          bottom="App Store"
        />
      </div>
      {apkReady && (
        <p className="mt-2 text-center text-[11px] text-brand-100/60">
          Fichier .apk — autorisez l&apos;installation depuis cette source sur Android.
        </p>
      )}
    </div>
  );
}
