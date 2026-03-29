'use client';

import { useEffect, useRef, useCallback } from 'react';

function getPreferredVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.startsWith('en') && v.localService) ??
    voices.find((v) => v.lang.startsWith('en')) ??
    voices[0] ??
    null
  );
}

export function useAnnouncer(muted: boolean) {
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const warmedUp = useRef(false);

  // Load voices (some browsers load them async)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const load = () => {
      voiceRef.current = getPreferredVoice();
    };
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);

  // iOS requires a silent utterance triggered by a user gesture to prime audio
  const warmUp = useCallback(() => {
    if (warmedUp.current || typeof window === 'undefined' || !window.speechSynthesis) return;
    warmedUp.current = true;
    const u = new SpeechSynthesisUtterance('');
    u.volume = 0;
    window.speechSynthesis.speak(u);
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (muted || !text || typeof window === 'undefined' || !window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.9;
      u.pitch = 1.0;
      u.volume = 1;
      const voice = voiceRef.current ?? getPreferredVoice();
      if (voice) u.voice = voice;
      window.speechSynthesis.speak(u);
    },
    [muted],
  );

  const cancel = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, []);

  return { speak, warmUp, cancel };
}
