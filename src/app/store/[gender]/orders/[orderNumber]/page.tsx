import { CustomerOrderDetail } from "@/components/store/CustomerOrderDetail";

export default async function Page({ params }: { params: Promise<{ gender: string; orderNumber: string }> }) {
  const { gender, orderNumber } = await params;
  return <CustomerOrderDetail gender={gender} orderNumber={orderNumber} />;
}
