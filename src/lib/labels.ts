import type { TaskCategory } from "@/generated/prisma/enums";

/** Відображувані теги категорій (як у ТЗ) */
export const CATEGORY_LABELS: Record<TaskCategory, string> = {
  WORK: "батарфляй",
  PERSONAL: "купаємось",
  URGENT: "ііі оп",
};

/** Swim lane: пріоритет як глибина / інтенсивність у воді */
export const PRIORITY_LABELS = {
  HIGH: "Води з головою",
  MEDIUM: "Води по пояс",
  LOW: "Мілина",
} as const;

/** Підказка при наведенні (внутрішня логіка залишається HIGH/MEDIUM/LOW) */
export const PRIORITY_HINTS = {
  HIGH: "Найвищий пріоритет · «з головою»",
  MEDIUM: "Середній пріоритет · по пояс",
  LOW: "Спокійніший ритм · мілина",
} as const;
