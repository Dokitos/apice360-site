"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LsfConnectConfig, Obra, TextosLsfConnect } from "@/lib/lsf-connect";
import type { SiteLocale } from "@/lib/site-locales";
import { useKioskLockdown } from "@/components/kiosk/useKioskLockdown";
import * as som from "./som";
import { Contagem } from "./Contagem";
import { Abertura } from "./Abertura";
import { Portal } from "./Portal";
import { LsfConnectProvider } from "./contexto";

type LsfConnectExperienceProps = {
  locale: SiteLocale;
  /** Data do evento e comportamento, do painel. */
  config: LsfConnectConfig;
  textos: TextosLsfConnect;
  /** Date.now() do servidor no momento em que a página foi gerada. */
  horaDoServidor: number;
  obras: Obra[];
  /** ?portal=1 — salta a contagem (para mostrar o portal antes do evento). */
  saltarParaPortal: boolean;
  /** ?demo=1 — arranca logo a demo de 10 segundos. */
  demoInicial: boolean;
  /** ?modo=evento — o portal abre já em rotação automática. */
  modoEvento: boolean;
  /** ?obra=slug — vindo do QR de uma obra. */
  obraInicial: string | null;
};

type Ecra = "contagem" | "portal";

/**
 * A página do LSF Connect: contagem até à hora do evento, sequência de
 * abertura no segundo zero e, depois, o portal das obras.
 *
 * A hora certa é a do servidor. O browser mede a diferença para o seu
 * relógio ao abrir (e a cada 5 minutos), por isso um tablet com o relógio
 * adiantado abre no mesmo segundo que os outros.
 */
export function LsfConnectExperience({
  locale,
  config,
  textos,
  horaDoServidor,
  obras,
  saltarParaPortal: saltarPedido,
  demoInicial,
  modoEvento,
  obraInicial,
}: LsfConnectExperienceProps) {
  const evento = Date.parse(config.eventoEm);
  const anunciado = Date.parse(config.anunciadoEm);
  // Contagem desligada no painel: o portal abre direto (a demo continua a dar).
  const saltarParaPortal = saltarPedido || (!config.mostrarContagem && !demoInicial);

  // Diferença entre o relógio do servidor e o do dispositivo.
  const desvio = useRef<number | null>(null);
  const [agora, setAgora] = useState<number | null>(null);
  const [ecra, setEcra] = useState<Ecra | null>(null);
  const [aAbrir, setAAbrir] = useState(false);
  const [alvoDemo, setAlvoDemo] = useState<number | null>(null);
  const [somLigado, setSomLigado] = useState(false);
  const [emEcraInteiro, setEmEcraInteiro] = useState(false);
  const [ecraInteiroPedido, setEcraInteiroPedido] = useState(false);

  // O que o relógio precisa de saber a cada tique, sem esperar por um render.
  const tique = useRef({ ecra: null as Ecra | null, alvo: evento, aAbrir: false, ultimoSegundo: null as number | null });

  const alvo = alvoDemo ?? evento;

  useEffect(() => {
    desvio.current = horaDoServidor - Date.now();
    let cancelado = false;

    // Sincroniza com o servidor: primeiro com a hora que veio na página, depois
    // com um pedido próprio, descontando metade da ida e volta.
    async function sincronizar() {
      try {
        const partida = Date.now();
        const resposta = await fetch("/api/public/lsfconnect/hora", { cache: "no-store" });
        const chegada = Date.now();
        const { agora: doServidor } = (await resposta.json()) as { agora: number };
        if (!cancelado && Number.isFinite(doServidor)) {
          desvio.current = doServidor + (chegada - partida) / 2 - chegada;
        }
      } catch {
        // Sem rede: fica o desvio que veio com a página.
      }
    }
    void sincronizar();
    const ressincronizar = setInterval(sincronizar, 5 * 60_000);

    function aCadaTique() {
      const t = Date.now() + (desvio.current ?? 0);
      const estado = tique.current;
      setAgora(t);

      // Primeiro tique: decide em que ecrã se começa.
      if (estado.ecra === null) {
        if (saltarParaPortal || (t >= evento && !demoInicial)) {
          estado.ecra = "portal";
        } else {
          estado.ecra = "contagem";
          if (demoInicial) {
            estado.alvo = t + 10_500;
            setAlvoDemo(estado.alvo);
          }
        }
        setEcra(estado.ecra);
      }

      // Bips dos últimos 10 segundos e abertura no segundo zero.
      if (estado.ecra === "contagem" && !estado.aAbrir) {
        const segundos = Math.ceil((estado.alvo - t) / 1000);
        if (segundos !== estado.ultimoSegundo) {
          estado.ultimoSegundo = segundos;
          if (segundos <= 10 && segundos > 0) som.bip(segundos);
          if (segundos <= 0) {
            estado.aAbrir = true;
            setAAbrir(true);
          }
        }
      }
    }
    const relogio = setInterval(aCadaTique, 200);

    return () => {
      cancelado = true;
      clearInterval(ressincronizar);
      clearInterval(relogio);
    };
  }, [horaDoServidor, evento, saltarParaPortal, demoInicial]);

  useEffect(() => {
    function aoMudar() {
      setEmEcraInteiro(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", aoMudar);
    return () => document.removeEventListener("fullscreenchange", aoMudar);
  }, []);

  const alternarSom = useCallback(async () => {
    if (som.somAtivo()) {
      await som.desativar();
      setSomLigado(false);
    } else {
      setSomLigado(await som.ativar());
    }
  }, []);

  const alternarEcraInteiro = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        setEcraInteiroPedido(false);
        await document.exitFullscreen();
      } else {
        setEcraInteiroPedido(true);
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // iPhone e alguns iPad não deixam: a página continua a funcionar.
    }
  }, []);

  const verDemo = useCallback(() => {
    const estado = tique.current;
    estado.alvo = Date.now() + (desvio.current ?? 0) + 10_500;
    estado.ecra = "contagem";
    estado.aAbrir = false;
    estado.ultimoSegundo = null;
    setAlvoDemo(estado.alvo);
    setAAbrir(false);
    setEcra("contagem");
  }, []);

  const revelarPortal = useCallback(() => {
    tique.current.ecra = "portal";
    setEcra("portal");
  }, []);
  const terminarAbertura = useCallback(() => {
    tique.current.aAbrir = false;
    tique.current.alvo = evento;
    setAAbrir(false);
    setAlvoDemo(null);
  }, [evento]);

  return (
    <LsfConnectProvider locale={locale} fases={textos.fases}>
      {ecraInteiroPedido ? <ModoQuiosque /> : null}

      {ecra === null ? <div className="lsfc fixed inset-0" /> : null}

      {ecra === "contagem" ? (
        <Contagem
          eyebrow={textos.contagem.eyebrow}
          titulo={textos.contagem.titulo}
          alvo={alvo}
          evento={evento}
          anunciado={anunciado}
          agora={agora}
          somLigado={somLigado}
          emEcraInteiro={emEcraInteiro}
          demo={alvoDemo !== null}
          onSom={alternarSom}
          onEcraInteiro={alternarEcraInteiro}
          onDemo={verDemo}
        />
      ) : null}

      {ecra === "portal" ? (
        <Portal
          obras={obras}
          textos={textos}
          rotacaoSegundos={config.rotacaoSegundos}
          obraInicial={obraInicial}
          modoEventoInicial={modoEvento}
        />
      ) : null}

      {aAbrir ? (
        <Abertura
          titulo={textos.abertura.titulo}
          subtitulo={textos.abertura.subtitulo}
          onRevelar={revelarPortal}
          onFim={terminarAbertura}
        />
      ) : null}
    </LsfConnectProvider>
  );
}

/** Ecrã inteiro pedido no botão: a partir daí, a página comporta-se como quiosque. */
function ModoQuiosque() {
  useKioskLockdown({ keepFullscreen: true });
  return null;
}
