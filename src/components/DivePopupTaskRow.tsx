"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Circle, Trash2 } from "lucide-react";
import type { TaskView } from "@/types/task";
import { deleteTask, toggleTaskComplete } from "@/actions/tasks";
import { DeadlinePopover } from "@/components/DeadlinePopover";
import { PriorityPicker } from "@/components/PriorityPicker";
import { isOverdue } from "@/components/task-utils";
import {
  TaskCompleteOceanFx,
  entranceSideFromTaskId,
  TASK_COMPLETE_CELEBRATION_MS,
} from "@/components/TaskCompleteOceanFx";
import { useSoundFeedback } from "@/components/SoundFeedback";

type Props = {
  task: TaskView;
  index: number;
};

export function DivePopupTaskRow({ task, index }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [completeFx, setCompleteFx] = useState(false);
  const completeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { playSound } = useSoundFeedback();
  const overdue = isOverdue(task);

  useEffect(() => {
    return () => {
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, []);

  function onToggle() {
    if (pending || completeFx) return;
    if (task.completed) {
      startTransition(async () => {
        await toggleTaskComplete(task.id, false);
        router.refresh();
      });
      return;
    }
    setCompleteFx(true);
    playSound("splash");
    completeTimerRef.current = setTimeout(() => {
      completeTimerRef.current = null;
      startTransition(async () => {
        await toggleTaskComplete(task.id, true);
        router.refresh();
        setCompleteFx(false);
      });
    }, TASK_COMPLETE_CELEBRATION_MS);
  }

  function onDelete() {
    if (!confirm("Видалити цю задачу?")) return;
    startTransition(async () => {
      await deleteTask(task.id);
      router.refresh();
    });
  }

  return (
    <div
      role="group"
      aria-label={`Задача ${index + 1}: ${task.title}`}
      className={[
        "relative rounded-xl border p-3 shadow-inner shadow-black/20 transition-colors",
        completeFx ? "overflow-hidden" : "",
        overdue && !task.completed
          ? "border-red-500 bg-red-950/50 ring-2 ring-red-500/70 shadow-[0_0_20px_rgba(239,68,68,0.25)]"
          : "border-sky-200/15 bg-slate-900/55",
      ].join(" ")}
    >
      <motion.div
        className="flex gap-2 sm:gap-3"
        animate={
          completeFx
            ? { opacity: 0.2, filter: "blur(2.5px)" }
            : { opacity: 1, filter: "blur(0px)" }
        }
        transition={{
          duration: 1.15,
          ease: [0.33, 0, 0.22, 1],
        }}
        style={{ pointerEvents: completeFx ? "none" : "auto" }}
      >
        <span
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800/90 text-sm font-semibold text-sky-200"
          aria-hidden
        >
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-snug text-slate-100">{task.title}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <DeadlinePopover task={task} />
            <PriorityPicker task={task} />
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-start">
          <button
            type="button"
            onClick={onToggle}
            disabled={pending || completeFx}
            className="rounded-lg p-1.5 text-sky-400 transition-colors hover:bg-sky-500/15 hover:text-sky-300 disabled:opacity-50"
            aria-label={
              completeFx
                ? "Завершуємо…"
                : task.completed
                  ? "Позначити активною"
                  : "Виконано"
            }
            aria-busy={completeFx || undefined}
          >
            {task.completed ? (
              <CheckCircle2 className="h-6 w-6" />
            ) : (
              <Circle className="h-6 w-6" />
            )}
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={pending}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-500/20 hover:text-red-300 disabled:opacity-50"
            aria-label="Видалити"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </motion.div>
      <AnimatePresence>
        {completeFx ? (
          <TaskCompleteOceanFx
            key={task.id}
            side={entranceSideFromTaskId(task.id)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
