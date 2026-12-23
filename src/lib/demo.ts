import { FLAT_SHIPPING_PAISE } from "@/lib/constants";
import type { Category, Order, OrderItem, OrderStatus, Product, ShippingAddress } from "@/lib/types";

// Sample data for demo mode (see isDemoMode in env.ts). All names, addresses
// and orders are made up.

export const demoCategories: Category[] = [
  { id: "accessories", name: "Accessories", slug: "accessories" },
  { id: "apparel", name: "Apparel", slug: "apparel" },
  { id: "home-goods", name: "Home Goods", slug: "home-goods" },
];

function product(
  slug: string,
  name: string,
  category: string,
  rupees: number,
  stock: number,
  description: string,
  compareAtRupees?: number
): Product {
  return {
    id: slug,
    slug,
    name,
    description,
    price_paise: rupees * 100,
    compare_at_price_paise: compareAtRupees ? compareAtRupees * 100 : null,
    category_id: category,
    images: [`/demo/${slug}.svg`],
    stock,
    is_active: true,
    created_at: "2026-12-01T06:00:00Z",
    updated_at: "2026-12-01T06:00:00Z",
  };
}

export const demoProducts: Product[] = [
  product("linen-shirt", "Linen Shirt", "apparel", 2499, 12, "Washed linen with a relaxed collar. Light enough for May, easy to layer in December.", 2999),
  product("clay-mug", "Clay Mug", "home-goods", 599, 24, "Hand-thrown terracotta with a cream glaze. Holds 300 ml."),
  product("canvas-tote", "Canvas Tote", "accessories", 899, 18, "Heavy cotton canvas with long handles and an inside pocket."),
  product("brass-lamp", "Brass Table Lamp", "home-goods", 4299, 5, "A solid brass stem under a moss-green shade. Takes a standard B22 bulb.", 4999),
  product("wool-scarf", "Wool Scarf", "apparel", 1299, 9, "Soft merino wool in deep moss, finished with a hand-knotted fringe."),
  product("leather-journal", "Leather Journal", "accessories", 1149, 15, "Refillable cover with 192 unlined pages that take fountain pen ink well."),
  product("stoneware-vase", "Stoneware Vase", "home-goods", 1899, 3, "Two-tone stoneware, glazed inside so it holds water."),
  product("soy-candle", "Soy Candle", "home-goods", 749, 0, "Sandalwood and vetiver in slow-burning soy wax. About 40 hours."),
];

export function filterDemoProducts({ category, q }: { category?: string; q?: string }): Product[] {
  const search = q?.toLowerCase();
  return demoProducts.filter(
    (p) =>
      (!category || p.category_id === category) &&
      (!search || p.name.toLowerCase().includes(search))
  );
}

export const demoAddress: Required<ShippingAddress> = {
  full_name: "Demo Customer",
  line1: "12 Sample Street",
  line2: "",
  city: "Hyderabad",
  state: "Telangana",
  postal_code: "500001",
  phone: "9000000000",
};

type DemoOrder = Order & { items: OrderItem[] };

function order(
  id: string,
  status: OrderStatus,
  createdAt: string,
  customer: string,
  cart: [slug: string, quantity: number][]
): DemoOrder {
  const items = cart.map(([slug, quantity]) => {
    const p = demoProducts.find((candidate) => candidate.slug === slug);
    if (!p) throw new Error(`Unknown demo product: ${slug}`);
    return {
      id: `${id}-${slug}`,
      order_id: id,
      product_id: p.id,
      product_name: p.name,
      unit_price_paise: p.price_paise,
      quantity,
    };
  });
  const subtotal = items.reduce((sum, i) => sum + i.unit_price_paise * i.quantity, 0);
  return {
    id,
    user_id: null,
    status,
    subtotal_paise: subtotal,
    shipping_paise: FLAT_SHIPPING_PAISE,
    total_paise: subtotal + FLAT_SHIPPING_PAISE,
    shipping_address: { ...demoAddress, full_name: customer },
    razorpay_order_id: null,
    created_at: createdAt,
    items,
  };
}

export const demoOrders: DemoOrder[] = [
  order("d3a10004", "pending", "2026-12-21T09:15:00Z", "Sample Customer D", [["canvas-tote", 1]]),
  order("d3a10003", "paid", "2026-12-20T13:40:00Z", "Sample Customer C", [["brass-lamp", 1], ["clay-mug", 2]]),
  order("d3a10002", "shipped", "2026-12-18T07:05:00Z", "Sample Customer B", [["linen-shirt", 2]]),
  order("d3a10001", "delivered", "2026-12-12T11:30:00Z", "Sample Customer A", [["leather-journal", 1], ["wool-scarf", 1]]),
];
