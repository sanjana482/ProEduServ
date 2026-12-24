"use client";

import React, { useEffect, useRef } from "react";

export default function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lines2Ref = useRef<HTMLDivElement | null>(null);
  const auRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const cv = canvasRef.current;
    const l2 = lines2Ref.current;
    if (!cv) return;

    const cx = cv.getContext("2d");
    if (!cx) return;

    const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let N: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
    let mx = -999;
    let my = -999;
    let rafId = 0;

    const size = () => {
      const r = cv.getBoundingClientRect();
      const d = window.devicePixelRatio || 1;
      W = r.width;
      H = r.height;
      cv.width = W * d;
      cv.height = H * d;
      cx.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.min(28, Math.round((W * H) / 36000));
      N = Array.from({ length: n }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: 1 + Math.random() * 1.6,
      }));
    };

    const tick = () => {
      cx.clearRect(0, 0, W, H);
      for (const a of N) {
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > W) a.vx *= -1;
        if (a.y < 0 || a.y > H) a.vy *= -1;
      }
      for (let i = 0; i < N.length; i++) {
        const a = N[i];
        for (let j = i + 1; j < N.length; j++) {
          const b = N[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 130) {
            cx.strokeStyle = `rgba(75,37,135,${0.13 * (1 - d / 130)})`;
            cx.lineWidth = 1;
            cx.beginPath();
            cx.moveTo(a.x, a.y);
            cx.lineTo(b.x, b.y);
            cx.stroke();
          }
        }
        const m = Math.hypot(a.x - mx, a.y - my);
        if (m < 160) {
          cx.strokeStyle = `rgba(249,122,47,${0.35 * (1 - m / 160)})`;
          cx.beginPath();
          cx.moveTo(a.x, a.y);
          cx.lineTo(mx, my);
          cx.stroke();
        }
        cx.fillStyle = "rgba(75,37,135,.4)";
        cx.beginPath();
        cx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        cx.fill();
      }
      if (!RM && interacting) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    let interacting = false;
    let stopTimer: number | null = null;

    const onPointerMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      if (l2) {
        l2.style.setProperty("--mx", `${mx}px`);
        l2.style.setProperty("--my", `${my}px`);
      }
      if (RM) return;
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      auRefs.current.forEach((g, i) => {
        if (g) {
          g.style.translate = `${x * -30 * (i + 1)}px ${y * -30 * (i + 1)}px`;
        }
      });
      if (!interacting && window.innerWidth >= 1024) {
        interacting = true;
        rafId = window.requestAnimationFrame(tick);
      }
      if (stopTimer) window.clearTimeout(stopTimer);
      stopTimer = window.setTimeout(() => {
        interacting = false;
      }, 1200);
    };

    const initTimer = window.setTimeout(() => {
      size();
      tick();
    }, 1500);
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onPointerMove);
      if (stopTimer) window.clearTimeout(stopTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="pro-bg" aria-hidden="true">
      <i
        ref={(el) => {
          auRefs.current[0] = el;
        }}
        className="pro-au pro-au1"
      />
      <i
        ref={(el) => {
          auRefs.current[1] = el;
        }}
        className="pro-au pro-au2"
      />
      <i
        ref={(el) => {
          auRefs.current[2] = el;
        }}
        className="pro-au pro-au3"
      />
      <div className="pro-lines" />
      <div className="pro-spot" />
      <div className="pro-rib" />
      <div className="pro-lines2" ref={lines2Ref} />
      <canvas className="pro-cv" ref={canvasRef} />
      <div className="pro-grain" />

      {/* Campus Architecture Skyline */}
      <svg className="pro-sky" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice">
        <path pathLength={1} style={{ "--i": 0 } as React.CSSProperties} d="M0 190H1200" />
        <path
          pathLength={1}
          style={{ "--i": 1 } as React.CSSProperties}
          d="M60 190V120H200V190M80 190V150a10 10 0 0 1 20 0V190M120 190V150a10 10 0 0 1 20 0V190M160 190V150a10 10 0 0 1 20 0V190M60 120L130 92L200 120"
        />
        <path
          pathLength={1}
          style={{ "--i": 2 } as React.CSSProperties}
          d="M260 190V70H310V190M255 70L285 18L315 70M285 100m-11 0a11 11 0 1 0 22 0a11 11 0 1 0-22 0M285 100V93M285 100H291"
        />
        <path
          pathLength={1}
          style={{ "--i": 3 } as React.CSSProperties}
          d="M400 190V130H640V190M430 190V130M460 190V130M580 190V130M610 190V130M470 130C470 72 570 72 570 130M520 78V46M512 54H528"
        />
        <path
          pathLength={1}
          style={{ "--i": 4 } as React.CSSProperties}
          d="M720 190V90H780V190M714 90L750 28L786 90M740 190V150a10 10 0 0 1 20 0V190M740 120H760"
        />
        <path
          pathLength={1}
          style={{ "--i": 5 } as React.CSSProperties}
          d="M860 190V135H1100V190M850 135H1110M880 190V160a10 10 0 0 1 20 0V190M920 190V160a10 10 0 0 1 20 0V190M960 190V160a10 10 0 0 1 20 0V190M1000 190V160a10 10 0 0 1 20 0V190M1040 190V160a10 10 0 0 1 20 0V190"
        />
      </svg>

      {/* Flowing Sine Waves */}
      <svg className="pro-waves" viewBox="0 0 1200 300" preserveAspectRatio="none">
        <path d="M-600 150 C-450 70 -150 230 0 150 S450 70 600 150 S1050 230 1200 150 S1650 70 1800 150 S2250 230 2400 150" />
        <path d="M-600 190 C-450 110 -150 270 0 190 S450 110 600 190 S1050 270 1200 190 S1650 110 1800 190 S2250 270 2400 190" />
        <path d="M-600 230 C-450 150 -150 310 0 230 S450 150 600 230 S1050 310 1200 230 S1650 150 1800 230 S2250 310 2400 230" />
      </svg>
    </div>
  );
}
