import { useEffect, useMemo, useState } from "react";
import { api, message } from "./api";
import { filterCatalogue, loadCatalogue, peekCatalogue } from "./catalogue";

const filterKeys = ["q", "category", "brand", "budget", "size", "gender", "season"];

export function useCollection(params) {
  const filters = useMemo(() => ({
    ...Object.fromEntries(filterKeys.map((key) => [key, params.get(key) || ""])),
    in_stock: params.get("in_stock") === "true",
    sort: params.get("sort") || "featured",
  }), [params]);
  const natural = ["1", "true"].includes(params.get("natural"));
  const description = natural ? filters.q.trim() : "";
  const [catalogue, setCatalogue] = useState(peekCatalogue);
  const [response, setResponse] = useState(null);
  const [failure, setFailure] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setFailure(null);
    const fail = (error) => {
      if (active) setFailure({ description, error: message(error) });
    };
    let timer;
    if (description) {
      timer = setTimeout(() => {
        api.get("/search", { params: { q: description }, signal: controller.signal })
          .then(({ data }) => {
            if (active) setResponse({ description, data });
          })
          .catch(fail);
      }, 300);
    } else {
      loadCatalogue()
        .then((data) => { if (active) setCatalogue(data); })
        .catch(fail);
    }
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [description, attempt]);

  const sizes = useMemo(() => {
    const values = catalogue?.products.flatMap((p) => p.variants.map((v) => v.size_ml)) ?? [];
    return [...new Set(values)].sort((a, b) => a - b);
  }, [catalogue]);
  const data = useMemo(() => {
    if (!description) return catalogue && filterCatalogue(catalogue, filters);
    if (response?.description !== description) return null;
    const products = [...response.data.products];
    if (filters.sort === "price-low") products.sort((a, b) => a.price_from - b.price_from);
    if (filters.sort === "price-high") products.sort((a, b) => b.price_from - a.price_from);
    return { ...response.data, products };
  }, [catalogue, filters, description, response]);
  const error = failure?.description === description ? failure.error : "";
  return {
    filters, natural, sizes, error, loading: !data && !error,
    data: data || { products: [] },
    brands: catalogue?.brands,
    retry: () => setAttempt((n) => n + 1),
  };
}
