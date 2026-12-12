import { expect, it } from "vitest";
import { filterCatalogue } from "../catalogue";

const original = {
  name: "Cèdre", brand: "Hermès", price_from: 90,
  variants: [{ size_ml: 30, price: 90, stock: 0 }, { size_ml: 75, price: 150, stock: 2 }],
};
const second = {
  name: "Iris", brand: "Maison", price_from: 110,
  variants: [{ size_ml: 75, price: 110, stock: 1 }],
};
const catalogue = { products: [original, second] };

it("finds houses and fragrance names even when shoppers omit accents", () => {
  expect(filterCatalogue(catalogue, { q: "hermes" }).products).toEqual([original]);
  expect(filterCatalogue(catalogue, { q: "cedre" }).products).toEqual([original]);
});

it("prices and sorts the chosen size without changing the base catalogue", () => {
  const { products } = filterCatalogue(catalogue, { size: "75", sort: "price-low" });
  expect(products.map((p) => p.price_from)).toEqual([110, 150]);
  expect(products[1].matchedVariant.size_ml).toBe(75);
  expect(original.price_from).toBe(90);
  expect(original.matchedVariant).toBeUndefined();
});

it("uses one variant to satisfy stock and budget together", () => {
  expect(filterCatalogue(catalogue, { in_stock: true, budget: 110 }).products.map((p) => p.name)).toEqual(["Iris"]);
  expect(filterCatalogue(catalogue, { in_stock: true, size: "30" }).products).toEqual([]);
});
