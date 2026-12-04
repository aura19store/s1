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
      <div className="mx-auto max-w-7xl px-3 py-8 sm:px-5 lg:px-7">
        <div className="flex flex-col items-center gap-3 text-center">
          <Link
            href={"/store/" + genderSlug}
            className="inline-block font-brand text-2xl tracking-[0.22em] text-[#F7F4EF]"
          >
            {settings.store_name}
          </Link>

          {settings.tagline && (
            <p className="text-xs font-editorial text-[#B79B6C]">
              {settings.tagline}
            </p>
          )}
        </div>

      </div>
    </footer>
  );
}
