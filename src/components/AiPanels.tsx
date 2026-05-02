"use client";

import { useMemo, useState } from "react";
import { Sun, Waves } from "lucide-react";
import type { TaskView } from "@/types/task";
import { DivePopupTaskRow } from "@/components/DivePopupTaskRow";
import { pickMostUrgentByDeadline } from "@/components/task-utils";
import { pickOneInspirationPhrase } from "@/lib/swim-inspiration";
import { useSoundFeedback } from "@/components/SoundFeedback";

type Props = { tasks: TaskView[] };

export function AiPanels({ tasks }: Props) {
  const { playSound } = useSoundFeedback();
  const [open, setOpen] = useState<"wave" | "dive" | null>(null);
  const [wavePhrase, setWavePhrase] = useState("");

  const urgentThree = useMemo(
    () => pickMostUrgentByDeadline(tasks, 3),
    [tasks],
  );

  function openWaveInspiration() {
    playSound("ocean");
    setWavePhrase(pickOneInspirationPhrase());
    setOpen("wave");
  }

  function openDiveToday() {
    setOpen("dive");
  }

  return (
    <>
      <div className="flex flex-wrap gap-2 justify-center">
        <button
          type="button"
          onClick={openWaveInspiration}
          className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-slate-950/40 px-4 py-2 text-sm font-medium text-sky-100 shadow-lg shadow-black/20 backdrop-blur-md hover:border-sky-300/45 hover:bg-slate-900/50 transition-all duration-300"
        >
          <Waves className="h-4 w-4" />
          Зловити хвилю натхнення
        </button>
        <button
          type="button"
          onClick={openDiveToday}
          className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-slate-950/40 px-4 py-2 text-sm font-medium text-amber-100 shadow-lg shadow-black/20 backdrop-blur-md hover:border-amber-300/50 hover:bg-slate-900/50 transition-all duration-300"
        >
          <Sun className="h-4 w-4" />
          Куди пірнаємо сьогодні?
        </button>
      </div>

      {open === "wave" ? (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          role="dialog"
          aria-modal
          aria-labelledby="wave-inspo-title"
          onClick={() => setOpen(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-sky-200/20 bg-slate-950/90 p-6 shadow-2xl backdrop-blur-xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="wave-inspo-title"
              className="text-lg font-semibold text-white mb-1"
            >
              Хвиля натхнення
            </h3>
            <p className="text-sm text-slate-400 mb-4">
              Трохи плавальної енергії на сьогодні.
            </p>
            <p className="rounded-xl border border-sky-500/15 bg-sky-950/35 px-4 py-4 text-center text-base leading-relaxed text-slate-100">
              {wavePhrase}
            </p>
            <button
              type="button"
              className="mt-6 w-full rounded-xl border border-sky-400/30 bg-sky-600/40 py-3 text-base font-semibold text-white shadow-lg shadow-sky-900/30 transition-colors hover:bg-sky-600/55"
              onClick={() => setOpen(null)}
            >
              Погнали!
            </button>
          </div>
        </div>
      ) : null}

      {open === "dive" ? (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          role="dialog"
          aria-modal
          aria-labelledby="dive-title"
          onClick={() => setOpen(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-amber-400/25 bg-slate-950/85 p-6 shadow-2xl backdrop-blur-xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="dive-title"
              className="text-lg font-semibold text-white mb-1"
            >
              Куди пірнаємо сьогодні?
            </h3>
            <p className="text-sm text-slate-400 mb-4">
              Три найближчі за часом дедлайну (активні задачі).
            </p>
            {urgentThree.length === 0 ? (
              <p className="text-slate-400">
                Немає активних задач — додай нову внизу екрана.
              </p>
            ) : (
              <div className="space-y-3">
                {urgentThree.map((t, i) => (
                  <DivePopupTaskRow key={t.id} task={t} index={i} />
                ))}
              </div>
            )}
            <button
              type="button"
              className="mt-6 w-full rounded-xl border border-amber-400/20 bg-slate-900/60 py-2 text-slate-100 hover:bg-slate-800/80 transition-colors"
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
