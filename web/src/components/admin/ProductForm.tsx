"use client";

import { useState } from "react";
import { adminBackend, type AdminKit, type AdminVariant } from "@/lib/admin";
import { COOK_METHODS, type Bi, type CookMethod, type FreshItem, type Serves } from "@/lib/types";
import { btn, Card, ErrorNote, inputCls, useAction } from "./ui";

const SIZES: Serves[] = [1, 2, 4];
const METHOD_LABEL: Record<CookMethod, string> = { gas: "Gas stove", induction: "Induction", cooker: "Pressure cooker" };
const UNITS: FreshItem["unit"][] = ["g", "pc", "tbsp", "cup"];

export function emptyKit(): AdminKit {
  return {
    slug: "",
    name: { en: "", hi: "" },
    tagline: { en: "", hi: "" },
    description: { en: "", hi: "" },
    category: "curry",
    isVeg: true,
    spice: 2,
    cookMinutes: 25,
    color: "#B8321F",
    bestseller: false,
    active: false,
    videoUrl: null,
    imageUrl: null,
    inside: [{ en: "", hi: "" }],
    youNeed: [],
    recipe: { gas: [{ en: "", hi: "" }], induction: [], cooker: [] },
    variants: [{ serves: 1, price: 0, mrp: 0, sku: "", stock: 0 }],
  };
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

const toPaise = (rupees: string) => Math.round(Number(rupees || 0) * 100);
const toRupees = (paise: number) => (paise ? String(paise / 100) : "");

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-bold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-masala-soft">{hint}</span>}
    </label>
  );
}

function BiInputs({ label, value, onChange, area }: { label: string; value: Bi; onChange: (v: Bi) => void; area?: boolean }) {
  const Tag = area ? "textarea" : "input";
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <Field label={`${label} (English)`}>
        <Tag value={value.en} onChange={(e) => onChange({ ...value, en: e.target.value })} className={inputCls} rows={2} />
      </Field>
      <Field label={`${label} (हिंदी)`}>
        <Tag value={value.hi} onChange={(e) => onChange({ ...value, hi: e.target.value })} className={inputCls} rows={2} lang="hi" />
      </Field>
    </div>
  );
}

/** a list of rows the admin can add to, remove from and reorder */
function ListEditor<T>({
  items,
  onChange,
  blank,
  render,
  addLabel,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  blank: () => T;
  render: (item: T, set: (v: T) => void, i: number) => React.ReactNode;
  addLabel: string;
}) {
  const move = (i: number, d: number) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex gap-2 rounded-xl bg-cream p-2">
          <span className="pt-2 text-sm font-bold text-masala-soft">{i + 1}.</span>
          <div className="flex-1">{render(item, (v) => onChange(items.map((x, j) => (j === i ? v : x))), i)}</div>
          <div className="flex flex-col gap-1">
            <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up" className="rounded-lg bg-white px-2 disabled:opacity-30">
              ↑
            </button>
            <button
              type="button"
              disabled={i === items.length - 1}
              onClick={() => move(i, 1)}
              aria-label="Move down"
              className="rounded-lg bg-white px-2 disabled:opacity-30"
            >
              ↓
            </button>
            <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove" className="rounded-lg bg-white px-2 text-mirchi">
              ✕
            </button>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, blank()])} className="text-sm font-bold text-mirchi">
        + {addLabel}
      </button>
    </div>
  );
}

export function ProductForm({
  initial,
  isNew,
  onDone,
}: {
  initial: AdminKit;
  isNew: boolean;
  onDone: (saved: boolean) => void;
}) {
  const [kit, setKit] = useState<AdminKit>(initial);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [method, setMethod] = useState<CookMethod>("gas");
  // prices are typed in rupees; kept as text so "49.5" can be typed
  const [prices, setPrices] = useState<Record<Serves, { on: boolean; price: string; mrp: string }>>(() => {
    const p = {} as Record<Serves, { on: boolean; price: string; mrp: string }>;
    for (const s of SIZES) {
      const v = initial.variants.find((x) => x.serves === s);
      p[s] = { on: !!v, price: v ? toRupees(v.price) : "", mrp: v ? toRupees(v.mrp) : "" };
    }
    return p;
  });
  const { busy, error, run } = useAction();
  const set = (patch: Partial<AdminKit>) => setKit((k) => ({ ...k, ...patch }));
  const existingSizes = new Set(isNew ? [] : initial.variants.map((v) => v.serves));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const variants: AdminVariant[] = SIZES.filter((s) => prices[s].on).map((s) => {
      const old = initial.variants.find((v) => v.serves === s);
      return {
        serves: s,
        price: toPaise(prices[s].price),
        mrp: toPaise(prices[s].mrp || prices[s].price),
        sku: old?.sku ?? "",
        stock: old?.stock ?? 0,
      };
    });
    const ok = await run(() => adminBackend.saveProduct({ ...kit, videoUrl: kit.videoUrl?.trim() || null, imageUrl: kit.imageUrl?.trim() || null, variants }, isNew));
    if (ok) onDone(true);
  }

  return (
    <form onSubmit={save} className="space-y-4" noValidate>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold">{isNew ? "New kit" : `Edit: ${initial.name.en}`}</h2>
        <button type="button" onClick={() => onDone(false)} className={btn.ghost}>
          ← Back
        </button>
      </div>

      <Card className="space-y-3">
        <BiInputs
          label="Name"
          value={kit.name}
          onChange={(name) => set({ name, ...(slugTouched ? {} : { slug: slugify(name.en) }) })}
        />
        <Field label="Link name" hint={isNew ? `Shop link: /kits/${kit.slug || "…"}. Can't be changed later.` : "Can't be changed."}>
          <input
            value={kit.slug}
            disabled={!isNew}
            onChange={(e) => {
              setSlugTouched(true);
              set({ slug: slugify(e.target.value) });
            }}
            className={inputCls + " disabled:bg-cream"}
          />
        </Field>
        <BiInputs label="Tagline" value={kit.tagline} onChange={(tagline) => set({ tagline })} />
        <BiInputs label="Description" value={kit.description} onChange={(description) => set({ description })} area />
      </Card>

      <Card className="grid gap-3 sm:grid-cols-3">
        <Field label="Category">
          <select value={kit.category} onChange={(e) => set({ category: e.target.value as AdminKit["category"] })} className={inputCls}>
            <option value="curry">Curry</option>
            <option value="biryani">Biryani</option>
            <option value="dal">Dal</option>
          </select>
        </Field>
        <Field label="Veg / Non-veg">
          <select value={kit.isVeg ? "veg" : "nonveg"} onChange={(e) => set({ isVeg: e.target.value === "veg" })} className={inputCls}>
            <option value="veg">Veg</option>
            <option value="nonveg">Non-veg</option>
          </select>
        </Field>
        <Field label="Spice">
          <select value={kit.spice} onChange={(e) => set({ spice: Number(e.target.value) as 1 | 2 | 3 })} className={inputCls}>
            <option value={1}>🌶 Mild</option>
            <option value={2}>🌶🌶 Medium</option>
            <option value={3}>🌶🌶🌶 Hot</option>
          </select>
        </Field>
        <Field label="Cooking time (minutes)">
          <input
            type="number"
            min={1}
            max={240}
            value={kit.cookMinutes || ""}
            onChange={(e) => set({ cookMinutes: Number(e.target.value) })}
            className={inputCls}
          />
        </Field>
        <Field label="Packet colour">
          <span className="flex gap-2">
            <input type="color" value={kit.color} onChange={(e) => set({ color: e.target.value })} className="h-11 w-14 rounded-xl" aria-label="Pick colour" />
            <input value={kit.color} onChange={(e) => set({ color: e.target.value })} className={inputCls} />
          </span>
        </Field>
        <Field label="Recipe video link" hint="YouTube link, opened by the QR code">
          <input
            value={kit.videoUrl ?? ""}
            onChange={(e) => set({ videoUrl: e.target.value })}
            placeholder="https://youtube.com/…"
            className={inputCls}
          />
        </Field>
        <Field label="Photo link" hint="Square photo, https. Empty = drawn packet. Upload in Supabase → Storage → kit-photos and paste its public URL.">
          <input
            value={kit.imageUrl ?? ""}
            onChange={(e) => set({ imageUrl: e.target.value })}
            placeholder="https://…/kit-photos/paneer.jpg"
            className={inputCls}
          />
        </Field>
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={kit.bestseller} onChange={(e) => set({ bestseller: e.target.checked })} className="h-5 w-5 accent-mirchi" />
          Bestseller (shown on home page)
        </label>
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={kit.active} onChange={(e) => set({ active: e.target.checked })} className="h-5 w-5 accent-mirchi" />
          Show in shop
        </label>
      </Card>

      <Card>
        <h3 className="mb-2 font-extrabold">Sizes and prices (₹)</h3>
        <div className="space-y-2">
          {SIZES.map((s) => (
            <div key={s} className="grid grid-cols-[7rem_1fr_1fr] items-center gap-2">
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={prices[s].on}
                  disabled={existingSizes.has(s)}
                  onChange={(e) => setPrices((p) => ({ ...p, [s]: { ...p[s], on: e.target.checked } }))}
                  className="h-5 w-5 accent-mirchi"
                />
                For {s}
              </label>
              <input
                aria-label={`Price for ${s}`}
                inputMode="decimal"
                placeholder="Price"
                disabled={!prices[s].on}
                value={prices[s].price}
                onChange={(e) => setPrices((p) => ({ ...p, [s]: { ...p[s], price: e.target.value.replace(/[^\d.]/g, "") } }))}
                className={inputCls + " disabled:bg-cream"}
              />
              <input
                aria-label={`MRP for ${s}`}
                inputMode="decimal"
                placeholder="MRP"
                disabled={!prices[s].on}
                value={prices[s].mrp}
                onChange={(e) => setPrices((p) => ({ ...p, [s]: { ...p[s], mrp: e.target.value.replace(/[^\d.]/g, "") } }))}
                className={inputCls + " disabled:bg-cream"}
              />
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-masala-soft">
          A size already on sale can&apos;t be removed (old orders use it). To stop selling it, set its stock to 0. New sizes start with 0 stock.
        </p>
      </Card>

      <Card>
        <h3 className="mb-2 font-extrabold">What&apos;s inside the packet</h3>
        <ListEditor<Bi>
          items={kit.inside}
          onChange={(inside) => set({ inside })}
          blank={() => ({ en: "", hi: "" })}
          addLabel="Add item"
          render={(it, setIt) => (
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={it.en} onChange={(e) => setIt({ ...it, en: e.target.value })} placeholder="English" className={inputCls} />
              <input value={it.hi} onChange={(e) => setIt({ ...it, hi: e.target.value })} placeholder="हिंदी" className={inputCls} lang="hi" />
            </div>
          )}
        />
      </Card>

      <Card>
        <h3 className="font-extrabold">What the customer adds (for 1 person)</h3>
        <p className="mb-2 text-xs text-masala-soft">Multiplied by the size in the shop.</p>
        <ListEditor<FreshItem>
          items={kit.youNeed}
          onChange={(youNeed) => set({ youNeed })}
          blank={() => ({ en: "", hi: "", qty: 1, unit: "pc" })}
          addLabel="Add ingredient"
          render={(it, setIt) => (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <input value={it.en} onChange={(e) => setIt({ ...it, en: e.target.value })} placeholder="English" className={inputCls} />
              <input value={it.hi} onChange={(e) => setIt({ ...it, hi: e.target.value })} placeholder="हिंदी" className={inputCls} lang="hi" />
              <input
                type="number"
                min={0}
                step="any"
                value={it.qty}
                onChange={(e) => setIt({ ...it, qty: Number(e.target.value) })}
                aria-label="Quantity"
                className={inputCls}
              />
              <select value={it.unit} onChange={(e) => setIt({ ...it, unit: e.target.value as FreshItem["unit"] })} aria-label="Unit" className={inputCls}>
                {UNITS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </div>
          )}
        />
      </Card>

      <Card>
        <h3 className="mb-2 font-extrabold">Recipe steps</h3>
        <div className="mb-3 flex gap-2" role="tablist">
          {COOK_METHODS.map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={method === m}
              onClick={() => setMethod(m)}
              className={`rounded-full px-3 py-1.5 text-sm font-bold ${method === m ? "bg-masala text-cream" : "bg-cream"}`}
            >
              {METHOD_LABEL[m]} ({kit.recipe[m].length})
            </button>
          ))}
        </div>
        <ListEditor<Bi>
          items={kit.recipe[method]}
          onChange={(steps) => set({ recipe: { ...kit.recipe, [method]: steps } })}
          blank={() => ({ en: "", hi: "" })}
          addLabel="Add step"
          render={(st, setSt) => (
            <div className="grid gap-2 sm:grid-cols-2">
              <textarea value={st.en} onChange={(e) => setSt({ ...st, en: e.target.value })} placeholder="English" rows={2} className={inputCls} />
              <textarea value={st.hi} onChange={(e) => setSt({ ...st, hi: e.target.value })} placeholder="हिंदी" rows={2} className={inputCls} lang="hi" />
            </div>
          )}
        />
        <p className="mt-2 text-xs text-masala-soft">Steps with no English text are left out.</p>
      </Card>

      <ErrorNote text={error} />
      <div className="sticky bottom-20 flex gap-2 md:bottom-4">
        <button type="submit" disabled={busy} className={btn.primary + " flex-1 py-3 text-base shadow-lg"}>
          {busy ? "Saving…" : isNew ? "Create kit" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
