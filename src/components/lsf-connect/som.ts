/**
 * Sons da contagem e da abertura, sintetizados com a Web Audio API — não há
 * ficheiros de áudio para descarregar nem para falharem num ecrã do evento.
 *
 * Os browsers só deixam tocar som depois de um gesto da pessoa, por isso o
 * contexto nasce no botão "Ativar som" (`ativar()`); antes disso, todas as
 * funções são silenciosas.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;

export function somAtivo(): boolean {
  return ctx !== null && ctx.state === "running";
}

export async function ativar(): Promise<boolean> {
  try {
    if (!ctx) {
      const Ctor =
        window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.7;
      master.connect(ctx.destination);
    }
    if (ctx.state !== "running") await ctx.resume();
    return ctx.state === "running";
  } catch {
    return false;
  }
}

export async function desativar(): Promise<void> {
  if (ctx && ctx.state === "running") await ctx.suspend();
}

function ruido(duracao: number): AudioBuffer | null {
  if (!ctx) return null;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duracao), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Bip da contagem final. Os últimos três segundos sobem de tom. */
export function bip(segundo: number) {
  if (!somAtivo() || !ctx || !master) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = segundo <= 3 ? 1320 : 880;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + 0.25);
}

/** Impacto do segundo zero: um golpe grave com um estalo de ruído por cima. */
export function impacto() {
  if (!somAtivo() || !ctx || !master) return;
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(140, t);
  osc.frequency.exponentialRampToValueAtTime(32, t + 1.4);
  g.gain.setValueAtTime(0.9, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + 1.9);

  const buffer = ruido(0.6);
  if (!buffer) return;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filtro = ctx.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.frequency.setValueAtTime(5000, t);
  filtro.frequency.exponentialRampToValueAtTime(200, t + 0.6);
  const gn = ctx.createGain();
  gn.gain.setValueAtTime(0.6, t);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  src.connect(filtro).connect(gn).connect(master);
  src.start(t);
}

/** Cada letra do título a entrar. */
export function letra(indice: number) {
  if (!somAtivo() || !ctx || !master) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = 220 * Math.pow(2, (indice % 7) / 12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.18, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + 0.2);
}

/** As portas metálicas a abrir: um roncar grave com o arrastar do metal. */
export function portas() {
  if (!somAtivo() || !ctx || !master) return;
  const t = ctx.currentTime;
  const duracao = 1.8;

  const buffer = ruido(duracao);
  if (buffer) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filtro = ctx.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.Q.value = 3;
    filtro.frequency.setValueAtTime(300, t);
    filtro.frequency.exponentialRampToValueAtTime(1600, t + duracao);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.4, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    src.connect(filtro).connect(g).connect(master);
    src.start(t);
  }

  const osc = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(48, t);
  osc.frequency.linearRampToValueAtTime(60, t + duracao);
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 180;
  g2.gain.setValueAtTime(0.0001, t);
  g2.gain.exponentialRampToValueAtTime(0.35, t + 0.2);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
  osc.connect(lp).connect(g2).connect(master);
  osc.start(t);
  osc.stop(t + duracao + 0.1);
}
