// Read text aloud with the browser's own voices: free and offline, but which voices exist depends on the device.
// shortcut: no server-side TTS, so a device without a voice for the language reads nothing; add a TTS API if users ask.
import { useSyncExternalStore } from "react";
import { guessLang } from "./study";

export const hasSpeech = () => typeof window !== "undefined" && "speechSynthesis" in window;

function subscribeVoices(onChange: () => void) {
  if (!hasSpeech()) return () => {};
  speechSynthesis.addEventListener("voiceschanged", onChange);
  return () => speechSynthesis.removeEventListener("voiceschanged", onChange);
}

// -1 until hydrated; 0 means this browser has no voices at all.
export function useVoiceCount() {
  return useSyncExternalStore(
    subscribeVoices,
    () => (hasSpeech() ? speechSynthesis.getVoices().length : 0),
    () => -1,
  );
}

export function speak(text: string, lang = guessLang(text), onStart?: () => void) {
  if (!hasSpeech()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();
  const norm = (l: string) => l.replace("_", "-").toLowerCase();
  u.voice =
    voices.find((v) => norm(v.lang) === lang.toLowerCase()) ??
    voices.find((v) => norm(v.lang).startsWith(lang.slice(0, 2).toLowerCase())) ??
    null;
  u.lang = lang;
  u.rate = 0.9;
  if (onStart) u.onstart = onStart;
  speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (hasSpeech()) speechSynthesis.cancel();
}
