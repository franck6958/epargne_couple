"use client";

import { useRef, useState } from "react";
import { TrendUp } from "@phosphor-icons/react";
import { formatFcfa } from "@/lib/fcfa";

type Point = { label: string; amount: number; cumulative: number };

/** Coordonnées écran (viewBox) associées à chaque point de données. */
type Node = { x: number; y: number } & Point;

const W = 340;
const H = 176;
const PL = 10; // marge gauche
const PR = 10; // marge droite
const PT = 14; // marge haute
const PB = 26; // marge basse (labels de mois)

/** Courbe lissée (Catmull‑Rom → Bézier) avec une faible tension. */
function smoothPath(pts: Node[]): string {
  if (pts.length < 2) return pts.length === 1 ? `M ${pts[0].x} ${pts[0].y}` : "";
  const t = 0.16;
  const d = [`M ${pts[0].x} ${pts[0].y}`];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) * t;
    const c1y = p1.y + (p2.y - p0.y) * t;
    const c2x = p2.x - (p3.x - p1.x) * t;
    const c2y = p2.y - (p3.y - p1.y) * t;
    d.push(`C ${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`);
  }
  return d.join(" ");
}

/** Graphique d'évolution premium (aire lissée + ligne + interaction tactile), sans dépendance. */
export default function SavingsChart({ data }: { data: Point[] }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [active, setActive] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="p-5">
        <Header />
        <div className="mt-4 flex flex-col items-center gap-2 rounded-xl bg-slate-50/70 py-10 text-center">
          <TrendUp size={26} weight="duotone" className="text-brand-500/70" />
          <p className="max-w-[16rem] text-sm text-slate-400">
            Le graphique apparaîtra dès votre première épargne confirmée.
          </p>
        </div>
      </div>
    );
  }

  const n = data.length;
  const max = Math.max(...data.map((d) => d.cumulative), 1);
  const x = (i: number) => (n === 1 ? W / 2 : PL + (i * (W - PL - PR)) / (n - 1));
  const y = (v: number) => PT + (1 - v / max) * (H - PT - PB);

  const nodes: Node[] = data.map((d, i) => ({ ...d, x: x(i), y: y(d.cumulative) }));
  const line = smoothPath(nodes);
  const baseY = H - PB;
  const area = n === 1 ? "" : `${line} L ${nodes[n - 1].x} ${baseY} L ${nodes[0].x} ${baseY} Z`;

  const last = data[n - 1];
  const first = data[0];
  const lastNode = nodes[n - 1];

  // Lignes de repère horizontales discrètes
  const grid = [0, 0.5, 1].map((f) => PT + f * (H - PT - PB));

  // Labels de mois : au plus 5, échantillonnés régulièrement
  const maxLabels = 5;
  const step = n <= maxLabels ? 1 : Math.ceil((n - 1) / (maxLabels - 1));
  const labelIdx = new Set<number>();
  for (let i = 0; i < n; i += step) labelIdx.add(i);
  labelIdx.add(n - 1);

  const cur = active ?? n - 1;
  const curNode = nodes[cur];

  function handlePointer(clientX: number) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * W;
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(nodes[i].x - px);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    setActive(best);
  }

  return (
    <div className="p-5">
      <Header first={first.label} last={last.label} delta={last.amount} />

      <div className="relative mt-4 select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-none"
          role="img"
          aria-label="Évolution de l'épargne dans le temps"
          onPointerMove={(e) => handlePointer(e.clientX)}
          onPointerDown={(e) => handlePointer(e.clientX)}
          onPointerLeave={() => setActive(null)}
        >
          <defs>
            <linearGradient id="chartArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.30" />
              <stop offset="55%" stopColor="#14b8a6" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#14b8a6" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="chartLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0f766e" />
              <stop offset="80%" stopColor="#0d9488" />
              <stop offset="100%" stopColor="#d4a72c" />
            </linearGradient>
            <filter id="chartGlow" x="-20%" y="-40%" width="140%" height="180%">
              <feGaussianBlur stdDeviation="3.2" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Repères horizontaux */}
          {grid.map((gy, i) => (
            <line
              key={i}
              x1={PL}
              x2={W - PR}
              y1={gy}
              y2={gy}
              stroke="rgba(15,23,42,0.06)"
              strokeWidth="1"
              strokeDasharray={i === grid.length - 1 ? "0" : "2 4"}
            />
          ))}

          {/* Aire */}
          {area && <path className="chart-area" d={area} fill="url(#chartArea)" />}

          {/* Ligne */}
          <path
            className="chart-line"
            d={line}
            fill="none"
            stroke="url(#chartLine)"
            strokeWidth="2.6"
            strokeLinejoin="round"
            strokeLinecap="round"
            pathLength={1}
            filter="url(#chartGlow)"
          />

          {/* Curseur actif */}
          {active !== null && (
            <line
              x1={curNode.x}
              x2={curNode.x}
              y1={PT - 2}
              y2={baseY}
              stroke="rgba(13,148,136,0.35)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {/* Points intermédiaires (discrets) */}
          {nodes.map((nd, i) =>
            i === n - 1 ? null : (
              <circle
                key={i}
                cx={nd.x}
                cy={nd.y}
                r={active === i ? 4 : 2.2}
                fill={active === i ? "#0d9488" : "#0f766e"}
                stroke="#fff"
                strokeWidth={active === i ? 2 : 0}
              />
            ),
          )}

          {/* Point de valeur actuelle (accent or) avec anneau pulsé */}
          <circle className="chart-pulse" cx={lastNode.x} cy={lastNode.y} r="5" fill="#d4a72c" />
          <circle cx={lastNode.x} cy={lastNode.y} r="5.5" fill="#0f766e" stroke="#fff" strokeWidth="2.5" />
          {active === n - 1 && (
            <circle cx={lastNode.x} cy={lastNode.y} r="8.5" fill="none" stroke="#d4a72c" strokeWidth="1.5" />
          )}

          {/* Labels de mois */}
          {nodes.map((nd, i) =>
            labelIdx.has(i) ? (
              <text
                key={i}
                x={Math.min(Math.max(nd.x, PL + 10), W - PR - 10)}
                y={H - 8}
                textAnchor="middle"
                className="fill-slate-400"
                fontSize="9.5"
              >
                {nd.label}
              </text>
            ) : null,
          )}
        </svg>

        {/* Tooltip */}
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-ink/92 px-2.5 py-1.5 text-center shadow-lift ring-1 ring-white/10 backdrop-blur transition-opacity"
          style={{
            left: `${(curNode.x / W) * 100}%`,
            top: `${(curNode.y / H) * 100 - 3}%`,
            opacity: active === null ? 0 : 1,
          }}
        >
          <p className="text-[10px] font-medium uppercase tracking-wide text-brand-200">{curNode.label}</p>
          <p className="text-[13px] font-semibold text-white tnum">{formatFcfa(curNode.cumulative)}</p>
          <p className="text-[10px] text-emerald-300 tnum">+{formatFcfa(curNode.amount)}</p>
        </div>
      </div>
    </div>
  );
}

function Header({ first, last, delta }: { first?: string; last?: string; delta?: number }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="text-sm font-semibold text-slate-700">Évolution de l&apos;épargne</h2>
        {first && last && (
          <p className="mt-0.5 text-[11px] text-slate-400">
            {first === last ? first : `${first} → ${last}`}
          </p>
        )}
      </div>
      {typeof delta === "number" && delta > 0 && (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
          <TrendUp size={13} weight="bold" />
          <span className="tnum">+{formatFcfa(delta)}</span>
        </span>
      )}
    </div>
  );
}
