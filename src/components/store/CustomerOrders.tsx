"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatIQD } from "@/lib/format";
import { GUEST_ORDER_STATUS_LABELS } from "@/lib/guest-order-status";

type Order = {
  order_number: string;
  status: string;
  total_iqd: number;
  created_at: string;
};

const TABS = [
  { id: "all", label: "الكل" },
  { id: "pending", label: GUEST_ORDER_STATUS_LABELS.pending },
  { id: "confirmed", label: GUEST_ORDER_STATUS_LABELS.confirmed },
  { id: "processing", label: GUEST_ORDER_STATUS_LABELS.processing },
  { id: "shipped", label: GUEST_ORDER_STATUS_LABELS.shipped },
  { id: "delivered", label: GUEST_ORDER_STATUS_LABELS.delivered },
  { id: "cancelled", label: GUEST_ORDER_STATUS_LABELS.cancelled },
] as const;

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-blue-50 text-blue-800 border-blue-200",
  processing: "bg-violet-50 text-violet-800 border-violet-200",
  shipped: "bg-sky-50 text-sky-800 border-sky-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-red-50 text-red-800 border-red-200",
};

export function CustomerOrders({ gender }: { gender: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    fetch("/api/store/customer/me", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "تعذر تحميل الطلبات.");
        return data;
      })
      .then((data) => {
        if (mounted) setOrders(Array.isArray(data.orders) ? data.orders : []);
      })
      .catch((err) => {
        if (mounted) {
          setError(err instanceof Error ? err.message : "تعذر تحميل الطلبات.");
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const counts = useMemo(
    () =>
      Object.fromEntries(
        TABS.map((tab) => [
          tab.id,
          tab.id === "all"
            ? orders.length
            : orders.filter((order) => order.status === tab.id).length,
        ]),
      ),
    [orders],
  );

  const filteredOrders = useMemo(
    () =>
      activeTab === "all"
        ? orders
        : orders.filter((order) => order.status === activeTab),
    [activeTab, orders],
  );

  return (
    <main className="mx-auto max-w-5xl px-3 py-6 sm:px-5 sm:py-8" dir="rtl">
      <header className="mb-5">
        <p className="mb-1.5 text-[11px] font-medium tracking-[0.18em] text-[#8A7865]">
          AURA
        </p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-editorial text-2xl text-[#111111] sm:text-2xl">
              طلباتي
            </h1>
            <p className="mt-1.5 text-xs text-[#6F665D]">
              تابع حالة طلباتك وتفاصيلها من مكان واحد.
            </p>
          </div>
          {!loading && !error && (
            <span className="text-xs text-[#6F665D]">
              {orders.length} {orders.length === 1 ? "طلب" : "طلبات"}
            </span>
          )}
        </div>
      </header>

      {error ? (
        <section className="border border-[#D8C8B5] bg-white p-5">
          <p className="text-sm text-red-700" role="alert">
            {error}
          </p>
          <Link
            className="mt-5 inline-flex min-h-11 items-center justify-center bg-[#111111] px-5 text-sm text-[#F7F4EF]"
            href={`/store/${gender}/account`}
          >
            تسجيل الدخول
          </Link>
        </section>
      ) : loading ? (
        <section className="border border-[#D8C8B5] bg-white p-5">
          <p className="text-sm text-[#6F665D]">جارٍ تحميل الطلبات...</p>
        </section>
      ) : orders.length === 0 ? (
        <section className="border border-[#D8C8B5] bg-white p-5 text-center">
          <h2 className="text-lg font-semibold text-[#111111]">
            لا توجد طلبات بعد
          </h2>
          <p className="mt-2 text-sm text-[#6F665D]">
            ستظهر طلباتك هنا بعد إتمام أول طلب.
          </p>
        </section>
      ) : (
        <>
          <nav
            aria-label="حالات الطلبات"
            className="mb-4 overflow-x-auto border-b border-[#D8C8B5]"
          >
            <div className="flex min-w-max gap-1">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-11 border-b-2 px-3 text-xs transition ${
                    activeTab === tab.id
                      ? "border-[#111111] font-semibold text-[#111111]"
                      : "border-transparent text-[#756B61] hover:text-[#111111]"
                  }`}
                >
                  {tab.label}
                  <span className="mr-1.5 text-[11px] text-[#9A8E82]">
                    {counts[tab.id]}
                  </span>
                </button>
              ))}
            </div>
          </nav>

          <section className="overflow-hidden border border-[#D8C8B5] bg-white">
            <ul className="divide-y divide-[#E8DED3]">
              {filteredOrders.length === 0 ? (
                <li className="p-6 text-center text-sm text-[#6F665D]">
                  لا توجد طلبات بهذه الحالة.
                </li>
              ) : (
                filteredOrders.map((order) => (
                  <li key={order.order_number} className="p-3.5 sm:p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-semibold text-[#111111]">
                            الطلب #{order.order_number}
                          </h2>
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] ${
                              STATUS_STYLES[order.status] ||
                              "border-[#D8C8B5] bg-[#F7F4EF] text-[#5F564D]"
                            }`}
                          >
                            {GUEST_ORDER_STATUS_LABELS[order.status] ||
                              "غير متاحة"}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#756B61]">
                          <span>
                            {new Date(order.created_at).toLocaleDateString(
                              "ar-IQ",
                            )}
                          </span>
                          <span>{formatIQD(Number(order.total_iqd))}</span>
                        </div>
                      </div>

                      <Link
                        href={`/store/${gender}/orders/${encodeURIComponent(order.order_number)}`}
                        className="inline-flex min-h-10 shrink-0 items-center justify-center border border-[#111111] px-4 text-xs font-medium text-[#111111] transition hover:bg-[#111111] hover:text-[#F7F4EF]"
                      >
                        عرض الطلب
                      </Link>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}
