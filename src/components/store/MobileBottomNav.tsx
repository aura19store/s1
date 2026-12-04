"use client";

import Link from "next/link";
import { Search, Home, Package, UserRound } from "lucide-react";
import { useStore } from "./StoreProvider";
import type { GenderItem } from "@/lib/store-queries";
import { CUSTOMER_ACCOUNT_VISIBLE } from "@/lib/customer-account-visibility";

export function MobileBottomNav({
  genderSlug,
  genders,
}: {
  genderSlug: string;
  genders: GenderItem[];
}) {
  const { setSearchOpen } = useStore();

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-[#F7F4EF]/95 backdrop-blur-md border-t border-[#D8C8B5]/70 pb-[env(safe-area-inset-bottom)]">
      <div className="h-16 grid grid-cols-5 items-center px-1">
        <Link href={`/store/${genderSlug}`} className="flex flex-col items-center justify-center gap-1 text-[#111111]">
          <Home className="w-5 h-5" strokeWidth={1.7} />
          <span className="text-[10px]">الرئيسية</span>
        </Link>

        <button type="button" onClick={() => setSearchOpen(true)} className="flex flex-col items-center justify-center gap-1 text-[#111111]">
          <Search className="w-5 h-5" strokeWidth={1.7} />
          <span className="text-[10px]">البحث</span>
        </button>

        <div className="flex flex-col items-center justify-center gap-1">
          <div className="flex items-center rounded-full border border-[#D8C8B5] bg-[#EFEAE2] p-0.5">
            {genders.map((g) => {
              const active = g.slug === genderSlug;
              const label =
                g.slug === "men" ? "رجالي" : g.slug === "women" ? "نسائي" : g.name;
              return (
                <Link
                  key={g.id}
                  href={`/store/${g.slug}`}
                  className={`px-2 py-1 rounded-full text-[9px] font-semibold ${
                    active
                      ? "bg-[#111111] text-[#F7F4EF]"
                      : "text-[#111111]/70"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </div>
          <span className="text-[10px]">القسم</span>
        </div>

        <Link href={`/store/${genderSlug}/orders`} className="flex flex-col items-center justify-center gap-1 text-[#111111]">
          <Package className="w-5 h-5" strokeWidth={1.7} />
          <span className="text-[10px]">طلباتي</span>
        </Link>

        {CUSTOMER_ACCOUNT_VISIBLE ? (
          <Link href={`/store/${genderSlug}/account`} className="flex flex-col items-center justify-center gap-1 text-[#111111]">
            <UserRound className="w-5 h-5" strokeWidth={1.7} />
            <span className="text-[10px]">حسابي</span>
          </Link>
        ) : (
          <span />
        )}
      </div>
    </nav>
  );
}
