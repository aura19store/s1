"use client";

import { useEffect, useState } from "react";
import { formatIQD } from "@/lib/format";

type WheelState = {
  enabled: boolean;
  required_orders: number;
  delivered_orders: number;
  earned_spins: number;
  used_spins: number;
  available_spins: number;
  customer_id: number | null;
};

type WheelResult = {
  prize_id: number;
  name: string;
  kind: "credit" | "product" | "gift";
  value_iqd: number;
  image_url: string | null;
};

export function RewardsWheel() {
  const [wheel, setWheel] = useState<WheelState | null>(null);
  const [prizes, setPrizes] = useState<any[]>([]); const [rotation, setRotation] = useState(0); const [wheelSpinning, setWheelSpinning] = useState(false);
  const [result, setResult] = useState<WheelResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [error, setError] = useState("");

  async function loadWheel() {
    try {
      const response = await fetch("/api/store/rewards/wheel", {
        cache: "no-store",
      });

      if (!response.ok) throw new Error();

      const data = await response.json();
      setWheel(data.wheel);
      setPrizes(data.prizes || []);
      setError("");
    } catch {
      setError("تعذر تحميل بيانات المكافآت.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadWheel();
    const refresh = () => { if (!wheelSpinning && !spinning) void loadWheel(); };
    const timer = window.setInterval(refresh, 10000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, [wheelSpinning, spinning]);

  async function spin() {
    if (spinning || wheelSpinning || !wheel || wheel.available_spins <= 0 || prizes.length === 0) return;

    setSpinning(true);
    setWheelSpinning(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/store/rewards/wheel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "تعذر تشغيل العجلة.");
      }

      const winnerIndex = prizes.findIndex((prize) => prize.id === data.result.prize_id);
      if (winnerIndex >= 0) {
        const segment = 360 / prizes.length;
        const center = winnerIndex * segment + segment / 2;
        const current = ((rotation % 360) + 360) % 360;
        const offset = (360 - center - current + 360) % 360;
        setRotation(rotation + 360 * 5 + offset);
      }
      setWheel(data.wheel);
      await new Promise((resolve) => window.setTimeout(resolve, 4300));
      setResult(data.result);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "تعذر تشغيل العجلة."
      );
      await loadWheel();
    } finally {
      setSpinning(false);
      setWheelSpinning(false);
    }
  }

  if (loading) {
    return (
      <section className="bg-white border border-[#D8C8B5] p-5" dir="rtl">
        <p>جاري تحميل المكافآت…</p>
      </section>
    );
  }

  if (!wheel) return null;

  const progress = Math.min(
    wheel.delivered_orders % wheel.required_orders,
    wheel.required_orders
  );

  const progressForDisplay =
    wheel.available_spins > 0 ||
    wheel.delivered_orders >= wheel.required_orders
      ? wheel.required_orders
      : progress;

  const progressPercent =
    (progressForDisplay / wheel.required_orders) * 100;

  const wheelBackground = prizes.length > 0 ? "conic-gradient(from -90deg, " + prizes.map((_, index) => { const colors = ["#111111", "#D8C8B5", "#F7F4EF", "#B8A48A"]; const color = colors[index % colors.length]; const start = (index * 360) / prizes.length; const end = ((index + 1) * 360) / prizes.length; return color + " " + start + "deg " + end + "deg"; }).join(", ") + ")" : "#F7F4EF";

  return (
    <section
      className="space-y-5"
      dir="rtl"
      aria-label="مكافآت العملاء"
    >
      <div className="space-y-1">
        <p className="text-sm text-[#777]">مكافآت العملاء</p>
        <h2 className="font-editorial text-2xl">
          عجلة المكافآت
        </h2>
      </div>

      {!wheel.enabled ? (
        <p className="text-sm text-[#777]">
          ستظهر مكافآتك هنا عند تفعيل البرنامج.
        </p>
      ) : (
        <>
          {prizes.length > 0 && (
            <div className="relative mx-auto w-full max-w-[340px] aspect-square py-3">
              <div className="absolute z-20 left-1/2 top-0 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[22px] border-t-[#111111] drop-shadow-md" />
              <div className="absolute inset-3 rounded-full border-[7px] border-[#111111] shadow-[0_14px_40px_rgba(0,0,0,0.16)] overflow-hidden bg-[#F7F4EF]" style={{ transform: "rotate(" + rotation + "deg)", transition: wheelSpinning ? "transform 4200ms cubic-bezier(0.12,0.8,0.18,1)" : "transform 500ms ease-out", background: wheelBackground }}>
                <div className="absolute inset-[8%] rounded-full border border-white/40 pointer-events-none" />
                {prizes.map((prize, index) => {
                  const angle = (index * 360) / prizes.length + (180 / prizes.length);
                  const radius = Math.max(70, Math.min(105, 120 - prizes.length * 3));
                  return (
                    <div key={prize.id} className="absolute left-1/2 top-1/2 w-[31%] -translate-x-1/2 -translate-y-1/2 text-center" style={{ transform: "translate(-50%,-50%) rotate(" + angle + "deg) translateY(-" + radius + "px)" }}>
                      <div className="flex flex-col items-center gap-1" style={{ transform: "rotate(-" + angle + "deg)" }}>
                        <div className="w-11 h-11 rounded-full bg-white/95 border-2 border-[#D8C8B5] shadow-md overflow-hidden flex items-center justify-center">
                          {prize.image_url ? <img src={prize.image_url} alt="" className="w-full h-full object-contain" /> : <span className="text-[10px] font-semibold text-[#111111]">جائزة</span>}
                        </div>
                        <span className="max-w-[100px] text-[10px] sm:text-xs leading-tight font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] line-clamp-2">{prize.name}</span>
                      </div>
                    </div>
                  );
                })}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[62px] h-[62px] rounded-full bg-[#111111] border-4 border-[#F7F4EF] shadow-lg flex items-center justify-center text-[#F7F4EF] text-xs font-semibold">مكافأة</div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>التقدم نحو الفرصة التالية</span>
              <strong>
                {progressForDisplay}/{wheel.required_orders}
              </strong>
            </div>

            <div
              className="h-2 bg-[#EEE7DF] overflow-hidden"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={wheel.required_orders}
              aria-valuenow={progressForDisplay}
            >
              <div
                className="h-full bg-[#111111] transition-all duration-500"
                style={{ width: progressPercent + "%" }}
              />
            </div>
          </div>

          {wheel.delivered_orders === 0 ? (
            <p className="text-sm text-[#555]">
              لديك 0 طلبات مسلّمة. أكمل 5 طلبات مسلّمة لتحصل على
              فرصة لتدوير العجلة.
            </p>
          ) : wheel.available_spins > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-[#555]">
                لديك {wheel.available_spins} فرصة متاحة لتدوير العجلة.
              </p>

              <button
                type="button"
                onClick={spin}
                disabled={spinning}
                className="w-full min-h-12 bg-[#111111] text-[#F7F4EF] px-5 disabled:opacity-50"
              >
                {spinning ? "جاري الدوران…" : "أدر العجلة"}
              </button>
            </div>
          ) : (
            <p className="text-sm text-[#555]">
              لديك {wheel.delivered_orders} طلبات مسلّمة.
              أكمل طلباتك حتى تصل إلى {wheel.required_orders}
              لتحصل على فرصة جديدة.
            </p>
          )}

          {result && (
            <div className="border border-[#D8C8B5] bg-[#F7F4EF] p-5 text-center space-y-2">
              <p className="text-sm text-[#777]">
                مبروك 🎉
              </p>

              <h3 className="font-editorial text-2xl">
                {result.name}
              </h3>

              {result.kind === "credit" && result.value_iqd > 0 && (
                <p className="font-semibold">
                  قيمة المكافأة: {formatIQD(result.value_iqd)}
                </p>
              )}

              <p className="text-sm text-[#555]">
                تم تسجيل مكافأتك بنجاح.
              </p>
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
}