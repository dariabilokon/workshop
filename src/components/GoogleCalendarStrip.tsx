"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Calendar, Unlink } from "lucide-react";
import { disconnectGoogleCalendar } from "@/actions/google-calendar";
import type { GoogleCalendarUiMode } from "@/lib/google-calendar-ui";

type Props = {
  mode: GoogleCalendarUiMode;
  justConnected?: boolean;
};

export function GoogleCalendarStrip({ mode, justConnected }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [dismissedSuccess, setDismissedSuccess] = useState(false);

  const showSuccess = Boolean(justConnected) && !dismissedSuccess;

  if (mode === "hidden" && !showSuccess) {
    return null;
  }

  return (
    <div className="mx-auto mb-6 w-full max-w-2xl space-y-3">
      {showSuccess ? (
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-950/40 px-4 py-3 text-center text-sm text-emerald-100 backdrop-blur-md">
          <span>Google Календар підключено — у картках задач з’явилась кнопка додавання в календар.</span>
          <button
            type="button"
            className="ml-2 underline opacity-90 hover:opacity-100"
            onClick={() => {
              setDismissedSuccess(true);
              router.replace("/");
            }}
          >
            OK
          </button>
        </div>
      ) : null}

      {mode !== "hidden" ? (
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-sky-200/15 bg-slate-950/40 px-4 py-3 text-sm backdrop-blur-md">
          <Calendar className="h-4 w-4 shrink-0 text-sky-300" aria-hidden />
          {mode === "connect" ? (
            <>
              <span className="text-slate-300">
                Додавай задачі з дедлайном у свій Google Календар.
              </span>
              <Link
                href="/api/google-calendar/auth"
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-600/30 px-4 py-1.5 font-medium text-sky-50 transition-colors hover:bg-sky-600/45"
              >
                Підключити Google Календар
              </Link>
            </>
          ) : (
            <>
              <span className="text-emerald-200/90">
                Google Календар підключено
              </span>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (
                    !confirm("Відключити Google Календар на цьому пристрої?")
                  ) {
                    return;
                  }
                  startTransition(async () => {
                    await disconnectGoogleCalendar();
                    router.refresh();
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-500/40 px-3 py-1.5 text-slate-300 transition-colors hover:bg-slate-800/80 disabled:opacity-50"
              >
                <Unlink className="h-3.5 w-3.5" />
                Відключити
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
