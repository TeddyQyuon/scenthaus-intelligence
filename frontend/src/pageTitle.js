const SITE = "SCENTHAUS";
const TITLES = {
  shop: "The collection",
  quiz: "Find my scent",
  wishlist: "Saved scents",
  cart: "Your bag",
  checkout: "Checkout",
  "checkout/success": "Order status",
  "checkout/cancelled": "Checkout cancelled",
  "checkout/cancel": "Checkout cancelled",
  account: "Your account",
  privacy: "Privacy",
  intelligence: "How it works",
};

// The product page replaces its fallback with the fragrance name once loaded.
export function pageTitle(pathname) {
  const path = pathname.replace(/^\/+|\/+$/g, "");
  if (!path) return `${SITE} — The art of finding you`;
  const [section] = path.split("/");
  const label = TITLES[path] ||
    { product: "Fragrance", orders: "Your order", admin: "Dashboard" }[section] ||
    "Page not found";
  return `${label} · ${SITE}`;
}
