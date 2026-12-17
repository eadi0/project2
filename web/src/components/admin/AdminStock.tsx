"use client";

import { useCallback, useEffect, useState } from "react";
import { adminBackend, LOW_STOCK, type StockRow } from "@/lib/admin";
import { L, ServesLabel } from "@/lib/i18n";
import { adminError, btn, Card, ErrorNote, inputCls, Skeleton, useAction } from "./ui";

function Row({ row, onSaved }: { row: StockRow; onSaved: (sku: string, stock: number) => void }) {
  const [value, setValue] = useState("");
  const { busy, error, run } = useAction();
  const n = Number(value);
  const valid = value !== "" && Number.isInteger(n);

  const add = (delta: number) =>
    run(async () => {
      onSaved(row.sku, await adminBackend.addStock(row.sku, delta));
      setValue("");
    });
  const set = () =>
    run(async () => {
      onSaved(row.sku, await adminBackend.setStock(row.sku, n));
      setValue("");
    });

  const tone = row.stock === 0 ? "text-mirchi" : row.stock <= LOW_STOCK ? "text-mirchi/70" : "";
  return (
    <li className={`py-3 ${row.active ? "" : "opacity-60"}`}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-bold">
            <L v={row.name} /> {!row.active && <span className="text-xs font-semibold">(hidden)</span>}
          </p>
          <p className="text-xs text-masala-soft">
            <ServesLabel serves={row.serves} /> · {row.sku}
          </p>
        </div>
        <p className={`text-2xl font-extrabold ${tone}`} aria-label={`${row.sku} stock`}>
          {row.stock}
        </p>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy} onClick={() => add(10)} className={btn.ghost}>
          +10
        </button>
        <button type="button" disabled={busy} onClick={() => add(50)} className={btn.ghost}>
          +50
        </button>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/[^\d-]/g, ""))}
          inputMode="numeric"
          placeholder="Qty"
          className={inputCls + " w-20 py-1.5"}
          aria-label={`Quantity for ${row.sku}`}
        />
        <button type="button" disabled={busy || !valid || n === 0} onClick={() => add(n)} className={btn.dark}>
          Add
        </button>
        <button type="button" disabled={busy || !valid || n < 0} onClick={set} className={btn.ghost}>
          Set count
        </button>
      </div>
      <div className="mt-2">
        <ErrorNote text={error} />
      </div>
    </li>
  );
}

export function AdminStock() {
  const [rows, setRows] = useState<StockRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lowOnly, setLowOnly] = useState(false);

  const load = useCallback(() => {
    adminBackend.listStock().then(setRows, (e) => setError(adminError(e)));
  }, []);
  useEffect(load, [load]);

  const saved = (sku: string, stock: number) =>
    setRows((r) => r?.map((x) => (x.sku === sku ? { ...x, stock } : x)) ?? null);

  if (error) return <ErrorNote text={error} />;
  if (!rows) return <Skeleton />;
  const shown = lowOnly ? rows.filter((r) => r.stock <= LOW_STOCK) : rows;
  const low = rows.filter((r) => r.active && r.stock <= LOW_STOCK).length;

  return (
    <div className="space-y-4">
      <Card className="text-sm">
        <p>
          <b>Add</b> when packets arrive (safe while orders come in). <b>Set count</b> after you count the shelf.
          Orders take stock automatically; cancelled orders put it back.
        </p>
      </Card>
      <label className="flex items-center gap-2 font-semibold">
        <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} className="h-5 w-5 accent-mirchi" />
        Show only low stock (≤ {LOW_STOCK}) · {low} low
      </label>
      <Card>
        {shown.length === 0 ? (
          <p className="text-sm">Nothing is low on stock.</p>
        ) : (
          <ul className="divide-y divide-cream-dark">
            {shown.map((r) => (
              <Row key={r.sku} row={r} onSaved={saved} />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
