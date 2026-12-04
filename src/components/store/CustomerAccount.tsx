"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { StoreSettings } from "@/lib/store-queries";
import { buildTelHref, buildWhatsAppUrl } from "./ContactIcons";

interface AccountData {
  profile: {
    email: string;
    name: string;
  };
}

function AccountSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      className="group border-b border-[#D8C8B5] last:border-b-0"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 transition-colors hover:bg-[#F7F4EF] md:px-6">
        <span className="font-editorial text-lg">{title}</span>

        <ChevronDown
          className="h-4 w-4 shrink-0 text-[#111111]/55 transition-transform duration-300 group-open:rotate-180"
          strokeWidth={1.5}
        />
      </summary>

      <div className="border-t border-[#D8C8B5]/60 bg-white px-6 py-6 md:px-6">
        {children}
      </div>
    </details>
  );
}

function AccountLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="block py-2 text-sm text-[#111111]/70 transition-colors hover:text-[#111111]"
    >
      {children}
    </Link>
  );
}

export function CustomerAccount({
  settings,
  genderSlug,
}: {
  settings: StoreSettings;
  genderSlug: string;
}) {
  const [data, setData] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<
    "login" | "register" | "forgot-password"
  >("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      let res = await fetch("/api/store/customer/me", {
        cache: "no-store",
      });

      if (res.status === 401) {
        const refresh = await fetch(
          "/api/store/customer/auth/refresh",
          { method: "POST" }
        );

        if (refresh.ok) {
          res = await fetch("/api/store/customer/me", {
            cache: "no-store",
          });
        }
      }

      if (res.ok) {
        const json = await res.json();

        setData({
          profile: {
            email: json.profile.email,
            name: json.profile.name,
          },
        });
      } else if (res.status === 401) {
        setData(null);
      } else {
        setMessage("تعذر تحميل الحساب حاليًا.");
      }
    } catch {
      setMessage("تعذر الاتصال بخدمة الحساب.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const res = await fetch("/api/store/customer/auth/" + mode, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
          name,
        }),
      });

      const json = await res.json();

      setMessage(
        res.ok
          ? json.message
          : json.error || "تعذر إكمال العملية."
      );

      if (res.ok && (mode === "login" || json.signedIn)) {
        setPassword("");
        await load();
      }
    } catch {
      setMessage("تعذر الاتصال بخدمة الحساب.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);

    try {
      const res = await fetch(
        "/api/store/customer/auth/logout",
        { method: "POST" }
      );

      if (res.ok) {
        setData(null);
        setMessage("تم تسجيل الخروج.");
      } else {
        setMessage("تعذر تسجيل الخروج.");
      }
    } catch {
      setMessage("تعذر الاتصال بخدمة الحساب.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div
        className="mx-auto max-w-5xl px-4 py-9 text-sm"
        dir="rtl"
      >
        جاري تحميل الحساب...
      </div>
    );
  }

  if (!data) {
    return (
      <div
        className="mx-auto max-w-md px-4 py-9"
        dir="rtl"
      >
        <h1 className="mb-2 font-editorial text-xl">
          حسابي
        </h1>

        <p className="mb-5 text-xs text-[#111111]/65">
          سجّل الدخول للوصول إلى حسابك.
        </p>

        <form
          onSubmit={submit}
          className="space-y-3 border border-[#D8C8B5] bg-white p-5"
        >
          {mode === "login" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                window.location.assign(
                  "/api/store/customer/auth/google"
                );
              }}
              className="w-full border border-[#111111] bg-white px-3 py-2.5 text-xs disabled:opacity-50"
            >
              تسجيل الدخول عبر Google
            </button>
          )}

          {mode === "register" && (
            <label className="block text-sm">
              الاسم (اختياري)

              <input
                value={name}
                onChange={(event) =>
                  setName(event.target.value)
                }
                maxLength={100}
                className="mt-1.5 w-full border border-[#D8C8B5] px-3 py-2.5"
              />
            </label>
          )}

          <label className="block text-sm">
            البريد الإلكتروني

            <input
              required
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              autoComplete="email"
              className="mt-1.5 w-full border border-[#D8C8B5] px-3 py-2.5"
            />
          </label>

          {mode !== "forgot-password" && (
            <label className="block text-sm">
              كلمة المرور

              <input
                required
                type="password"
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                autoComplete={
                  mode === "register"
                    ? "new-password"
                    : "current-password"
                }
                className="mt-1.5 w-full border border-[#D8C8B5] px-3 py-2.5"
              />
            </label>
          )}

          {message && (
            <p role="status" className="text-sm">
              {message}
            </p>
          )}

          <button
            disabled={busy}
            className="w-full bg-[#111111] px-3 py-2.5 text-xs text-[#F7F4EF] disabled:opacity-50"
          >
            {mode === "login"
              ? "تسجيل الدخول"
              : mode === "register"
                ? "إنشاء حساب"
                : "إرسال رابط الاستعادة"}
          </button>

          <div className="flex flex-wrap gap-3 text-xs underline">
            <button
              type="button"
              onClick={() => {
                setMode(
                  mode === "register"
                    ? "login"
                    : "register"
                );
                setMessage("");
              }}
            >
              {mode === "register"
                ? "لدي حساب"
                : "إنشاء حساب"}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode(
                  mode === "forgot-password"
                    ? "login"
                    : "forgot-password"
                );
                setMessage("");
              }}
            >
              {mode === "forgot-password"
                ? "العودة لتسجيل الدخول"
                : "نسيت كلمة المرور؟"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  const phoneDisplay =
    settings.contact_phone || "غير متوفر";
  const emailDisplay =
    settings.contact_email || "غير متوفر";
  const addressDisplay =
    settings.contact_address || "غير متوفر";

  const phoneHref = buildTelHref(phoneDisplay);
  const whatsappHref = buildWhatsAppUrl(phoneDisplay);

  const enabledPaymentMethods =
    settings.payment_methods.filter(
      (method) => method.enabled
    );

  return (
    <div
      className="mx-auto max-w-4xl px-4 py-8 md:py-10"
      dir="rtl"
    >
      <div className="mb-6">
        <p className="mb-2 text-xs tracking-[0.2em] text-[#111111]/45">
          AURA
        </p>

        <h1 className="font-editorial text-2xl md:text-3xl">
          حسابي
        </h1>

        <p className="mt-2 text-xs leading-6 text-[#111111]/60">
          معلومات حسابك وتفاصيل المتجر والخدمات.
        </p>
      </div>

      {message && (
        <p
          role="status"
          className="mb-5 border border-[#D8C8B5] bg-white px-4 py-3 text-xs"
        >
          {message}
        </p>
      )}

      <section className="relative overflow-hidden rounded-2xl border border-[#CDBDA8] bg-white shadow-[0_12px_40px_rgba(17,17,17,0.06)]">
        <div className="pointer-events-none absolute inset-1 rounded-[14px] border border-[#D8C8B5]/45" />

        <div className="relative border-b border-[#D8C8B5]/70 bg-gradient-to-l from-[#F7F4EF] to-white px-5 py-5 md:px-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[9px] font-medium tracking-[0.28em] text-[#B79B6C]">AURA</p>
              <h2 className="mt-1.5 font-editorial text-xl">معلومات الحساب</h2>
              <p className="mt-1 text-[11px] text-[#111111]/50">البيانات المرتبطة بحسابك</p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#CDBDA8] bg-white text-[10px] tracking-[0.12em] text-[#B79B6C]">A</span>
          </div>
        </div>

        <div className="relative grid md:grid-cols-2">
          <div className="border-b border-[#D8C8B5]/55 px-5 py-5 md:border-b-0 md:border-l md:px-6">
            <p className="text-[10px] tracking-[0.08em] text-[#111111]/40">الاسم</p>
            <p className="mt-2 text-sm font-medium">{data.profile.name || "غير مضاف"}</p>
          </div>

          <div className="border-b border-[#D8C8B5]/55 px-5 py-5 md:border-b-0 md:px-6">
            <p className="text-[10px] tracking-[0.08em] text-[#111111]/40">البريد الإلكتروني</p>
            <p className="mt-2 break-all text-sm font-medium" dir="ltr">{data.profile.email}</p>
          </div>

          <div className="flex items-center justify-between gap-4 bg-[#F7F4EF]/55 px-5 py-4 md:col-span-2 md:px-6">
            <div>
              <p className="text-[10px] tracking-[0.08em] text-[#111111]/40">حالة الحساب</p>
              <p className="mt-1.5 text-sm font-medium">الحساب نشط</p>
            </div>
            <span className="rounded-full border border-[#B79B6C]/50 bg-white px-3 py-1.5 text-[10px] font-medium text-[#8D7045]">نشط</span>
          </div>
        </div>
      </section>

      <section className="relative mt-6 overflow-hidden rounded-2xl border border-[#CDBDA8] bg-white shadow-[0_12px_40px_rgba(17,17,17,0.06)]">
        <div className="border-b border-[#D8C8B5] bg-[#F7F4EF] px-6 py-5 md:px-6">
          <p className="text-xs tracking-[0.16em] text-[#111111]/40">
            AURA
          </p>

          <h2 className="mt-1 font-editorial text-xl">
            معلومات المتجر
          </h2>
        </div>

        <AccountSection
          title="التسوق"
          defaultOpen={false}
        >
          <div className="grid gap-x-10 md:grid-cols-2">
            <div>
              <AccountLink href="/store/men">
                المجموعة الرجالية
              </AccountLink>

              <AccountLink href="/store/women">
                المجموعة النسائية
              </AccountLink>
            </div>

            <div>
              <AccountLink
                href={`/store/${genderSlug}/products?collection=new-arrivals`}
              >
                وصل حديثًا
              </AccountLink>

              <AccountLink
                href={`/store/${genderSlug}/products?collection=bestsellers`}
              >
                الأكثر طلبًا
              </AccountLink>
            </div>
          </div>
        </AccountSection>

        <AccountSection
          title="المساعدة"
          defaultOpen={false}
        >
          <div className="grid gap-x-10 md:grid-cols-2">
            <div>
              <AccountLink href="/info/contact">
                تواصل معنا
              </AccountLink>

              <AccountLink href="/info/shipping">
                الشحن والتوصيل
              </AccountLink>

              <AccountLink href="/info/faq">
                الأسئلة الشائعة
              </AccountLink>
            </div>

            <div>
              <AccountLink href="/info/privacy">
                سياسة الخصوصية
              </AccountLink>

              {settings.return_policy && (
                <AccountLink href="/info/returns">
                  سياسة الاستبدال والاسترجاع
                </AccountLink>
              )}
            </div>
          </div>
        </AccountSection>

        <AccountSection
          title="تواصل معنا"
          defaultOpen={false}
        >
          <div className="space-y-4">
            <div>
              <p className="text-xs text-[#111111]/45">
                الهاتف
              </p>

              <a
                href={phoneHref}
                className="mt-2 block text-sm transition-opacity hover:opacity-60"
                dir="ltr"
              >
                {phoneDisplay}
              </a>
            </div>

            <div>
              <p className="text-xs text-[#111111]/45">
                البريد الإلكتروني
              </p>

              <a
                href={`mailto:${emailDisplay}`}
                className="mt-2 block break-all text-sm transition-opacity hover:opacity-60"
                dir="ltr"
              >
                {emailDisplay}
              </a>
            </div>

            <div>
              <p className="text-xs text-[#111111]/45">
                العنوان
              </p>

              <p className="mt-2 text-sm leading-7">
                {addressDisplay}
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              {phoneDisplay !== "غير متوفر" && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="border border-[#D8C8B5] px-4 py-2.5 text-xs transition-colors hover:bg-[#F7F4EF]"
                >
                  واتساب
                </a>
              )}

              {settings.instagram_url && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noreferrer"
                  className="border border-[#D8C8B5] px-4 py-2.5 text-xs transition-colors hover:bg-[#F7F4EF]"
                >
                  إنستغرام
                </a>
              )}

              {settings.tiktok_url && (
                <a
                  href={settings.tiktok_url}
                  target="_blank"
                  rel="noreferrer"
                  className="border border-[#D8C8B5] px-4 py-2.5 text-xs transition-colors hover:bg-[#F7F4EF]"
                >
                  تيك توك
                </a>
              )}
            </div>
          </div>
        </AccountSection>

        <AccountSection
          title="عن AURA"
          defaultOpen={false}
        >
          <div className="space-y-4">
            <div>
              <p className="text-lg font-editorial">
                {settings.store_name}
              </p>

              {settings.tagline && (
                <p className="mt-2 text-sm text-[#B79B6C]">
                  {settings.tagline}
                </p>
              )}

              {settings.secondary_tagline && (
                <p className="mt-2 text-sm leading-7 text-[#111111]/60">
                  {settings.secondary_tagline}
                </p>
              )}
            </div>

            {settings.store_info && (
              <div>
                <p className="mb-2 text-xs text-[#111111]/45">
                  عن المتجر
                </p>

                <p className="whitespace-pre-line text-sm leading-8 text-[#111111]/70">
                  {settings.store_info}
                </p>
              </div>
            )}

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <p className="text-xs text-[#111111]/45">
                  الدولة
                </p>

                <p className="mt-2 text-sm">
                  العراق
                </p>
              </div>

              <div>
                <p className="text-xs text-[#111111]/45">
                  العملة
                </p>

                <p className="mt-2 text-sm">
                  {settings.currency_symbol || "د.ع"}
                </p>
              </div>
            </div>
          </div>
        </AccountSection>

        <AccountSection
          title="الشحن والتوصيل"
          defaultOpen={false}
        >
          <div className="space-y-4">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <p className="text-xs text-[#111111]/45">
                  الشحن المجاني
                </p>

                <p className="mt-2 text-sm">
                  عند الطلب بقيمة{" "}
                  {settings.free_shipping_threshold_iqd.toLocaleString(
                    "ar-IQ"
                  )}{" "}
                  {settings.currency_symbol || "د.ع"} أو أكثر
                </p>
              </div>

              <div>
                <p className="text-xs text-[#111111]/45">
                  رسوم الشحن
                </p>

                <p className="mt-2 text-sm">
                  {settings.shipping_fee_iqd.toLocaleString(
                    "ar-IQ"
                  )}{" "}
                  {settings.currency_symbol || "د.ع"}
                </p>
              </div>
            </div>

            {settings.shipping_policy && (
              <div>
                <p className="mb-2 text-xs text-[#111111]/45">
                  سياسة الشحن
                </p>

                <p className="whitespace-pre-line text-sm leading-8 text-[#111111]/70">
                  {settings.shipping_policy}
                </p>
              </div>
            )}
          </div>
        </AccountSection>

        <AccountSection
          title="طرق الدفع"
          defaultOpen={false}
        >
          {enabledPaymentMethods.length > 0 ? (
            <div className="divide-y divide-[#D8C8B5]/50">
              {enabledPaymentMethods.map((method) => (
                <div
                  key={method.id}
                  className="py-4 first:pt-0 last:pb-0"
                >
                  <p className="text-sm font-medium">
                    {method.name}
                  </p>

                  {method.description && (
                    <p className="mt-1 text-xs leading-6 text-[#111111]/55">
                      {method.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#111111]/55">
              لا توجد طرق دفع متاحة حاليًا.
            </p>
          )}
        </AccountSection>

        <AccountSection
          title="الأسئلة الشائعة"
          defaultOpen={false}
        >
          {settings.faqs.length > 0 ? (
            <div className="space-y-4">
              {settings.faqs.map((faq, index) => (
                <div
                  key={`${faq.question}-${index}`}
                  className="border-b border-[#D8C8B5]/50 pb-5 last:border-b-0 last:pb-0"
                >
                  <p className="text-sm font-medium">
                    {faq.question}
                  </p>

                  <p className="mt-2 whitespace-pre-line text-sm leading-7 text-[#111111]/60">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#111111]/55">
              لا توجد أسئلة شائعة مضافة حاليًا.
            </p>
          )}
        </AccountSection>

        <AccountSection
          title="الخصوصية والسياسات"
          defaultOpen={false}
        >
          <div className="space-y-5">
            {settings.privacy_policy && (
              <div>
                <p className="mb-2 text-xs text-[#111111]/45">
                  سياسة الخصوصية
                </p>

                <p className="whitespace-pre-line text-sm leading-8 text-[#111111]/70">
                  {settings.privacy_policy}
                </p>
              </div>
            )}

            {settings.return_policy && (
              <div>
                <p className="mb-2 text-xs text-[#111111]/45">
                  سياسة الاستبدال والاسترجاع
                </p>

                <p className="whitespace-pre-line text-sm leading-8 text-[#111111]/70">
                  {settings.return_policy}
                </p>
              </div>
            )}
          </div>
        </AccountSection>
      </section>

      <div className="mt-6 flex justify-end">
        <button
          onClick={logout}
          disabled={busy}
          className="border border-[#111111] px-6 py-3 text-sm transition-opacity disabled:opacity-50"
        >
          {busy
            ? "جاري تسجيل الخروج..."
            : "تسجيل الخروج"}
        </button>
      </div>
    </div>
  );
}