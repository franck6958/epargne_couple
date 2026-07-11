/** Pastille de profil : photo si fournie, sinon initiales sur dégradé stable. */
export default function Avatar({
  name,
  size = 36,
  src,
}: {
  name: string;
  size?: number;
  src?: string | null;
}) {
  const ring = {
    boxShadow: "0 2px 6px -2px rgba(15,23,42,.4)",
  } as const;

  if (src) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-white"
        style={{ width: size, height: size, ...ring }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={name} className="h-full w-full object-cover" />
      </span>
    );
  }

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  // Teinte stable à partir du nom (deux tons proches pour un dégradé doux).
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  const bg = `linear-gradient(135deg, hsl(${h} 45% 42%), hsl(${(h + 24) % 360} 48% 30%))`;

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white"
      style={{
        width: size,
        height: size,
        background: bg,
        fontSize: size * 0.4,
        ...ring,
      }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
