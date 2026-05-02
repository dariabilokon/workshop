"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { createTaskFromText } from "@/actions/tasks";
import { useSoundFeedback } from "@/components/SoundFeedback";

export function TaskInput() {
  const { playSound } = useSoundFeedback();
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function submit() {
    const t = text.trim();
    if (!t) return;
    setError(null);
    startTransition(async () => {
      try {
        await createTaskFromText(t);
        playSound("bubble");
        setText("");
        router.refresh();
      } catch {
        setError("Не вдалося створити задачу. Перевір OpenAI ключ і базу.");
      }
    });
  }

  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <label className="sr-only">Нова задача</label>
      <div
        className={[
          "group relative flex items-end gap-3 rounded-2xl border-2 border-white/30",
          "bg-slate-800/50 backdrop-blur-md",
          "px-5 py-4 md:gap-4 md:px-6 md:py-5",
          "shadow-[0_0_20px_rgba(34,211,238,0.3)]",
          "transition-all duration-300 ease-out",
          "hover:border-white/50 hover:bg-slate-800/65",
          "hover:shadow-[0_0_28px_rgba(34,211,238,0.45)]",
          "focus-within:border-cyan-200/85 focus-within:bg-slate-800/75",
          "focus-within:shadow-[0_0_32px_rgba(34,211,238,0.55)]",
        ].join(" ")}
      >
        <textarea
          rows={3}
          value={text}
          disabled={pending}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Напиши задачу природною мовою… (Enter — додати, Shift+Enter — новий рядок)"
          className="min-h-[4rem] flex-1 resize-none bg-transparent text-lg leading-relaxed text-slate-50 outline-none placeholder:text-slate-500 md:min-h-[4.5rem] md:text-xl"
        />
        <button
          type="button"
          disabled={pending || !text.trim()}
          onClick={submit}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#22d3ee] text-white shadow-lg shadow-cyan-400/35 transition-all duration-300 hover:scale-105 hover:bg-[#06b6d4] hover:shadow-[0_0_18px_rgba(34,211,238,0.7)] active:scale-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 disabled:hover:bg-[#22d3ee] disabled:hover:shadow-lg md:h-14 md:w-14"
          aria-label="Додати задачу"
        >
          <Send className="h-5 w-5 md:h-6 md:w-6" strokeWidth={2.25} />
        </button>
      </div>
      {error ? (
        <p className="mt-2 text-sm text-red-300">{error}</p>
      ) : null}
    </div>
  );
}
