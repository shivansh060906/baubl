"use client";

import Link from "next/link";
import { ShimmerButton } from "@/components/magicui/shimmer-button";
import { Reveal } from "@/components/landing/reveal";
import { useAuth } from "@/lib/auth";

export function Intro() {
  const { user, ready, openAuth } = useAuth();
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-6 py-16 md:grid-cols-[1.3fr_1fr] md:items-center md:gap-14">
      <Reveal>
        <div className="sticker lift p-6 md:p-8">
          <h2 className="text-3xl md:text-4xl">Plan the tree before you buy the decorations.</h2>
          <p className="mt-4 max-w-prose text-base leading-relaxed text-ink-soft">
            Spin a 3D tree and hang baubles, bells, candy canes and fairy lights exactly where you
            want them. When it looks right, finalise it. You get a shopping list with links and an
            estimated cost, a link to share with friends, and the option to hand the design to a
            vendor who builds and delivers it.
          </p>
        </div>
      </Reveal>

      <Reveal delay={0.12}>
        <div className="flex flex-col items-start gap-3">
          <Link href="/playground" className="contents">
            <ShimmerButton
              shimmerColor="#f2b63c"
              background="#c8283f"
              borderRadius="12px"
              className="lift h-14 w-full px-7 text-base font-semibold shadow-[4px_4px_0_0_var(--color-ink)] md:w-auto"
            >
              Design your own tree
            </ShimmerButton>
          </Link>
          {ready && !user && (
            <button
              type="button"
              onClick={() => openAuth("Sign in to save trees and order from vendors.")}
              className="lift-link text-sm font-semibold underline underline-offset-4 hover:text-brass"
            >
              Log in
            </button>
          )}
          {ready && user && (
            <Link
              href="/profile"
              className="lift-link text-sm font-semibold underline underline-offset-4 hover:text-brass"
            >
              Go to your profile
            </Link>
          )}
          <p className="text-xs text-ink-soft">No account needed to try the playground.</p>
        </div>
      </Reveal>
    </section>
  );
}
