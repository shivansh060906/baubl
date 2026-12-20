"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Marquee } from "@/components/magicui/marquee";
import { Reveal } from "@/components/landing/reveal";
import { PortfolioImage } from "@/components/vendors/portfolio-image";
import { repo } from "@/lib/repo";
import type { Vendor } from "@/lib/types";

export function VendorShowcase() {
  const [vendors, setVendors] = useState<Vendor[] | null>(null);
  useEffect(() => {
    void repo.listVendors().then(setVendors).catch(() => setVendors([]));
  }, []);

  const items = (vendors ?? []).flatMap((v) => v.portfolio.map((p) => ({ vendor: v, item: p })));

  return (
    <section className="mt-6" aria-labelledby="vendors-heading">
      <Reveal>
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-4 px-6">
          <h2 id="vendors-heading" className="text-3xl md:text-4xl">
            Trees our vendors have built
          </h2>
          <Link
            href="/vendors"
            className="lift-link shrink-0 text-sm font-semibold underline underline-offset-4 hover:text-brass"
          >
            See all vendors
          </Link>
        </div>
      </Reveal>

      {vendors === null ? (
        <div className="mx-auto mt-6 h-56 max-w-6xl px-6">
          <div className="h-full animate-pulse rounded-2xl bg-ink/10" />
        </div>
      ) : (
        <Marquee pauseOnHover className="mt-6 [--duration:60s] [--gap:1.25rem]">
          {items.map(({ vendor, item }) => (
            <Link
              key={`${vendor.id}-${item.id}`}
              href={`/vendors/${vendor.id}`}
              className="sticker lift group block w-60 shrink-0 overflow-hidden md:w-72"
            >
              <div className="aspect-[4/3] overflow-hidden border-b-2 border-ink">
                <PortfolioImage item={item} />
              </div>
              <div className="px-3 py-2">
                <p className="truncate text-sm font-semibold group-hover:text-brass">{vendor.name}</p>
                <p className="truncate text-xs text-ink-soft">
                  {item.caption} · {vendor.city}
                </p>
              </div>
            </Link>
          ))}
        </Marquee>
      )}
    </section>
  );
}
