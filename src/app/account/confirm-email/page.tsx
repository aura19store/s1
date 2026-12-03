"use client";

import { useEffect, useState } from "react";
import { notFound } from "next/navigation";

import { CUSTOMER_ACCOUNT_VISIBLE, } from "@/lib/customer-account-visibility";

export default function ConfirmEmailPage() {
  if (!CUSTOMER_ACCOUNT_VISIBLE) return notFound();
  return <ConfirmForm />;
}

function ConfirmForm() {
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(location.hash.slice(1));
    const accessToken = params.get("access_token");
    const refreshToken = params.get('refresh_token');
    const type = params.get("type");

    history.replaceState(null, "", location.pathname);

    if (type !== "signup" || !accessToken || !refreshToken) {
      setBusy(false);
      setError("The email confirmation link is invalid or expired.");
      return;
    }

    fetch("/api/store/customer/auth/confirm-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken, refreshToken }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not confirm email");
      })
      .then(() => {
        window.location.assign("/");
      })
      .catch((error) => {
        setError(error instanceof Error ? error.message : "Could not confirm email");
        setBusy(false);
      });
  }, []);

  return (
    <main dir="rtl"
      style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "20px", textAlign: "center" }}
    >
      <h1>Email confirmation</h1>
      <p>{busy ? "Confirming your email..." : error ? error : "Email confirmation successful."}</p>
    </main>
  );
}
