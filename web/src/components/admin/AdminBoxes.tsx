"use client";

import { useCallback, useEffect, useState } from "react";
import { adminBackend, type AdminBox } from "@/lib/admin";
import { L, useFormatDay } from "@/lib/i18n";
import { adminError, btn, Card, ErrorNote, Skeleton, useAction } from "./ui";

const DAY = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const STATUS_STYLE = { active: "bg-leaf text-white", paused: "bg-haldi text-masala", cancelled: "bg-masala/10 text-masala-soft" };

export function AdminBoxes() {
  const formatDay = useFormatDay();
  const [boxes, setBoxes] = useState<AdminBox[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [show, setShow] = useState<"live" | "all">("live");
  const [made, setMade] = useState<number | null>(null);
  const action = useAction();

  const load = useCallback(() => {
    adminBackend.listBoxes().then(setBoxes, (e) => setError(adminError(e)));
  }, []);
  useEffect(load, [load]);

  if (error) return <ErrorNote text={error} />;
  if (!boxes) return <Skeleton />;
  const shown = show === "live" ? boxes.filter((b) => b.status !== "cancelled") : boxes;
  const active = boxes.filter((b) => b.status === "active");
  // what the next few days need, by date
  const upcoming = new Map<string, number>();
  for (const b of active) upcoming.set(b.nextDeliveryOn, (upcoming.get(b.nextDeliveryOn) ?? 0) + 1);

  return (
    <div className="space-y-4">
      <Card className="space-y-2">
        <p className="text-sm">
          Each week&apos;s box becomes an order 2 days before delivery (daily job). Use this if the job didn&apos;t run or you want
          the orders now.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={action.busy}
            onClick={() =>
              action.run(async () => {
                setMade(await adminBackend.generateBoxOrders());
                load();
              })
            }
            className={btn.primary}
          >
            Create due box orders now
          </button>
          {made !== null && (
            <span role="status" className="text-sm font-semibold text-leaf">
              {made === 0 ? "Nothing due: all box orders are already created." : `${made} box order${made > 1 ? "s" : ""} created ✓`}
            </span>
          )}
        </div>
        <ErrorNote text={action.error} />
      </Card>

      {upcoming.size > 0 && (
        <Card>
          <h2 className="mb-2 font-extrabold">Next boxes not yet ordered</h2>
          <ul className="flex flex-wrap gap-2 text-sm">
            {[...upcoming.entries()]
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([d, n]) => (
                <li key={d} className="rounded-full bg-cream px-3 py-1 font-semibold">
                  {formatDay(d)}: {n}
                </li>
              ))}
          </ul>
        </Card>
      )}

      <div className="flex gap-2">
        {(["live", "all"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={show === k}
            onClick={() => setShow(k)}
            className={`rounded-full border-2 px-3 py-1.5 text-sm font-bold ${show === k ? "border-mirchi bg-mirchi text-white" : "border-cream-dark bg-white"}`}
          >
            {k === "live" ? `Active & paused (${boxes.length - boxes.filter((b) => b.status === "cancelled").length})` : `All (${boxes.length})`}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-masala-soft">No student boxes yet.</p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {shown.map((b) => (
            <Card key={b.id} className="space-y-2 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-base font-extrabold">
                    <L v={b.planName} />
                  </p>
                  <p className="text-masala-soft">
                    {DAY[b.deliveryDay]}s · {b.paymentMethod === "upi" ? "UPI" : "Cash"}
                    {b.status === "active" && <> · next {formatDay(b.nextDeliveryOn)}</>}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${STATUS_STYLE[b.status]}`}>{b.status}</span>
              </div>
              <p>
                {b.kits.map((k, i) => (
                  <span key={i}>
                    {i > 0 && ", "}
                    <L v={k} />
                  </span>
                ))}
              </p>
              <p>
                <b>{b.address.name}</b> ·{" "}
                <a href={`tel:+91${b.address.phone}`} className="text-mirchi underline">
                  {b.address.phone}
                </a>{" "}
                · {b.address.line1}, {b.address.city}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
