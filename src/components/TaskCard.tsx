"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Trash2, CheckCircle2, Circle, CalendarPlus } from "lucide-react";
import type { TaskView } from "@/types/task";
import { priorityStripeClass } from "@/lib/priority-swim";
import { PriorityPicker } from "@/components/PriorityPicker";
import {
  deleteTask,
  toggleTaskComplete,
  updateTaskTitle,
} from "@/actions/tasks";
import { addTaskToGoogleCalendar } from "@/actions/google-calendar";
import { isOverdue } from "@/components/task-utils";
import { DeadlinePopover } from "@/components/DeadlinePopover";
import {
  TaskCompleteOceanFx,
  entranceSideFromTaskId,
  TASK_COMPLETE_CELEBRATION_MS,
} from "@/components/TaskCompleteOceanFx";
import { useSoundFeedback } from "@/components/SoundFeedback";

type Props = {
  task: TaskView;
  /** Підключено Google Calendar — показати кнопку експорту */
  googleCalendarExportEnabled?: boolean;
};

export function TaskCard({
  task,
  googleCalendarExportEnabled = false,
}: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState(task.title);
  const [pending, startTransition] = useTransition();
  const [calendarMsg, setCalendarMsg] = useState<string | null>(null);
  const [completeFx, setCompleteFx] = useState(false);
  const completeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { playSound } = useSoundFeedback();
  const overdue = isOverdue(task);
  const overdueActive = overdue && !task.completed;

  useEffect(() => {
    return () => {
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, []);

  function saveTitle() {
    const next = titleDraft.trim();
    if (!next || next === task.title) {
      setTitleDraft(task.title);
      setEditing(false);
      return;
    }
    startTransition(async () => {
      await updateTaskTitle(task.id, next);
      setEditing(false);
      router.refresh();
    });
  }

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

  function onAddToGoogleCalendar() {
    setCalendarMsg(null);
    startTransition(async () => {
      const r = await addTaskToGoogleCalendar(task.id);
      if (r.ok) {
        setCalendarMsg("Додано в Google Календар");
      } else {
        setCalendarMsg(r.error);
      }
    });
  }

  return (
    <article
      className={[
        "group relative flex gap-0 rounded-2xl border backdrop-blur-xl transition-all duration-500 ease-out",
        completeFx ? "overflow-hidden" : "overflow-visible",
        overdueActive
          ? "border-red-500 bg-red-950/55 shadow-[0_0_32px_rgba(239,68,68,0.45),0_8px_32px_rgba(0,0,0,0.35)] ring-2 ring-red-500/90"
          : "border-sky-200/15 bg-slate-950/45 shadow-[0_8px_32px_rgba(0,0,0,0.35)] hover:border-sky-300/25 hover:shadow-[0_12px_40px_rgba(14,165,233,0.12)]",
        task.completed ? "opacity-70" : "",
      ].join(" ")}
    >
      <motion.div
        className="flex min-w-0 flex-1 gap-0"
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
        <div
          className={`w-1.5 shrink-0 rounded-l-2xl ${
            overdueActive
              ? "bg-gradient-to-b from-red-400 via-red-500 to-red-700"
              : priorityStripeClass[task.priority]
          }`}
          aria-hidden
        />
        <div className="flex flex-1 flex-col gap-2 p-3 md:p-4 min-w-0">
        {overdueActive ? (
          <div
            className="flex items-center gap-2"
            role="status"
            aria-live="polite"
          >
            <span className="inline-flex items-center rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-md shadow-red-900/50 ring-1 ring-red-400/80">
              Дедлайн · прострочено
            </span>
          </div>
        ) : null}
        <div className="flex items-start gap-2">
          <button
            type="button"
            onClick={onToggle}
            disabled={pending || completeFx}
            className={[
              "mt-0.5 shrink-0 transition-colors",
              overdueActive
                ? "text-red-400 hover:text-red-300"
                : "text-sky-400 hover:text-sky-300 hover:opacity-90",
            ].join(" ")}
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
          <div className="min-w-0 flex-1">
            {editing ? (
              <input
                autoFocus
                value={titleDraft}
                disabled={pending}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={saveTitle}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveTitle();
                  if (e.key === "Escape") {
                    setTitleDraft(task.title);
                    setEditing(false);
                  }
                }}
                className="w-full rounded-lg border border-sky-300/25 bg-slate-900/70 px-2 py-1 text-base text-slate-100 placeholder:text-slate-500"
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTitleDraft(task.title);
                  setEditing(true);
                }}
                className={[
                  "text-left text-base font-medium w-full rounded-lg px-1 -mx-1 transition-colors",
                  task.completed
                    ? "line-through text-slate-500"
                    : overdueActive
                      ? "text-red-50 hover:bg-red-500/15"
                      : "text-slate-50 hover:bg-sky-500/10",
                ].join(" ")}
              >
                {task.title}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onDelete}
            disabled={pending}
            className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-red-500/20 hover:text-red-300 transition-colors"
            aria-label="Видалити"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-col gap-1.5 pl-8 text-sm text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <DeadlinePopover task={task} />
            <PriorityPicker task={task} />
            {googleCalendarExportEnabled ? (
              <button
                type="button"
                disabled={pending || !task.deadline}
                onClick={onAddToGoogleCalendar}
                title={
                  task.deadline
                    ? "Додати подію в Google Календар (1 год від дедлайну)"
                    : "Потрібен дедлайн"
                }
                className="inline-flex items-center gap-1 rounded-full border border-sky-300/25 bg-slate-900/50 px-2 py-0.5 text-xs text-sky-200 transition-colors hover:border-sky-400/40 hover:bg-sky-500/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CalendarPlus className="h-3.5 w-3.5 shrink-0" aria-hidden />
                У Google Календар
              </button>
            ) : null}
          </div>
          {calendarMsg ? (
            <p
              className={
                calendarMsg.startsWith("Додано")
                  ? "text-xs text-emerald-400/90"
                  : "text-xs text-amber-300/90"
              }
            >
              {calendarMsg}
            </p>
          ) : null}
        </div>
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
    </article>
  );
}
