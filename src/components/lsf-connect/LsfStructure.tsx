"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

type Linha = { x1: number; y1: number; x2: number; y2: number; forte?: boolean };

/**
 * Alçado de uma moradia de dois pisos em LSF, gerado em linhas: guias,
 * montantes a cada 40, vergas e peitoris das aberturas, vigas de piso,
 * contraventamentos e as asnas da cobertura. A ordem das linhas é a ordem da
 * obra — de baixo para cima — porque é por essa ordem que se desenham.
 */
function linhasDaEstrutura(): Linha[] {
  const linhas: Linha[] = [];
  const x0 = 80;
  const x1 = 720;
  const passo = 40;

  // Fundação
  linhas.push({ x1: 40, y1: 402, x2: 760, y2: 402, forte: true });

  function piso(base: number, topo: number, aberturas: { de: number; ate: number; verga: number; peitoril?: number }[]) {
    linhas.push({ x1: x0, y1: base, x2: x1, y2: base, forte: true });
    for (let x = x0; x <= x1; x += passo) {
      const abertura = aberturas.find((a) => x > a.de && x < a.ate);
      if (!abertura) {
        linhas.push({ x1: x, y1: base, x2: x, y2: topo });
        continue;
      }
      // Montantes curtos por cima da verga e por baixo do peitoril.
      linhas.push({ x1: x, y1: abertura.verga, x2: x, y2: topo });
      if (abertura.peitoril) linhas.push({ x1: x, y1: base, x2: x, y2: abertura.peitoril });
    }
    for (const a of aberturas) {
      linhas.push({ x1: a.de, y1: a.verga, x2: a.ate, y2: a.verga, forte: true });
      if (a.peitoril) linhas.push({ x1: a.de, y1: a.peitoril, x2: a.ate, y2: a.peitoril });
    }
    linhas.push({ x1: x0, y1: topo, x2: x1, y2: topo, forte: true });
  }

  // Rés-do-chão: porta e duas janelas.
  piso(396, 258, [
    { de: 120, ate: 240, verga: 300, peitoril: 350 },
    { de: 360, ate: 440, verga: 290 },
    { de: 520, ate: 680, verga: 300, peitoril: 350 },
  ]);
  // Contraventamento em X num vão de cada ponta.
  linhas.push({ x1: 80, y1: 396, x2: 120, y2: 258 });
  linhas.push({ x1: 680, y1: 258, x2: 720, y2: 396 });

  // Vigas de piso.
  linhas.push({ x1: 60, y1: 252, x2: 740, y2: 252, forte: true });
  linhas.push({ x1: 60, y1: 244, x2: 740, y2: 244, forte: true });

  // Primeiro andar.
  piso(240, 128, [
    { de: 160, ate: 320, verga: 162, peitoril: 214 },
    { de: 480, ate: 640, verga: 162, peitoril: 214 },
  ]);
  linhas.push({ x1: 360, y1: 240, x2: 440, y2: 128 });
  linhas.push({ x1: 440, y1: 240, x2: 360, y2: 128 });

  // Asnas: banzo inferior, pernas e diagonais em W.
  const beiral = { esq: 50, dir: 750, y: 124 };
  const cumeeira = { x: 400, y: 30 };
  linhas.push({ x1: beiral.esq, y1: beiral.y, x2: beiral.dir, y2: beiral.y, forte: true });
  linhas.push({ x1: beiral.esq, y1: beiral.y, x2: cumeeira.x, y2: cumeeira.y, forte: true });
  linhas.push({ x1: beiral.dir, y1: beiral.y, x2: cumeeira.x, y2: cumeeira.y, forte: true });
  const alturaNo = (x: number) => beiral.y - ((beiral.y - cumeeira.y) * (x <= 400 ? x - beiral.esq : beiral.dir - x)) / 350;
  for (const x of [137, 225, 312, 488, 575, 663]) {
    linhas.push({ x1: x, y1: beiral.y, x2: x, y2: alturaNo(x) });
  }
  linhas.push({ x1: 400, y1: beiral.y, x2: 400, y2: cumeeira.y });
  for (const [a, b] of [
    [137, 225],
    [225, 312],
    [312, 400],
    [663, 575],
    [575, 488],
    [488, 400],
  ]) {
    linhas.push({ x1: a, y1: beiral.y, x2: b, y2: alturaNo(b) });
  }
  return linhas;
}

const LINHAS = linhasDaEstrutura();

type LsfStructureProps = {
  /** 0–1: quanto da estrutura está desenhado. */
  progresso: number;
  /** Os últimos 10 segundos: a estrutura acende por inteiro. */
  acesa?: boolean;
  className?: string;
};

export function LsfStructure({ progresso, acesa = false, className }: LsfStructureProps) {
  const linhas = LINHAS;
  // Primeiro render com nada desenhado; depois a transição desenha até ao
  // progresso atual, linha a linha.
  const [montado, setMontado] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMontado(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const alvo = acesa ? 1 : Math.max(0.04, Math.min(1, progresso));
  const n = linhas.length;

  return (
    <svg
      viewBox="0 0 800 420"
      className={cn("overflow-visible", className)}
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
    >
      <defs>
        <filter id="lsf-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={acesa ? 4 : 2.4} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* O desenho completo, quase invisível: a estrutura que falta erguer. */}
      <g stroke="#ffffff" strokeOpacity={0.06} strokeWidth={1}>
        {linhas.map((l, i) => (
          <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
        ))}
      </g>

      <g filter="url(#lsf-glow)" stroke={acesa ? "#ffd2b3" : "#ff6a13"} className="transition-[stroke] duration-700">
        {linhas.map((l, i) => {
          const fracao = montado ? Math.max(0, Math.min(1, alvo * n - i)) : 0;
          return (
            <line
              key={i}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              pathLength={1}
              strokeWidth={l.forte ? 2.6 : 1.6}
              strokeOpacity={acesa ? 1 : l.forte ? 0.95 : 0.75}
              style={{
                strokeDasharray: 1,
                strokeDashoffset: 1 - fracao,
                transition: `stroke-dashoffset ${acesa ? 0.5 : 1.1}s cubic-bezier(.2,.7,.2,1) ${acesa ? i * 4 : i * 18}ms`,
              }}
            />
          );
        })}
      </g>
    </svg>
  );
}
