"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import type { CamaraDaObra, Obra } from "@/lib/lsf-connect";
import { useLsfConnect } from "./contexto";
import { CamaraEmbutida } from "./CamaraEmbutida";

/** Uma câmara da obra, dentro do cartão ou da ficha, com o selo "Ao vivo" por cima. */
export function CamaraAoVivo({ obra, camara, grande = false }: { obra: Obra; camara: CamaraDaObra; grande?: boolean }) {
  const { t } = useLsfConnect();

  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <CamaraEmbutida
        url={camara.url}
        tipo={camara.tipo}
        titulo={`${camara.nome} — ${obra.nome}`}
        semSinal={t.noSignal}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 md:p-4">
        <span className="flex items-center gap-2 rounded-full bg-black/65 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur">
          <span className="lsfc-live-dot" />
          {t.live}
        </span>
        {camara.nome ? (
          <span
            className={cn(
              "rounded bg-black/55 px-2 py-1 font-mono uppercase tracking-widest text-white/85 backdrop-blur",
              grande ? "text-xs" : "text-[10px]",
            )}
          >
            {camara.nome}
          </span>
        ) : null}
      </div>
    </div>
  );
}

type SlideshowProps = {
  obra: Obra;
  /** Atraso do arranque, para os cartões não mudarem de foto todos ao mesmo tempo. */
  atraso?: number;
  intervalo?: number;
};

/**
 * As fotografias da obra (as do portefólio), com zoom lento e pontos. É o
 * que se vê quando a obra não tem câmara ligada.
 */
export function SlideshowDaObra({ obra, atraso = 0, intervalo = 5500 }: SlideshowProps) {
  const { t, fases } = useLsfConnect();
  const [ativa, setAtiva] = useState(0);
  const total = obra.fotos.length;

  useEffect(() => {
    if (total < 2) return;
    let intervaloId: ReturnType<typeof setInterval> | undefined;
    const arranque = setTimeout(() => {
      setAtiva((i) => (i + 1) % total);
      intervaloId = setInterval(() => setAtiva((i) => (i + 1) % total), intervalo);
    }, intervalo + atraso);
    return () => {
      clearTimeout(arranque);
      if (intervaloId) clearInterval(intervaloId);
    };
  }, [total, intervalo, atraso]);

  const concluida = obra.estado === "CONCLUIDA";
  const legenda = concluida ? t.workCompleted : (fases[obra.faseAtual] ?? "");

  if (total === 0) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#0c1015]">
        <Icon name={concluida ? "home" : "construction"} className="text-5xl text-white/15" />
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-[#0c1015]"
      style={{ ["--lsfc-slide-ms" as string]: `${intervalo + 1200}ms` }}
    >
      {obra.fotos.map((f, i) => (
        <div key={f.src + i} className="lsfc-slide" data-active={i === ativa}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.src} alt={f.alt} loading={i === 0 ? "eager" : "lazy"} />
        </div>
      ))}

      {legenda ? (
        <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur md:bottom-4 md:left-4">
          <Icon name={concluida ? "home" : "construction"} className="text-sm text-[#ff6a13]" />
          {legenda}
        </span>
      ) : null}

      {total > 1 ? (
        <div className="absolute bottom-4 right-3 flex gap-1.5 md:right-4">
          {obra.fotos.map((f, i) => (
            <span
              key={f.src + i}
              className={cn(
                "h-1.5 rounded-full transition-all duration-500",
                i === ativa ? "w-5 bg-[#ff6a13]" : "w-1.5 bg-white/45",
              )}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** O que o cartão mostra: a primeira câmara ligada, senão as fotografias. */
export function MediaDaObra({
  obra,
  camara,
  atraso,
  grande,
}: {
  obra: Obra;
  /** Na ficha, a câmara escolhida no separador. */
  camara?: CamaraDaObra | null;
  atraso?: number;
  grande?: boolean;
}) {
  const aMostrar = camara === undefined ? obra.camaras[0] : camara;
  if (aMostrar) return <CamaraAoVivo obra={obra} camara={aMostrar} grande={grande} />;
  return <SlideshowDaObra obra={obra} atraso={atraso} />;
}

/** Selo do estado da obra, no canto, quando não há câmara a mostrar. */
export function SeloDaObra({ obra, aMostrarCamara }: { obra: Obra; aMostrarCamara: boolean }) {
  const { t } = useLsfConnect();
  if (aMostrarCamara) return null; // a câmara já traz o seu
  if (obra.estado === "CONCLUIDA") {
    return (
      <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-emerald-500/90 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white md:left-4 md:top-4">
        <Icon name="check_circle" className="text-sm" />
        {t.completed}
      </span>
    );
  }
  return (
    <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/90 backdrop-blur md:left-4 md:top-4">
      <Icon name="videocam_off" className="text-sm text-white/60" />
      {t.cameraOffline}
    </span>
  );
}
