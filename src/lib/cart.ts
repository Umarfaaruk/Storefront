import type { CartLine } from "@/lib/types";

export type NewCartLine = Omit<CartLine, "quantity">;

// Whole number, at least 1, and never more than the stock we know about.
export function clampQuantity(quantity: number, stock?: number): number {
  const whole = Number.isFinite(quantity) ? Math.max(1, Math.floor(quantity)) : 1;
  return stock === undefined ? whole : Math.min(whole, Math.max(1, stock));
}

export function addLine(lines: CartLine[], line: NewCartLine, quantity = 1): CartLine[] {
  const existing = lines.find((l) => l.product_id === line.product_id);
  if (!existing) {
    return [...lines, { ...line, quantity: clampQuantity(quantity, line.stock) }];
  }
  return lines.map((l) =>
    l.product_id === line.product_id
      ? { ...line, quantity: clampQuantity(l.quantity + quantity, line.stock) }
      : l
  );
}

export function removeLine(lines: CartLine[], productId: string): CartLine[] {
  return lines.filter((l) => l.product_id !== productId);
}

export function setLineQuantity(lines: CartLine[], productId: string, quantity: number): CartLine[] {
  return lines.map((l) =>
    l.product_id === productId ? { ...l, quantity: clampQuantity(quantity, l.stock) } : l
  );
}

type FreshProduct = {
  id: string;
  name: string;
  slug: string;
  price_paise: number;
  stock: number;
  images: string[];
};

// Applies current prices and stock. Products that no longer exist get stock 0,
// which the cart shows as unavailable.
export function syncLines(lines: CartLine[], products: FreshProduct[]): CartLine[] {
  return lines.map((l) => {
    const p = products.find((product) => product.id === l.product_id);
    if (!p) return { ...l, stock: 0 };
    return {
      ...l,
      name: p.name,
      slug: p.slug,
      price_paise: p.price_paise,
      image: p.images[0] ?? null,
      stock: p.stock,
    };
  });
}

export function parseCart(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter(
      (l): l is CartLine =>
        typeof l?.product_id === "string" &&
        typeof l?.name === "string" &&
        typeof l?.slug === "string" &&
        Number.isFinite(l?.price_paise) &&
        Number.isInteger(l?.quantity) &&
        l.quantity > 0
    );
  } catch {
    return [];
  }
}
