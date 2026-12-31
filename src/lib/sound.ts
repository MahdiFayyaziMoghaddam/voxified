type AudioContextConstructor = new () => AudioContext;

type AudioWindow = {
  AudioContext?: AudioContextConstructor;
  webkitAudioContext?: AudioContextConstructor;
};

let sharedContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (sharedContext && sharedContext.state === "closed") sharedContext = null;
  if (sharedContext) return sharedContext;
  if (typeof window === "undefined") return null;

  const audioWindow = window as unknown as AudioWindow;
  const Ctor = audioWindow.AudioContext ?? audioWindow.webkitAudioContext;
  if (!Ctor) return null;

  sharedContext = new Ctor();
  return sharedContext;
}

/** Plays a short two-tone blip (rising when listening, falling when not). Never throws. */
export function playToggleSound(listening: boolean): void {
  try {
    const context = getAudioContext();
    if (!context) return;

    if (context.state === "suspended" && typeof context.resume === "function") {
      void Promise.resolve(context.resume()).catch(() => {});
    }

    const start = context.currentTime;
    const tones = listening ? [660, 880] : [880, 660];
    const toneGap = 0.06;
    const toneLength = 0.055;
    const peakGain = 0.05;

    tones.forEach((frequency, index) => {
      const toneStart = start + index * toneGap;
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, toneStart);
      gain.gain.setValueAtTime(0.0001, toneStart);
      gain.gain.exponentialRampToValueAtTime(peakGain, toneStart + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, toneStart + toneLength);

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(toneStart);
      oscillator.stop(toneStart + toneLength);
    });
  } catch {
    // Audio feedback is best-effort; autoplay policy or missing APIs must not break toggling.
  }
}
