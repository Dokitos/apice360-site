"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { resolveCamera } from "@/lib/lsf-connect-camera";

type CamaraEmbutidaProps = {
  url: string;
  tipo: string;
  titulo: string;
  /** Texto a mostrar quando o vídeo/stream não carrega. */
  semSinal: string;
  /** Imagens que se atualizam: de quantos em quantos segundos. */
  atualizarCadaSegundos?: number;
};

/**
 * Mostra a câmara de uma obra dentro da própria página: página de embed
 * (iframe), YouTube, stream HLS, vídeo ou imagem que se vai atualizando.
 * Nunca abre a câmara noutra janela.
 */
export function CamaraEmbutida({ url, tipo, titulo, semSinal, atualizarCadaSegundos = 5 }: CamaraEmbutidaProps) {
  const camara = useMemo(() => resolveCamera(url, tipo), [url, tipo]);

  if (camara.kind === "iframe" || camara.kind === "youtube") {
    return (
      <iframe
        key={camara.src}
        src={camara.src}
        title={titulo}
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        // O YouTube recusa embeds sem a origem do site no Referer.
        referrerPolicy="strict-origin-when-cross-origin"
        className="absolute inset-0 h-full w-full border-0 bg-black"
      />
    );
  }
  if (camara.kind === "image") {
    return (
      <ImagemDaCamara
        key={camara.src}
        src={camara.src}
        titulo={titulo}
        semSinal={semSinal}
        atualizar={camara.refresh ? atualizarCadaSegundos : 0}
      />
    );
  }
  return <VideoDaCamara key={camara.src} src={camara.src} hls={camara.kind === "hls"} titulo={titulo} semSinal={semSinal} />;
}

function SemSinal({ texto }: { texto: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/80 text-center text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
      {texto}
    </div>
  );
}

function VideoDaCamara({ src, hls, titulo, semSinal }: { src: string; hls: boolean; titulo: string; semSinal: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (!hls) {
      el.src = src;
      return;
    }

    // O hls.js sempre que o browser o suporta; o leitor nativo só onde não
    // (iPhone). Alguns Chrome dizem "talvez" ao HLS nativo e depois falham.
    let destruir: (() => void) | null = null;
    let cancelado = false;
    void import("hls.js").then(({ default: Hls }) => {
      if (cancelado) return;
      if (!Hls.isSupported()) {
        if (el.canPlayType("application/vnd.apple.mpegurl")) el.src = src;
        else setFalhou(true);
        return;
      }
      const leitor = new Hls({ lowLatencyMode: true });
      leitor.on(Hls.Events.ERROR, (_evento, dados) => {
        if (!dados.fatal) return;
        if (dados.type === Hls.ErrorTypes.NETWORK_ERROR) {
          // Uma câmara que perde a rede volta sozinha: tenta de novo.
          setTimeout(() => leitor.startLoad(), 5000);
        } else if (dados.type === Hls.ErrorTypes.MEDIA_ERROR) {
          leitor.recoverMediaError();
        } else {
          setFalhou(true);
        }
      });
      leitor.loadSource(src);
      leitor.attachMedia(el);
      destruir = () => leitor.destroy();
    });

    return () => {
      cancelado = true;
      destruir?.();
    };
  }, [src, hls]);

  return (
    <>
      <video
        ref={video}
        title={titulo}
        autoPlay
        muted
        loop={!hls}
        playsInline
        onError={() => setFalhou(true)}
        onPlaying={() => setFalhou(false)}
        className="absolute inset-0 h-full w-full bg-black object-cover"
      />
      {falhou ? <SemSinal texto={semSinal} /> : null}
    </>
  );
}

function ImagemDaCamara({
  src,
  titulo,
  semSinal,
  atualizar,
}: {
  src: string;
  titulo: string;
  semSinal: string;
  atualizar: number;
}) {
  const [versao, setVersao] = useState(0);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    if (!atualizar) return;
    const id = setInterval(() => setVersao((v) => v + 1), atualizar * 1000);
    return () => clearInterval(id);
  }, [atualizar]);

  const comVersao = versao === 0 ? src : `${src}${src.includes("?") ? "&" : "?"}_t=${versao}`;

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={comVersao}
        alt={titulo}
        onError={() => setFalhou(true)}
        onLoad={() => setFalhou(false)}
        className="absolute inset-0 h-full w-full bg-black object-cover"
      />
      {falhou ? <SemSinal texto={semSinal} /> : null}
    </>
  );
}
