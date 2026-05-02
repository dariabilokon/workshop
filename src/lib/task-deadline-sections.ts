import type { TaskView } from "@/types/task";
import { isOverdue } from "@/components/task-utils";

export const KYIV_TZ = "Europe/Kyiv";

/** YYYY-MM-DD календарної дати в Europe/Kyiv для моменту `d`. */
export function calendarDateKeyKyiv(d: Date): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: KYIV_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function todayKeyKyiv(now = new Date()): string {
  return calendarDateKeyKyiv(now);
}

/** Наступний календарний день після YYYY-MM-DD (григоріанський). */
export function addOneCalendarDayYmd(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + 1);
  const y2 = dt.getUTCFullYear();
  const m2 = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d2 = String(dt.getUTCDate()).padStart(2, "0");
  return `${y2}-${m2}-${d2}`;
}

export function tomorrowKeyKyiv(now = new Date()): string {
  return addOneCalendarDayYmd(todayKeyKyiv(now));
}

export type DeadlineSection =
  | "overdue"
  | "today"
  | "tomorrow"
  | "other_dated"
  | "no_deadline";

export function deadlineSection(task: TaskView): DeadlineSection {
  if (!task.deadline) return "no_deadline";

  const dk = calendarDateKeyKyiv(new Date(task.deadline));
  const t = todayKeyKyiv();
  const tm = tomorrowKeyKyiv();

  if (!task.completed && isOverdue(task)) return "overdue";
  if (dk === t) return "today";
  if (dk === tm) return "tomorrow";
  return "other_dated";
}

const SECTION_ORDER: DeadlineSection[] = [
  "overdue",
  "today",
  "tomorrow",
  "other_dated",
  "no_deadline",
];

/** Розкладає вже відсортований список по секціях, зберігаючи порядок всередині секції. */
export function partitionByDeadlineSection(
  tasks: TaskView[],
): Map<DeadlineSection, TaskView[]> {
  const map = new Map<DeadlineSection, TaskView[]>();
  for (const s of SECTION_ORDER) map.set(s, []);

  for (const task of tasks) {
    const sec = deadlineSection(task);
    map.get(sec)!.push(task);
  }
  return map;
}

export function sectionOrder(): readonly DeadlineSection[] {
  return SECTION_ORDER;
}
