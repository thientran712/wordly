"use client";

// Giọng đọc mặc định trong localStorage, đọc/ghi theo kiểu store ngoài (không lệch khi hydrate).
import { useSyncExternalStore } from "react";
import { VOICE_KEY, ttsVoicePreference } from "./voice.js";
import { storedVoice } from "./speak.js";

const EVENT = "wordly:voice";

function subscribe(cb) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useVoicePreference() {
  const voice = useSyncExternalStore(subscribe, () => ttsVoicePreference(storedVoice()), () => "US");
  const setVoice = (key) => {
    try {
      window.localStorage.setItem(VOICE_KEY, ttsVoicePreference(key));
    } catch {
      // Chế độ riêng tư chặn localStorage: giữ mặc định US
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return [voice, setVoice];
}
