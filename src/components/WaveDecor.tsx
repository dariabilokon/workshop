"use client";

import { UnderwaterCaustics } from "@/components/UnderwaterCaustics";

/** Deep Water: глибокий градієнт + WebGL underwater caustics + м’які хвилі */
export function WaveDecor() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      aria-hidden
    >
      {/* Базовий глибокий градієнт */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse 120% 80% at 50% -20%, rgba(56, 189, 248, 0.18), transparent 55%),
            radial-gradient(ellipse 90% 60% at 100% 50%, rgba(14, 116, 144, 0.35), transparent 50%),
            radial-gradient(ellipse 70% 50% at 0% 80%, rgba(30, 58, 138, 0.4), transparent 45%),
            linear-gradient(165deg, #020617 0%, #0a1628 25%, #0c4a6e 55%, #042f2e 85%, #020617 100%)
          `,
        }}
      />
      {/* Рухомі каустики (шейдер) — screen для природного свічення на темному дні */}
      <UnderwaterCaustics
        className="absolute inset-0 h-full w-full opacity-[0.78] mix-blend-screen"
        intensity={0.4}
      />
      <div className="wave-slow absolute -bottom-28 left-0 right-0 h-56 opacity-50 bg-[radial-gradient(ellipse_100%_80%_at_50%_100%,rgba(34,211,238,0.12),transparent)]" />
      <div className="wave-fast swell-layer absolute -bottom-20 left-0 right-0 h-44 opacity-40 bg-[radial-gradient(ellipse_80%_60%_at_50%_100%,rgba(59,130,246,0.15),transparent)]" />
    </div>
  );
}
