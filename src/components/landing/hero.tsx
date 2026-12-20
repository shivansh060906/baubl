import Link from "next/link";
import { HeroArt } from "@/components/landing/hero-art";
import { HeroTitle } from "@/components/landing/hero-title";
import { Reveal } from "@/components/landing/reveal";
import { siteConfig } from "@/lib/config";

/** Welcome section. A server component: only the painting and the fade-in are client-side. */
export function Hero() {
  return (
    <section className="winter-sky relative isolate overflow-hidden">
      <div aria-hidden className="hero-grain" />

      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-6 py-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-14 md:py-20">
        <Reveal className="min-w-0 text-center md:text-left">
          <HeroTitle
            text={siteConfig.name}
            className="whitespace-nowrap font-display leading-[0.9] text-[#ffe7a3]"
            style={{
              fontSize: "clamp(4.5rem, 13vw, 10rem)",
              textShadow: "0 4px 0 #050d24, 0 0 28px rgba(255, 223, 140, 0.35)",
            }}
          />
          <p className="mx-auto mt-5 max-w-sm text-lg leading-relaxed text-white/95 md:mx-0">
            {siteConfig.tagline}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 md:justify-start">
            <Link
              href="/playground"
              className="lift inline-flex h-12 items-center rounded-full border-2 border-[#050d24] bg-[#f5cf78] px-7 text-base font-semibold text-[#0f2b2e] shadow-[4px_4px_0_0_#050d24]"
            >
              Skip to the playground
            </Link>
            <a
              href="#how-it-works"
              className="lift-link inline-flex h-12 items-center rounded-full px-5 text-base font-semibold text-white underline underline-offset-4 hover:text-[#ffe7a3]"
            >
              See how it works
            </a>
          </div>
        </Reveal>

        <Reveal delay={0.15} className="min-w-0">
          <HeroArt />
        </Reveal>
      </div>
    </section>
  );
}
