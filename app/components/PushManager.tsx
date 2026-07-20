"use client";

import { useEffect, useState } from "react";
import { Bell, BellRinging } from "@phosphor-icons/react";
import { saveSubscription, saveDeviceToken } from "@/app/actions/push";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

// Sur Android/iOS (coquille Capacitor), l'API Web Push n'existe pas dans la
// WebView : on passe par Firebase Cloud Messaging via @capacitor/push-notifications.
async function enableNativePush(): Promise<"on" | "idle"> {
  const { Capacitor } = await import("@capacitor/core");
  const { PushNotifications } = await import("@capacitor/push-notifications");

  let permission = await PushNotifications.checkPermissions();
  if (permission.receive !== "granted") {
    permission = await PushNotifications.requestPermissions();
  }
  if (permission.receive !== "granted") return "idle";

  return new Promise((resolve) => {
    PushNotifications.addListener("registration", async (token) => {
      await saveDeviceToken({
        token: token.value,
        platform: Capacitor.getPlatform() === "ios" ? "ios" : "android",
      });
      resolve("on");
    });
    PushNotifications.addListener("registrationError", () => resolve("idle"));
    PushNotifications.register();
  });
}

export default function PushManager() {
  const [status, setStatus] = useState<"idle" | "on" | "unsupported" | "busy">("idle");
  const [native, setNative] = useState(false);
  const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    if (typeof window === "undefined") return;

    (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (Capacitor.isNativePlatform()) {
        setNative(true);
        const { PushNotifications } = await import("@capacitor/push-notifications");
        const permission = await PushNotifications.checkPermissions();
        setStatus(permission.receive === "granted" ? "on" : "idle");
        return;
      }

      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !vapidKey) {
        setStatus("unsupported");
        return;
      }
      navigator.serviceWorker.ready
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => setStatus(sub ? "on" : "idle"))
        .catch(() => setStatus("idle"));
    })();
  }, [vapidKey]);

  async function enable() {
    setStatus("busy");

    if (native) {
      setStatus(await enableNativePush());
      return;
    }

    if (!vapidKey) return;
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("idle");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });
      const json = sub.toJSON();
      await saveSubscription({
        endpoint: sub.endpoint,
        p256dh: json.keys?.p256dh ?? "",
        auth: json.keys?.auth ?? "",
      });
      setStatus("on");
    } catch {
      setStatus("idle");
    }
  }

  if (status === "unsupported") return null;

  const base =
    "inline-flex h-9 w-9 items-center justify-center rounded-full transition disabled:opacity-60";

  if (status === "on") {
    return (
      <span
        className={`${base} bg-brand-100 text-brand-700`}
        title="Rappels activés"
        aria-label="Rappels activés"
      >
        <BellRinging size={18} weight="fill" />
      </span>
    );
  }

  return (
    <button
      onClick={enable}
      disabled={status === "busy"}
      title="Activer les rappels"
      aria-label="Activer les rappels"
      className={`${base} border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 ${
        status === "busy" ? "animate-pulse" : ""
      }`}
    >
      <Bell size={18} weight="duotone" />
    </button>
  );
}
