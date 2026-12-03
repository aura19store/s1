import { NextResponse } from 'next/server';
import { queryAll, queryOne } from '@/db';
import { getCustomerUser } from '@/lib/customer-auth';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ orderNumber: string }> }) {
  try {
    const user = await getCustomerUser();
    if (!user) return NextResponse.json({ error: 'يرجى تسجيل الدخول.' }, { status: 401 });
    const { orderNumber } = await context.params;
    if (!orderNumber || orderNumber.length > 80) return NextResponse.json({ error: 'الطلب غير صالح.' }, { status: 400 });
    const order = await queryOne<any>(`SELECT o.id, o.order_number, o.customer_name, o.customer_phone, o.customer_email, o.governorate, o.city, o.address, o.notes, o.payment_method, o.payment_status, o.currency_code, o.subtotal_iqd, o.discount_iqd, o.shipping_iqd, o.total_iqd, o.status, o.created_at, o.updated_at FROM orders o JOIN customer_account_orders ao ON ao.order_id = o.id WHERE ao.auth_user_id = ? AND o.order_number = ?`, user.id, orderNumber);
    if (!order) return NextResponse.json({ error: 'الطلب غير موجود.' }, { status: 404 });
    const items = await queryAll<any>(`SELECT product_name, product_sku, product_image, variant_label, quantity, unit_price_iqd, total_price_iqd FROM order_items WHERE order_id = ? ORDER BY id ASC`, order.id);
    return NextResponse.json({ order, items }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'تعذر تحميل تفاصيل الطلب.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
