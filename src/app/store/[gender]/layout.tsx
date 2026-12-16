import React from "react";
import { notFound } from "next/navigation";
import { withDbClient } from "@/db";
import {
  getCategoriesByGender,
  getGenderBySlug,
  getGenders,
  getStoreSettings,
} from "@/lib/store-queries";
import { StoreProvider } from "@/components/store/StoreProvider";
import { StoreHeader } from "@/components/store/StoreHeader";
import { CartDrawer } from "@/components/store/CartDrawer";
import { SearchModal } from "@/components/store/SearchModal";
import { StoreFooter } from "@/components/store/StoreFooter";

export default async function GenderStoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ gender: string }>;
}) {
  const { gender: genderSlug } = await params;

  const result = await withDbClient(async (db) => {
    const activeGender = await getGenderBySlug(genderSlug, db);
    if (!activeGender) return null;

    const [settings, genders, categories] = await Promise.all([
      getStoreSettings(db),
      getGenders(db),
      getCategoriesByGender(activeGender.id, db),
    ]);

    return { activeGender, settings, genders, categories };
  });

  if (!result) {
    notFound();
  }

  const { activeGender, settings, genders, categories } = result;

  return (
    <StoreProvider genderSlug={activeGender.slug}>
      <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#111111]">
        <StoreHeader
          genderSlug={activeGender.slug}
          genders={genders}
          categories={categories}
          storeName={settings.store_name}
          logoUrl={settings.logo_url}
          freeShippingThreshold={settings.free_shipping_threshold_iqd}
        />
        <main className="flex-1 pb-20 lg:pb-0">{children}</main>
        <StoreFooter settings={settings} genderSlug={activeGender.slug} />
        <CartDrawer />
        <SearchModal />
      </div>
    </StoreProvider>
  );
}
