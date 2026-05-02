"use client";

/** Легкий фон «хвилі» у тематиці плавання */
export function WaveDecor() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      aria-hidden
    >
      <div className="absolute inset-0 bg-gradient-to-b from-sky-100 via-cyan-50 to-teal-100 dark:from-slate-950 dark:via-slate-900 dark:to-cyan-950" />
      <div className="wave-slow absolute -bottom-24 left-0 right-0 h-48 opacity-40 dark:opacity-25 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-cyan-400/30 via-transparent to-transparent" />
      <div className="wave-fast absolute -bottom-16 left-0 right-0 h-40 opacity-30 dark:opacity-20 bg-[radial-gradient(ellipse_80%_50%_at_50%_100%,_rgba(34,211,238,0.35),_transparent)]" />
    </div>
  );
}
