"use client";

import { useMemo, useState } from "react";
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
import { Filter, ListOrdered } from "lucide-react";

type Props = {
  initialTasks: TaskView[];
  dbError?: string | null;
};

export function TaskDashboard({ initialTasks, dbError }: Props) {
  const [filter, setFilter] = useState<TaskFilter>("active");
  const [sort, setSort] = useState<TaskSort>("deadline_asc");

  const visible = useMemo(() => {
    const f = filterTasks(initialTasks, filter);
    return sortTasks(f, sort);
  }, [initialTasks, filter, sort]);

  const emptyAll = initialTasks.length === 0;
  const emptyFiltered = visible.length === 0 && !emptyAll;

  return (
    <>
      <WaveDecor />
      <div className="relative flex min-h-screen flex-col px-4 pb-28 pt-8 md:px-8 md:pt-12">
        <header className="mx-auto w-full max-w-3xl text-center mb-8">
          <p className="text-sm uppercase tracking-[0.2em] text-cyan-700/80 dark:text-cyan-300/80 mb-2">
            Zero-UI
          </p>
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-2">
            AI таск-менеджер
          </h1>
          <p className="text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
            Пиши одним реченням — штучний інтелект розкладе назву, дедлайн, пріоритет
            і тег.
          </p>
          <p className="text-sm text-cyan-800/90 dark:text-cyan-200/80 max-w-xl mx-auto mt-2">
            Дедлайн береться з тексту: «сьогодні», «3 травня 19:00», «завтра о
            10», «у понеділок», «до п’ятниці» тощо (час за Києвом).
          </p>
        </header>

        {dbError ? (
          <div
            className="mx-auto mb-6 max-w-2xl rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-amber-900 dark:text-amber-200 text-sm"
            role="alert"
          >
            {dbError}
          </div>
        ) : null}

        <div className="mx-auto w-full max-w-3xl space-y-6 flex-1">
          <AiPanels tasks={initialTasks.filter((t) => !t.completed)} />

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:items-center sm:justify-between rounded-2xl border border-cyan-500/15 bg-white/50 dark:bg-slate-900/40 px-4 py-3 backdrop-blur-sm">
            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="h-4 w-4 text-slate-500 shrink-0" />
              <span className="text-sm text-slate-600 dark:text-slate-400 mr-1">
                Показати:
              </span>
              {(
                [
                  ["active", "Активні"],
                  ["completed", "Виконані"],
                  ["all", "Усі"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={[
                    "rounded-full px-3 py-1 text-sm font-medium transition-colors",
                    filter === key
                      ? "bg-cyan-600 text-white"
                      : "bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300/80 dark:hover:bg-slate-700",
                  ].join(" ")}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 flex-wrap sm:justify-end">
              <ListOrdered className="h-4 w-4 text-slate-500 shrink-0" />
              <label className="text-sm text-slate-600 dark:text-slate-400">
                Сортування
              </label>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as TaskSort)}
                className="rounded-xl border border-cyan-500/25 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="deadline_asc">Дедлайн ↑</option>
                <option value="deadline_desc">Дедлайн ↓</option>
                <option value="priority_desc">Пріоритет (важливіші)</option>
                <option value="priority_asc">Пріоритет (спокійніші)</option>
              </select>
            </div>
          </div>

          {dbError && initialTasks.length === 0 ? (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-6 py-12 text-center text-red-900 dark:text-red-200">
              <p className="font-medium mb-2">База даних недоступна</p>
              <p className="text-sm opacity-90">{dbError}</p>
            </div>
          ) : emptyAll ? (
            <EmptyState variant="zero" />
          ) : emptyFiltered ? (
            <EmptyState variant="filter" filter={filter} />
          ) : (
            <TaskList tasks={visible} />
          )}
        </div>

        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-cyan-500/20 bg-gradient-to-t from-cyan-50/95 via-white/90 to-transparent dark:from-slate-950/95 dark:via-slate-950/85 pt-6 pb-6 px-4 backdrop-blur-md">
          <TaskInput />
        </div>
      </div>
    </>
  );
}
