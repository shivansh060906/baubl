"use client";

import { ArrowUpRight, Eye, EyeOff, Link2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EditableName } from "@/components/design/editable-name";
import { Confetti, type ConfettiRef } from "@/components/magicui/confetti";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { DecorIcon } from "@/components/playground/decor-icon";
import { TreeCanvasLazy } from "@/components/playground/tree-canvas-lazy";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { costLines, decorLink, decorTotal, inr } from "@/lib/catalog";
import { awsMode } from "@/lib/aws-config";
import { treeFragment } from "@/lib/tree-link";
import { repo } from "@/lib/repo";
import { toast } from "@/lib/store/toast";
import type { Design } from "@/lib/types";

/** Where you land after finalising. Shopping list, cost, share link, hand-off to a vendor. */
export function SummaryClient({ id }: { id: string }) {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [design, setDesign] = useState<Design | null | undefined>(undefined);
  const [open, setOpen] = useState(true);
  const confetti = useRef<ConfettiRef>(null);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    void repo.getDesign(id).then(value => { if (active) setDesign(value); }).catch(error => { if (active) { setDesign(null); toast(error instanceof Error ? error.message : "Could not load tree."); } });
    return () => { active = false; };
  }, [id, ready, user?.id]);

  // Route rules: drafts go back to the editor, non-owners get the read-only viewer.
  useEffect(() => {
    if (!ready || !design) return;
    if (design.ownerId !== user?.id) router.replace(`/view/${design.id}`);
    else if (design.status === "DRAFT") router.replace(`/playground?draft=${design.id}`);
  }, [ready, design, user?.id, router]);

  // Celebrate once, right after finalising.
  useEffect(() => {
    if (!design || sessionStorage.getItem("baubl:celebrate") !== design.id) return;
    sessionStorage.removeItem("baubl:celebrate");
    const t = setTimeout(() => {
      void confetti.current?.fire({ particleCount: 140, spread: 80, origin: { y: 0.4 } });
    }, 350);
    return () => clearTimeout(t);
  }, [design]);

  if (design === undefined || !ready) {
    return (
      <div className="night grid h-[calc(100dvh-4rem)] place-items-center text-paper/70">
        <p className="text-sm">Loading your tree…</p>
      </div>
    );
  }
  if (design === null) {
    return (
      <div className="night grid h-[calc(100dvh-4rem)] place-items-center px-6 text-center">
        <div>
          <h1 className="text-3xl">We can&apos;t find that tree</h1>
          <Link href="/profile" className="mt-5 inline-block">
            <Button variant="gold">Back to your profile</Button>
          </Link>
        </div>
      </div>
    );
  }
  if (design.ownerId !== user?.id || design.status === "DRAFT") return null; // redirecting

  const lines = costLines(design.placements);
  const total = decorTotal(design.placements);

  async function rename(name: string) {
    try {
      setDesign(await repo.renameDesign(design!.id, name));
    } catch { toast("Could not rename the tree. Try again."); }
  }

  async function share() {
    const path = awsMode ? "/view/" + design!.id : "/view/shared" + treeFragment(design!);
    const url = window.location.origin + path;
    try {
      await navigator.clipboard.writeText(url);
      toast("Tree link copied.");
    } catch {
      window.prompt("Copy this tree link", url);
    }
  }

  return (
    <div className="night relative h-[calc(100dvh-4rem)] overflow-hidden">
      <TreeCanvasLazy placements={design.placements} autoRotate />
      <Confetti
        ref={confetti}
        manualstart
        className="pointer-events-none fixed inset-0 z-50 size-full"
      />

      {!open ? (
        <Button
          variant="secondary"
          onClick={() => setOpen(true)}
          className="absolute right-3 top-3 z-10 md:right-5 md:top-5"
        >
          <Eye className="size-4" aria-hidden /> Show list
        </Button>
      ) : (
        <aside
          aria-label="Shopping list"
          className="sticker absolute inset-x-3 bottom-3 z-10 flex max-h-[62dvh] flex-col p-3 text-ink md:inset-x-auto md:bottom-auto md:right-5 md:top-5 md:max-h-[calc(100dvh-7rem)] md:w-[22rem] md:p-4"
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <EditableName value={design.name} onCommit={rename} className="font-display text-2xl" />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex shrink-0 items-center gap-1 text-sm underline underline-offset-2 hover:text-berry"
            >
              <EyeOff className="size-4" aria-hidden /> Hide
            </button>
          </div>

          <ul className="-mr-1 flex-1 space-y-2 overflow-y-auto pr-1">
            {lines.map(({ decor, qty, subtotal }) => (
              <li key={decor.id}>
                <a
                  href={decorLink(decor)}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="sticker-flat group flex items-center gap-3 p-2 hover:bg-brass/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
                >
                  <DecorIcon kind={decor.kind} color={decor.color} className="size-10 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{decor.name}</span>
                    <span className="block text-xs text-ink-soft">
                      {qty} × {inr(decor.price)} · {inr(subtotal)}
                    </span>
                  </span>
                  <ArrowUpRight className="size-4 shrink-0 group-hover:text-berry" aria-label="Opens Amazon" />
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-3 border-t-2 border-ink/15 pt-3">
            <p className="flex items-baseline justify-between">
              <span className="text-sm">Estimated cost</span>
              <span className="font-display text-3xl">
                ₹<NumberTicker value={total} className="text-ink dark:text-ink"/>
              </span>
            </p>
            <p className="mt-1 text-xs text-ink-soft">
              Rough per-piece prices. Packs and live Amazon prices will differ.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  toast("Saved in My designs");
                  router.push("/profile");
                }}
              >
                Save for later
              </Button>
              <Button variant="primary" onClick={() => router.push(`/vendors?design=${design.id}`)}>
                Give to vendor
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={share} className="mt-2 w-full">
              <Link2 className="size-4" aria-hidden /> Copy share link
            </Button>
          </div>
        </aside>
      )}
    </div>
  );
}
