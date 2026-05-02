"use client";

import { useState, useTransition } from "react";
import { Sparkles, Sun } from "lucide-react";
import { getDailyDigest, getWhatToDoNow } from "@/actions/tasks";
import type { TaskView } from "@/types/task";
import type { TopPick } from "@/lib/ai/tasks";

type Props = { tasks: TaskView[] };

export function AiPanels({ tasks }: Props) {
  const [open, setOpen] = useState<"now" | "digest" | null>(null);
  const [picks, setPicks] = useState<TopPick[]>([]);
  const [digest, setDigest] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function titleFor(id: string) {
    return tasks.find((t) => t.id === id)?.title ?? id;
  }

  function runWhatNow() {
    setPicks([]);
    setErr(null);
    setOpen("now");
    startTransition(async () => {
      const r = await getWhatToDoNow();
      if (r.ok) {
        setPicks(r.picks);
      } else {
        setErr(r.error);
        setPicks([]);
      }
    });
  }

  function runDigest() {
    setDigest("");
    setErr(null);
    setOpen("digest");
    startTransition(async () => {
      const r = await getDailyDigest();
      if (r.ok) {
        setDigest(r.text);
      } else {
        setErr(r.error);
        setDigest("");
      }
    });
  }

  return (
    <>
      <div className="flex flex-wrap gap-2 justify-center">
        <button
          type="button"
          onClick={runWhatNow}
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-sm font-medium text-cyan-900 dark:text-cyan-100 hover:bg-cyan-500/20 disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          Що робити зараз?
        </button>
        <button
          type="button"
          onClick={runDigest}
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm font-medium text-amber-900 dark:text-amber-100 hover:bg-amber-500/20 disabled:opacity-50"
        >
          <Sun className="h-4 w-4" />
          Що на сьогодні?
        </button>
      </div>

      {open === "now" ? (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          role="dialog"
          aria-modal
          aria-labelledby="ai-now-title"
          onClick={() => setOpen(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-cyan-500/20 bg-white dark:bg-slate-900 p-6 shadow-xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="ai-now-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-50 mb-3"
            >
              Топ-3 на сьогодні
            </h3>
            {pending && !picks.length && !err ? (
              <p className="text-slate-600 dark:text-slate-400 animate-pulse">
                Аналізую список…
              </p>
            ) : err ? (
              <p className="text-red-600 dark:text-red-400">{err}</p>
            ) : picks.length === 0 ? (
              <p className="text-slate-600 dark:text-slate-400">
                Немає активних задач для рекомендацій.
              </p>
            ) : (
              <ol className="space-y-4 list-decimal list-inside">
                {picks.map((p) => (
                  <li key={p.taskId} className="text-slate-800 dark:text-slate-200">
                    <span className="font-medium">{titleFor(p.taskId)}</span>
                    <p className="mt-1 ml-0 text-sm text-slate-600 dark:text-slate-400 pl-0">
                      {p.reason}
                    </p>
                  </li>
                ))}
              </ol>
            )}
            <button
              type="button"
              className="mt-6 w-full rounded-xl bg-slate-200 dark:bg-slate-800 py-2 text-slate-900 dark:text-slate-100"
              onClick={() => setOpen(null)}
            >
              Закрити
            </button>
          </div>
        </div>
      ) : null}

      {open === "digest" ? (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          role="dialog"
          aria-modal
          aria-labelledby="digest-title"
          onClick={() => setOpen(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-amber-500/20 bg-white dark:bg-slate-900 p-6 shadow-xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="digest-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-50 mb-3"
            >
              План на сьогодні
            </h3>
            {pending && !digest && !err ? (
              <p className="text-slate-600 dark:text-slate-400 animate-pulse">
                Генерую план…
              </p>
            ) : err ? (
              <p className="text-red-600 dark:text-red-400">{err}</p>
            ) : (
              <div className="whitespace-pre-wrap text-slate-700 dark:text-slate-300 leading-relaxed">
                {digest}
              </div>
            )}
            <button
              type="button"
              className="mt-6 w-full rounded-xl bg-slate-200 dark:bg-slate-800 py-2 text-slate-900 dark:text-slate-100"
              onClick={() => setOpen(null)}
            >
              Закрити
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
