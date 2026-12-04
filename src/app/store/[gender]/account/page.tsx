import { CustomerAccount } from "@/components/store/CustomerAccount";
import { CUSTOMER_ACCOUNT_VISIBLE } from "@/lib/customer-account-visibility";
import { getRenderStoreSettings } from "@/lib/store-render-queries";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function CustomerAccountPage({ params }: { params: Promise<{ gender: string }> }) {
  if (!CUSTOMER_ACCOUNT_VISIBLE) notFound();
  const { gender } = await params;
  const settings = await getRenderStoreSettings();
  return <CustomerAccount settings={settings} genderSlug={gender} />;
}
