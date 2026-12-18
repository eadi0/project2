"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminBackend, type Dashboard as Data } from "@/lib/admin";
import { rupees } from "@/lib/format";
import { L, ServesLabel } from "@/lib/i18n";
import { adminError, Card, ErrorNote, Skeleton } from "./ui";

function Stat({ label, value, href, alert }: { label: string; value: string | number; href?: string; alert?: boolean }) {
  const body = (
    <>
      <p className={`text-3xl font-extrabold ${alert ? "text-mirchi" : ""}`}>{value}</p>
      <p className="text-sm text-masala-soft">{label}</p>
    </>
  );
  const cls = `block rounded-2xl bg-white p-4 shadow-sm ${alert ? "ring-2 ring-mirchi" : ""}`;
  return href ? (
    <Link href={href} className={`${cls} hover:bg-cream`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Dashboard() {
  const [d, setD] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    adminBackend.dashboard().then(setD, (e) => setError(adminError(e)));
  }, []);

  if (error) return <ErrorNote text={error} />;
  if (!d) return <Skeleton />;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Orders today" value={d.todayOrders} />
        <Stat label="Sales today" value={rupees(d.todayRevenue)} />
        <Stat label="Last 7 days" value={rupees(d.weekRevenue)} />
      </div>

      <div>
        <h2 className="mb-2 text-lg font-extrabold">To do</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="New orders to confirm" value={d.toConfirm} href="/admin/orders?filter=placed" alert={d.toConfirm > 0} />
          <Stat label="To pack" value={d.toPack} href="/admin/orders?filter=confirmed" alert={d.toPack > 0} />
          <Stat label="Packed, to send" value={d.toShip} href="/admin/orders?filter=packed" />
          <Stat label="On the way" value={d.onTheWay} href="/admin/orders?filter=on_the_way" />
          <Stat label="Waiting for UPI payment" value={d.awaitingPayment} href="/admin/orders?filter=placed" />
          {d.refundsDue > 0 && (
            <Stat label="Refunds to make" value={d.refundsDue} href="/admin/orders?filter=cancelled" alert />
          )}
          <Stat label="Active student boxes" value={d.activeBoxes} href="/admin/boxes" />
          <Stat label="Paused boxes" value={d.pausedBoxes} href="/admin/boxes" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-lg font-extrabold">Packing list</h2>
          <p className="mb-3 text-sm text-masala-soft">Packets for confirmed orders (box orders due in the next 2 days).</p>
          {d.packing.length === 0 ? (
            <p className="text-sm">Nothing to pack right now. 🎉</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-masala-soft">
                  <th className="py-1 font-semibold">Kit</th>
                  <th className="py-1 font-semibold">Size</th>
                  <th className="py-1 text-right font-semibold">Packets</th>
                </tr>
              </thead>
              <tbody>
                {d.packing.map((p) => (
                  <tr key={p.sku} className="border-t border-cream-dark">
                    <td className="py-2 font-semibold"><L v={p.name} /></td>
                    <td className="py-2"><ServesLabel serves={p.serves} /></td>
                    <td className="py-2 text-right text-lg font-extrabold">{p.qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-extrabold">Low stock</h2>
            <Link href="/admin/stock" className="text-sm font-bold text-mirchi">Update stock →</Link>
          </div>
          {d.lowStock.length === 0 ? (
            <p className="text-sm">Every size has more than 10 packets.</p>
          ) : (
            <ul className="divide-y divide-cream-dark text-sm">
              {d.lowStock.map((x) => (
                <li key={x.sku} className="flex items-center justify-between py-2">
                  <span>
                    <span className="font-semibold"><L v={x.name} /></span> · <ServesLabel serves={x.serves} />
                  </span>
                  <span className={`font-extrabold ${x.stock === 0 ? "text-mirchi" : ""}`}>
                    {x.stock === 0 ? "Out of stock" : `${x.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
