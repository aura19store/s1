"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function GuestTrackOrder({ gender }: { gender: string }) {
  const [number, setNumber] = useState("");
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function track(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/store/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ orderNumber: number.trim(), secret: secret.trim() }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.error || "الطلب غير متاح أو بيانات التتبع غير صحيحة.");
        return;
      }
      router.push(`/store/${gender}/orders/${encodeURIComponent(number.trim())}`);
    } catch {
      setError("تعذر الاتصال، يرجى المحاولة مجددًا.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-3 py-7 sm:px-5 sm:py-8 space-y-5" dir="rtl">
      <div>
        <h1 className="font-editorial text-2xl">تتبع طلب</h1>
        <p className="text-xs mt-1.5 text-[#111111]/65">
          أدخل بيانات التتبع التي حصلت عليها عند إتمام الطلب.
        </p>
      </div>
      <form onSubmit={track} className="bg-white border border-[#D8C8B5] p-4 sm:p-5 space-y-3">
        <label className="block text-xs">
          رقم الطلب
          <input
            required
            maxLength={80}
            value={number}
            onChange={e => setNumber(e.target.value)}
            className="block w-full border border-[#D8C8B5] px-3 py-2.5 mt-1"
            dir="ltr"
            autoComplete="off"
          />
        </label>
        <label className="block text-xs">
          رمز التتبع
          <input
            required
            maxLength={64}
            type="password"
            value={secret}
            onChange={e => setSecret(e.target.value)}
            className="block w-full border border-[#D8C8B5] px-3 py-2.5 mt-1"
            dir="ltr"
            autoComplete="off"
          />
        </label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 w-full sm:w-auto bg-[#111111] text-white px-5 disabled:opacity-50"
        >
          {busy ? "جارٍ التحقق..." : "تتبع الطلب"}
        </button>
      </form>
      <Link className="inline-flex min-h-11 items-center underline" href={`/store/${gender}/orders`}>
        العودة إلى طلباتي
      </Link>
    </main>
  );
}
