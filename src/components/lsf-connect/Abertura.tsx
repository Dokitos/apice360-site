"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { partesRealcadas } from "@/lib/lsf-connect";
import * as som from "./som";

/** Os tempos da sequência, em ms a partir do segundo zero. */
const T = {
  letras: 450,
  passoDasLetras: 110,
  subtitulo: 1900,
  tituloSai: 3200,
  portasAbrem: 3600,
  fim: 5400,
};

type AberturaProps = {
  /** "LSF *CONNECT*" — as letras entre asteriscos saem a laranja. */
  titulo: string;
  subtitulo: string;
  /** Chamado quando as portas começam a abrir: o portal tem de já estar por trás. */
  onRevelar: () => void;
  onFim: () => void;
};

/**
 * O segundo zero: clarão branco e impacto, "LSF CONNECT" a entrar letra a
 * letra sobre duas portas metálicas, e as portas a abrir para revelar o
 * portal.
 */
export function Abertura({ titulo, subtitulo: textoDoSubtitulo, onRevelar, onFim }: AberturaProps) {
  // Letra a letra, cada uma com a cor da parte do título a que pertence.
  const [letrasDoTitulo] = useState(() =>
    partesRealcadas(titulo).flatMap((parte) => parte.texto.split("").map((c) => ({ c, realce: parte.realce }))),
  );
  const TITULO = letrasDoTitulo.map((l) => l.c).join("");
  const [letras, setLetras] = useState(0);
  const [subtitulo, setSubtitulo] = useState(false);
  const [tituloSai, setTituloSai] = useState(false);
  const [portasAbertas, setPortasAbertas] = useState(false);

  useEffect(() => {
    som.impacto();
    const timers: ReturnType<typeof setTimeout>[] = [];
    const total = letrasDoTitulo.length;
    for (let i = 0; i < total; i++) {
      timers.push(
        setTimeout(() => {
          setLetras(i + 1);
          if (letrasDoTitulo[i]?.c !== " ") som.letra(i);
        }, T.letras + i * T.passoDasLetras),
      );
    }
    timers.push(setTimeout(() => setSubtitulo(true), T.subtitulo));
    timers.push(setTimeout(() => setTituloSai(true), T.tituloSai));
    timers.push(
      setTimeout(() => {
        setPortasAbertas(true);
        som.portas();
        onRevelar();
      }, T.portasAbrem),
    );
    timers.push(setTimeout(onFim, T.fim));
    return () => timers.forEach(clearTimeout);
    // A sequência corre uma vez, do princípio ao fim.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={cn("lsfc fixed inset-0 z-[60] overflow-hidden !bg-transparent", portasAbertas && "lsfc-doors-open pointer-events-none")}>
      <div className="lsfc-door lsfc-door-left" />
      <div className="lsfc-door lsfc-door-right" />

      <div
        className={cn(
          "absolute inset-0 flex flex-col items-center justify-center px-4 text-center",
          tituloSai && "lsfc-title-out",
        )}
      >
        <h1 className="font-heading text-[13vw] font-extrabold leading-none tracking-[0.08em] md:text-[9vw]" aria-label={TITULO}>
          {letrasDoTitulo.map(({ c, realce }, i) =>
            i < letras ? (
              <span key={i} className={cn("lsfc-letter", realce && "text-[#ff6a13]")}>
                {c === " " ? " " : c}
              </span>
            ) : (
              <span key={i} className="inline-block opacity-0">
                {c === " " ? " " : c}
              </span>
            ),
          )}
        </h1>
        <p
          className={cn(
            "mt-6 text-xs font-semibold uppercase tracking-[0.5em] text-white/70 transition-all duration-700 md:text-sm",
            subtitulo ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
          )}
        >
          {textoDoSubtitulo}
        </p>
      </div>

      <div className="lsfc-flash pointer-events-none absolute inset-0 bg-white" />
    </div>
  );
}
