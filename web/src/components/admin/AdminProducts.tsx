"use client";

import { useCallback, useEffect, useState } from "react";
import { adminBackend, type AdminKit } from "@/lib/admin";
import { backend } from "@/lib/backend";
import { rupees } from "@/lib/format";
import { L } from "@/lib/i18n";
import { adminError, btn, Card, ErrorNote, Skeleton, useAction } from "./ui";
import { emptyKit, ProductForm } from "./ProductForm";

function ProductRow({ kit, onEdit, onChange }: { kit: AdminKit; onEdit: () => void; onChange: () => void }) {
  const { busy, error, run } = useAction();
  // flips straight away, back again if the save fails
  const [active, setActive] = useState(kit.active);
  const stock = kit.variants.reduce((n, v) => n + v.stock, 0);
  async function toggle(next: boolean) {
    setActive(next);
    if (await run(() => adminBackend.setProductActive(kit.slug, next))) onChange();
    else setActive(!next);
  }
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <span className="h-10 w-10 shrink-0 rounded-xl" style={{ background: kit.color }} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">
            <L v={kit.name} /> {kit.bestseller && <span title="Bestseller">⭐</span>}
          </p>
          <p className="text-xs text-masala-soft">
            {kit.variants.map((v) => `${v.serves}p ${rupees(v.price)}`).join(" · ")} · {stock} packets
          </p>
        </div>
        <label className="flex items-center gap-1 text-xs font-bold">
          <input
            type="checkbox"
            checked={active}
            disabled={busy}
            onChange={(e) => toggle(e.target.checked)}
            className="h-5 w-5 accent-leaf"
            aria-label={`Show ${kit.name.en} in shop`}
          />
          {active ? "In shop" : "Hidden"}
        </label>
        <button type="button" onClick={onEdit} className={btn.ghost}>
          Edit
        </button>
      </div>
      <ErrorNote text={error} />
    </li>
  );
}

export function AdminProducts() {
  const [kits, setKits] = useState<AdminKit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ kit: AdminKit; isNew: boolean } | null>(null);
  const [flash, setFlash] = useState(false);

  const load = useCallback(() => {
    adminBackend.listProducts().then(setKits, (e) => setError(adminError(e)));
  }, []);
  useEffect(load, [load]);

  if (editing) {
    return (
      <ProductForm
        initial={editing.kit}
        isNew={editing.isNew}
        onDone={(saved) => {
          setEditing(null);
          setFlash(saved);
          window.scrollTo(0, 0);
          load();
        }}
      />
    );
  }
  if (error) return <ErrorNote text={error} />;
  if (!kits) return <Skeleton />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-masala-soft">{kits.length} kits · {kits.filter((k) => k.active).length} in shop</p>
        <button type="button" onClick={() => setEditing({ kit: emptyKit(), isNew: true })} className={btn.primary}>
          + New kit
        </button>
      </div>
      {flash && (
        <p role="status" className="rounded-xl bg-leaf/10 px-3 py-2 text-sm font-semibold text-leaf">
          Saved ✓{" "}
          {backend.mode === "demo"
            ? "(demo: saved in this browser; the shop pages still show kits.json)"
            : "The shop shows it on the next page load."}
        </p>
      )}
      <Card>
        <ul className="divide-y divide-cream-dark">
          {kits.map((k) => (
            <ProductRow key={k.slug} kit={k} onEdit={() => setEditing({ kit: structuredClone(k), isNew: false })} onChange={load} />
          ))}
        </ul>
      </Card>
    </div>
  );
}
