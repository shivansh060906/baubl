"use client";

import { LogOut, User as UserIcon, UserCircle2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NotificationBell } from "./notification-bell";
import { useAuth } from "@/lib/auth";
import { siteConfig } from "@/lib/config";
import { saveWorkingDraft } from "@/lib/editor-actions";
import { useEditor } from "@/lib/store/editor";
import { toast } from "@/lib/store/toast";
import { cn } from "@/lib/utils";

/** Pages that sit on the night sky (home and the 3D pages) use the dark header. */
const isDarkRoute = (p: string) =>
  p === "/" || p.startsWith("/playground") || p.startsWith("/view");

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, openAuth, signOut } = useAuth();
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const dark = isDarkRoute(pathname);

  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  /** Leaving the playground auto-saves unsaved work as a draft. */
  async function go(e: React.MouseEvent, href: string) {
    if (!pathname.startsWith("/playground")) return;
    e.preventDefault();
    const { dirty, placements } = useEditor.getState();
    if (user && dirty && placements.length > 0) {
      try {
        await saveWorkingDraft(user);
        toast("Unsaved changes kept as a draft");
      } catch {
        /* keep going: the working copy is still in local storage */
      }
    }
    router.push(href);
  }

  const link = cn(
    "rounded-md px-1 min-[380px]:px-2 py-1 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry",
  );

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex h-16 items-center justify-between border-b-2 px-2 min-[380px]:px-4 md:px-8",
        dark ? "border-paper/15 bg-dusk text-paper" : "border-ink bg-frost text-ink",
      )}
    >
      <Link
        href="/"
        onClick={(e) => go(e, "/")}
        className="flex items-center gap-1 min-[380px]:gap-2 font-display text-xl min-[380px]:text-2xl tracking-tight"
        aria-label={`${siteConfig.name} home`}
      >
        <span
          aria-hidden
          className="inline-block size-3 rotate-45 rounded-[3px] border-2 border-current bg-brass"
        />
        {siteConfig.name}
      </Link>

      <nav aria-label="Main" className="flex items-center gap-1 md:gap-3">
        <Link href="/playground" onClick={(e) => go(e, "/playground")} className={link}>
          Playground
        </Link>
        <Link href="/vendors" onClick={(e) => go(e, "/vendors")} className={link}>
          Vendors
        </Link>

        {ready && user && <NotificationBell key={user.id} user={user} onNavigate={go} />}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            aria-label={user ? `Account: ${user.name}` : "Sign in"}
            aria-expanded={menu}
            onClick={() => (user ? setMenu((v) => !v) : openAuth())}
            className="grid size-9 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry"
          >
            {ready && user ? (
              <span className="grid size-8 place-items-center rounded-full border-2 border-current bg-brass text-sm font-bold text-ink">
                {user.name.charAt(0).toUpperCase()}
              </span>
            ) : (
              <UserCircle2 className="size-7" aria-hidden />
            )}
          </button>
          {menu && user && (
            <div className="sticker absolute right-0 top-11 w-56 p-2 text-ink">
              <p className="px-2 pb-1 pt-1 text-sm font-semibold">{user.name}</p>
              <p className="px-2 pb-2 text-xs text-ink-soft">
                {user.role === "VENDOR" ? "Vendor account" : "Customer account"}
              </p>
              <Link
                href="/profile"
                onClick={(e) => go(e, "/profile")}
                className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-semibold hover:bg-ink/10"
              >
                <UserIcon className="size-4" aria-hidden /> Profile
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMenu(false);
                  void signOut();
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm font-semibold hover:bg-ink/10"
              >
                <LogOut className="size-4" aria-hidden /> Sign out
              </button>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
