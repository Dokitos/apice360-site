"use client";

import { useEffect } from "react";

type KioskLockdownOptions = {
  /**
   * Depois de a pessoa (ou quem prepara o tablet) ter entrado em ecrã inteiro
   * uma vez, o próximo toque volta a pedi-lo se alguém sair — por exemplo,
   * arrastando a barra do Android para baixo. Só pode ser pedido a partir de
   * um toque: nenhum browser deixa uma página entrar em ecrã inteiro sozinha.
   */
  keepFullscreen?: boolean;
};

/** Campos onde escrever, selecionar e colar tem de continuar a funcionar. */
function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
}

/**
 * Fecha, do lado da página, todas as saídas que um browser deixa fechar num
 * tablet de quiosque:
 *
 * - sem zoom de pinça nem duplo toque, sem menu de toque longo, sem arrastar
 *   imagens nem selecionar texto fora dos campos;
 * - sem "puxar para atualizar" nem deslizar para a página anterior;
 * - o botão/gesto de voltar fica preso nesta página;
 * - teclas de atualizar, imprimir, guardar e navegar ficam sem efeito;
 * - o ecrã não adormece (Wake Lock) e, em Chrome, o Escape deixa de tirar do
 *   ecrã inteiro com um toque simples (Keyboard Lock).
 *
 * O que uma página não consegue impedir — o botão de início, a barra de
 * notificações, mudar de aplicação — fica a cargo do sistema do tablet:
 * "Fixar aplicação" no Android, "Acesso Guiado" no iPad, ou uma app de
 * quiosque. Ver docs/lsf-connect.md.
 */
export function useKioskLockdown({ keepFullscreen = false }: KioskLockdownOptions = {}) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("kiosk-locked");

    const block = (event: Event) => event.preventDefault();

    function onSelectStart(event: Event) {
      if (!isEditable(event.target)) event.preventDefault();
    }

    // Dois dedos no ecrã é sempre uma pinça: num formulário não há outro uso.
    function onTouchMove(event: TouchEvent) {
      if (event.touches.length > 1) event.preventDefault();
    }

    function onKeyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      const mod = event.ctrlKey || event.metaKey;
      const bloqueada =
        key === "f5" ||
        key === "browserback" ||
        key === "browserforward" ||
        key === "browserrefresh" ||
        (mod && ["r", "p", "s", "o", "u", "+", "-", "=", "0"].includes(key)) ||
        (event.altKey && (key === "arrowleft" || key === "arrowright" || key === "home")) ||
        (key === "backspace" && !isEditable(event.target));
      if (bloqueada) event.preventDefault();
    }

    // Uma entrada a mais no histórico: o "voltar" consome-a e volta a pô-la,
    // em vez de sair para a página de onde o tablet foi aberto.
    history.pushState({ kiosk: true }, "", location.href);
    function onPopState() {
      history.pushState({ kiosk: true }, "", location.href);
    }

    function onPointerDown() {
      if (keepFullscreen && !document.fullscreenElement && document.fullscreenEnabled) {
        void document.documentElement.requestFullscreen().catch(() => {});
      }
    }

    // Em Chrome, com o teclado bloqueado, o Escape só tira do ecrã inteiro se
    // for mantido premido — um toque por engano já não chega.
    type KeyboardLock = { lock?: (keys?: string[]) => Promise<void>; unlock?: () => void };
    const keyboard = (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;
    function onFullscreenChange() {
      if (document.fullscreenElement) void keyboard?.lock?.(["Escape"]).catch(() => {});
    }

    // O tablet não pode apagar o ecrã a meio do evento. O pedido cai sempre
    // que a página deixa de estar visível, por isso é renovado ao voltar.
    let wakeLock: { release: () => Promise<void> } | null = null;
    async function pedirEcraAceso() {
      try {
        const api = (navigator as Navigator & {
          wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
        }).wakeLock;
        if (api && document.visibilityState === "visible") wakeLock = await api.request("screen");
      } catch {
        // Sem bateria suficiente ou sem suporte: o tablet usa o tempo de
        // ecrã das definições do sistema.
      }
    }
    function onVisibility() {
      if (document.visibilityState === "visible") void pedirEcraAceso();
    }
    void pedirEcraAceso();

    const opcoes: AddEventListenerOptions = { passive: false };
    document.addEventListener("contextmenu", block);
    document.addEventListener("dragstart", block);
    document.addEventListener("gesturestart", block, opcoes);
    document.addEventListener("selectstart", onSelectStart);
    document.addEventListener("touchmove", onTouchMove, opcoes);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("popstate", onPopState);

    return () => {
      root.classList.remove("kiosk-locked");
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("dragstart", block);
      document.removeEventListener("gesturestart", block, opcoes);
      document.removeEventListener("selectstart", onSelectStart);
      document.removeEventListener("touchmove", onTouchMove, opcoes);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("popstate", onPopState);
      keyboard?.unlock?.();
      void wakeLock?.release().catch(() => {});
    };
  }, [keepFullscreen]);
}
