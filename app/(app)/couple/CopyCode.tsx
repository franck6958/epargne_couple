"use client";

import { useState } from "react";
import { Copy, Check } from "@phosphor-icons/react";

export default function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* ignore */
        }
      }}
      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-brand-300 bg-white py-2.5 text-sm font-semibold text-brand-700"
    >
      {copied ? (
        <>
          <Check size={17} weight="bold" /> Code copié
        </>
      ) : (
        <>
          <Copy size={17} weight="duotone" /> Copier le code
        </>
      )}
    </button>
  );
}
