import { addDays, setHours, setMinutes, setSeconds, setMilliseconds } from "date-fns";

function at18(d: Date): Date {
  return setMilliseconds(
    setSeconds(setMinutes(setHours(d, 18), 0), 0),
    0,
  );
}

/** Наступний понеділок (якщо сьогодні понеділок — через тиждень) */
export function nextWeekMonday(): string {
  const now = new Date();
  const day = now.getDay();
  let add = (8 - day) % 7;
  if (add === 0) add = 7;
  return at18(addDays(now, add)).toISOString();
}

/** Наступна субота (якщо сьогодні субота — наступна) */
export function nextWeekendSaturday(): string {
  const now = new Date();
  const day = now.getDay();
  let add = (6 - day + 7) % 7;
  if (add === 0) add = 7;
  return at18(addDays(now, add)).toISOString();
}

export function presetToday(): string {
  return at18(new Date()).toISOString();
}

export function presetTomorrow(): string {
  return at18(addDays(new Date(), 1)).toISOString();
}

/** День з календаря (локальна опівніч) → 18:00 того ж календарного дня */
export function deadlineAt18FromCalendarDay(d: Date): string {
  const x = new Date(d);
  x.setHours(18, 0, 0, 0);
  return x.toISOString();
}
