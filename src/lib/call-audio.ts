// The sound of a phone call, using only what's built into the browser: its
// own speaking voice, and a ringing tone made on the spot. Nothing is
// downloaded, recorded or paid for. The microphone is never used.

export interface Speech {
  /** Go quiet and move on, as if it had finished. */
  skip: () => void;
  /** Go quiet and forget it: `onEnd` won't be called. */
  stop: () => void;
}

/** A British voice, if the browser has one. */
function pickVoice(): SpeechSynthesisVoice | null {
  const british = speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-") === "en-GB");
  return british.find((v) => /Google|Natural|Premium|Enhanced/.test(v.name)) ?? british[0] ?? null;
}

/**
 * Says `text`, then calls `onEnd`. With the sound off, or in a browser that
 * can't speak, it waits about as long as the words take to read instead.
 */
export function speak(text: string, soundOn: boolean, onEnd: () => void): Speech {
  const readingTime = 600 + text.split(" ").length * 260;
  const canSpeak = soundOn && "speechSynthesis" in window;
  let utterance: SpeechSynthesisUtterance | null = null;
  let over = false;

  const finish = (callback?: () => void) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    if (utterance) {
      utterance.onend = utterance.onerror = null;
      speechSynthesis.cancel();
    }
    callback?.();
  };
  // Some browsers never say they've finished, so there's always a limit.
  const timer = setTimeout(() => finish(onEnd), canSpeak ? readingTime * 2 + 4000 : readingTime);

  if (canSpeak) {
    utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-GB";
    utterance.voice = pickVoice();
    utterance.onend = utterance.onerror = () => finish(onEnd);
    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  }
  return { skip: () => finish(onEnd), stop: () => finish() };
}

/** A British "ring-ring", every 3 seconds. Returns a function that stops it. */
export function startRinging(): () => void {
  if (!("AudioContext" in window)) return () => {};
  const audio = new AudioContext();
  const volume = audio.createGain();
  volume.gain.value = 0;
  volume.connect(audio.destination);
  // The two notes a UK phone line rings with.
  for (const pitch of [400, 450]) {
    const note = audio.createOscillator();
    note.frequency.value = pitch;
    note.connect(volume);
    note.start();
  }
  const ringRing = () => {
    const now = audio.currentTime;
    for (const start of [0, 0.6]) {
      volume.gain.setTargetAtTime(0.06, now + start, 0.01);
      volume.gain.setTargetAtTime(0, now + start + 0.4, 0.01);
    }
  };
  ringRing();
  const timer = setInterval(ringRing, 3000);
  return () => {
    clearInterval(timer);
    void audio.close();
  };
}
