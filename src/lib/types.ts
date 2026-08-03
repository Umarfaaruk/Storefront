export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price_paise: number;
  compare_at_price_paise: number | null;
  category_id: string | null;
  images: string[];
  stock: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type CartLine = {
  product_id: string;
  name: string;
  slug: string;
  price_paise: number;
  image: string | null;
  quantity: number;
};

export type Order = {
  id: string;
  user_id: string | null;
  status: "pending" | "paid" | "failed" | "shipped" | "delivered" | "cancelled";
  subtotal_paise: number;
  shipping_paise: number;
  total_paise: number;
  shipping_address: ShippingAddress | null;
  razorpay_order_id: string | null;
  created_at: string;
};

export type ShippingAddress = {
  full_name: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postal_code: string;
  phone: string;
};

// Formats a paise integer as an INR display string, e.g. 149900 -> "₹1,499.00"
export function formatPaise(paise: number): string {
  return (paise / 100).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  });
}
