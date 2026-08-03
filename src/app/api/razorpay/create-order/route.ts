import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getRazorpayInstance } from "@/lib/razorpay";

const bodySchema = z.object({
  lines: z
    .array(
      z.object({
        product_id: z.string().uuid(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
  shipping_address: z.object({
    full_name: z.string().min(1),
    line1: z.string().min(1),
    line2: z.string().optional(),
    city: z.string().min(1),
    state: z.string().min(1),
    postal_code: z.string().min(1),
    phone: z.string().min(1),
  }),
});

const FLAT_SHIPPING_PAISE = 9900; // ₹99 flat rate — adjust or replace with real shipping logic

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { lines, shipping_address } = parsed.data;

  const authed = createClient();
  const {
    data: { user },
  } = await authed.auth.getUser();

  // Service client bypasses RLS — safe here because we re-derive prices/stock
  // from the database ourselves rather than trusting client-sent amounts.
  const db = createServiceClient();

  const productIds = lines.map((l) => l.product_id);
  const { data: products, error: productsError } = await db
    .from("products")
    .select("id, name, price_paise, stock, is_active")
    .in("id", productIds);

  if (productsError || !products) {
    return NextResponse.json({ error: "Could not load products" }, { status: 500 });
  }

  let subtotalPaise = 0;
  const orderItems: { product_id: string; product_name: string; unit_price_paise: number; quantity: number }[] = [];

  for (const line of lines) {
    const product = products.find((p) => p.id === line.product_id);
    if (!product || !product.is_active) {
      return NextResponse.json({ error: "A product in your cart is no longer available" }, { status: 409 });
    }
    if (product.stock < line.quantity) {
      return NextResponse.json({ error: `Not enough stock for ${product.name}` }, { status: 409 });
    }
    subtotalPaise += product.price_paise * line.quantity;
    orderItems.push({
      product_id: product.id,
      product_name: product.name,
      unit_price_paise: product.price_paise,
      quantity: line.quantity,
    });
  }

  const totalPaise = subtotalPaise + FLAT_SHIPPING_PAISE;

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
    .select()
    .single();

  if (orderError || !order) {
    return NextResponse.json({ error: "Could not create order" }, { status: 500 });
  }

  await db.from("order_items").insert(
    orderItems.map((item) => ({ ...item, order_id: order.id }))
  );

  const razorpay = getRazorpayInstance();
  const rzpOrder = await razorpay.orders.create({
    amount: totalPaise,
    currency: "INR",
    receipt: order.id,
    notes: { internal_order_id: order.id },
  });

  await db.from("orders").update({ razorpay_order_id: rzpOrder.id }).eq("id", order.id);

  return NextResponse.json({
    orderId: order.id,
    razorpayOrderId: rzpOrder.id,
    amount: totalPaise,
    currency: "INR",
    keyId: process.env.RAZORPAY_KEY_ID,
  });
}
