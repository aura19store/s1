import React from "react";
import Link from "next/link";
import type { StoreSettings } from "@/lib/store-queries";

export function StoreFooter({
  settings,
  genderSlug = "men",
}: {
  settings: StoreSettings;
  genderSlug?: string;
}) {
  return (
    <footer className="border-t border-[#B79B6C]/20 bg-[#111111] text-[#F7F4EF]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-5 text-center">
          <Link
            href={"/store/" + genderSlug}
            className="inline-block font-brand text-3xl tracking-[0.28em] text-[#F7F4EF]"
          >
            {settings.store_name}
          </Link>

          {settings.tagline && (
            <p className="text-sm font-editorial text-[#B79B6C]">
              {settings.tagline}
            </p>
          )}
        </div>

        <div className="mt-10 border-t border-[#F7F4EF]/10 pt-6 text-center text-xs text-[#D8C8B5]/70">
          <p>© 2026 {settings.store_name}. جميع الحقوق محفوظة.</p>
          <p className="mt-2">العراق • الدينار العراقي (د.ع)</p>
        </div>
      </div>
    </footer>
  );
}
