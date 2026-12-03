import { CustomerOrders } from "@/components/store/CustomerOrders";

export default async function Page({ params }: { params: Promise<{ gender: string }> }) {
  const { gender } = await params;
  return <CustomerOrders gender={gender} />;
}
