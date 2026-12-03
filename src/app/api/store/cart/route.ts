import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runTransaction, withDbClient, type DbClient } from "@/db";
import { ensureGuestSessionToken, getGuestSessionToken } from "@/lib/auth";
import { calculateShippingIQD, computeProductPricing, getActivePromotions } from "@/lib/pricing";
import { getStoreSettings } from "@/lib/store-queries";
import { getCustomerUser } from "@/lib/customer-auth";

export interface CartItemResponse {
  id: number;
  productId: number;
  slug: string;
  genderSlug: string;
  genderName: string;
  name: string;
  sku: string;
  image: string;
  variantLabel: string;
  quantity: number;
  stockQuantity: number;
  originalPrice: number;
  unitPrice: number;
  lineTotal: number;
  hasDiscount: boolean;
  promotionName: string | null;
}

async function timeCartStage<T>(label: string, fn: () => Promise<T>): Promise<T> {
  const start = performance.now();
  try {
    return await fn();
  } finally {
    console.info(label, Math.round(performance.now() - start));
  }
}

async function buildCartResponse(sessionToken: string | null, db: DbClient, knownCartId?: number) {
  return timeCartStage("CART_BUILD_RESPONSE_MS", () => buildCartResponseInner(sessionToken, db, knownCartId));
}

async function buildCartResponseInner(sessionToken: string | null, db: DbClient, knownCartId?: number) {
  const settings = await timeCartStage("CART_DB_SETTINGS_MS", () => getStoreSettings(db));
  if (!sessionToken) {
    return {
      guestToken: null as string | null,
      items: [] as CartItemResponse[],
      itemCount: 0,
      subtotalIqd: 0,
      discountIqd: 0,
      shippingIqd: 0,
      totalIqd: 0,
      freeShippingThresholdIqd: settings.free_shipping_threshold_iqd,
      shippingFeeIqd: settings.shipping_fee_iqd,
      remainingForFreeShipping: settings.free_shipping_threshold_iqd,
    };
  }

  const cart = knownCartId === undefined
    ? await db.queryOne<{ id: number }>(`SELECT id FROM carts WHERE session_token = ?`, sessionToken)
    : { id: knownCartId };
  if (!cart) {
    return {
      guestToken: sessionToken,
      items: [] as CartItemResponse[],
      itemCount: 0,
      subtotalIqd: 0,
      discountIqd: 0,
      shippingIqd: 0,
      totalIqd: 0,
      freeShippingThresholdIqd: settings.free_shipping_threshold_iqd,
      shippingFeeIqd: settings.shipping_fee_iqd,
      remainingForFreeShipping: settings.free_shipping_threshold_iqd,
    };
  }

  const [rows, promos] = await Promise.all([
    timeCartStage("CART_DB_ROWS_MS", () => db.queryAll<{
      ci_id: number;
      product_id: number;
      variant_label: string;
      quantity: number;
      slug: string;
      gender_slug: string;
      gender_name: string;
      name: string;
      sku: string;
      gender_id: number;
      category_id: number | null;
      price_iqd: number;
      discount_price_iqd: number | null;
      stock_quantity: number;
      status: string;
      primary_image: string | null;
    }>(
      `SELECT ci.id as ci_id, ci.product_id, ci.variant_label, ci.quantity,
              p.slug, g.slug as gender_slug, g.name as gender_name, p.name, p.sku, p.gender_id, p.category_id,
              p.price_iqd, p.discount_price_iqd, p.stock_quantity, p.status,
              (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) as primary_image
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN genders g ON g.id = p.gender_id
       WHERE ci.cart_id = ? AND p.status = 'active'
       ORDER BY ci.id DESC`,
      cart.id
    )),
    timeCartStage("CART_DB_PROMOTIONS_MS", () => getActivePromotions(db)),
  ]);
  let originalSubtotal = 0;
  let subtotalIqd = 0;
  let itemCount = 0;

  const items: CartItemResponse[] = rows.map((r) => {
    const pricing = computeProductPricing(
      {
        id: r.product_id,
        gender_id: r.gender_id,
        category_id: r.category_id,
        price_iqd: r.price_iqd,
        discount_price_iqd: r.discount_price_iqd,
      },
      promos
    );
    const qty = Math.min(Math.max(1, r.quantity), Math.max(1, r.stock_quantity));
    const lineTotal = pricing.finalPrice * qty;
    originalSubtotal += pricing.originalPrice * qty;
    subtotalIqd += lineTotal;
    itemCount += qty;

    return {
      id: r.ci_id,
      productId: r.product_id,
      slug: r.slug,
      genderSlug: r.gender_slug,
      genderName: r.gender_name,
      name: r.name,
      sku: r.sku,
      image: r.primary_image || "/images/brand-story.jpg",
      variantLabel: r.variant_label,
      quantity: qty,
      stockQuantity: r.stock_quantity,
      originalPrice: pricing.originalPrice,
      unitPrice: pricing.finalPrice,
      lineTotal,
      hasDiscount: pricing.hasDiscount,
      promotionName: pricing.promotionName,
    };
  });

  const discountIqd = Math.max(0, originalSubtotal - subtotalIqd);
  const shippingIqd = calculateShippingIQD(
    subtotalIqd,
    settings.free_shipping_threshold_iqd,
    settings.shipping_fee_iqd
  );
  const totalIqd = subtotalIqd + shippingIqd;
  const remainingForFreeShipping = Math.max(
    0,
    settings.free_shipping_threshold_iqd - subtotalIqd
  );

  return {
    guestToken: sessionToken,
    items,
    itemCount,
    subtotalIqd,
    discountIqd,
    shippingIqd,
    totalIqd,
    freeShippingThresholdIqd: settings.free_shipping_threshold_iqd,
    shippingFeeIqd: settings.shipping_fee_iqd,
    remainingForFreeShipping,
  };
}

export async function GET() {
  const token = await getGuestSessionToken();
  return withDbClient(async (db) => NextResponse.json(await buildCartResponse(token, db)));
}

const addSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(20).default(1),
  variantLabel: z.string().max(120).optional().default(""),
});

export async function POST(request: NextRequest) {
  const account = await getCustomerUser();
  if (!account) {
    return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً للتسوق." }, { status: 401 });
  }

  const routeStart = performance.now();
  try {
    const body = await request.json();
    const parsed = addSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "بيانات المنتج غير صالحة." },
        { status: 400 }
      );
    }

    const { productId, quantity, variantLabel } = parsed.data;
    return await runTransaction(async (db) => {
      const product = await timeCartStage("CART_DB_PRODUCT_MS", () => db.queryOne<{
        id: number;
        status: string;
        stock_quantity: number;
      }>(`SELECT id, status, stock_quantity FROM products WHERE id = ?`, productId));

      if (!product || product.status !== "active") {
        return NextResponse.json(
          { error: "هذا المنتج غير متوفر حاليًا." },
          { status: 404 }
        );
      }
      if (product.stock_quantity <= 0) {
        return NextResponse.json(
          { error: "عذرًا، نفدت كمية هذا المنتج من المخزون." },
          { status: 400 }
        );
      }

      const token = await ensureGuestSessionToken();
      const cart = await timeCartStage("CART_DB_CART_MS", async () => {
        let result = await db.queryOne<{ id: number }>(
          `SELECT id FROM carts WHERE session_token = ?`, token
        );
        if (!result) {
          const ins = await db.execute(`INSERT INTO carts (session_token) VALUES (?)`, token);
          result = { id: ins.lastInsertRowid };
        }
        return result;
      });

      const existing = await timeCartStage("CART_DB_ITEM_MS", () => db.queryOne<{ id: number; quantity: number }>(
        `SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? AND variant_label = ?`,
        cart.id,
        productId,
        variantLabel
      ));

      await timeCartStage("CART_DB_WRITE_MS", async () => {
        if (existing) {
          const nextQty = Math.min(
            product.stock_quantity,
            existing.quantity + quantity
          );
          await db.execute(
            `UPDATE cart_items SET quantity = ? WHERE id = ?`,
            nextQty,
            existing.id
          );
        } else {
          const safeQty = Math.min(product.stock_quantity, quantity);
          await db.execute(
            `INSERT INTO cart_items (cart_id, product_id, variant_label, quantity) VALUES (?, ?, ?, ?)`,
            cart.id,
            productId,
            variantLabel,
            safeQty
          );
        }
      });

      return NextResponse.json({
        message: "تمت إضافة المنتج إلى السلة بنجاح.",
        cart: await buildCartResponse(token, db, cart.id),
      });
    }, { measureCartConnection: true });
  } catch (err) {
    console.error("Cart POST error:", err);
    return NextResponse.json(
      { error: "تعذر إضافة المنتج إلى السلة." },
      { status: 500 }
    );
  } finally {
    console.info("CART_ROUTE_TOTAL_MS", Math.round(performance.now() - routeStart));
  }
}

const patchSchema = z.object({
  itemId: z.number().int().positive(),
  quantity: z.number().int().min(0).max(50),
});

export async function PATCH(request: NextRequest) {
  try {
    const token = await getGuestSessionToken();
    if (!token) {
      return NextResponse.json({ error: "السلة فارغة." }, { status: 400 });
    }
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "الكمية غير صالحة." }, { status: 400 });
    }

    return await withDbClient(async (db) => {
      const cart = await db.queryOne<{ id: number }>(
        `SELECT id FROM carts WHERE session_token = ?`,
        token
      );
      if (!cart) {
        return NextResponse.json({ error: "السلة غير موجودة." }, { status: 404 });
      }

      const item = await db.queryOne<{ id: number; product_id: number }>(
        `SELECT id, product_id FROM cart_items WHERE id = ? AND cart_id = ?`,
        parsed.data.itemId,
        cart.id
      );
      if (!item) {
        return NextResponse.json(
          { error: "العنصر غير موجود في السلة." },
          { status: 404 }
        );
      }

      if (parsed.data.quantity === 0) {
        await db.execute(`DELETE FROM cart_items WHERE id = ?`, item.id);
      } else {
        const prod = await db.queryOne<{ stock_quantity: number }>(
          `SELECT stock_quantity FROM products WHERE id = ?`,
          item.product_id
        );
        const maxStock = prod?.stock_quantity ?? 1;
        const safeQty = Math.min(maxStock, parsed.data.quantity);
        await db.execute(
          `UPDATE cart_items SET quantity = ? WHERE id = ?`,
          safeQty,
          item.id
        );
      }

      return NextResponse.json({
        message: "تم تحديث السلة.",
        cart: await buildCartResponse(token, db, cart.id),
      });
    });
  } catch (err) {
    console.error("Cart PATCH error:", err);
    return NextResponse.json(
      { error: "تعذر تحديث الكمية." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const token = await getGuestSessionToken();
    return await withDbClient(async (db) => {
      if (!token) {
        return NextResponse.json({ deleted: true });
      }
      const cart = await db.queryOne<{ id: number }>(
        `SELECT id FROM carts WHERE session_token = ?`,
        token
      );
      if (!cart) {
        return NextResponse.json({ deleted: true, guestToken: token });
      }

      const itemId = request.nextUrl.searchParams.get("itemId");
      if (itemId) {
        await db.execute(
          `DELETE FROM cart_items WHERE id = ? AND cart_id = ?`,
          Number(itemId),
          cart.id
        );
      } else {
        await db.execute(`DELETE FROM cart_items WHERE cart_id = ?`, cart.id);
      }

      return NextResponse.json({
        message: "تم الحذف من السلة.",
        deleted: true, guestToken: token,
      });
    });
  } catch (err) {
    console.error("Cart DELETE error:", err);
    return NextResponse.json(
      { error: "تعذر حذف المنتج من السلة." },
      { status: 500 }
    );
  }
}
