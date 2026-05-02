"use client";

import { motion } from "framer-motion";
import type { TaskFilter } from "@/components/task-utils";

type Props =
  | { variant: "zero" }
  | { variant: "filter"; filter: TaskFilter };

export function EmptyState(props: Props) {
  if (props.variant === "filter") {
    const { filter } = props;
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center gap-3 py-14 px-4 text-center rounded-2xl border border-dashed border-cyan-500/25 bg-white/40 dark:bg-slate-900/30"
      >
        <p className="text-lg font-medium text-slate-800 dark:text-slate-100">
          Немає задач у цьому фільтрі
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm">
          {filter === "active"
            ? "Усі задачі виконані — перемкни на «Усі» або «Виконані»."
            : filter === "completed"
              ? "Ще нічого не позначено виконаним."
              : "Список порожній."}
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center gap-4 py-16 px-4 text-center"
    >
      <div className="text-6xl md:text-7xl select-none" aria-hidden>
        🥳
      </div>
      <h2 className="text-2xl md:text-3xl font-semibold text-slate-800 dark:text-slate-100">
        Все зроблено
      </h2>
      <p className="max-w-md text-slate-600 dark:text-slate-400 leading-relaxed">
        Чудова робота! Додай нові задачі в полі внизу — одним повідомленням, як у
        Slack.
      </p>
    </motion.div>
  );
}
