"use client";

import { useEffect, useState } from "react";
import { Bell, BellRinging } from "@phosphor-icons/react";
import { saveSubscription } from "@/app/actions/push";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

export default function PushManager() {
  const [status, setStatus] = useState<"idle" | "on" | "unsupported" | "busy">("idle");
  const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !vapidKey) {
      Promise.resolve().then(() => setStatus("unsupported"));
      return;
    }
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setStatus(sub ? "on" : "idle"))
      .catch(() => setStatus("idle"));
  }, [vapidKey]);

  async function enable() {
    if (!vapidKey) return;
    setStatus("busy");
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
