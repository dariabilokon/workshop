"use client";

import { AnimatePresence, motion, LayoutGroup } from "framer-motion";
import type { TaskView } from "@/types/task";
import { TaskCard } from "@/components/TaskCard";
import {
  partitionByDeadlineSection,
  sectionOrder,
  type DeadlineSection,
} from "@/lib/task-deadline-sections";

type Props = {
  tasks: TaskView[];
  googleCalendarExportEnabled?: boolean;
  /** Якщо false — один список без заголовків «сьогодні / завтра / …» (наприклад для фільтра «Усі»). */
  groupByDeadlineSections?: boolean;
};

const SECTION_TITLES: Record<DeadlineSection, string> = {
  overdue: "Фініш пропущений",
  today: "Сьогодні випливаємо",
  tomorrow: "Завтра заплив",
  other_dated: "Подальший маршрут",
  no_deadline: "Чіл без дедлайнів",
};

function TaskRow({
  task,
  googleCalendarExportEnabled,
}: {
  task: TaskView;
  googleCalendarExportEnabled: boolean;
}) {
  return (
    <motion.li
      layout
      initial={{
        opacity: 0,
        y: 28,
        scale: 0.96,
        filter: "blur(8px)",
      }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        filter: "blur(0px)",
      }}
      exit={{
        opacity: 0,
        x: 36,
        scale: 0.94,
        filter: "blur(6px)",
        transition: {
          duration: 0.45,
          ease: [0.22, 1, 0.36, 1],
        },
      }}
      transition={{
        type: "spring",
        stiffness: 210,
        damping: 24,
        mass: 0.85,
      }}
      className="will-change-[transform,opacity,filter] overflow-visible"
    >
      <TaskCard
        task={task}
        googleCalendarExportEnabled={googleCalendarExportEnabled}
      />
    </motion.li>
  );
}

export function TaskList({
  tasks,
  googleCalendarExportEnabled = false,
  groupByDeadlineSections = true,
}: Props) {
  if (!groupByDeadlineSections) {
    return (
      <LayoutGroup>
        <ul className="flex flex-col gap-3 list-none p-0 m-0">
          <AnimatePresence mode="popLayout" initial={false}>
            {tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                googleCalendarExportEnabled={googleCalendarExportEnabled}
              />
            ))}
          </AnimatePresence>
        </ul>
      </LayoutGroup>
    );
  }

  const groups = partitionByDeadlineSection(tasks);
  const order = sectionOrder();

  return (
    <LayoutGroup>
      <div className="flex flex-col gap-8">
        {order.map((section) => {
          const sectionTasks = groups.get(section) ?? [];
          if (sectionTasks.length === 0) return null;

          return (
            <section key={section} className="space-y-3">
              <h2 className="text-sm font-semibold tracking-wide text-sky-200/90">
                {SECTION_TITLES[section]}
              </h2>
              <ul className="flex flex-col gap-3 list-none p-0 m-0">
                <AnimatePresence mode="popLayout" initial={false}>
                  {sectionTasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      googleCalendarExportEnabled={googleCalendarExportEnabled}
                    />
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
