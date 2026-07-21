"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { PaperPlaneRight, ChatsCircle, Clock, WarningCircle } from "@phosphor-icons/react";
import Avatar from "@/app/components/Avatar";
import Spinner from "@/app/components/Spinner";
import { sendMessage, markMessagesRead, type ChatMessage } from "@/app/actions/messages";

/** Message tel que rendu à l'écran (peut être en cours d'envoi ou en échec). */
type UiMessage = ChatMessage & { pending?: boolean; failed?: boolean };

const POLL_MS = 2500;

const timeFmt = (iso: string) =>
  new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

const dayKey = (iso: string) => new Date(iso).toDateString();

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Aujourd'hui";
  if (d.toDateString() === yesterday.toDateString()) return "Hier";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

/** Fusionne des messages entrants, déduplique par id et retire les brouillons confirmés. */
function merge(prev: UiMessage[], incoming: ChatMessage[]): UiMessage[] {
  const byId = new Map(prev.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m); // les messages réels écrasent
  let list = Array.from(byId.values());

  // Un brouillon optimiste (pending) dont le vrai jumeau est déjà arrivé est retiré.
  const confirmed = new Set(
    list.filter((m) => !m.pending).map((m) => `${m.senderId}|${m.content}`)
  );
  list = list.filter((m) => !(m.pending && confirmed.has(`${m.senderId}|${m.content}`)));

  list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return list;
}

export default function Chat({
  meId,
  partner,
  initialMessages,
}: {
  meId: string;
  partner: { name: string; image: string | null } | null;
  initialMessages: ChatMessage[];
}) {
  const [messages, setMessages] = useState<UiMessage[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [isSending, startSending] = useTransition();

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Curseur de polling : la date du dernier message réel connu.
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const scrollToBottom = useCallback((smooth = true) => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  // Descend en bas et marque la messagerie comme lue au montage.
  useEffect(() => {
    scrollToBottom(false);
    markMessagesRead().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Récupère les nouveaux messages depuis le dernier connu.
  const poll = useCallback(async () => {
    const real = messagesRef.current.filter((m) => !m.pending);
    const cursor = real.length ? real[real.length - 1].createdAt : "";
    try {
      const res = await fetch(
        `/api/messages${cursor ? `?after=${encodeURIComponent(cursor)}` : ""}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data: { messages: ChatMessage[] } = await res.json();
      if (data.messages.length > 0) {
        setMessages((prev) => merge(prev, data.messages));
        // On lit en direct : tout message reçu du partenaire est aussitôt « lu ».
        if (data.messages.some((m) => m.senderId !== meId)) {
          markMessagesRead().catch(() => {});
        }
      }
    } catch {
      // hors-ligne / réseau : on réessaiera au prochain tick.
    }
  }, [meId]);

  // Boucle de polling — active seulement quand l'onglet est visible.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;

    const start = () => {
      if (timer) return;
      poll();
      timer = setInterval(poll, POLL_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [poll]);

  // Auto-scroll quand la liste change (nouveau message reçu ou envoyé).
  useEffect(() => {
    scrollToBottom(true);
  }, [messages, scrollToBottom]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || isSending) return;

    const tempId = `temp-${Date.now()}`;
    const optimistic: UiMessage = {
      id: tempId,
      content,
      senderId: meId,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    setMessages((prev) => merge(prev, []).concat(optimistic));
    setDraft("");
    inputRef.current?.focus();

    startSending(async () => {
      const res = await sendMessage(content);
      setMessages((prev) => {
        if (res.ok) {
          // Remplace le brouillon par le message réel confirmé.
          const withoutTemp = prev.filter((m) => m.id !== tempId);
          return merge(withoutTemp, [res.message]);
        }
        // Échec : on marque le brouillon comme non envoyé.
        return prev.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m));
      });
    });
  };

  if (!partner) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
        <ChatsCircle size={48} weight="duotone" className="text-brand-300" />
        <p className="text-sm font-semibold text-slate-700">Pas encore de partenaire</p>
        <p className="max-w-xs text-xs text-slate-400">
          Invitez votre partenaire à rejoindre le couple pour démarrer votre discussion privée.
        </p>
      </div>
    );
  }

  return (
    // Bandeau fixe entre l'en-tête de l'app et la barre de navigation du bas.
    <div
      className="fixed inset-x-0 z-0 mx-auto flex max-w-lg flex-col bg-[var(--background)]"
      style={{
        top: "calc(env(safe-area-inset-top) + 66px)",
        bottom: "calc(env(safe-area-inset-bottom) + 74px)",
      }}
    >
      {/* En-tête du fil : avec qui je discute */}
      <div className="flex items-center gap-2.5 border-b border-slate-200/70 bg-white/90 px-4 py-2.5 backdrop-blur">
        <Avatar name={partner.name} src={partner.image} size={36} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-800">{partner.name}</p>
          <p className="text-[11px] text-brand-600">Discussion privée</p>
        </div>
      </div>

      {/* Liste des messages */}
      <div ref={scrollRef} className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <ChatsCircle size={40} weight="duotone" className="text-brand-300" />
            <p className="text-sm text-slate-400">
              Aucun message. Écrivez le premier mot&nbsp;!
            </p>
          </div>
        ) : (
          messages.map((m, i) => {
            const mine = m.senderId === meId;
            const showDay = i === 0 || dayKey(m.createdAt) !== dayKey(messages[i - 1].createdAt);
            return (
              <div key={m.id}>
                {showDay && (
                  <div className="my-3 flex justify-center">
                    <span className="rounded-full bg-slate-200/70 px-3 py-0.5 text-[11px] font-medium text-slate-500">
                      {dayLabel(m.createdAt)}
                    </span>
                  </div>
                )}
                <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${
                      mine
                        ? "rounded-br-md bg-gradient-to-br from-brand-600 to-brand-700 text-white"
                        : "rounded-bl-md border border-slate-200/70 bg-white text-slate-800"
                    } ${m.failed ? "opacity-70 ring-1 ring-rose-300" : ""}`}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.content}</p>
                    <div
                      className={`mt-0.5 flex items-center justify-end gap-1 text-[10px] ${
                        mine ? "text-brand-100/80" : "text-slate-400"
                      }`}
                    >
                      {m.failed ? (
                        <span className="flex items-center gap-1 text-rose-500">
                          <WarningCircle size={12} weight="fill" /> Non envoyé
                        </span>
                      ) : m.pending ? (
                        <Clock size={12} weight="bold" />
                      ) : (
                        <span>{timeFmt(m.createdAt)}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Zone de saisie */}
      <form
        onSubmit={submit}
        className="flex items-end gap-2 border-t border-slate-200/70 bg-white/95 px-3 py-2.5 backdrop-blur"
      >
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={2000}
          placeholder={`Écrire à ${partner.name}…`}
          className="field !py-2.5"
          autoComplete="off"
          aria-label="Votre message"
        />
        <button
          type="submit"
          disabled={!draft.trim() || isSending}
          aria-label="Envoyer"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-lift transition active:translate-y-px disabled:opacity-40"
        >
          {isSending ? <Spinner size={20} /> : <PaperPlaneRight size={20} weight="fill" />}
        </button>
      </form>
    </div>
  );
}
