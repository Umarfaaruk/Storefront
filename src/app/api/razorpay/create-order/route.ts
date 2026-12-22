import { NextResponse } from "next/server";
import { z } from "zod";
import { FLAT_SHIPPING_PAISE } from "@/lib/constants";
import { getRazorpayInstance } from "@/lib/razorpay";
import { createClient, createServiceClient } from "@/lib/supabase/server";

const requiredText = z.string().trim().min(1).max(200);

const bodySchema = z.object({
  lines: z
    .array(
      z.object({
        product_id: z.uuid(),
        quantity: z.number().int().positive().max(1000),
      })
    )
    .min(1)
    .max(100),
  // The total shown to the customer. Never used for pricing, only to stop
  // checkout if it no longer matches ours.
  expected_total_paise: z.number().int().nonnegative(),
  shipping_address: z.object({
    full_name: requiredText,
    line1: requiredText,
    line2: z.string().trim().max(200).optional(),
    city: requiredText,
    state: requiredText,
    postal_code: requiredText,
    phone: requiredText,
  }),
});

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return fail("Please check your cart and shipping address, then try again.", 400);
  }
  const { lines, expected_total_paise, shipping_address } = parsed.data;

  // Merge repeated products so the stock check sees the full quantity.
  const quantities = new Map<string, number>();
  for (const line of lines) {
    quantities.set(line.product_id, (quantities.get(line.product_id) ?? 0) + line.quantity);
  }

  try {
    const authed = await createClient();
    const {
      data: { user },
    } = await authed.auth.getUser();

    // The service client bypasses RLS. Safe here because prices and stock are
    // read from the database, not taken from the request.
    const db = createServiceClient();

    const { data: products, error: productsError } = await db
      .from("products")
      .select("id, name, price_paise, stock, is_active")
      .in("id", [...quantities.keys()]);
    if (productsError) throw new Error(`Loading products failed: ${productsError.message}`);

    let subtotalPaise = 0;
    const items: {
      product_id: string;
      product_name: string;
      unit_price_paise: number;
      quantity: number;
    }[] = [];

    for (const [productId, quantity] of quantities) {
      const product = products.find((p) => p.id === productId);
      if (!product || !product.is_active) {
        return fail("A product in your cart is no longer available.", 409);
      }
      if (product.stock < quantity) {
        return fail(`Not enough stock for ${product.name}.`, 409);
      }
      subtotalPaise += product.price_paise * quantity;
      items.push({
        product_id: product.id,
        product_name: product.name,
        unit_price_paise: product.price_paise,
        quantity,
      });
    }

    const totalPaise = subtotalPaise + FLAT_SHIPPING_PAISE;
    if (totalPaise !== expected_total_paise) {
      return fail("Prices have changed. Please review the new total and try again.", 409);
    }

    const { data: order, error: orderError } = await db
      .from("orders")
      .insert({
        user_id: user?.id ?? null,
        status: "pending",
        subtotal_paise: subtotalPaise,
        shipping_paise: FLAT_SHIPPING_PAISE,
        total_paise: totalPaise,
        shipping_address,
      })
      .select("id")
      .single();
    if (orderError) throw new Error(`Creating order failed: ${orderError.message}`);

    try {
      const { error: itemsError } = await db
        .from("order_items")
        .insert(items.map((item) => ({ ...item, order_id: order.id })));
      if (itemsError) throw new Error(`Saving order items failed: ${itemsError.message}`);

      const razorpayOrder = await getRazorpayInstance().orders.create({
        amount: totalPaise,
        currency: "INR",
        receipt: order.id,
        notes: { internal_order_id: order.id },
      });

      const { error: linkError } = await db
        .from("orders")
        .update({ razorpay_order_id: razorpayOrder.id })
        .eq("id", order.id);
      if (linkError) throw new Error(`Linking Razorpay order failed: ${linkError.message}`);

      return NextResponse.json({
        orderId: order.id,
        razorpayOrderId: razorpayOrder.id,
        amount: totalPaise,
        currency: "INR",
        keyId: process.env.RAZORPAY_KEY_ID,
      });
    } catch (err) {
      // The customer was never asked to pay, so don't leave it looking pending.
      await db.from("orders").update({ status: "failed" }).eq("id", order.id);
      throw err;
    }
  } catch (err) {
    console.error("create-order failed", err);
    return fail("Could not start checkout. Please try again in a moment.", 500);
  }
}
