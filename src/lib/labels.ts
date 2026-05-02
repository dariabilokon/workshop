import type { TaskCategory } from "@/generated/prisma/enums";

/** Відображувані теги категорій (як у ТЗ) */
export const CATEGORY_LABELS: Record<TaskCategory, string> = {
  WORK: "батарфляй",
  PERSONAL: "купаємось",
  URGENT: "ііі оп",
};

export const PRIORITY_LABELS = {
  HIGH: "Високий",
  MEDIUM: "Середній",
  LOW: "Низький",
} as const;
