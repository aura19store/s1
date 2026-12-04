"use client";

import React, { useCallback, useEffect, useState } from "react";

interface AccountData {
  profile: {
    email: string;
    name: string;
  };
}

export function CustomerAccount() {
  const [data, setData] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"login" | "register" | "forgot-password">(
    "login"
  );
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
        className="mx-auto max-w-5xl px-6 py-20 text-sm"
        dir="rtl"
      >
        جاري تحميل الحساب...
      </div>
    );
  }

  if (!data) {
    return (
      <div
        className="mx-auto max-w-md px-6 py-16"
        dir="rtl"
      >
        <h1 className="mb-3 font-editorial text-3xl">
          حسابي
        </h1>

        <p className="mb-7 text-sm text-[#111111]/65">
          سجّل الدخول للوصول إلى حسابك.
        </p>

        <form
          onSubmit={submit}
          className="space-y-4 border border-[#D8C8B5] bg-white p-6"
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
              className="w-full border border-[#111111] bg-white p-3 text-sm disabled:opacity-50"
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
                className="mt-2 w-full border border-[#D8C8B5] p-3"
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
              className="mt-2 w-full border border-[#D8C8B5] p-3"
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
                className="mt-2 w-full border border-[#D8C8B5] p-3"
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
            className="w-full bg-[#111111] p-3 text-sm text-[#F7F4EF] disabled:opacity-50"
          >
            {mode === "login"
              ? "تسجيل الدخول"
              : mode === "register"
                ? "إنشاء حساب"
                : "إرسال رابط الاستعادة"}
          </button>

          <div className="flex flex-wrap gap-4 text-xs underline">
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

  return (
    <div
      className="mx-auto max-w-4xl px-6 py-16"
      dir="rtl"
    >
      <div className="mb-8">
        <p className="mb-2 text-xs tracking-[0.2em] text-[#111111]/45">
          AURA
        </p>

        <h1 className="font-editorial text-4xl md:text-5xl">
          حسابي
        </h1>

        <p className="mt-3 text-sm leading-7 text-[#111111]/60">
          معلومات حسابك وتفاصيله الشخصية.
        </p>
      </div>

      {message && (
        <p
          role="status"
          className="mb-6 border border-[#D8C8B5] bg-white px-5 py-4 text-sm"
        >
          {message}
        </p>
      )}

      <section className="overflow-hidden border border-[#D8C8B5] bg-white">
        <div className="border-b border-[#D8C8B5] bg-[#F7F4EF] px-6 py-5 md:px-8">
          <h2 className="font-editorial text-2xl">
            معلومات الحساب
          </h2>

          <p className="mt-1 text-xs text-[#111111]/55">
            البيانات المرتبطة بحسابك
          </p>
        </div>

        <div className="divide-y divide-[#D8C8B5]/60">
          <div className="px-6 py-6 md:px-8">
            <p className="text-xs text-[#111111]/45">
              الاسم
            </p>

            <p className="mt-2 text-base">
              {data.profile.name || "غير مضاف"}
            </p>
          </div>

          <div className="px-6 py-6 md:px-8">
            <p className="text-xs text-[#111111]/45">
              البريد الإلكتروني
            </p>

            <p
              className="mt-2 break-all text-base"
              dir="ltr"
            >
              {data.profile.email}
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 px-6 py-6 md:px-8">
            <div>
              <p className="text-xs text-[#111111]/45">
                حالة الحساب
              </p>

              <p className="mt-2 text-base">
                الحساب نشط
              </p>
            </div>

            <span className="border border-[#D8C8B5] px-3 py-1.5 text-xs">
              نشط
            </span>
          </div>
        </div>
      </section>

      <div className="mt-6 flex justify-end">
        <button
          onClick={logout}
          disabled={busy}
          className="border border-[#111111] px-6 py-3 text-sm transition-opacity disabled:opacity-50"
        >
          {busy ? "جاري تسجيل الخروج..." : "تسجيل الخروج"}
        </button>
      </div>
    </div>
  );
}