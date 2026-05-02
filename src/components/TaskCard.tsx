"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Tag,
  Trash2,
  CheckCircle2,
  Circle,
} from "lucide-react";
import type { TaskView } from "@/types/task";
import { CATEGORY_LABELS, PRIORITY_LABELS } from "@/lib/labels";
import {
  deleteTask,
  toggleTaskComplete,
  updateTaskTitle,
} from "@/actions/tasks";
import { formatDeadline, isOverdue } from "@/components/task-utils";

const priorityAccent: Record<TaskView["priority"], string> = {
  HIGH: "bg-red-500",
  MEDIUM: "bg-amber-400",
  LOW: "bg-emerald-500",
};

type Props = { task: TaskView };

export function TaskCard({ task }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState(task.title);
  const [pending, startTransition] = useTransition();
  const overdue = isOverdue(task);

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
    startTransition(async () => {
      await toggleTaskComplete(task.id, !task.completed);
      router.refresh();
    });
  }

  function onDelete() {
    if (!confirm("Видалити цю задачу?")) return;
    startTransition(async () => {
      await deleteTask(task.id);
      router.refresh();
    });
  }

  return (
    <article
      className={[
        "group relative flex gap-0 overflow-hidden rounded-2xl border bg-white/80 dark:bg-slate-900/70 backdrop-blur-sm shadow-md transition-shadow",
        overdue && !task.completed
          ? "border-red-500/70 ring-2 ring-red-400/40"
          : "border-cyan-500/20 hover:shadow-lg hover:shadow-cyan-500/10",
        task.completed ? "opacity-75" : "",
      ].join(" ")}
    >
      <div
        className={`w-1.5 shrink-0 ${priorityAccent[task.priority]}`}
        aria-hidden
      />
      <div className="flex flex-1 flex-col gap-2 p-3 md:p-4 min-w-0">
        <div className="flex items-start gap-2">
          <button
            type="button"
            onClick={onToggle}
            disabled={pending}
            className="mt-0.5 shrink-0 text-cyan-600 dark:text-cyan-400 hover:opacity-80"
            aria-label={task.completed ? "Позначити активною" : "Виконано"}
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
                className="w-full rounded-lg border border-cyan-500/40 bg-white dark:bg-slate-950 px-2 py-1 text-base text-slate-900 dark:text-slate-100"
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTitleDraft(task.title);
                  setEditing(true);
                }}
                className={[
                  "text-left text-base font-medium text-slate-900 dark:text-slate-50 w-full rounded-lg px-1 -mx-1 hover:bg-cyan-500/10",
                  task.completed ? "line-through text-slate-500" : "",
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
            className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400"
            aria-label="Видалити"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 pl-8 text-sm text-slate-600 dark:text-slate-400">
          <span
            className={[
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
              overdue && !task.completed
                ? "bg-red-500/15 text-red-700 dark:text-red-300"
                : "bg-slate-500/10",
            ].join(" ")}
          >
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            {formatDeadline(task.deadline)}
            {overdue && !task.completed ? " · прострочено" : ""}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/10 px-2 py-0.5">
            <span
              className={`h-2 w-2 rounded-full ${priorityAccent[task.priority]}`}
            />
            {PRIORITY_LABELS[task.priority]}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 text-cyan-800 dark:text-cyan-200 px-2 py-0.5">
            <Tag className="h-3.5 w-3.5" />
            {CATEGORY_LABELS[task.category]}
          </span>
        </div>
      </div>
    </article>
  );
}
