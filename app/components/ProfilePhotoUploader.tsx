"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Camera, Trash } from "@phosphor-icons/react";
import Avatar from "./Avatar";
import { updateProfilePhoto, removeProfilePhoto } from "@/app/actions/profile";

/** Lit un fichier image, le recadre en carré et le redimensionne, renvoie une data URL JPEG. */
function fileToSquareDataUrl(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("canvas"));
        const s = Math.min(img.width, img.height); // côté du carré source (recadrage centré)
        const sx = (img.width - s) / 2;
        const sy = (img.height - s) / 2;
        ctx.drawImage(img, sx, sy, s, s, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfilePhotoUploader({
  name,
  image,
}: {
  name: string;
  image: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permet de re-choisir le même fichier
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choisissez un fichier image.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const dataUrl = await fileToSquareDataUrl(file, 256);
      const res = await updateProfilePhoto(dataUrl);
      if (res.error) setError(res.error);
      else router.refresh();
    } catch {
      setError("Impossible de traiter cette image.");
    } finally {
      setBusy(false);
    }
  }

  async function onRemove() {
    setBusy(true);
    setError(null);
    try {
      await removeProfilePhoto();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="relative shrink-0"
        aria-label="Changer la photo de profil"
      >
        <Avatar name={name} src={image} size={72} />
        <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-white ring-2 ring-white">
          <Camera size={15} weight="fill" />
        </span>
      </button>

      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="rounded-full bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
          >
            {busy ? "Enregistrement…" : image ? "Changer la photo" : "Ajouter une photo"}
          </button>
          {image && (
            <button
              type="button"
              onClick={onRemove}
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-500 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <Trash size={14} weight="duotone" /> Retirer
            </button>
          )}
        </div>
        {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
        <p className="mt-1 text-[11px] text-slate-400">JPG ou PNG · recadrée en carré.</p>
      </div>

      <input ref={inputRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
    </div>
  );
}
