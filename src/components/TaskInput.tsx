"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { createTaskFromText } from "@/actions/tasks";

export function TaskInput() {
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
        setText("");
        router.refresh();
      } catch {
        setError("Не вдалося створити задачу. Перевір OpenAI ключ і базу.");
      }
    });
  }

  return (
    <div className="relative w-full max-w-2xl mx-auto">
      <label className="sr-only">Нова задача</label>
      <div className="flex gap-2 items-end rounded-2xl border border-cyan-500/25 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md shadow-lg shadow-cyan-500/5 px-3 py-2 md:px-4 md:py-3">
        <textarea
          rows={2}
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
          className="flex-1 min-h-[3rem] resize-none bg-transparent text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none text-base"
        />
        <button
          type="button"
          disabled={pending || !text.trim()}
          onClick={submit}
          className="shrink-0 flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-600 text-white hover:bg-cyan-500 disabled:opacity-40 transition-colors"
          aria-label="Додати задачу"
        >
          <Send className="h-5 w-5" />
        </button>
      </div>
      {error ? (
        <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}
    </div>
  );
}
