import { Suspense } from "react";
import { AdminOrders } from "@/components/admin/AdminOrders";
import { Skeleton } from "@/components/admin/ui";

export const metadata = { title: "Orders · Admin" };

export default function AdminOrdersPage() {
  // the filter comes from ?filter=, which is only known at request time
  return (
    <Suspense fallback={<Skeleton />}>
      <AdminOrders />
    </Suspense>
  );
}
