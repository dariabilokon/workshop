/**
 * Синтезовані звуки FlowPool через Web Audio API (без зовнішніх mp3).
 * Один активний відтворювач: новий звук зупиняє попередній.
 */

export type FlowPoolSoundType = "bubble" | "splash" | "ocean";

const STORAGE_KEY = "flowpool-sound-muted";

let audioContext: AudioContext | null = null;
let currentStop: (() => void) | null = null;

export function isSoundMutedFromStorage(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STORAGE_KEY) === "1";
}

export function setSoundMutedInStorage(muted: boolean): void {
  if (typeof window === "undefined") return;
  if (muted) window.localStorage.setItem(STORAGE_KEY, "1");
  else window.localStorage.removeItem(STORAGE_KEY);
}

function getContext(): AudioContext {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  return audioContext;
}

/** Розблокувати AudioContext після жесту користувача + «прогрів». */
export async function primeAudioContext(): Promise<void> {
  const ctx = getContext();
  if (ctx.state === "suspended") {
    await ctx.resume();
  }
  const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  src.start();
  src.stop(ctx.currentTime + 0.001);
}

function stopAllScheduled(): void {
  const fn = currentStop;
  currentStop = null;
  if (fn) {
    try {
      fn();
    } catch {
      /* ignore */
    }
  }
}

function trackStop(onStop: () => void): void {
  stopAllScheduled();
  currentStop = onStop;
}

function makeNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const n = Math.ceil(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.45;
  }
  return buffer;
}

/** Короткий «бульк» — високий тон із швидким спадом і легким зниженням частоти. */
function playBubble(ctx: AudioContext, master: GainNode, t0: number): void {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(1180, t0);
  osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.09);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(0.14, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.14);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + 0.16);

  const tick = ctx.createOscillator();
  const tg = ctx.createGain();
  tick.type = "sine";
  tick.frequency.setValueAtTime(2100, t0 + 0.02);
  tick.frequency.exponentialRampToValueAtTime(900, t0 + 0.06);
  tg.gain.setValueAtTime(0, t0);
  tg.gain.linearRampToValueAtTime(0.06, t0 + 0.025);
  tg.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.08);
  tick.connect(tg);
  tg.connect(master);
  tick.start(t0 + 0.015);
  tick.stop(t0 + 0.1);
}

/** М’який сплеск: шум через смуговий фільтр + короткий низький удар. */
function playSplash(ctx: AudioContext, master: GainNode, t0: number): void {
  const noiseBuf = makeNoiseBuffer(ctx, 0.65);
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(2200, t0);
  bp.Q.setValueAtTime(0.85, t0);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0, t0);
  ng.gain.linearRampToValueAtTime(0.22, t0 + 0.04);
  ng.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.52);
  noise.connect(bp);
  bp.connect(ng);
  ng.connect(master);
  noise.start(t0);
  noise.stop(t0 + 0.62);

  const low = ctx.createOscillator();
  const lg = ctx.createGain();
  low.type = "sine";
  low.frequency.setValueAtTime(180, t0);
  low.frequency.exponentialRampToValueAtTime(95, t0 + 0.25);
  lg.gain.setValueAtTime(0, t0);
  lg.gain.linearRampToValueAtTime(0.1, t0 + 0.03);
  lg.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.38);
  low.connect(lg);
  lg.connect(master);
  low.start(t0);
  low.stop(t0 + 0.42);
}

/** Один короткий «бульк» для піни у ванній. */
function playMicroBubblePop(
  ctx: AudioContext,
  destination: AudioNode,
  start: number,
  pitchHz: number,
  wetness: number,
): void {
  const len = 0.042 + wetness * 0.055;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(Math.min(3200, pitchHz * 1.06), start);
  osc.frequency.exponentialRampToValueAtTime(
    Math.max(220, pitchHz * 0.38),
    start + len * 0.88,
  );
  const peak = 0.055 + wetness * 0.05;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(peak, start + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0005, start + len);
  osc.connect(g);
  g.connect(destination);
  osc.start(start);
  osc.stop(start + len + 0.02);

  if (wetness > 0.28) {
    const n = ctx.createBufferSource();
    n.buffer = makeNoiseBuffer(ctx, 0.055);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2100 + (pitchHz % 800);
    bp.Q.value = 2.2;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0, start);
    ng.gain.linearRampToValueAtTime(0.028 + wetness * 0.02, start + 0.008);
    ng.gain.exponentialRampToValueAtTime(0.0001, start + 0.05);
    n.connect(bp);
    bp.connect(ng);
    ng.connect(destination);
    n.start(start);
    n.stop(start + 0.055);
  }
}

/**
 * «Зловити хвилю натхнення» — бульбашки в ванній з піною: шум піни + серія мікро-бульків.
 */
function playOcean(ctx: AudioContext, master: GainNode, t0: number): void {
  const mix = ctx.createGain();
  mix.gain.value = 0.88;
  mix.connect(master);

  const foamDur = 3.35;
  const noise = ctx.createBufferSource();
  noise.buffer = makeNoiseBuffer(ctx, foamDur);
  const foamHp = ctx.createBiquadFilter();
  foamHp.type = "highpass";
  foamHp.frequency.value = 240;
  const foamLp = ctx.createBiquadFilter();
  foamLp.type = "lowpass";
  foamLp.frequency.setValueAtTime(6800, t0);
  foamLp.frequency.linearRampToValueAtTime(4200, t0 + foamDur * 0.85);
  const foamG = ctx.createGain();
  foamG.gain.setValueAtTime(0, t0);
  foamG.gain.linearRampToValueAtTime(0.09, t0 + 0.28);
  foamG.gain.linearRampToValueAtTime(0.072, t0 + 1.2);
  foamG.gain.linearRampToValueAtTime(0.038, t0 + 2.4);
  foamG.gain.linearRampToValueAtTime(0.0006, t0 + foamDur);
  noise.connect(foamHp);
  foamHp.connect(foamLp);
  foamLp.connect(foamG);
  foamG.connect(mix);
  noise.start(t0);
  noise.stop(t0 + foamDur);

  const N = 34;
  for (let i = 0; i < N; i++) {
    const spread =
      i * 0.088 +
      (i % 4) * 0.02 +
      ((i * 11) % 6) * 0.024 +
      Math.sin(i * 0.65) * 0.028;
    const pitch = 480 + ((i * 877) % 2600) + (i % 6 === 0 ? 280 : 0);
    const wet = ((i * 19) % 10) / 10;
    playMicroBubblePop(ctx, mix, t0 + spread, pitch, wet);
  }

  const clusters = [0.48, 1.05, 1.62, 2.18, 2.72, 3.05];
  for (const c of clusters) {
    playMicroBubblePop(ctx, mix, t0 + c, 900 + (c * 310) % 1100, 0.22);
    playMicroBubblePop(ctx, mix, t0 + c + 0.026, 1300 + (c * 211) % 700, 0.16);
  }
}

/**
 * Відтворити звук. Якщо `muted === true`, нічого не робить.
 * Новий виклик зупиняє попередній (без накладання).
 */
export function playSound(
  type: FlowPoolSoundType,
  muted: boolean,
): void {
  if (muted || typeof window === "undefined") return;

  const ctx = getContext();
  if (ctx.state === "suspended") {
    void ctx.resume();
  }

  const t0 = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = 1;
  master.connect(ctx.destination);

  const cleanup = () => {
    try {
      master.disconnect();
    } catch {
      /* ignore */
    }
  };

  trackStop(cleanup);

  switch (type) {
    case "bubble":
      playBubble(ctx, master, t0);
      window.setTimeout(cleanup, 220);
      break;
    case "splash":
      playSplash(ctx, master, t0);
      window.setTimeout(cleanup, 750);
      break;
    case "ocean":
      playOcean(ctx, master, t0);
      window.setTimeout(cleanup, 4200);
      break;
    default:
      cleanup();
  }
}
