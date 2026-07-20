import "server-only";
import webpush from "web-push";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getMessaging, type Messaging } from "firebase-admin/messaging";
import { prisma } from "./prisma";

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const subject = process.env.VAPID_SUBJECT || "mailto:admin@example.com";

let configured = false;
if (publicKey && privateKey) {
  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
}

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
};

export async function sendPushToUser(userId: string, payload: PushPayload): Promise<void> {
  if (!configured) return;

  const subs = await prisma.pushSubscription.findMany({ where: { userId } });

  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ url: "/dashboard", ...payload })
        );
      } catch (e: unknown) {
        const statusCode = (e as { statusCode?: number })?.statusCode;
        // Abonnement expiré / révoqué → on le supprime.
        if (statusCode === 404 || statusCode === 410) {
          await prisma.pushSubscription
            .delete({ where: { endpoint: s.endpoint } })
            .catch(() => {});
        } else {
          console.error("[push] échec envoi:", e);
        }
      }
    })
  );

  await sendFcmToUser(userId, payload);
}

// ── Push natif (Android/iOS via Capacitor) — Firebase Cloud Messaging ──
// Nécessaire car l'API Web Push n'existe pas dans la WebView Capacitor.

let fcmMessaging: Messaging | null = null;

function getFcmMessaging(): Messaging | null {
  if (fcmMessaging) return fcmMessaging;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (!projectId || !clientEmail || !rawPrivateKey) return null;

  // Les clés privées collées dans les variables d'env ont souvent leurs retours
  // à la ligne échappés en "\n" littéral.
  const fcmPrivateKey = rawPrivateKey.replace(/\\n/g, "\n");

  const app =
    getApps()[0] ??
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey: fcmPrivateKey }),
    });

  fcmMessaging = getMessaging(app);
  return fcmMessaging;
}

async function sendFcmToUser(userId: string, payload: PushPayload): Promise<void> {
  const messaging = getFcmMessaging();
  if (!messaging) return;

  const tokens = await prisma.deviceToken.findMany({ where: { userId } });
  if (tokens.length === 0) return;

  await Promise.all(
    tokens.map(async (t) => {
      try {
        await messaging.send({
          token: t.token,
          notification: { title: payload.title, body: payload.body },
          data: { url: payload.url || "/dashboard" },
        });
      } catch (e: unknown) {
        const code = (e as { code?: string })?.code;
        // Token expiré / désinstallé → on le supprime.
        if (code === "messaging/registration-token-not-registered") {
          await prisma.deviceToken.delete({ where: { token: t.token } }).catch(() => {});
        } else {
          console.error("[fcm] échec envoi:", e);
        }
      }
    })
  );
}
