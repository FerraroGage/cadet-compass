// Speaking drill commands. Order of preference: a recorded file, the device's own voice, then a beep
// (the caller shows the words on screen either way). Nothing here needs the network.

/** Recorded audio by command text, e.g. { 'Forward, MARCH': './audio/forward-march.mp3' }. Empty until recordings exist. */
export const RECORDED: Record<string, string> = {};

/** Splits "Forward, MARCH" into the preparatory command and the command of execution (the part in capitals). */
export function splitCall(cmd: string): { prep: string; exec: string } {
  const m = cmd.match(/^(.*?)[,\s]*\b([A-Z][A-Z' -]*[A-Z])$/);
  if (!m || m[2].length < 2) return { prep: '', exec: cmd };
  return { prep: m[1].trim(), exec: m[2] };
}

export const canSpeak = () => typeof speechSynthesis !== 'undefined';

function beep() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 660;
    g.gain.value = 0.15;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.25);
    o.onended = () => void ctx.close();
  } catch { /* no audio at all: the words are on screen */ }
}

/** Says a command: preparatory, a short pause, then the command of execution, louder. Returns how it was given. */
export function sayCommand(cmd: string): 'recording' | 'voice' | 'beep' {
  const file = RECORDED[cmd];
  if (file) { void new Audio(file).play(); return 'recording'; }
  if (!canSpeak()) { beep(); return 'beep'; }
  speechSynthesis.cancel();
  const { prep, exec } = splitCall(cmd);
  const line = (text: string, loud: boolean) => Object.assign(new SpeechSynthesisUtterance(text.toLowerCase()), { rate: 0.9, volume: loud ? 1 : 0.85, pitch: loud ? 0.9 : 1 });
  if (prep) speechSynthesis.speak(line(prep, false));
  // A beat between the two parts, as on the drill field.
  if (prep) speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(' '), { volume: 0, rate: 0.5 }));
  speechSynthesis.speak(line(exec, true));
  return 'voice';
}
