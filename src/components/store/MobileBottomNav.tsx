"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const pathname = usePathname();
  const isHome = pathname === `/store/${genderSlug}`;
  const isOrders = pathname.startsWith(`/store/${genderSlug}/orders`);
  const isAccount = pathname.startsWith(`/store/${genderSlug}/account`);

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-[#F7F4EF]/95 backdrop-blur-xl border-t border-[#D8C8B5]/60 pb-[env(safe-area-inset-bottom)]">
      <div className="h-[68px] grid grid-cols-5 items-center gap-1 px-2 py-1.5">
        <Link href={`/store/${genderSlug}`} className={`flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl aura-interactive transition-all ${isHome ? "bg-[#111111] text-[#F7F4EF]" : "text-[#111111]/65"}`}>
          <Home className="h-[19px] w-[19px]" strokeWidth={1.7} />
          <span className="text-[10px] font-semibold leading-none">الرئيسية</span>
        </Link>

        <button type="button" onClick={() => setSearchOpen(true)} className="flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[#111111]/65 aura-interactive transition-all">
          <Search className="h-[19px] w-[19px]" strokeWidth={1.7} />
          <span className="text-[10px] font-medium leading-none">البحث</span>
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
          <span className="text-[9px] font-medium leading-none text-[#111111]/55">القسم</span>
        </div>

        <Link href={`/store/${genderSlug}/orders`} className={`flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl aura-interactive transition-all ${isOrders ? "bg-[#111111] text-[#F7F4EF]" : "text-[#111111]/65"}`}>
          <Package className="h-[19px] w-[19px]" strokeWidth={1.7} />
          <span className="text-[10px] font-medium leading-none">طلباتي</span>
        </Link>

        {CUSTOMER_ACCOUNT_VISIBLE ? (
          <Link href={`/store/${genderSlug}/account`} className={`flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl aura-interactive transition-all ${isAccount ? "bg-[#111111] text-[#F7F4EF]" : "text-[#111111]/65"}`}>
            <UserRound className="h-[19px] w-[19px]" strokeWidth={1.7} />
            <span className="text-[10px] font-medium leading-none">حسابي</span>
          </Link>
        ) : (
          <span />
        )}
      </div>
    </nav>
  );
}
