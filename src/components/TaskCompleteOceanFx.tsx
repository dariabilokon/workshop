"use client";

import { motion } from "framer-motion";
import { Fish, Waves } from "lucide-react";
import { useId, useMemo } from "react";
import { createPortal } from "react-dom";

export type OceanEntranceSide = "left" | "right";

/** Стабільна сторона входу від id задачі (без hydration mismatch — лише клієнт). */
export function entranceSideFromTaskId(id: string): OceanEntranceSide {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h + id.charCodeAt(i) * (i + 17)) % 997;
  }
  return h % 2 === 0 ? "left" : "right";
}

const BUBBLE_COUNT = 12;

type Bubble = {
  left: number;
  delay: number;
  size: number;
  duration: number;
  drift: number;
};

type Props = {
  side: OceanEntranceSide;
};

/** Хвіст русалки — стилізований SVG з градієнтом і «маханням» (крупний варіант) */
function MermaidTail({ side }: { side: OceanEntranceSide }) {
  const flip = side === "right";
  const uid = useId().replace(/:/g, "");
  const gid = `tailGrad-${uid}`;
  return (
    <motion.svg
      viewBox="0 0 100 64"
      className="h-[7.5rem] w-[min(11rem,28vw)] shrink-0 text-cyan-200/90 drop-shadow-[0_0_28px_rgba(34,211,238,0.55)]"
      aria-hidden
      style={{ transform: flip ? "scaleX(-1)" : undefined }}
    >
      <defs>
        <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgb(207, 250, 254)" stopOpacity="0.98" />
          <stop offset="45%" stopColor="rgb(34, 211, 238)" stopOpacity="0.88" />
          <stop offset="100%" stopColor="rgb(8, 145, 178)" stopOpacity="0.45" />
        </linearGradient>
      </defs>
      <motion.g
        style={{ transformOrigin: "78px 32px" }}
        animate={{
          rotate: [0, 18, -15, 13, -10, 7, -5, 0],
          y: [0, -3, 2, -2, 0],
        }}
        transition={{
          duration: 0.95,
          delay: 0.55,
          ease: [0.33, 0, 0.22, 1],
        }}
      >
        <path
          fill={`url(#${gid})`}
          d="M8 32 C8 10 38 4 68 24 C86 34 94 44 90 54 C84 46 68 38 50 34 C34 30 20 30 8 32z"
          opacity={0.95}
        />
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth={1.15}
          strokeLinecap="round"
          className="text-cyan-100/75"
          d="M22 34c14-8 32-10 48-4M26 42c12-6 26-6 40-2"
        />
      </motion.g>
    </motion.svg>
  );
}

export function TaskCompleteOceanFx({ side }: Props) {
  const bubbles = useMemo<Bubble[]>(
    () =>
      Array.from({ length: BUBBLE_COUNT }, (_, i) => ({
        left: 4 + ((i * 41) % 92),
        delay: 0.12 + i * 0.08,
        size: 10 + (i % 5) * 5,
        duration: 1.05 + (i % 5) * 0.1,
        drift: i % 2 === 0 ? 1 : -1,
      })),
    [],
  );

  /** Горизонтальний рух у px відносно центру екрана */
  const enterX = side === "right" ? 420 : -420;
  const settleX = 0;
  const depthX = side === "right" ? 220 : -220;

  const content = (
    <motion.div
      className="pointer-events-none fixed inset-0 z-[260] flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55, ease: [0.33, 0, 0.2, 1] }}
      aria-hidden
    >
      <motion.div
        className="absolute inset-0 bg-gradient-to-b from-slate-950/30 via-cyan-950/15 to-sky-950/35"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.75, ease: [0.33, 0, 0.2, 1] }}
      />

      <div className="absolute inset-0 overflow-hidden">
        {bubbles.map((b, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full border border-white/35 bg-gradient-to-br from-white/85 via-cyan-100/55 to-sky-300/35 shadow-[0_0_18px_rgba(165,243,252,0.85)]"
            style={{
              left: `${b.left}%`,
              bottom: "18%",
              width: b.size,
              height: b.size,
            }}
            initial={{ y: 24, opacity: 0, scale: 0.35 }}
            animate={{
              y: [-20, -180 - i * 12, -Math.min(320 + i * 14, 520)],
              x: [0, b.drift * 28, b.drift * 12],
              opacity: [0, 0.92, 0.4, 0],
              scale: [0.35, 1.08, 0.88, 0.45],
            }}
            transition={{
              duration: b.duration,
              delay: b.delay,
              times: [0, 0.22, 0.68, 1],
              ease: [0.33, 0, 0.2, 1],
            }}
          />
        ))}
      </div>

      <div className="relative z-10 flex h-[min(52vh,480px)] w-full max-w-2xl flex-col items-center justify-center px-4">
        <motion.div
          className="flex flex-col items-center justify-end"
          initial={{
            x: enterX,
            opacity: 0,
            scale: 0.72,
            filter: "blur(12px)",
          }}
          animate={{
            x: [enterX, settleX, settleX, depthX],
            opacity: [0, 1, 1, 0],
            scale: [0.72, 1.04, 1, 0.42],
            filter: ["blur(12px)", "blur(0px)", "blur(0px)", "blur(22px)"],
            rotate: [0, 0, side === "right" ? -5 : 5, side === "right" ? -12 : 12],
          }}
          transition={{
            duration: 1.65,
            times: [0, 0.4, 0.56, 1],
            ease: [0.33, 0, 0.18, 1],
          }}
        >
          <motion.div
            className="flex flex-col items-center justify-end pb-1"
            animate={{ y: [0, -6, 4, -3, 0] }}
            transition={{
              duration: 0.75,
              delay: 0.62,
              ease: [0.33, 0, 0.25, 1],
            }}
          >
            <motion.div
              className="mb-2 text-cyan-300/95"
              animate={{ opacity: [0.45, 1, 0.65], scale: [0.85, 1.12, 1] }}
              transition={{ duration: 0.75, delay: 0.25, ease: [0.33, 0, 0.2, 1] }}
            >
              <Waves className="h-14 w-14 md:h-16 md:w-16" strokeWidth={1.65} aria-hidden />
            </motion.div>
            <div className="flex items-end gap-1 md:gap-2">
              <MermaidTail side={side} />
              <motion.div
                className="text-cyan-200/95"
                style={{
                  filter: "drop-shadow(0 0 18px rgba(34,211,238,0.7))",
                }}
                animate={{
                  rotate: [0, -8, 6, -5, 0],
                  y: [0, 2, -2, 0],
                }}
                transition={{
                  duration: 0.78,
                  delay: 0.52,
                  ease: [0.33, 0, 0.22, 1],
                }}
              >
                <Fish
                  className="h-[5.5rem] w-[5.5rem] md:h-24 md:w-24"
                  strokeWidth={1.35}
                  aria-hidden
                />
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      <motion.div
        className="absolute inset-0 bg-gradient-to-br from-transparent via-cyan-400/10 to-sky-400/20 mix-blend-soft-light"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.55, 0] }}
        transition={{
          duration: 1.55,
          times: [0, 0.38, 1],
          ease: [0.33, 0, 0.2, 1],
        }}
      />
    </motion.div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(content, document.body);
}

/** Затримка перед оновленням БД (мс), узгоджено з повною анімацією (~1.65s + запас). */
export const TASK_COMPLETE_CELEBRATION_MS = 1780;
