import type { LucideIcon } from "lucide-react";
import { Zap, Waves, LifeBuoy } from "lucide-react";
import type { TaskPriority } from "@/generated/prisma/enums";

/** Іконки swim lane: блискавка / хвилі / рятувальне коло */
export const PRIORITY_SWIM_ICON: Record<TaskPriority, LucideIcon> = {
  HIGH: Zap,
  MEDIUM: Waves,
  LOW: LifeBuoy,
};

/** Смуга зліва на картці */
export const priorityStripeClass: Record<TaskPriority, string> = {
  HIGH: "bg-gradient-to-b from-red-500 via-rose-600 to-red-700",
  MEDIUM: "bg-gradient-to-b from-amber-400 via-yellow-500 to-amber-600",
  LOW: "bg-emerald-500/75",
};

/** Стиль чіпа з іконкою (текст білий для читабельності на темному склі) */
export const priorityChipClass: Record<TaskPriority, string> = {
  HIGH:
    "border border-red-400/45 bg-red-600/50 text-white shadow-inner shadow-black/15",
  MEDIUM:
    "border border-amber-200/45 bg-amber-600/55 text-white shadow-inner shadow-black/15",
  LOW:
    "border border-emerald-300/30 bg-emerald-600/25 text-white shadow-inner shadow-black/10",
};

export const priorityIconClass: Record<TaskPriority, string> = {
  HIGH: "text-white",
  MEDIUM: "text-white",
  LOW: "text-white",
};
