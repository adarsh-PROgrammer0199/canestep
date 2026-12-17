export type TactileCueType = "curb" | "uneven" | "overhead" | "beacon" | "select";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(ctx: AudioContext, freq: number, startTime: number, duration: number, gainPeak = 0.14) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(gainPeak, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/**
 * Plays a gentle, non-startling acoustic representation of the cane's tactile handle pulse.
 */
export function playTactileCue(type: TactileCueType): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  switch (type) {
    case "curb":
      // Distinct descending double pulse for a step-down curb
      playTone(ctx, 240, now, 0.14, 0.16);
      playTone(ctx, 175, now + 0.19, 0.2, 0.18);
      break;
    case "uneven":
      // Three gentle soft taps for rough or wet pavement
      playTone(ctx, 210, now, 0.09, 0.12);
      playTone(ctx, 210, now + 0.13, 0.09, 0.12);
      playTone(ctx, 210, now + 0.26, 0.11, 0.12);
      break;
    case "overhead":
      // Warm ascending chime for chest/head-height obstacle
      playTone(ctx, 330, now, 0.13, 0.13);
      playTone(ctx, 440, now + 0.14, 0.22, 0.15);
      break;
    case "beacon":
      // Soft single warm hum when path light turns on
      playTone(ctx, 293.66, now, 0.28, 0.11);
      break;
    case "select":
      playTone(ctx, 320, now, 0.08, 0.08);
      break;
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeech(): void {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakText(
  text: string,
  options?: {
    rate?: number;
    onStart?: () => void;
    onEnd?: () => void;
  }
): void {
  if (!isSpeechSupported()) {
    options?.onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = options?.rate ?? 0.92;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;
  if (options?.onStart) utterance.onstart = options.onStart;
  if (options?.onEnd) {
    utterance.onend = options.onEnd;
    utterance.onerror = options.onEnd;
  }
  window.speechSynthesis.speak(utterance);
}
