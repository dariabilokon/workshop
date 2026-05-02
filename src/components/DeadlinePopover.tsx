"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { DayPicker, UI } from "react-day-picker";
import { uk } from "date-fns/locale";
import {
  Calendar,
  CalendarDays,
  Sun,
  ArrowRight,
  Armchair,
  Ban,
} from "lucide-react";
import type { TaskView } from "@/types/task";
import { updateTaskDeadline } from "@/actions/tasks";
import { formatDeadline, isOverdue } from "@/components/task-utils";
import {
  presetToday,
  presetTomorrow,
  nextWeekMonday,
  nextWeekendSaturday,
  deadlineAt18FromCalendarDay,
} from "@/lib/deadline-presets";

type Props = { task: TaskView };

const PANEL_W = 320;

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function DeadlinePopover({ task }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const [inputVal, setInputVal] = useState(() =>
    toDatetimeLocalValue(task.deadline),
  );
  const overdue = isOverdue(task);

  const updatePosition = useCallback(() => {
    const el = buttonRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const w = Math.min(PANEL_W, window.innerWidth - 16);
    const pad = 8;
    const left = Math.min(
      Math.max(pad, r.left),
      Math.max(pad, window.innerWidth - w - pad),
    );
    const maxPanelPx = Math.min(520, window.innerHeight - 2 * pad);
    let top = r.bottom + 8;
    if (top + maxPanelPx > window.innerHeight - pad) {
      top = Math.max(pad, window.innerHeight - pad - maxPanelPx);
    }
    if (top < pad) top = pad;
    setPos({ top, left });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    function handle(e: MouseEvent) {
      const t = e.target;
      if (!(t instanceof Node)) return;
      if (buttonRef.current?.contains(t)) return;
      if (panelRef.current?.contains(t)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  function save(iso: string | null) {
    startTransition(async () => {
      await updateTaskDeadline(task.id, iso);
      setOpen(false);
      router.refresh();
    });
  }

  function applyManualInput() {
    if (!inputVal.trim()) {
      save(null);
      return;
    }
    const d = new Date(inputVal);
    if (!Number.isNaN(d.getTime())) {
      save(d.toISOString());
    }
  }

  const selectedDate = task.deadline ? new Date(task.deadline) : undefined;

  const dayPickerClassNames = {
    [UI.Root]: "text-[11px] leading-tight text-slate-200 [--rdp-cell-size:1.75rem]",
    [UI.Months]: "relative",
    [UI.Month]: "gap-1",
    [UI.MonthCaption]:
      "mb-1 flex h-7 items-center justify-center px-1 text-xs font-medium text-slate-100",
    [UI.Nav]: "absolute inset-x-0 top-0 flex h-7 items-center justify-between px-0",
    [UI.PreviousMonthButton]:
      "inline-flex h-7 w-7 items-center justify-center rounded-lg text-sky-200 hover:bg-sky-500/15",
    [UI.NextMonthButton]:
      "inline-flex h-7 w-7 items-center justify-center rounded-lg text-sky-200 hover:bg-sky-500/15",
    [UI.Weekdays]: "mt-6",
    [UI.Weekday]: "w-7 text-[0.65rem] font-normal text-slate-500",
    [UI.Week]: "mt-0.5",
    [UI.Day]: "p-0 text-center",
    [UI.DayButton]:
      "inline-flex h-7 w-7 items-center justify-center rounded-md text-[11px] text-slate-200 hover:bg-sky-500/20",
  };

  const panel = open ? (
    <div
      ref={panelRef}
      style={{ top: pos.top, left: pos.left }}
      className="fixed z-[500] flex max-h-[min(32.5rem,calc(100dvh-1rem))] w-[min(20rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-2xl border border-sky-200/20 bg-slate-950/90 shadow-2xl backdrop-blur-xl"
      role="dialog"
      aria-label="Редагувати дедлайн"
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 [touch-action:pan-y] [-webkit-overflow-scrolling:touch] [scrollbar-gutter:stable]">
      <label className="mb-1 block text-xs font-medium text-slate-400">
        Дата й час
      </label>
      <div className="mb-2 flex gap-2">
        <input
          type="datetime-local"
          className="min-w-0 flex-1 rounded-lg border border-sky-200/20 bg-slate-900/80 px-2 py-1.5 text-xs text-slate-100"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          disabled={pending}
          onKeyDown={(e) => {
            if (e.key === "Enter") applyManualInput();
          }}
        />
        <button
          type="button"
          disabled={pending}
          onClick={applyManualInput}
          className="shrink-0 rounded-lg bg-cyan-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
        >
          OK
        </button>
      </div>

      <ul className="mb-2 space-y-0.5 text-xs">
        <li>
          <button
            type="button"
            disabled={pending}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-cyan-500/10 dark:hover:bg-cyan-500/20"
            onClick={() => save(presetToday())}
          >
            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-cyan-600" />
            <span className="flex-1">Сьогодні</span>
          </button>
        </li>
        <li>
          <button
            type="button"
            disabled={pending}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-cyan-500/10 dark:hover:bg-cyan-500/20"
            onClick={() => save(presetTomorrow())}
          >
            <Sun className="h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span className="flex-1">Завтра</span>
          </button>
        </li>
        <li>
          <button
            type="button"
            disabled={pending}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-cyan-500/10 dark:hover:bg-cyan-500/20"
            onClick={() => save(nextWeekMonday())}
          >
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="flex-1">Наступного тижня</span>
          </button>
        </li>
        <li>
          <button
            type="button"
            disabled={pending}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-cyan-500/10 dark:hover:bg-cyan-500/20"
            onClick={() => save(nextWeekendSaturday())}
          >
            <Armchair className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="flex-1">Наступні вихідні</span>
          </button>
        </li>
        <li>
          <button
            type="button"
            disabled={pending}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-slate-600 hover:bg-slate-500/10 dark:text-slate-400"
            onClick={() => save(null)}
          >
            <Ban className="h-3.5 w-3.5 shrink-0" />
            <span className="flex-1">Без дати</span>
          </button>
        </li>
      </ul>

      <div className="border-t border-sky-200/15 pt-2">
        <DayPicker
          mode="single"
          selected={selectedDate}
          onSelect={(d) => {
            if (d) save(deadlineAt18FromCalendarDay(d));
          }}
          locale={uk}
          weekStartsOn={1}
          disabled={pending}
          classNames={dayPickerClassNames}
          modifiersClassNames={{
            selected: "!bg-cyan-600 !text-white hover:!bg-cyan-600",
            today: "font-semibold text-red-600 dark:text-red-400",
          }}
        />
      </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        disabled={pending}
        onClick={() => {
          setOpen((o) => {
            if (!o) {
              setInputVal(toDatetimeLocalValue(task.deadline));
            }
            return !o;
          });
        }}
        className={[
          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-left transition-all duration-300 focus:outline-none focus-visible:ring-2",
          overdue && !task.completed
            ? "bg-red-600 text-white shadow-md shadow-red-900/40 ring-2 ring-red-400 hover:ring-red-300 focus-visible:ring-red-400"
            : "bg-white/10 text-slate-200 ring-1 ring-white/10 hover:ring-2 hover:ring-sky-400/40 focus-visible:ring-sky-400/50",
        ].join(" ")}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Calendar className="h-3.5 w-3.5 shrink-0" />
        <span className="underline-offset-2 hover:underline">
          {formatDeadline(task.deadline)}
        </span>
        {overdue && !task.completed ? (
          <span className="font-semibold text-red-100"> · прострочено</span>
        ) : null}
      </button>
      {open && typeof document !== "undefined" && panel
        ? createPortal(panel, document.body)
        : null}
    </>
  );
}
