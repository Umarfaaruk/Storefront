// ₹99 flat rate. Shared by the checkout page and the create-order API route so
// the total the customer sees always matches the total they are charged.
export const FLAT_SHIPPING_PAISE = 9900;

// Header links. Keep the slugs in sync with the `categories` table.
export const NAV_LINKS = [
  { href: "/products", label: "All Goods" },
  { href: "/products?category=apparel", label: "Apparel" },
  { href: "/products?category=home-goods", label: "Home Goods" },
  { href: "/products?category=accessories", label: "Accessories" },
];
