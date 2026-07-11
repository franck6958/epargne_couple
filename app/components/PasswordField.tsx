"use client";

import { useState } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react";

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  /** Classes appliquées au conteneur (marges, etc.). */
  wrapperClassName?: string;
};

export default function PasswordField({ wrapperClassName = "", ...props }: Props) {
  const [show, setShow] = useState(false);

  return (
    <div className={`relative ${wrapperClassName}`}>
      <input {...props} type={show ? "text" : "password"} className="field pr-11" />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        aria-pressed={show}
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition-colors hover:text-brand-700"
      >
        {show ? <EyeSlash size={20} weight="duotone" /> : <Eye size={20} weight="duotone" />}
      </button>
    </div>
  );
}
