"use client";
import { useId, type ReactNode } from "react";
import type { ProductVisualKind } from "@/content/products";
import { useI18n } from "@/i18n/client";

/**
 * Temsili ürün görselleri (SVG). Gerçek ürün fotoğrafları sağlandığında
 * ürün verisine görsel alanı eklenerek değiştirilebilir.
 */
const DX = 34, DY = 18;

function box(x: number, y: number, w: number, h: number, d = 1) {
  const dx = DX * d, dy = DY * d;
  return {
    front: `M${x} ${y}h${w}v${h}h${-w}Z`,
    top: `M${x} ${y}l${dx} ${-dy}h${w}l${-dx} ${dy}Z`,
    side: `M${x + w} ${y}l${dx} ${-dy}v${h}l${-dx} ${dy}Z`,
  };
}

export function ProductVisual({ kind, accent = "green", cells = 12, title }: { kind: ProductVisualKind; accent?: "green" | "silver" | "amber"; cells?: number; title?: string }) {
  const { m, fmt } = useI18n();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (n: string) => `${n}-${uid}`;
  const acc = accent === "amber" ? "#e2b35f" : accent === "silver" ? "#c9cfd6" : "#7ec49b";
  const accGlow = accent === "amber" ? "rgba(226,179,95,.55)" : accent === "silver" ? "rgba(201,207,214,.45)" : "rgba(111,207,151,.6)";

  const defs = (
    <defs>
      <linearGradient id={id("f")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#323941" /><stop offset="1" stopColor="#1a1e23" /></linearGradient>
      <linearGradient id={id("t")} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#3d464f" /><stop offset="1" stopColor="#59636d" /></linearGradient>
      <linearGradient id={id("s")} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1f2328" /><stop offset="1" stopColor="#111316" /></linearGradient>
      <linearGradient id={id("m")} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8e98a3" /><stop offset=".5" stopColor="#f3f5f8" /><stop offset="1" stopColor="#8e98a3" /></linearGradient>
      <radialGradient id={id("sh")} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#000" stopOpacity=".55" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      <filter id={id("g")} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" /></filter>
    </defs>
  );

  const Box = ({ x, y, w, h, d = 1 }: { x: number; y: number; w: number; h: number; d?: number }) => {
    const b = box(x, y, w, h, d);
    return (
      <g>
        <path d={b.side} fill={`url(#${id("s")})`} />
        <path d={b.top} fill={`url(#${id("t")})`} />
        <path d={b.front} fill={`url(#${id("f")})`} />
        <path d={`M${x} ${y}h${w}l${DX * d} ${-DY * d}`} fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="1" />
        <path d={`M${x} ${y + h}V${y}`} fill="none" stroke="rgba(255,255,255,.08)" />
      </g>
    );
  };

  const Led = ({ x, y, n = 5, lit = 4, w = 9 }: { x: number; y: number; n?: number; lit?: number; w?: number }) => (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <g key={i}>
          {i < lit && <rect x={x + i * (w + 3)} y={y} width={w} height={4} rx={2} fill={acc} filter={`url(#${id("g")})`} opacity=".8" />}
          <rect x={x + i * (w + 3)} y={y} width={w} height={4} rx={2} fill={i < lit ? acc : "rgba(255,255,255,.1)"} />
        </g>
      ))}
    </g>
  );

  const Terminal = ({ x, y, c }: { x: number; y: number; c: string }) => (
    <g>
      <ellipse cx={x} cy={y + 6} rx={9} ry={4.5} fill="#15181b" />
      <rect x={x - 7} y={y - 4} width={14} height={10} fill={`url(#${id("m")})`} />
      <ellipse cx={x} cy={y - 4} rx={7} ry={3.5} fill="#e6eaee" />
      <ellipse cx={x} cy={y + 6} rx={9} ry={4.5} fill="none" stroke={c} strokeWidth="1.5" opacity=".9" />
    </g>
  );

  const shadow = (cx: number, cy: number, rx: number) => <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.16} fill={`url(#${id("sh")})`} />;

  let body: ReactNode = null;
  switch (kind) {
    case "module": {
      const x = 58, y = 108, w = 176, h = 82;
      body = (
        <>
          {shadow(165, 196, 140)}
          <Box x={x} y={y} w={w} h={h} d={1.15} />
          <Terminal x={118} y={92} c="#e2b35f" />
          <Terminal x={196} y={92} c={acc} />
          <rect x={x + 14} y={y + 14} width={w - 28} height={22} rx={4} fill="rgba(0,0,0,.25)" stroke="rgba(255,255,255,.06)" />
          <Led x={x + 22} y={y + 23} n={6} lit={5} />
          <image href="/brand/eisen-mark-96.png" x={x + w - 54} y={y + 16} width={32} height={18} opacity=".9" />
          {Array.from({ length: Math.min(cells, 18) }, (_, i) => (
            <rect key={i} x={x + 14 + i * ((w - 28) / Math.min(cells, 18))} y={y + 46} width={Math.max(3, (w - 28) / Math.min(cells, 18) - 4)} height={24} rx={1.5} fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.05)" />
          ))}
          <path d={`M${x} ${y + h - 1}h${w}`} stroke={acc} strokeWidth="2" opacity=".75" />
        </>
      );
      break;
    }
    case "rack": {
      const x = 96, y = 50, w = 112, h = 168;
      body = (
        <>
          {shadow(170, 222, 110)}
          <Box x={x} y={y} w={w} h={h} d={1.1} />
          {Array.from({ length: 6 }, (_, i) => (
            <g key={i}>
              <rect x={x + 10} y={y + 10 + i * 26} width={w - 20} height={21} rx={3} fill="rgba(0,0,0,.28)" stroke="rgba(255,255,255,.07)" />
              <circle cx={x + 20} cy={y + 20.5 + i * 26} r={2.4} fill={i < 5 ? acc : "rgba(255,255,255,.15)"} />
              {i < 5 && <circle cx={x + 20} cy={y + 20.5 + i * 26} r={3.5} fill={acc} filter={`url(#${id("g")})`} opacity=".7" />}
              <path d={`M${x + 32} ${y + 20.5 + i * 26}h${w - 54}`} stroke="rgba(255,255,255,.1)" strokeWidth="3" strokeLinecap="round" />
            </g>
          ))}
        </>
      );
      break;
    }
    case "pack": {
      const x = 70, y = 104, w = 152, h = 88;
      body = (
        <>
          {shadow(170, 198, 130)}
          <Box x={x} y={y} w={w} h={h} d={1.25} />
          <path d={`M${x + 52} ${y - 8} q30 -40 64 -8`} fill="none" stroke="#11140f" strokeWidth="9" strokeLinecap="round" opacity=".5" transform="translate(16 -12)" />
          <path d={`M${x + 52} ${y - 8} q30 -40 64 -8`} fill="none" stroke={`url(#${id("m")})`} strokeWidth="6" strokeLinecap="round" transform="translate(16 -14)" />
          <rect x={x + 16} y={y + 16} width={w - 32} height={36} rx={5} fill="rgba(0,0,0,.25)" stroke="rgba(255,255,255,.06)" />
          <image href="/brand/eisen-mark-96.png" x={x + 26} y={y + 25} width={34} height={19} />
          <Led x={x + 74} y={y + 32} n={4} lit={3} w={10} />
          <path d={`M${x} ${y + h - 1}h${w}`} stroke={acc} strokeWidth="2" opacity=".75" />
          <rect x={x + 16} y={y + 62} width={w - 32} height={10} rx={2} fill="rgba(255,255,255,.04)" />
        </>
      );
      break;
    }
    case "slim": {
      const x = 34, y = 128, w = 224, h = 44;
      const n = Math.min(cells, 14);
      body = (
        <>
          {shadow(160, 178, 150)}
          <Box x={x} y={y} w={w} h={h} d={0.75} />
          {Array.from({ length: n }, (_, i) => (
            <ellipse key={i} cx={x + 22 + i * ((w - 30) / n) + 10} cy={y - 7} rx={7} ry={3} fill="rgba(0,0,0,.18)" />
          ))}
          <rect x={x + 12} y={y + 12} width={w - 24} height={20} rx={10} fill="rgba(0,0,0,.25)" />
          <rect x={x + 16} y={y + 18} width={(w - 32) * 0.72} height={8} rx={4} fill={acc} opacity=".85" />
          <rect x={x + 16} y={y + 18} width={(w - 32) * 0.72} height={8} rx={4} fill={acc} filter={`url(#${id("g")})`} opacity=".6" />
          <path d={`M${x} ${y + 22} c-18 0 -22 26 -6 34`} fill="none" stroke="#0e1012" strokeWidth="5" strokeLinecap="round" />
          <rect x={x - 14} y={y + 54} width={16} height={11} rx={2} fill={`url(#${id("m")})`} />
        </>
      );
      break;
    }
    case "rugged": {
      const x = 70, y = 104, w = 160, h = 92;
      body = (
        <>
          {shadow(172, 202, 136)}
          <Box x={x} y={y} w={w} h={h} d={1.2} />
          {[[x - 3, y - 3], [x + w - 15, y - 3], [x - 3, y + h - 15], [x + w - 15, y + h - 15]].map(([cx, cy], i) => (
            <rect key={i} x={cx} y={cy} width={18} height={18} rx={4} fill="#2a2620" stroke={acc} strokeWidth="1.5" />
          ))}
          <rect x={x + 30} y={y + 18} width={w - 60} height={14} rx={3} fill="rgba(0,0,0,.35)" />
          <rect x={x + 62} y={y + 44} width={36} height={26} rx={4} fill="rgba(0,0,0,.3)" stroke={acc} strokeOpacity=".6" />
          <path d={`M${x + 70} ${y + 57}h20`} stroke={acc} strokeWidth="3" strokeLinecap="round" />
          <path d={`M${x + 60} ${y - 20} h${w - 60}`} stroke="#0f1113" strokeWidth="8" strokeLinecap="round" transform={`translate(10 0)`} />
          <path d={`M${x + 60} ${y - 22} h${w - 60}`} stroke={`url(#${id("m")})`} strokeWidth="5" strokeLinecap="round" transform={`translate(10 0)`} />
        </>
      );
      break;
    }
    case "display": {
      const x = 98, y = 72, w = 124, h = 116;
      const r = 32, cx = x + w / 2, cy = y + 52, circ = 2 * Math.PI * r;
      body = (
        <>
          {shadow(168, 194, 100)}
          <Box x={x} y={y} w={w} h={h} d={0.45} />
          <rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} rx={10} fill="#0b0d0f" stroke="rgba(255,255,255,.08)" />
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="6" />
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={acc} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${circ * 0.78} ${circ}`} transform={`rotate(-90 ${cx} ${cy})`} />
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={accGlow} strokeWidth="8" strokeDasharray={`${circ * 0.78} ${circ}`} transform={`rotate(-90 ${cx} ${cy})`} filter={`url(#${id("g")})`} />
          <text x={cx} y={cy + 6} textAnchor="middle" fill="#f3f5f8" fontFamily="var(--font-display), sans-serif" fontSize="17" fontWeight="600">SoC</text>
          <path d={`M${x + 24} ${y + 98}h${w - 48}`} stroke="rgba(255,255,255,.12)" strokeWidth="4" strokeLinecap="round" />
        </>
      );
      break;
    }
  }

  return (
    <svg viewBox="0 0 320 240" role="img" aria-label={title ? fmt(m.shop.visualAltNamed, { name: title }) : m.shop.visualAlt}>
      {defs}
      {body}
    </svg>
  );
}
