"use client";

import { motion, useScroll, useSpring } from "motion/react";

/** A thin brass bar along the top of the page that fills as the visitor scrolls. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 40, restDelta: 0.001 });

  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-brass"
      style={{ scaleX }}
    />
  );
}
