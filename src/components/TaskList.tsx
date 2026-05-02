"use client";

import { AnimatePresence, motion, LayoutGroup } from "framer-motion";
import type { TaskView } from "@/types/task";
import { TaskCard } from "@/components/TaskCard";

type Props = { tasks: TaskView[] };

export function TaskList({ tasks }: Props) {
  return (
    <LayoutGroup>
      <ul className="flex flex-col gap-3 list-none p-0 m-0">
        <AnimatePresence mode="popLayout" initial={false}>
          {tasks.map((task) => (
            <motion.li
              key={task.id}
              layout
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: -24, transition: { duration: 0.2 } }}
              transition={{
                type: "spring",
                stiffness: 380,
                damping: 28,
              }}
              className="will-change-transform overflow-visible"
            >
              <TaskCard task={task} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </LayoutGroup>
  );
}
