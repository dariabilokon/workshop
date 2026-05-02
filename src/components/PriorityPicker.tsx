"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { TaskPriority } from "@/generated/prisma/enums";
import type { TaskView } from "@/types/task";
import { PRIORITY_LABELS } from "@/lib/labels";
import {
  PRIORITY_SWIM_ICON,
  priorityChipClass,
  priorityIconClass,
} from "@/lib/priority-swim";
import { updateTaskPriority } from "@/actions/tasks";

const ORDER: TaskPriority[] = [
  TaskPriority.HIGH,
  TaskPriority.MEDIUM,
  TaskPriority.LOW,
];

/** Приблизна висота меню (3 рядки + відступи), для flip вгору */
const APPROX_MENU_H = 148;
const MENU_MIN_W_PX = 208;

type Props = { task: TaskView };

export function PriorityPicker({ task }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLUListElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const CurrentIcon = PRIORITY_SWIM_ICON[task.priority];

  const updatePosition = useCallback(() => {
    const el = buttonRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const pad = 8;
    const left = Math.min(
      Math.max(pad, r.left),
      Math.max(pad, window.innerWidth - MENU_MIN_W_PX - pad),
    );

    let top = r.bottom + 8;
    const panelH = panelRef.current?.offsetHeight ?? APPROX_MENU_H;
    if (top + panelH > window.innerHeight - pad) {
      top = r.top - panelH - 8;
    }
    if (top < pad) {
      top = pad;
    }
    setPos({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const id = requestAnimationFrame(() => updatePosition());
    return () => cancelAnimationFrame(id);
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
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onMouseDown(e: MouseEvent) {
      const t = e.target;
      if (!(t instanceof Node)) return;
      if (buttonRef.current?.contains(t)) return;
      if (panelRef.current?.contains(t)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [open]);

  function select(priority: TaskPriority) {
    if (priority === task.priority) {
      setOpen(false);
      return;
    }
    startTransition(async () => {
      await updateTaskPriority(task.id, priority);
      setOpen(false);
      router.refresh();
    });
  }

  const menu =
    open && typeof document !== "undefined" ? (
      <ul
        ref={panelRef}
        role="listbox"
        aria-label="Пріоритет"
        style={{ top: pos.top, left: pos.left }}
        className="fixed z-[500] min-w-[13rem] rounded-xl border border-sky-200/20 bg-slate-950/95 py-1 shadow-2xl backdrop-blur-xl"
      >
        {ORDER.map((p) => {
          const Icon = PRIORITY_SWIM_ICON[p];
          const active = p === task.priority;
          return (
            <li key={p} role="option" aria-selected={active}>
              <button
                type="button"
                disabled={pending}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-100 hover:bg-sky-500/20 disabled:opacity-50"
                onClick={() => select(p)}
              >
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${priorityChipClass[p]}`}
                >
                  <Icon
                    className={`h-4 w-4 ${priorityIconClass[p]}`}
                    aria-hidden
                  />
                </span>
                <span className="flex-1 font-medium">{PRIORITY_LABELS[p]}</span>
                {active ? (
                  <Check className="h-4 w-4 shrink-0 text-sky-300" aria-hidden />
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    ) : null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        disabled={pending}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 transition-opacity hover:opacity-95 disabled:opacity-50 ${priorityChipClass[task.priority]}`}
        aria-expanded={open}
        aria-haspopup="listbox"
        title="Натисни, щоб змінити пріоритет"
      >
        <CurrentIcon
          className={`h-3.5 w-3.5 shrink-0 ${priorityIconClass[task.priority]}`}
          aria-hidden
        />
        <span>{PRIORITY_LABELS[task.priority]}</span>
      </button>
      {menu ? createPortal(menu, document.body) : null}
    </>
  );
}
