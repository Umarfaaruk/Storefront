import { expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/safe-redirect";

it("keeps paths on this site", () => {
  expect(safeRedirectPath("/products?category=apparel")).toBe("/products?category=apparel");
});

it.each([null, "", "https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example", "javascript:alert(1)"])(
  "rejects %j",
  (next) => expect(safeRedirectPath(next)).toBe("/account")
);
