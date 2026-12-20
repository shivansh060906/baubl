"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Share2, ShoppingBag, Store, TreePine, type LucideIcon } from "lucide-react";
import { Reveal } from "@/components/landing/reveal";

type Step = {
  id: string;
  label: string;
  icon: LucideIcon;
  title: string;
  body: string;
  points: string[];
};

const STEPS: Step[] = [
  {
    id: "design",
    label: "Design",
    icon: TreePine,
    title: "Hang every bauble exactly where you want it.",
    body: "Spin a 3D tree and place baubles, bells, candy canes and fairy lights one at a time.",
    points: ["Spin the tree from any angle", "Place decorations anywhere on the branches", "Keep a draft while you work"],
  },
  {
    id: "shop",
    label: "Shop",
    icon: ShoppingBag,
    title: "Get a shopping list with an estimated cost.",
    body: "Once the design looks right, finalise it. Every decoration comes with a link and the total cost is estimated.",
    points: ["A link for each decoration", "An estimated total", "Nothing bought until you choose"],
  },
  {
    id: "share",
    label: "Share",
    icon: Share2,
    title: "Show the finished tree to friends.",
    body: "Finalised designs get a share link so friends can see exactly what you planned.",
    points: ["A link to the finished design", "A read-only 3D view", "Share as many times as you like"],
  },
  {
    id: "build",
    label: "Build",
    icon: Store,
    title: "Hand the design to a vendor.",
    body: "Choose a vendor to build and deliver the tree from your finished design.",
    points: ["Request a quote from a vendor", "Follow the order from quote to delivery", "Pay through the order page"],
  },
];

/** A tab switcher for the four steps. Arrow keys move between tabs. */
export function FeatureTabs() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const step = STEPS[active];
  const StepIcon = step.icon;

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const delta = e.key === "ArrowRight" ? 1 : -1;
    const next = (active + delta + STEPS.length) % STEPS.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="mx-auto max-w-6xl scroll-mt-24 px-6 py-16"
    >
      <Reveal>
        <h2 id="how-heading" className="text-3xl md:text-4xl">
          How Baubl works
        </h2>
        <p className="mt-3 max-w-prose text-ink-soft">
          Four steps, from empty branches to a delivered tree.
        </p>
      </Reveal>

      <Reveal delay={0.1}>
        <div
          role="tablist"
          aria-label="Steps"
          onKeyDown={onKeyDown}
          className="mt-8 flex snap-x gap-2 overflow-x-auto pb-2"
        >
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const selected = i === active;
            return (
              <button
                key={s.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={`tab-${s.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`panel-${s.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(i)}
                className={`lift-link flex snap-start items-center gap-2 whitespace-nowrap rounded-full border-2 border-ink px-5 py-2.5 text-sm font-semibold ${
                  selected
                    ? "bg-berry text-paper shadow-[3px_3px_0_0_var(--color-ink)]"
                    : "bg-paper text-[#0f2b2e] hover:-translate-y-0.5 hover:bg-[#fff6e0]"
                }`}
              >
                <Icon aria-hidden className="size-4" />
                {s.label}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`panel-${step.id}`}
          aria-labelledby={`tab-${step.id}`}
          className="mt-5"
        >
          <div className="sticker lift overflow-hidden p-6 md:p-8">
            <MotionConfig reducedMotion="user">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-center"
                >
                  <div>
                    <span className="grid size-12 place-items-center rounded-2xl border-2 border-ink bg-brass">
                      <StepIcon aria-hidden className="size-6 text-ink" />
                    </span>
                    <h3 className="mt-5 text-2xl md:text-3xl">{step.title}</h3>
                    <p className="mt-3 max-w-prose leading-relaxed text-ink-soft">{step.body}</p>
                  </div>
                  <ul className="space-y-3">
                    {step.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-3 rounded-xl border-2 border-ink bg-frost px-4 py-3 text-sm font-semibold"
                      >
                        <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-full bg-fir" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            </MotionConfig>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
