"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatIQD } from "@/lib/format";
import { GUEST_ORDER_STATUS_LABELS } from "@/lib/guest-order-status";

type Item = { product_name: string; product_sku: string | null; product_image: string | null; variant_label: string | null; quantity: number; unit_price_iqd: number; total_price_iqd: number };
type Order = { order_number: string; customer_name: string; customer_phone: string; customer_email: string | null; governorate: string; city: string; address: string; notes: string | null; payment_method: string; payment_status: string; currency_code: string; subtotal_iqd: number; discount_iqd: number; shipping_iqd: number; total_iqd: number; status: string; created_at: string; updated_at: string };

const STATUS_STEPS = [
  { key: 'pending', label: 'تم استلام الطلب' },
  { key: 'confirmed', label: 'تمت مراجعة الطلب' },
  { key: 'processing', label: 'جاري تجهيز الطلب' },
  { key: 'shipped', label: 'تم تسليم الطلب للتوصيل' },
  { key: 'delivered', label: 'تم التسليم' },
] as const;

const getStatusIndex = (status: string) => STATUS_STEPS.findIndex((step) => step.key === status);

export function CustomerOrderDetail({ gender, orderNumber }: { gender: string; orderNumber: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    fetch(`/api/store/customer/orders/${encodeURIComponent(orderNumber)}`, { cache: "no-store" })
      .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "تعذر تحميل الطلب."); return data; })
      .then((data) => { if (mounted) { setOrder(data.order); setItems(Array.isArray(data.items) ? data.items : []); } })
      .catch((err) => { if (mounted) setError(err instanceof Error ? err.message : "تعذر تحميل تفاصيل الطلب."); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [orderNumber]);

  if (loading) return <main className="max-w-4xl mx-auto px-3 py-7 sm:px-5 sm:py-8" dir="rtl"><p>جارٍ تحميل تفاصيل الطلب...</p></main>;
  if (error || !order) return <main className="max-w-4xl mx-auto px-3 py-7 sm:px-5 sm:py-8 space-y-5" dir="rtl"><p role="alert">{error || "الطلب غير موجود."}</p><Link className="inline-flex min-h-11 items-center justify-center bg-[#111111] text-[#F7F4EF] px-5" href={`/store/${gender}/orders`}>العودة إلى طلباتي</Link></main>;

  return (
    <main className="max-w-4xl mx-auto px-3 py-7 sm:px-5 sm:py-8 space-y-6" dir="rtl">
      <div className="flex items-center justify-between gap-4"><div><h1 className="font-editorial text-2xl">الطلب #{order.order_number}</h1><p className="mt-2">الحالة: {GUEST_ORDER_STATUS_LABELS[order.status] || "غير متاحة"}</p><div className="mt-5"><ol className="grid grid-cols-1 gap-2 sm:grid-cols-5">{STATUS_STEPS.map((step, index) => { const active = getStatusIndex(order.status) >= index; return <li key={step.key} className={active ? "border border-[#111111] bg-[#111111] p-3 text-[#F7F4EF]" : "border border-[#D8C8B5] bg-white p-3 text-[#777777]"}><span className="block text-xs opacity-70">المرحلة {index + 1}</span><span className="mt-1 block text-sm font-semibold">{step.label}</span></li>; })}</ol></div></div><Link href={`/store/${gender}/orders`} className="text-sm underline">طلباتي</Link></div>
      <section className="bg-white border border-[#D8C8B5] p-4 space-y-2.5"><h2 className="text-lg font-semibold">تفاصيل الطلب</h2><p>تاريخ الطلب: {new Date(order.created_at).toLocaleString("ar-IQ-u-nu-latn")}</p><p>طريقة الدفع: {order.payment_method}</p><p>حالة الدفع: {order.payment_status}</p><p>الاسم: {order.customer_name}</p><p>رقم الهاتف: {order.customer_phone}</p>{order.customer_email && <p>البريد الإلكتروني: {order.customer_email}</p>}<p>المحافظة: {order.governorate}</p><p>المدينة: {order.city}</p><p>العنوان: {order.address}</p>{order.notes && <p>ملاحظات: {order.notes}</p>}</section>
      <section className="space-y-4"><h2 className="text-lg font-semibold">المنتجات</h2><ul className="space-y-3">{items.map((item, index) => (<li key={`${item.product_sku || item.product_name}-${index}`} className="bg-white border border-[#D8C8B5] p-3 flex gap-3">{item.product_image && <img src={item.product_image} alt={item.product_name} className="w-16 h-16 object-cover" />}<div className="flex-1 space-y-1"><h3 className="font-semibold">{item.product_name}</h3>{item.variant_label && <p className="text-sm">{item.variant_label}</p>}<p className="text-sm">الكمية: {item.quantity}</p><p>{formatIQD(Number(item.total_price_iqd))}</p></div></li>))}</ul></section>
      <section className="bg-[#F7F4EF] border border-[#D8C8B5] p-4 space-y-1.5"><p>المجموع الفرعي: {formatIQD(Number(order.subtotal_iqd))}</p><p>الخصم: {formatIQD(Number(order.discount_iqd))}</p><p>الشحن: {formatIQD(Number(order.shipping_iqd))}</p><p className="text-lg font-semibold">الإجمالي: {formatIQD(Number(order.total_iqd))}</p></section>
    </main>
  );
}
