"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Volume2, VolumeX } from "lucide-react";
import {
  playSound as playSoundEngine,
  primeAudioContext,
  type FlowPoolSoundType,
  isSoundMutedFromStorage,
  setSoundMutedInStorage,
} from "@/lib/sounds/web-audio-flowpool";

export type { FlowPoolSoundType };

type SoundContextValue = {
  muted: boolean;
  toggleMuted: () => void;
  /** Викликати з обробників подій; враховує mute. */
  playSound: (type: FlowPoolSoundType) => void;
};

const SoundContext = createContext<SoundContextValue | null>(null);

export function SoundFeedbackProvider({ children }: { children: ReactNode }) {
  const [muted, setMuted] = useState(() =>
    typeof window !== "undefined" ? isSoundMutedFromStorage() : false,
  );

  useEffect(() => {
    const prime = () => {
      void primeAudioContext();
    };
    window.addEventListener("pointerdown", prime, { passive: true, once: true });
    return () => window.removeEventListener("pointerdown", prime);
  }, []);

  const toggleMuted = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      setSoundMutedInStorage(next);
      if (!next) void primeAudioContext();
      return next;
    });
  }, []);

  const playSound = useCallback(
    (type: FlowPoolSoundType) => {
      playSoundEngine(type, muted);
    },
    [muted],
  );

  const value = useMemo(
    () => ({ muted, toggleMuted, playSound }),
    [muted, toggleMuted, playSound],
  );

  return (
    <SoundContext.Provider value={value}>{children}</SoundContext.Provider>
  );
}

export function useSoundFeedback(): SoundContextValue {
  const ctx = useContext(SoundContext);
  if (!ctx) {
    return {
      muted: true,
      toggleMuted: () => {},
      playSound: () => {},
    };
  }
  return ctx;
}

/** Фіксована кнопка mute зверху справа. */
export function SoundMuteButton() {
  const { muted, toggleMuted } = useSoundFeedback();

  return (
    <button
      type="button"
      onClick={() => {
        void primeAudioContext();
        toggleMuted();
      }}
      className="fixed right-4 top-4 z-[400] flex h-10 w-10 items-center justify-center rounded-full border border-sky-400/35 bg-slate-950/70 text-sky-200 shadow-lg shadow-black/30 backdrop-blur-md transition-colors hover:border-sky-300/55 hover:bg-slate-900/85 hover:text-white"
      aria-label={muted ? "Увімкнути звук" : "Вимкнути звук"}
      title={muted ? "Увімкнути звук" : "Вимкнути звук"}
    >
      {muted ? (
        <VolumeX className="h-5 w-5" strokeWidth={1.85} aria-hidden />
      ) : (
        <Volume2 className="h-5 w-5" strokeWidth={1.85} aria-hidden />
      )}
    </button>
  );
}
