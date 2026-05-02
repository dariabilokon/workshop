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
import { DayPicker } from "react-day-picker";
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
    const left = Math.min(
      Math.max(8, r.left),
      Math.max(8, window.innerWidth - w - 8),
    );
    let top = r.bottom + 8;
    const maxTop = window.innerHeight - 120;
    if (top > maxTop) {
      top = Math.max(8, r.top - 8 - Math.min(480, window.innerHeight * 0.65));
    }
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

  const panel = open ? (
    <div
      ref={panelRef}
      style={{ top: pos.top, left: pos.left }}
      className="fixed z-[500] w-[min(20rem,calc(100vw-1rem))] max-h-[min(70vh,32rem)] overflow-y-auto rounded-2xl border border-cyan-500/25 bg-white p-3 shadow-xl dark:border-slate-600 dark:bg-slate-900"
      role="dialog"
      aria-label="Редагувати дедлайн"
    >
      <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
        Дата й час
      </label>
      <div className="mb-3 flex gap-2">
        <input
          type="datetime-local"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100"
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
          className="shrink-0 rounded-xl bg-cyan-600 px-3 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
        >
          OK
        </button>
      </div>

      <ul className="mb-3 space-y-1 text-sm">
        <li>
          <button
            type="button"
            disabled={pending}
            className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left hover:bg-cyan-500/10 dark:hover:bg-cyan-500/20"
            onClick={() => save(presetToday())}
          >
            <CalendarDays className="h-4 w-4 shrink-0 text-cyan-600" />
            <span className="flex-1">Сьогодні</span>
          </button>
        </li>
        <li>
          <button
            type="button"
            disabled={pending}
            className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left hover:bg-cyan-500/10 dark:hover:bg-cyan-500/20"
            onClick={() => save(presetTomorrow())}
          >
            <Sun className="h-4 w-4 shrink-0 text-amber-500" />
            <span className="flex-1">Завтра</span>
          </button>
        </li>
        <li>
          <button
            type="button"
            disabled={pending}
            className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left hover:bg-cyan-500/10 dark:hover:bg-cyan-500/20"
            onClick={() => save(nextWeekMonday())}
          >
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-500" />
            <span className="flex-1">Наступного тижня</span>
          </button>
        </li>
        <li>
          <button
            type="button"
            disabled={pending}
            className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left hover:bg-cyan-500/10 dark:hover:bg-cyan-500/20"
            onClick={() => save(nextWeekendSaturday())}
          >
            <Armchair className="h-4 w-4 shrink-0 text-slate-500" />
            <span className="flex-1">Наступні вихідні</span>
          </button>
        </li>
        <li>
          <button
            type="button"
            disabled={pending}
            className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-slate-600 hover:bg-slate-500/10 dark:text-slate-400"
            onClick={() => save(null)}
          >
            <Ban className="h-4 w-4 shrink-0" />
            <span className="flex-1">Без дати</span>
          </button>
        </li>
      </ul>

      <div className="border-t border-slate-200 pt-3 dark:border-slate-700 [&_.rdp-root]:dark:text-slate-100 [&_.rdp-day_button]:dark:hover:bg-slate-800 [&_.rdp-selected]:bg-cyan-600 [&_.rdp-selected]:text-white">
        <DayPicker
          mode="single"
          selected={selectedDate}
          onSelect={(d) => {
            if (d) save(deadlineAt18FromCalendarDay(d));
          }}
          locale={uk}
          weekStartsOn={1}
          disabled={pending}
        />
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
          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-left transition-colors hover:ring-2 hover:ring-cyan-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500",
          overdue && !task.completed
            ? "bg-red-500/15 text-red-700 dark:text-red-300"
            : "bg-slate-500/10 text-slate-700 dark:text-slate-300",
        ].join(" ")}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Calendar className="h-3.5 w-3.5 shrink-0" />
        <span className="underline-offset-2 hover:underline">
          {formatDeadline(task.deadline)}
        </span>
        {overdue && !task.completed ? (
          <span className="text-red-600 dark:text-red-400"> · прострочено</span>
        ) : null}
      </button>
      {open && typeof document !== "undefined" && panel
        ? createPortal(panel, document.body)
        : null}
    </>
  );
}
