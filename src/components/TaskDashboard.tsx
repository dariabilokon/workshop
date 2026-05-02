"use client";

import { useEffect, useMemo, useState } from "react";
import type { TaskView } from "@/types/task";
import {
  filterTasks,
  sortTasks,
  type TaskFilter,
  type TaskSort,
} from "@/components/task-utils";
import { TaskInput } from "@/components/TaskInput";
import { TaskList } from "@/components/TaskList";
import { EmptyState } from "@/components/EmptyState";
import { WaveDecor } from "@/components/WaveDecor";
import { AiPanels } from "@/components/AiPanels";
import { Filter, LifeBuoy, ListOrdered } from "lucide-react";
import { GoogleCalendarStrip } from "@/components/GoogleCalendarStrip";
import {
  SoundFeedbackProvider,
  SoundMuteButton,
} from "@/components/SoundFeedback";
import type { GoogleCalendarUiMode } from "@/lib/google-calendar-ui";

type Props = {
  initialTasks: TaskView[];
  dbError?: string | null;
  googleCalendar: {
    mode: GoogleCalendarUiMode;
    justConnected: boolean;
  };
  googleCalendarExportEnabled: boolean;
};

export function TaskDashboard({
  initialTasks,
  dbError,
  googleCalendar,
  googleCalendarExportEnabled,
}: Props) {
  const [filter, setFilter] = useState<TaskFilter>("active");
  const [sort, setSort] = useState<TaskSort>("deadline_asc");
  const [priorityHelpOpen, setPriorityHelpOpen] = useState(false);

  useEffect(() => {
    if (!priorityHelpOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPriorityHelpOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [priorityHelpOpen]);

  const visible = useMemo(() => {
    const f = filterTasks(initialTasks, filter);
    return sortTasks(f, sort);
  }, [initialTasks, filter, sort]);

  const emptyAll = initialTasks.length === 0;
  const emptyFiltered = visible.length === 0 && !emptyAll;

  return (
    <SoundFeedbackProvider>
      <SoundMuteButton />
      <WaveDecor />
      <div className="relative flex min-h-screen flex-col px-4 pb-12 pt-8 md:px-8 md:pb-16 md:pt-12">
        <header className="mx-auto w-full max-w-3xl text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white mb-2 drop-shadow-sm">
            FlowPool
          </h1>
          <p className="text-lg md:text-xl font-medium text-sky-200/95 mb-4">
            Пливи до перемоги!{" "}
            <span className="inline-block" aria-hidden>
              🌊
            </span>
          </p>
        </header>

        {dbError ? (
          <div
            className="mx-auto mb-6 max-w-2xl rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-amber-100 text-sm backdrop-blur-md"
            role="alert"
          >
            {dbError}
          </div>
        ) : null}

        <GoogleCalendarStrip
          mode={googleCalendar.mode}
          justConnected={googleCalendar.justConnected}
        />

        <div className="mx-auto w-full max-w-3xl space-y-6 pb-4">
          <AiPanels tasks={initialTasks.filter((t) => !t.completed)} />

          <div className="pt-1">
            <TaskInput />
          </div>

          <div className="relative rounded-2xl border border-sky-200/15 bg-slate-950/35 py-3 pl-4 pr-14 shadow-inner shadow-black/20 backdrop-blur-xl">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 flex-wrap">
                <Filter className="h-4 w-4 text-sky-300/70 shrink-0" />
                <span className="text-sm text-slate-300 mr-1">Показати:</span>
                {(
                  [
                    ["active", "Активні"],
                    ["completed", "Відпочивають на березі"],
                    ["all", "Усі"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={[
                      "rounded-full px-3 py-1 text-sm font-medium transition-all duration-300",
                      filter === key
                        ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/25"
                        : "bg-slate-900/50 text-slate-200 ring-1 ring-white/10 hover:bg-slate-800/60",
                    ].join(" ")}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 flex-wrap sm:justify-end">
                <ListOrdered className="h-4 w-4 text-sky-300/70 shrink-0" />
                <label className="text-sm text-slate-300">Сортування</label>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as TaskSort)}
                  className="rounded-xl border border-sky-200/20 bg-slate-950/50 px-3 py-1.5 text-sm text-slate-100 backdrop-blur-md outline-none ring-0 focus:border-sky-400/40"
                >
                  <option value="deadline_asc">Дедлайн ↑</option>
                  <option value="deadline_desc">Дедлайн ↓</option>
                  <option value="priority_desc">
                    Пріоритет: спочатку «води з головою»
                  </option>
                  <option value="priority_asc">
                    Пріоритет: спочатку мілина
                  </option>
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPriorityHelpOpen(true)}
              className="absolute right-3 top-1/2 z-[1] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-orange-400/50 bg-orange-500/15 text-orange-200 shadow-[0_0_20px_rgba(251,146,60,0.25)] transition-all hover:border-orange-300/70 hover:bg-orange-500/25 hover:text-orange-50"
              aria-label="Що означають рівні пріоритету"
              title="Допомога щодо пріоритетів"
            >
              <LifeBuoy className="h-5 w-5" strokeWidth={1.85} aria-hidden />
            </button>
          </div>

          {priorityHelpOpen ? (
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-labelledby="priority-help-title"
            >
              <button
                type="button"
                className="absolute inset-0 bg-slate-950/75 backdrop-blur-md"
                onClick={() => setPriorityHelpOpen(false)}
                aria-label="Закрити"
              />
              <div className="relative z-10 w-full max-w-md rounded-2xl border border-sky-200/25 bg-slate-950/95 p-6 shadow-2xl shadow-black/60 backdrop-blur-xl">
                <h2
                  id="priority-help-title"
                  className="text-lg font-semibold text-sky-100 mb-4"
                >
                  Допомога вже близько!
                </h2>
                <div className="space-y-3 text-sm leading-relaxed text-slate-200">
                  <p>Мілина - нетермінові прості задачі</p>
                  <p>Води по пояс - середній пріоритет</p>
                  <p>Води з головою - готуйся, складна і важлива задача</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPriorityHelpOpen(false)}
                  className="mt-6 w-full rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/30 transition-colors hover:bg-sky-400"
                >
                  Зрозуміло
                </button>
              </div>
            </div>
          ) : null}

          {dbError && initialTasks.length === 0 ? (
            <div className="rounded-2xl border border-red-400/30 bg-red-950/40 px-6 py-12 text-center text-red-100 backdrop-blur-md">
              <p className="font-medium mb-2">База даних недоступна</p>
              <p className="text-sm opacity-90">{dbError}</p>
            </div>
          ) : emptyAll ? (
            <EmptyState variant="zero" />
          ) : emptyFiltered ? (
            <EmptyState variant="filter" filter={filter} />
          ) : (
            <TaskList
              tasks={visible}
              googleCalendarExportEnabled={googleCalendarExportEnabled}
              groupByDeadlineSections={filter !== "all"}
            />
          )}
        </div>
      </div>
    </SoundFeedbackProvider>
  );
}
