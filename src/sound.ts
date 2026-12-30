export type Cue = "open" | "inspect" | "save" | "alert" | "complete" | "select";

let audio: AudioContext | null = null;

export function isMuted(): boolean {
  try {
    return localStorage.getItem("cybershield-muted") === "true";
  } catch {
    return false;
  }
}

export function setMuted(muted: boolean): void {
  try {
    localStorage.setItem("cybershield-muted", String(muted));
  } catch {
    // Sound preference is non-essential; the current UI state still applies.
  }
}

/** Short generated interface cues only; no ambient audio, music, or remote media. */
export function playCue(cue: Cue, muted = isMuted()): void {
  if (muted || typeof window === "undefined" || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    const notes: Record<Cue, [number, number, number][]> = {
      open: [[392, 0.08, 0.045], [587.3, 0.11, 0.035]],
      inspect: [[523.25, 0.065, 0.03]],
      save: [[587.3, 0.07, 0.04], [783.99, 0.1, 0.032]],
      alert: [[369.99, 0.12, 0.035], [440, 0.12, 0.03]],
      complete: [[392, 0.075, 0.035], [523.25, 0.075, 0.033], [659.25, 0.12, 0.03]],
      select: [[440, 0.045, 0.024]],
    };
    let delay = 0;
    for (const [frequency, duration, volume] of notes[cue]) {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = cue === "alert" ? "triangle" : "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, audio.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(volume, audio.currentTime + delay + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + delay + duration);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start(audio.currentTime + delay);
      oscillator.stop(audio.currentTime + delay + duration + 0.008);
      delay += duration * 0.48;
    }
  } catch {
    // Browser audio is a progressive enhancement; never block a defensive action.
  }
}
