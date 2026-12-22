import { describe, expect, it } from "vitest";
import { addLine, clampQuantity, parseCart, setLineQuantity, syncLines } from "@/lib/cart";
import type { CartLine } from "@/lib/types";

const mug: CartLine = {
  product_id: "mug",
  name: "Mug",
  slug: "mug",
  price_paise: 50000,
  image: null,
  quantity: 2,
  stock: 5,
};

describe("cart", () => {
  it("adds to an existing line without exceeding stock", () => {
    expect(addLine([mug], mug, 1)[0].quantity).toBe(3);
    expect(addLine([mug], mug, 10)[0].quantity).toBe(5);
  });

  it("only accepts whole quantities of at least one", () => {
    expect(clampQuantity(2.7)).toBe(2);
    expect(clampQuantity(-4)).toBe(1);
    expect(clampQuantity(NaN)).toBe(1);
    expect(setLineQuantity([mug], "mug", 99)[0].quantity).toBe(5);
  });

  it("applies new prices and flags missing products as out of stock", () => {
    const fresh = { id: "mug", name: "Mug", slug: "mug", price_paise: 60000, stock: 1, images: [] };
    expect(syncLines([mug], [fresh])[0]).toMatchObject({ price_paise: 60000, stock: 1, quantity: 2 });
    expect(syncLines([mug], [])[0].stock).toBe(0);
  });

  it("ignores damaged saved carts", () => {
    expect(parseCart("{oops")).toEqual([]);
    expect(parseCart('{"a":1}')).toEqual([]);
    expect(parseCart(JSON.stringify([mug, null, { product_id: 1 }]))).toEqual([mug]);
  });
});
