"use client";
import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { useI18n } from "@/i18n/client";

/**
 * Açılış alanı görseli: enerji kaynaklarından batarya yığınına ve yüklere
 * akan enerjiyi anlatan özgün SVG. Hareketler CSS ile yapılır ve
 * prefers-reduced-motion durumunda durur.
 */
const sources = [
  { y: 120, icon: "M0-9v-4M0 9v4M-9 0h-4M9 0h4M-6.4-6.4l-2.8-2.8M6.4 6.4l2.8 2.8M-6.4 6.4l-2.8 2.8M6.4-6.4l2.8-2.8M0-5a5 5 0 1 0 0 10A5 5 0 1 0 0-5" },
  { y: 280, icon: "M-4-12v6M4-12v6M-8-6h16v4a8 8 0 0 1-16 0v-4ZM0 6v7" },
  { y: 440, icon: "M-11 5h22V0l-3-7h-16l-3 7v5ZM-6 9a2.5 2.5 0 1 0 0-.1M6 9a2.5 2.5 0 1 0 0-.1" },
];

const flows = [
  "M104 120 H158 Q176 120 176 138 V196 Q176 214 194 214 H214",
  "M104 280 H214",
  "M104 440 H158 Q176 440 176 422 V364 Q176 346 194 346 H214",
];
const out = "M420 280 H452";
const out2 = "M506 280 H526";

export function HeroVisual() {
  const { m } = useI18n();
  const t = m.home;
  const modules = [0, 1, 2];
  // Kart genişlikleri: metin uzunluğu ölçülür; sağ kart sağ kenara, alt kart sola sabitlenir
  const socLabel = useRef<SVGTextElement>(null);
  const socText = useRef<SVGTextElement>(null);
  const custA = useRef<SVGTextElement>(null);
  const custB = useRef<SVGTextElement>(null);
  const [socW, setSocW] = useState(176);
  const [custW, setCustW] = useState(200);
  useLayoutEffect(() => {
    const measure = () => {
      const w = (r: RefObject<SVGTextElement | null>) => { try { return r.current?.getComputedTextLength() ?? 0; } catch { return 0; } };
      setSocW(Math.min(240, Math.max(176, Math.ceil(Math.max(w(socLabel), w(socText)) + 36))));
      setCustW(Math.min(360, Math.max(200, Math.ceil(Math.max(w(custA), w(custB)) + 52))));
    };
    measure();
    document.fonts?.ready.then(measure).catch(() => undefined);
  }, [t.hvSoc, t.hvBalance, t.hvCustom, t.hvVerified]);
  const socX = 568 - socW;
  return (
    <svg viewBox="0 0 600 560" role="img" aria-label={t.heroVisualAria}>
      <defs>
        <linearGradient id="hvFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f363e" /><stop offset="1" stopColor="#1a1e23" /></linearGradient>
        <linearGradient id="hvTop" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#3b434c" /><stop offset="1" stopColor="#5a646e" /></linearGradient>
        <linearGradient id="hvSide" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1f2328" /><stop offset="1" stopColor="#101215" /></linearGradient>
        <linearGradient id="hvMetal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8e98a3" /><stop offset=".5" stopColor="#f3f5f8" /><stop offset="1" stopColor="#8e98a3" /></linearGradient>
        <linearGradient id="hvLine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7ec49b" stopOpacity=".15" /><stop offset="1" stopColor="#7ec49b" stopOpacity=".7" /></linearGradient>
        <radialGradient id="hvHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#6fcf97" stopOpacity=".28" /><stop offset="1" stopColor="#6fcf97" stopOpacity="0" /></radialGradient>
        <radialGradient id="hvShadow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#000" stopOpacity=".6" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <filter id="hvBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        <pattern id="hvGrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="rgba(126,196,155,.07)" /></pattern>
      </defs>

      <rect x="20" y="40" width="560" height="480" rx="28" fill="url(#hvGrid)" opacity=".9" />
      <circle cx="318" cy="280" r="210" fill="url(#hvHalo)" className="hv-glow" />

      {/* Akış hatları */}
      {flows.map((d, i) => (
        <g key={d}>
          <path d={d} fill="none" stroke="rgba(126,196,155,.18)" strokeWidth="2" />
          <path d={d} fill="none" stroke="#7ec49b" strokeWidth="2" className={`hv-flow ${i === 1 ? "" : "hv-flow--slow"}`} />
          <circle r="4" fill="#a0e8be" className="hv-pulse" style={{ offsetPath: `path("${d}")`, animationDelay: `${i * 0.9}s`, filter: "drop-shadow(0 0 6px #6fcf97)" }} />
        </g>
      ))}
      {[out, out2].map((d) => (
        <g key={d}>
          <path d={d} fill="none" stroke="rgba(126,196,155,.2)" strokeWidth="2" />
          <path d={d} fill="none" stroke="#7ec49b" strokeWidth="2" className="hv-flow" />
        </g>
      ))}

      {/* Kaynak düğümleri */}
      {sources.map((s, si) => (
        <g key={s.y} transform={`translate(70 ${s.y})`}>
          <circle r="34" fill="#181b1f" stroke="rgba(126,196,155,.35)" />
          <circle r="34" fill="none" stroke="#7ec49b" strokeOpacity=".5" className="hv-ring" />
          <circle r="25" fill="rgba(126,196,155,.08)" />
          <path d={s.icon} fill="none" stroke="#8fd1ab" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <text y="56" textAnchor="middle" fill="#8e98a3" fontSize="10.5" letterSpacing="2.4" fontFamily="var(--font-plex-mono), monospace">{t.hvSources[si]}</text>
        </g>
      ))}

      {/* Batarya yığını */}
      <ellipse cx="320" cy="446" rx="150" ry="22" fill="url(#hvShadow)" />
      {modules.map((m) => {
        const y = 352 - m * 92;
        const x = 214, w = 176, h = 78, dx = 30, dy = 16;
        return (
          <g key={m}>
            <path d={`M${x + w} ${y}l${dx} ${-dy}v${h}l${-dx} ${dy}Z`} fill="url(#hvSide)" />
            <path d={`M${x} ${y}l${dx} ${-dy}h${w}l${-dx} ${dy}Z`} fill="url(#hvTop)" />
            <rect x={x} y={y} width={w} height={h} fill="url(#hvFront)" />
            <path d={`M${x} ${y}h${w}l${dx} ${-dy}`} fill="none" stroke="rgba(255,255,255,.22)" />
            <rect x={x + 12} y={y + 12} width={w - 24} height={38} rx="5" fill="rgba(0,0,0,.3)" stroke="rgba(255,255,255,.06)" />
            {Array.from({ length: 8 }, (_, i) => (
              <g key={i}>
                <rect x={x + 18 + i * 19} y={y + 18} width="14" height="26" rx="3" fill="#6fcf97" className="hv-cell" style={{ ["--d" as string]: (2 - m) * 8 + i } as CSSProperties} />
              </g>
            ))}
            <rect x={x + 12} y={y + 58} width={w - 24} height="6" rx="3" fill="rgba(255,255,255,.06)" />
            <rect x={x + 12} y={y + 58} width={w - 24} height="6" rx="3" fill="#7ec49b" className="hv-level" style={{ animationDelay: `${(2 - m) * 0.25}s` }} />
            <path d={`M${x} ${y + h - 1}h${w}`} stroke="#7ec49b" strokeOpacity=".6" />
          </g>
        );
      })}
      {/* Kutup başları */}
      {[262, 342].map((x, i) => (
        <g key={x}>
          <rect x={x - 7} y={150} width="14" height="12" fill="url(#hvMetal)" />
          <ellipse cx={x} cy={150} rx="7" ry="3.5" fill="#e8ecef" />
          <ellipse cx={x} cy={162} rx="9" ry="4" fill="none" stroke={i ? "#7ec49b" : "#e2b35f"} strokeWidth="1.5" />
        </g>
      ))}

      {/* BMS yongası */}
      <g transform="translate(479 280)">
        <rect x="-27" y="-27" width="54" height="54" rx="10" fill="#1b1f24" stroke="rgba(126,196,155,.45)" />
        {[-14, 0, 14].map((o) => (
          <g key={o} stroke="rgba(126,196,155,.45)" strokeWidth="1.5">
            <path d={`M${o} -27v-7M${o} 27v7M-27 ${o}h-7M27 ${o}h7`} />
          </g>
        ))}
        <text y="4" textAnchor="middle" fill="#cfe9d9" fontSize="11" fontWeight="600" letterSpacing="1.5" fontFamily="var(--font-plex-mono), monospace">BMS</text>
      </g>

      {/* Yük düğümü */}
      <g transform="translate(548 280)">
        <circle r="22" fill="#181b1f" stroke="rgba(126,196,155,.45)" />
        <path d="M2-10-6 2h6l-2 8 8-12H0l2-8Z" fill="#8fd1ab" />
        <text y="42" textAnchor="middle" fill="#8e98a3" fontSize="10.5" letterSpacing="2.4" fontFamily="var(--font-plex-mono), monospace">{t.hvLoad}</text>
      </g>

      {/* Bilgi kartları — genişlik metne göre ölçülür (dil değişince taşmaz) */}
      <g className="hv-float" style={{ transformBox: "fill-box" }}>
        <rect x={socX} y="52" width={socW} height="74" rx="14" fill="rgba(26,29,34,.92)" stroke="rgba(126,196,155,.3)" />
        <text ref={socLabel} x={socX + 18} y="78" fill="#8e98a3" fontSize="9.5" letterSpacing="2" fontFamily="var(--font-plex-mono), monospace">{t.hvSoc}</text>
        <rect x={socX + 18} y="92" width={socW - 36} height="8" rx="4" fill="rgba(255,255,255,.07)" />
        <rect x={socX + 18} y="92" width={socW - 36} height="8" rx="4" fill="#6fcf97" className="hv-level" />
        <text ref={socText} x={socX + 18} y="116" fill="#a2abb5" fontSize="10" fontFamily="var(--font-plex), sans-serif">{t.hvBalance}</text>
      </g>
      <g className="hv-float hv-float--b" style={{ transformBox: "fill-box" }}>
        <rect x="216" y="468" width={custW} height="54" rx="14" fill="rgba(26,29,34,.92)" stroke="rgba(126,196,155,.3)" />
        {/* Sabit durum noktası: metin bloğunun dikey ortasında, animasyonsuz */}
        <circle cx="236" cy="495" r="4" fill="#6fcf97" />
        <text ref={custA} x="250" y="491" fill="#e4e7eb" fontSize="12" fontWeight="600" fontFamily="var(--font-plex), sans-serif">{t.hvCustom}</text>
        <text ref={custB} x="250" y="508" fill="#828c97" fontSize="10" fontFamily="var(--font-plex), sans-serif">{t.hvVerified}</text>
      </g>
    </svg>
  );
}
