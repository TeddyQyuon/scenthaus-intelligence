import { test, expect } from "@playwright/test";
import products from "../src/featured.json" with { type: "json" };

test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const data = {
      "/api/auth/session": { user: { role: "guest", consent: false }, csrf: "demo" },
      "/api/products": { products, brands: products.map((p) => p.brand) },
      "/api/cart": { items: [], total: 0 },
      "/api/wishlist": { products: [] },
    };
    return route.fulfill({ json: data[path] ?? products.find((p) => path.endsWith('/' + p.slug)) ?? { products: [] } });
  });
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`discovery and size filters at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: width > 800 ? 1080 : 844 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Less ordinary/ })).toBeVisible();
    const checkFit = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    };
    await expect.poll(() => page.locator(".campaign img").evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
    await checkFit();
    await page.screenshot({ path: testInfo.outputPath("home.png"), animations: "disabled" });
    if (width <= 900) {
      const menu = page.getByRole("button", { name: "Toggle navigation" });
      await menu.click();
      await expect(page.getByRole("link", { name: "Shop all" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(menu).toBeFocused();
    }
    await page.getByRole("link", { name: /^Fresh/ }).click();
    await expect(page.getByRole("button", { name: "Fresh", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".product-card").first()).toContainText("Dior");
    await checkFit();
    await page.screenshot({ path: testInfo.outputPath("shop.png"), animations: "disabled" });
    if (width <= 640) await page.getByRole("button", { name: /Filters/ }).click();
    await page.getByLabel("Size", { exact: true }).selectOption("60", { timeout: 3000 });
    await expect(page).toHaveURL(/size=60/);
    await expect(page.locator(".product-card").first()).toContainText("60 ml");
    await checkFit();
  });
}

test("search failure can be retried without showing stale matches", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/search?*", (route) => route.fulfill(++attempts === 1
    ? { status: 503, json: { detail: "Search unavailable" } }
    : { json: { products: [products[0]] } }));
  await page.goto("/shop");
  await expect(page.locator(".product-card")).toHaveCount(products.length);
  await page.getByLabel("Describe your scent in natural language").check();
  await page.getByRole("button", { name: "Fresh office scent under $150" }).click();
  await expect(page.getByRole("alert")).toContainText("Search unavailable");
  await expect(page.locator(".product-card")).toHaveCount(0);
  await expect(page.getByText("No scents in this edit.")).toHaveCount(0);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("price and size follow the filter through quick add and product refresh", async ({ page }) => {
  const product = products[0];
  await page.goto("/shop?size=200");
  const card = page.locator(".product-card").filter({ hasText: product.name });
  await expect(card).toContainText("302.86");
  await card.getByRole("button", { name: /Quick add/ }).click();
  await expect(page.getByRole("radio", { name: /200ml/ })).toBeChecked();
  await page.keyboard.press("Escape");
  let release;
  const hold = new Promise((resolve) => { release = resolve; });
  await page.route("**/api/products/" + product.slug, async (route) => {
    await hold;
    await route.fulfill({ json: { ...product, description: "Refreshed description" } });
  });
  await card.getByText(product.name, { exact: true }).click();
  await expect(page.getByRole("button", { name: "200ml" })).toHaveAttribute("aria-pressed", "true");
  const selected = page.getByRole("button", { name: "100ml" });
  await selected.click();
  release();
  await expect(page.getByText("Refreshed description")).toBeVisible();
  await expect(selected).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".detail-price")).toContainText("193.01");
});

for (const width of [320, 390, 1440]) {
  test(`quiz to bag and checkout at ${width}px`, async ({ page }, testInfo) => {
    const product = products[0];
    const variant = product.variants[1];
    const item = { ...variant, variant_id: variant.id, product, quantity: 1 };
    const order = {
      items: [{ ...item, ...product, unit_price_minor: 19301, item_total_minor: 19301 }],
      subtotal_minor: 19301, total_minor: 19301, payments_available: false, payment_mode: "test",
    };
    await page.route("**/api/recommend/quiz", (route) => route.fulfill({ json: { products: [product] } }));
    await page.route("**/api/cart/add", (route) => {
      expect(route.request().postDataJSON()).toEqual({ variant_id: variant.id, quantity: 1 });
      return route.fulfill({ json: { items: [item], total: variant.price } });
    });
    await page.route("**/api/checkout/quote", (route) => route.fulfill({ json: order }));
    await page.setViewportSize({ width, height: 900 });
    const capture = async (name) => {
      await page.screenshot({ path: testInfo.outputPath(name + ".png"), fullPage: true, animations: "disabled" });
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), name).toBeLessThanOrEqual(0);
    };
    await page.goto("/quiz");
    await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
    await capture("quiz");
    for (let step = 0; step < 3; step++) await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "See my matches" }).click();
    await page.getByText(product.name, { exact: true }).click();
    await page.getByRole("button", { name: "100ml" }).click();
    await capture("product");
    await page.getByRole("button", { name: "Add to bag" }).click();
    await page.getByRole("link", { name: /Shopping bag, 1 item/ }).click();
    await expect(page.locator(".cart-item")).toContainText("100ml");
    await capture("cart");
    await page.getByRole("link", { name: "Continue to checkout" }).click();
    await expect(page.getByRole("button", { name: /Pay now/ })).toBeDisabled();
    await expect(page.getByRole("complementary")).toContainText("100ml · Quantity 1");
    await capture("checkout");
  });
}

test("mobile brand navigation, search and saved scents", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const product = products[0];
  let saved = [];
  await page.route("**/api/wishlist", (route) => route.fulfill({ json: { products: saved } }));
  await page.route("**/api/wishlist/" + product.id, (route) => {
    saved = route.request().method() === "PUT" ? [product] : [];
    return route.fulfill({ json: {} });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page.getByRole("link", { name: "Shop by brand" }).click();
  await page.getByLabel("Search fragrance houses").fill("dio");
  await page.getByRole("link", { name: "Dior", exact: true }).click();
  await expect(page.getByLabel("Search fragrance houses")).toBeHidden();
  await page.getByRole("button", { name: "Save " + product.name }).click();
  await page.getByRole("link", { name: "Wishlist, 1 scent" }).click();
  await page.getByRole("button", { name: "Remove " + product.name }).click();
  await expect(page.getByRole("heading", { name: "A space for your favourites." })).toBeVisible();
  await page.getByRole("button", { name: "Search scents" }).click();
  await page.getByRole("searchbox").fill("Sauvage");
  await page.getByRole("button", { name: "View all search results" }).click();
  await expect(page.getByRole("textbox", { name: "Search the collection" })).toHaveValue("Sauvage");
  await expect(page.locator(".product-card")).toHaveCount(1);
});
