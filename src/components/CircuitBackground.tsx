"use client";
import { useEffect, useRef } from "react";

/**
 * eisenenergy.com'daki enerji devre çizgilerinin rafine edilmiş hâli.
 * - Ekran genişliğine göre çizgi sayısı azalır (mobilde daha az)
 * - Sekme gizliyken durur, prefers-reduced-motion'da tek kare statik çizilir
 * - Piksel oranı 2 ile sınırlandırılır
 */
export function CircuitBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0, h = 0, raf = 0, running = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    type Pt = { x: number; y: number };
    class Line {
      x = 0; y = 0; vx = 0; vy = 0; hist: Pt[] = []; max = 0; turn = 0; alpha = 0; nodes: Pt[] = [];
      constructor() { this.reset(true); }
      reset(initial = false) {
        const fromLeft = Math.random() > 0.5;
        this.x = initial ? Math.random() * w : fromLeft ? -40 : w + 40;
        this.y = Math.round((Math.random() * h) / 24) * 24;
        const speed = 0.3 + Math.random() * 0.45; // yavaş, sakin akış
        this.vx = fromLeft ? speed : -speed;
        this.vy = 0;
        this.hist = [];
        this.nodes = [];
        this.max = 90 + Math.floor(Math.random() * 90);
        this.turn = 90 + Math.floor(Math.random() * 160);
        this.alpha = 0.14 + Math.random() * 0.24;
      }
      update() {
        this.hist.push({ x: this.x, y: this.y });
        if (this.hist.length > this.max) this.hist.shift();
        if (--this.turn <= 0) {
          this.nodes.push({ x: this.x, y: this.y });
          if (this.nodes.length > 4) this.nodes.shift();
          if (this.vy === 0) { this.vy = (Math.random() > 0.5 ? 1 : -1) * Math.abs(this.vx) * 0.7; this.turn = 50 + Math.floor(Math.random() * 70); }
          else { this.vy = 0; this.turn = 120 + Math.floor(Math.random() * 200); }
        }
        this.x += this.vx; this.y += this.vy;
        if (this.x < -160 || this.x > w + 160 || this.y < -120 || this.y > h + 120) this.reset();
      }
      draw(c: CanvasRenderingContext2D) {
        if (this.hist.length < 2) return;
        const tail = this.hist[0];
        const head = this.hist[this.hist.length - 1];
        const g = c.createLinearGradient(tail.x, tail.y, head.x, head.y);
        g.addColorStop(0, "rgba(118,185,146,0)");
        g.addColorStop(1, `rgba(118,185,146,${this.alpha})`);
        c.beginPath();
        c.moveTo(tail.x, tail.y);
        for (let i = 1; i < this.hist.length; i++) c.lineTo(this.hist[i].x, this.hist[i].y);
        c.strokeStyle = g; c.lineWidth = 1.25; c.stroke();
        for (const n of this.nodes) { c.beginPath(); c.arc(n.x, n.y, 1.6, 0, Math.PI * 2); c.fillStyle = `rgba(126,196,155,${this.alpha * 0.7})`; c.fill(); }
        c.beginPath(); c.arc(head.x, head.y, 2.2, 0, Math.PI * 2);
        c.fillStyle = `rgba(160,232,190,${Math.min(1, this.alpha + 0.35)})`;
        c.shadowColor = "rgba(111,207,151,.8)"; c.shadowBlur = 8; c.fill(); c.shadowBlur = 0;
      }
    }

    let lines: Line[] = [];
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Daha az parçacık: sade ve dikkat dağıtmayan arka plan
      const count = w < 640 ? 4 : w < 1100 ? 6 : 9;
      lines = Array.from({ length: count }, () => new Line());
      if (reduce.matches) staticFrame();
    };
    const staticFrame = () => {
      ctx.clearRect(0, 0, w, h);
      for (const l of lines) { for (let i = 0; i < l.max; i++) l.update(); l.draw(ctx); }
    };
    const frame = () => {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (const l of lines) { l.update(); l.draw(ctx); }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { cancelAnimationFrame(raf); if (reduce.matches) { staticFrame(); return; } running = true; raf = requestAnimationFrame(frame); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    const onVis = () => (document.hidden ? stop() : start());

    resize(); start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVis);
    reduce.addEventListener?.("change", start);
    return () => { stop(); window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", onVis); reduce.removeEventListener?.("change", start); };
  }, []);

  return (
    <>
      <div className="circuit-bg" aria-hidden="true"><canvas ref={ref} /></div>
      <div className="ambient" aria-hidden="true" />
    </>
  );
}
