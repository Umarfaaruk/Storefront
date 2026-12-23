import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { demoCategories, demoOrders, demoProducts, filterDemoProducts } from "@/lib/demo";

it("gives every sample product a real category and image", () => {
  const categoryIds = demoCategories.map((c) => c.id);
  for (const p of demoProducts) {
    expect(categoryIds).toContain(p.category_id);
    for (const image of p.images) {
      expect(existsSync(new URL(`../public${image}`, import.meta.url)), image).toBe(true);
    }
  }
});

it("filters by category and name", () => {
  expect(filterDemoProducts({ category: "apparel" }).map((p) => p.slug)).toEqual(["linen-shirt", "wool-scarf"]);
  expect(filterDemoProducts({ q: "MUG" }).map((p) => p.slug)).toEqual(["clay-mug"]);
});

it("has sample orders that add up", () => {
  for (const o of demoOrders) {
    const items = o.items.reduce((sum, i) => sum + i.unit_price_paise * i.quantity, 0);
    expect(o.total_paise).toBe(items + o.shipping_paise);
  }
});
