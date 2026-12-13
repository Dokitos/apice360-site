"use client";

import { useEffect, useRef } from "react";

/**
 * Poeira de luz a subir devagar atrás da contagem. Num canvas, porque são
 * dezenas de pontos a mexer a cada frame — em elementos do DOM isso pesava
 * num ecrã de evento ligado horas a fio. Com "reduzir movimento" fica parada.
 */
export function Particulas({ intensidade = 1 }: { intensidade?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const intensidadeRef = useRef(intensidade);
  useEffect(() => {
    intensidadeRef.current = intensidade;
  }, [intensidade]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let largura = 0;
    let altura = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function medir() {
      if (!canvas || !ctx) return;
      largura = canvas.clientWidth;
      altura = canvas.clientHeight;
      canvas.width = largura * dpr;
      canvas.height = altura * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    medir();

    const total = Math.round(Math.min(110, (largura * altura) / 16000));
    const pontos = Array.from({ length: total }, () => ({
      x: Math.random() * largura,
      y: Math.random() * altura,
      r: Math.random() * 1.6 + 0.4,
      v: Math.random() * 0.25 + 0.05,
      deriva: Math.random() * Math.PI * 2,
      laranja: Math.random() < 0.55,
    }));

    let frame = 0;
    function desenhar() {
      if (!ctx) return;
      ctx.clearRect(0, 0, largura, altura);
      const k = intensidadeRef.current;
      for (const p of pontos) {
        if (!parado) {
          p.y -= p.v * k;
          p.deriva += 0.01;
          p.x += Math.sin(p.deriva) * 0.15;
          if (p.y < -10) {
            p.y = altura + 10;
            p.x = Math.random() * largura;
          }
        }
        const alfa = Math.min(1, 0.25 + p.r / 3) * Math.min(1, 0.6 + 0.4 * k);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.8 + 0.2 * k), 0, Math.PI * 2);
        ctx.fillStyle = p.laranja ? `rgba(255,120,40,${alfa})` : `rgba(255,255,255,${alfa * 0.6})`;
        ctx.fill();
      }
      if (!parado) frame = requestAnimationFrame(desenhar);
    }
    desenhar();

    window.addEventListener("resize", medir);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", medir);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />;
}
