"use client";

import Image from "next/image";
import type { PointerEvent } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "motion/react";
import { Particles } from "@/components/magicui/particles";

const MAX_TILT = 8;
const SPRING = { stiffness: 140, damping: 18, mass: 0.6 };

/**
 * The hero painting. The frame tilts toward the mouse and a soft spotlight follows the cursor.
 * Mouse only (touch and pen are skipped), and no tilt when reduced motion is requested.
 * Everything is set from event handlers, so server and client render identical markup.
 */
export function HeroArt() {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const px = useMotionValue(50);
  const py = useMotionValue(40);

  const srx = useSpring(rx, SPRING);
  const sry = useSpring(ry, SPRING);
  const spotlight = useMotionTemplate`radial-gradient(340px circle at ${px}% ${py}%, rgba(255, 240, 200, 0.45), transparent 65%)`;

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    ry.set((x - 0.5) * MAX_TILT * 2);
    rx.set((0.5 - y) * MAX_TILT * 2);
    px.set(x * 100);
    py.set(y * 100);
  }

  function onPointerLeave() {
    rx.set(0);
    ry.set(0);
    px.set(50);
    py.set(40);
  }

  return (
    <div
      className="relative mx-auto w-full max-w-sm md:max-w-md"
      style={{ perspective: 1000 }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <motion.div
        style={{ rotateX: srx, rotateY: sry }}
        className="relative aspect-[2/3] overflow-hidden rounded-[28px] border-2 border-ink shadow-[6px_6px_0_0_#050d24] will-change-transform"
      >
        <Image
          src="/landing/carousel.webp"
          alt="A snowy night carousel with glowing lights, surrounded by people, a lit townhouse and a decorated Christmas tree"
          fill
          priority
          sizes="(min-width: 768px) 28rem, 24rem"
          className="object-cover"
        />
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 mix-blend-soft-light"
          style={{ background: spotlight }}
        />
        <Particles
          className="pointer-events-none absolute inset-0 z-20"
          quantity={70}
          staticity={60}
          ease={80}
          size={0.9}
          color="#ffffff"
          refresh={false}
        />
      </motion.div>
    </div>
  );
}
