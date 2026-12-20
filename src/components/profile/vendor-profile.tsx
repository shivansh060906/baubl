"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { OrderCard } from "@/components/orders/order-card";
import { PortfolioImage } from "@/components/vendors/portfolio-image";
import { Button } from "@/components/ui/button";
import { storePortfolioPhoto, removePortfolioPhoto } from "@/lib/image";
import { vendorError } from "@/lib/validation";
import { uid } from "@/lib/ids";
import { isActive } from "@/lib/orders";
import { repo } from "@/lib/repo";
import { toast } from "@/lib/store/toast";
import type { Order, User, Vendor } from "@/lib/types";
import { Section } from "./section";

export function VendorProfile({ user }: { user: User }) {
  const [vendor, setVendor] = useState<Vendor | null | undefined>(undefined);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    setOrdersError(null);
    let v = await repo.getVendorByOwner(user.id);
    // New vendor accounts get an empty portfolio page they can fill in.
    if (!v) {
      v = await repo.saveVendor({
        ownerId: user.id,
        name: user.name,
        tagline: "",
        city: "",
        email: user.email,
        phone: "",
        makingCharge: 1000,
        turnaroundDays: 5,
        portfolio: [],
      });
    }
    setVendor(v);
    // A failing order list must not hide a vendor profile that loaded fine.
    try { setOrders(await repo.listOrdersForVendor(v.id)); }
    catch (error) { setOrdersError(error instanceof Error ? error.message : "Could not load orders."); }
  }, [user]);

  useEffect(() => {
    void load().catch(error => {
      const message = error instanceof Error ? error.message : "Could not load vendor.";
      console.error("Vendor profile load failed:", error);
      setVendor(null);
      setLoadError(message);
      toast(message);
    });
  }, [load]);

  if (vendor === undefined) return <p className="text-sm text-ink-soft">Loading…</p>;
  if (vendor === null) {
    return (
        <section className="sticker p-5" role="alert">
          <h2 className="text-2xl">We couldn't load your vendor page</h2>
          <p className="mt-2 break-words text-sm text-ink-soft">{loadError ?? "Unknown error."}</p>
          <Button className="mt-4" variant="secondary" size="sm" onClick={() => { setVendor(undefined); void load().catch(error => { setVendor(null); setLoadError(error instanceof Error ? error.message : "Could not load vendor."); }); }}>
            Try again
          </Button>
        </section>
    );
  }

  const requests = orders.filter((o) => o.status === "REQUESTED" || o.status === "QUOTED");
  const current = orders.filter((o) => isActive(o) && o.status !== "REQUESTED" && o.status !== "QUOTED");
  const history = orders.filter((o) => !isActive(o));

  async function patch(p: Partial<Vendor>) {
    const next = await repo.saveVendor({ ...vendor!, ...p });
    setVendor(next);
  }

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    try {
      const items = await Promise.all(Array.from(files).map(async (f) => {
        const id = uid();
        return { id, caption: f.name.replace(/\.[^.]+$/, "").slice(0, 40), ...await storePortfolioPhoto(f, id) };
      }));
      await patch({ portfolio: [...vendor!.portfolio, ...items] });
      toast(items.length === 1 ? "Photo added" : `${items.length} photos added`);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not upload photos.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
      <>
        <Section
            title="My portfolio"
            count={vendor.portfolio.length}
            empty="Add photos of trees you've made. Customers see these on your vendor page."
            action={
              <>
                <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                  <ImagePlus className="size-4" aria-hidden /> Add photos
                </Button>
                <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    aria-label="Add portfolio photos"
                    onChange={(e) => void addPhotos(e.target.files)}
                />
                <Link href={`/vendors/${vendor.id}`} className="text-sm font-semibold underline underline-offset-4 hover:text-berry">
                  View public page
                </Link>
              </>
            }
        >
          {vendor.portfolio.map((p) => (
              <li key={p.id} className="sticker group relative overflow-hidden">
                <div className="aspect-[4/3] border-b-2 border-ink">
                  <PortfolioImage item={p} />
                </div>
                <input
                    defaultValue={p.caption}
                    aria-label="Caption"
                    maxLength={60}
                    onBlur={(e) => {
                      const caption = e.target.value.trim();
                      if (caption !== p.caption)
                        void patch({ portfolio: vendor.portfolio.map((x) => (x.id === p.id ? { ...x, caption } : x)) }).catch(() => toast("Could not save caption."));
                    }}
                    className="w-full bg-transparent px-3 py-2 text-sm outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-berry"
                />
                <button
                    type="button"
                    aria-label={`Remove ${p.caption}`}
                    onClick={async () => {
                      try {
                        await patch({ portfolio: vendor.portfolio.filter((x) => x.id !== p.id) });
                        if (p.storagePath) await removePortfolioPhoto(p.storagePath);
                      } catch (error) { toast(error instanceof Error ? error.message : "Could not remove photo."); }
                    }}
                    className="absolute right-2 top-2 grid size-8 place-items-center rounded-full border-2 border-ink bg-paper hover:bg-berry hover:text-paper"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
          ))}
        </Section>

        <section className="sticker mt-10 p-5">
          <h2 className="text-2xl">Business details</h2>
          <p className="mt-1 text-sm text-ink-soft">Shown on your vendor page. The making charge is added to the decor cost to suggest a starting price on each request.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Detail label="Business name" value={vendor.name} onSave={(v) => patch({ name: v })} />
            <Detail label="Tagline" value={vendor.tagline} onSave={(v) => patch({ tagline: v })} />
            <Detail label="City" value={vendor.city} onSave={(v) => patch({ city: v })} />
            <Detail label="Contact email" value={vendor.email} onSave={(v) => patch({ email: v })} type="email" />
            <Detail label="Phone" value={vendor.phone} onSave={(v) => patch({ phone: v })} type="tel" />
            <Detail label="Making charge (₹)" value={String(vendor.makingCharge)} type="number" onSave={(v) => patch({ makingCharge: Math.max(0, Number(v) || 0) })} />
            <Detail label="Turnaround (days)" value={String(vendor.turnaroundDays)} type="number" onSave={(v) => patch({ turnaroundDays: Math.max(1, Number(v) || 1) })} />
          </div>
        </section>

        {ordersError && <p role="alert" className="mt-10 break-words text-sm text-berry">Couldn't load your orders: {ordersError}</p>}
        <Section title="Order requests" count={requests.length} empty="New requests from customers show up here for you to quote.">
          {requests.map((o) => <li key={o.id}><OrderCard order={o} viewer="VENDOR" /></li>)}
        </Section>
        <Section title="Current orders" count={current.length} empty="Paid orders you're working on appear here.">
          {current.map((o) => <li key={o.id}><OrderCard order={o} viewer="VENDOR" /></li>)}
        </Section>
        <Section title="Order history" count={history.length} empty="Delivered and closed orders land here.">
          {history.map((o) => <li key={o.id}><OrderCard order={o} viewer="VENDOR" /></li>)}
        </Section>
      </>
  );
}

function Detail({
                  label,
                  value,
                  onSave,
                  type = "text",
                }: {
  label: string;
  value: string;
  onSave: (v: string) => Promise<void>;
  type?: string;
}) {
  return (
      <label className="block text-sm font-semibold">
        {label}
        <input
            key={value}
            type={type}
            defaultValue={value}
            maxLength={100}
            onBlur={async (e) => {
              const input = e.currentTarget;
              const next = input.value.trim();
              if (next === value) return;
              try {
                const error = vendorError(label, next);
                if (error) throw new Error(error);
                await onSave(next);
              } catch (error) {
                input.value = value;
                toast(error instanceof Error ? error.message : "Could not save this field.");
              }
            }}
            className="sticker-flat mt-1 h-10 w-full px-3 text-sm font-normal"
        />
      </label>
  );
}