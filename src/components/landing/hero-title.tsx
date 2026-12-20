"use client";

import { useState, type CSSProperties } from "react";
import { MotionConfig, motion } from "motion/react";

/**
 * The hero title, split into letters. Hovering a letter lifts it, and the lift ripples out to
 * its neighbours with a short delay. Under reduced motion the letters stay still.
 */
export function HeroTitle({
  text,
  className,
  style,
}: {
  text: string;
  className?: string;
  style?: CSSProperties;
}) {
  const [hot, setHot] = useState<number | null>(null);
  const letters = Array.from(text);

  return (
    <MotionConfig reducedMotion="user">
      <h1
        aria-label={text}
        className={className}
        style={style}
        onPointerLeave={() => setHot(null)}
      >
        {letters.map((ch, i) => {
          const dist = hot === null ? 0 : Math.abs(i - hot);
          const lift = hot === null ? 0 : -16 * Math.max(0, 1 - dist * 0.4);
          return (
            <motion.span
              key={i}
              aria-hidden
              className="inline-block cursor-default"
              animate={{ y: lift }}
              transition={{
                type: "spring",
                stiffness: 420,
                damping: 14,
                delay: dist * 0.05,
              }}
              onPointerEnter={() => setHot(i)}
            >
              {ch === " " ? "\u00A0" : ch}
            </motion.span>
          );
        })}
      </h1>
    </MotionConfig>
  );
}
