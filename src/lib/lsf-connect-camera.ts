/**
 * Câmaras do LSF Connect: de um link a "como o mostrar dentro da obra".
 *
 * O painel aceita o link que a câmara (ou a plataforma dela) dá, e o portal
 * desenha-o dentro do cartão e da ficha da obra — nunca abre um link externo.
 * O tipo pode ser escolhido à mão; em "Automático" é deduzido do link.
 */

export const CAMERA_TYPES = ["AUTO", "IFRAME", "YOUTUBE", "HLS", "VIDEO", "IMAGE"] as const;
export type CameraType = (typeof CAMERA_TYPES)[number];

export const CAMERA_TYPE_LABELS: Record<CameraType, string> = {
  AUTO: "Automático (deduzido do link)",
  IFRAME: "Página da câmara / plataforma (embed)",
  YOUTUBE: "YouTube (direto ou vídeo)",
  HLS: "Stream HLS (.m3u8)",
  VIDEO: "Ficheiro de vídeo (.mp4 / .webm)",
  IMAGE: "Imagem ou MJPEG (atualiza sozinha)",
};

export const CAMERA_TYPE_HINTS: Record<CameraType, string> = {
  AUTO: "Escolhe sozinho pelo link. Muda para um tipo concreto se a imagem não aparecer.",
  IFRAME:
    "Link de partilha/embed da plataforma (EZVIZ, Imou, Hik-Connect…) ou a página WebRTC do servidor de câmaras (MediaMTX, go2rtc). Algumas plataformas não deixam ser mostradas dentro de outro site — nesse caso usa o link HLS.",
  YOUTUBE: "Um direto (ou vídeo) do YouTube. Começa sem som.",
  HLS: "O endereço .m3u8 que o servidor de câmaras (MediaMTX, go2rtc, Wowza…) ou a plataforma dá.",
  VIDEO: "Um vídeo gravado, por exemplo um timelapse, em .mp4 ou .webm. Repete em ciclo.",
  IMAGE: "Uma imagem que a câmara vai atualizando (snapshot .jpg) ou um stream MJPEG.",
};

export type ResolvedCamera =
  | { kind: "iframe"; src: string }
  | { kind: "youtube"; src: string }
  | { kind: "hls"; src: string }
  | { kind: "video"; src: string }
  | { kind: "image"; src: string; refresh: boolean };

function youtubeId(url: URL): string | null {
  const host = url.hostname.replace(/^www\.|^m\./, "");
  if (host === "youtu.be") return url.pathname.slice(1).split("/")[0] || null;
  if (host !== "youtube.com" && host !== "youtube-nocookie.com") return null;
  if (url.pathname === "/watch") return url.searchParams.get("v");
  const [, primeiro, segundo] = url.pathname.split("/");
  if (["embed", "live", "shorts"].includes(primeiro ?? "")) return segundo || null;
  return null;
}

function extensao(url: URL): string {
  const ultimo = url.pathname.split("/").pop() ?? "";
  const ponto = ultimo.lastIndexOf(".");
  return ponto >= 0 ? ultimo.slice(ponto + 1).toLowerCase() : "";
}

/** Deduz o tipo de um link, quando o painel diz "Automático". */
export function detectCameraType(raw: string): Exclude<CameraType, "AUTO"> {
  let url: URL;
  try {
    url = new URL(raw, "https://exemplo.invalid");
  } catch {
    return "IFRAME";
  }
  if (youtubeId(url)) return "YOUTUBE";
  const ext = extensao(url);
  if (ext === "m3u8") return "HLS";
  if (["mp4", "webm", "mov", "m4v"].includes(ext)) return "VIDEO";
  if (["jpg", "jpeg", "png", "webp", "gif", "mjpg", "mjpeg", "cgi"].includes(ext)) return "IMAGE";
  if (/mjpe?g|snapshot|still/i.test(url.pathname + url.search)) return "IMAGE";
  return "IFRAME";
}

/** O que o leitor precisa para desenhar a câmara. */
export function resolveCamera(raw: string, type: string): ResolvedCamera {
  const efetivo = type === "AUTO" || !CAMERA_TYPES.includes(type as CameraType) ? detectCameraType(raw) : (type as CameraType);

  if (efetivo === "YOUTUBE") {
    let id: string | null = null;
    try {
      id = youtubeId(new URL(raw));
    } catch {
      id = null;
    }
    if (id) {
      const params = new URLSearchParams({
        autoplay: "1",
        mute: "1",
        playsinline: "1",
        controls: "0",
        rel: "0",
        modestbranding: "1",
        loop: "1",
        playlist: id,
      });
      return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}?${params}` };
    }
    return { kind: "iframe", src: raw };
  }
  if (efetivo === "HLS") return { kind: "hls", src: raw };
  if (efetivo === "VIDEO") return { kind: "video", src: raw };
  if (efetivo === "IMAGE") {
    // Um snapshot estático tem de ser pedido de novo; um MJPEG já é um
    // stream contínuo e recarregá-lo só o fazia piscar.
    const continuo = /mjpe?g|video\.cgi|stream/i.test(raw);
    return { kind: "image", src: raw, refresh: !continuo };
  }
  return { kind: "iframe", src: raw };
}

/**
 * Só links https (ou um ficheiro do próprio site, começado por "/"): o site
 * é servido em https e o browser bloqueia uma câmara em http dentro dele.
 */
export function cameraUrlProblem(raw: string): string | null {
  const url = raw.trim();
  if (!url) return "Indica o link da câmara.";
  if (url.startsWith("/")) return null;
  if (url.startsWith("http://")) {
    return "O link tem de começar por https:// — um link http:// é bloqueado pelo browser dentro do site. Pede à plataforma o link seguro, ou passa a câmara por um servidor com https.";
  }
  if (url.startsWith("rtsp://")) {
    return "Os browsers não reproduzem RTSP. Converte o stream num servidor (MediaMTX ou go2rtc) e usa o link HLS (.m3u8) ou a página WebRTC que ele dá.";
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return "O link tem de começar por https://.";
  } catch {
    return "Isto não parece um link válido.";
  }
  return null;
}
