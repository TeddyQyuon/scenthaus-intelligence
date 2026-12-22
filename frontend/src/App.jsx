import { lazy, memo, Suspense, useEffect, useRef, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Outlet,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Heart,
  ShoppingBag,
  UserRound,
  Search,
  X,
  Sparkles,
  Leaf,
  SlidersHorizontal,
  Plus,
  Minus,
  Check,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";
import { ShopProvider, SessionBoundary, useShop } from "./context";
import { api, money, message, download } from "./api";
const CheckoutPage = lazy(() => import("./Checkout").then((module) => ({ default: module.CheckoutPage })));
const CheckoutSuccess = lazy(() => import("./Checkout").then((module) => ({ default: module.CheckoutSuccess })));
const CheckoutCancelled = lazy(() => import("./Checkout").then((module) => ({ default: module.CheckoutCancelled })));
const OrderDetail = lazy(() => import("./Checkout").then((module) => ({ default: module.OrderDetail })));
import QuickAdd from "./QuickAdd";
import ProductImage from "./ProductImage";
import { useReveals } from "./motion";
import StoreHeader from "./StoreHeader";
import Discovery from "./Discovery";
import { useCollection } from "./useCollection";
import { pageTitle } from "./pageTitle";
const AccountSecurity = lazy(() => import("./AccountSecurity"));
import { BRAND_HOUSES } from "./brands";
import {
  loadCatalogue,
  peekCatalogue,
  getFeaturedProducts,
  getCachedProduct,
  setCachedProduct,
  prefetchProduct,
} from "./catalogue";
const Admin = lazy(() => import("./Admin"));
function Scroll() {
  const { pathname, hash, key } = useLocation();
  const { notify } = useShop();
  useEffect(() => { notify(""); }, [pathname, notify]);
  useEffect(() => { document.title = pageTitle(pathname); }, [pathname]);
  useEffect(() => {
    if (hash) {
      const frame = window.requestAnimationFrame(() => {
        try {
          document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
        } catch { /* Ignore malformed URL fragments. */ }
      });
      return () => window.cancelAnimationFrame(frame);
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash, hash && key]);
  return null;
}
export function ErrorBox({ error }) {
  return error ? (
    <p className="error" role="alert">
      {error}
    </p>
  ) : null;
}
export const ProductCard = memo(function ProductCard({ product: p, rec, priority = false }) {
  const { wishlist, wishlistIds, wish, track, notify } = useShop(),
    ref = useRef(null);
  const [why, setWhy] = useState(false),
    [busy, setBusy] = useState(false),
    [quickOpen, setQuickOpen] = useState(false);
  const saved = wishlistIds ? wishlistIds.has(p.id) : wishlist.some((w) => w.id === p.id),
    variant = p.matchedVariant || p.variants.find((v) => v.stock > 0);
  const productPath = `/product/${p.slug}${p.matchedVariant ? `?size=${p.matchedVariant.size_ml}` : ""}`;
  useEffect(() => {
    if (!rec?.recommendation_id) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          track(p.id, "impression", rec.recommendation_id);
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [p.id, rec?.recommendation_id]);
  async function action(fn) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      notify(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="product-card" ref={ref}>
      <div className={`product-image tone-${p.category.toLowerCase()}`}>
        <Link
          to={productPath}
          onMouseEnter={() => prefetchProduct(p.slug)}
          onFocus={() => prefetchProduct(p.slug)}
          onClick={() =>
            rec?.recommendation_id &&
            track(p.id, "click", rec.recommendation_id)
          }
        >
          <ProductImage
            src={p.image}
            alt={`${p.name} by ${p.brand} — product photograph`}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            width="400"
            height="400"
          />
        </Link>
        <button
          className={`icon heart ${saved ? "saved" : ""}`}
          aria-label={`${saved ? "Remove" : "Save"} ${p.name}`}
          aria-pressed={saved}
          disabled={busy}
          onClick={() => action(() => wish(p))}
        >
          <Heart size={19} fill={saved ? "currentColor" : "none"} />
        </button>
        {p.match != null && <span className="match">{p.match}% match</span>}
        {!p.in_stock && <span className={`match ${p.match != null ? "match-sold-out" : ""}`}>Sold out</span>}
      </div>
      <p className="eyebrow">{p.brand}</p>
      <div className="card-title">
        <Link
          to={productPath}
          onMouseEnter={() => prefetchProduct(p.slug)}
          onFocus={() => prefetchProduct(p.slug)}
          onClick={() => rec?.recommendation_id && track(p.id, "click", rec.recommendation_id)}
        >
          {p.name}
        </Link>
      </div>
      <p className="metadata">
        {[p.category, p.concentration !== "Unverified" && p.concentration,
          Object.values(p.notes || {}).flat().slice(0, 3).join(", ")].filter(Boolean).join(" · ")}
      </p>
      <p className="price">{p.matchedVariant ? `${p.matchedVariant.size_ml} ml · ` : "From "}{money(p.price_from)}</p>
      <p className="card-sizes">{p.variants.map((v) => `${v.size_ml} ml`).join(" / ")}</p>
      <button
        className="quick-add"
        disabled={!variant?.stock}
        aria-label={`Quick add ${p.name}`}
        aria-haspopup="dialog"
        onClick={() => setQuickOpen(true)}
      >
        <Plus size={15} /> {variant?.stock ? "Quick add" : "Sold out"}
      </button>
      {quickOpen && <QuickAdd product={p} recommendationId={rec?.recommendation_id} onClose={() => setQuickOpen(false)} />}
      {!!p.reason_tags?.length && (
        <div className="reason-chips" aria-label="Why this scent was suggested">
          {p.reason_tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
      )}
      {p.why && (
        <>
          <button className="why" aria-expanded={why} onClick={() => setWhy(!why)}>
            <Sparkles size={13} /> Why this scent?
          </button>
          {why && (
            <p className="explanation">
              {p.why}
              {p.rule &&
                ` · Lift ${p.rule.lift.toFixed(2)}, confidence ${(p.rule.confidence * 100).toFixed(0)}%`}
            </p>
          )}
        </>
      )}
    </article>
  );
});
function ProductSkeleton() {
  return <div className="product-grid" role="status" aria-label="Loading fragrances">
    {[0, 1, 2, 3].map((id) => <div className="product-skeleton" key={id} aria-hidden="true"><div /><span /><span /><span /></div>)}
  </div>;
}
export function Grid({ products, rec, limit, priorityCount = 0 }) {
  return (
    <div className="product-grid">
      {products?.slice(0, limit || products.length).map((p, idx) => (
        <ProductCard key={p.id} product={p} rec={rec} priority={priorityCount > 0 && idx < priorityCount} />
      ))}
    </div>
  );
}
function Layout() {
  const location = useLocation();
  useReveals(location.pathname);
  return (
    <>
      <StoreHeader />
      <main id="main-content">
        <Suspense fallback={<div className="section" role="status">Opening your scent space…</div>}><Outlet /></Suspense>
      </main>
      <footer>
        <div>
          <Link className="wordmark" to="/">
            SCENTHAUS
          </Link>
          <p>Fragrance, with a little more feeling.</p>
          <p className="metadata">
            This portfolio uses simulated prices, stock and shopping history. Product authenticity and availability are unverified.
          </p>
        </div>
        <div>
          <p className="eyebrow">Explore</p>
          <Link to="/shop">The collection</Link>
          <Link to="/quiz">Your scent profile</Link>
          <Link to="/wishlist">Your wishlist</Link>
        </div>
        <div>
          <p className="eyebrow">Behind the scent</p>
          <Link to="/intelligence">Our methods</Link>
          <Link to="/privacy">Privacy & personalization</Link>
          <Link to="/account">Your account</Link>
          <Link to="/admin">Admin dashboard</Link>
        </div>
        <div>
          <p className="eyebrow">Made for you, on your terms.</p>
          <p>
            Personalization is optional.
            <br />
            Your preferences stay in your control.
          </p>
          <Link className="text-link" to="/privacy">
            Manage preferences <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="footer-bottom">
          © 2026 SCENTHAUS · Fragrance discovery demo{" "}
          <span>Singapore · SGD</span>
        </div>
      </footer>
    </>
  );
}
function Home() {
  const { user, sessionReady } = useShop();
  const initialFeatured = getFeaturedProducts();
  const [featured, setFeatured] = useState(initialFeatured),
    [rec, setRec] = useState(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(initialFeatured.length === 0),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    if (!featured.length) setLoading(true);
    loadCatalogue()
      .then((data) => {
        if (!active || !data?.products) return;
        const edit = ["Dior", "Yves Saint Laurent", "Tom Ford", "Creed"]
          .map((brand) => data.products.find((p) => p.brand === brand))
          .filter(Boolean);
        setFeatured(edit.length >= 4 ? edit : data.products.slice(0, 4));
        setError("");
      })
      .catch((e) => {
        if (active && !featured.length) setError(message(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  useEffect(() => {
    if (!sessionReady) return;
    let active = true;
    setRec(null);
    api.get("/recommend/user")
      .then((r) => active && setRec(r.data))
      .catch(() => {});
    return () => { active = false; };
  }, [sessionReady, user.consent]);
  return (
    <>
      <Discovery />
      <section className="section edit-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">SELECTED BY SCENTHAUS</p>
            <h2>The fragrance edit</h2>
          </div>
          <Link className="text-link" to="/shop">
            View all scents <ArrowRight size={16} />
          </Link>
        </div>
        <ErrorBox error={error} />
        {error && <button className="outline" onClick={() => setRetry((n) => n + 1)}>Reload scents</button>}
        {loading && !featured.length ? <ProductSkeleton /> : <Grid products={featured} />}

      </section>
      <section className="quiz-banner">
        <img loading="lazy" src="/images/hero-mobile.webp" alt="" width="800" height="450" />
        <div>
          <p className="eyebrow">The scent finder</p>
          <h2>What feels like <em>you?</em></h2>
          <p>Tell us what you like, where you’ll wear it and how much you’d like to spend. Four questions, then your shortlist.</p>
          <Link className="button" to="/quiz">Take the scent quiz <ArrowRight size={16} /></Link>
        </div>
      </section>
      {!!rec?.products?.length && <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              {user.consent ? "YOUR PERSONAL EDIT" : "COMMUNITY FAVOURITES"}
            </p>
            <h2>
              {user.consent ? "Picked for you." : "A good place to begin."}
            </h2>
          </div>
          <Link className="text-link" to="/privacy">
            Your preferences <ArrowUpRight size={16} />
          </Link>
        </div>
        <Grid products={rec.products} rec={rec} limit={4} />
        <p className="metadata">
          {user.consent
            ? "Your quiz, wishlist and browsing help shape this edit."
            : "Turn on personalization to shape this edit around your preferences."}
        </p>
      </section>}
      <section className="values">
        <div>
          <Leaf size={25} />
          <h3>Beyond the bottle.</h3>
          <p>Explore every note, accord and impression.</p>
        </div>
        <div>
          <Sparkles size={25} />
          <h3>A thoughtful match.</h3>
          <p>Discover the connection behind each suggestion.</p>
        </div>
        <div>
          <ShieldCheck size={25} />
          <h3>Always your choice.</h3>
          <p>Personalization with consent, control and clarity.</p>
        </div>
      </section>
    </>
  );
}
function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { filters, natural, sizes, data, brands, loading, error, retry } = useCollection(searchParams);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(24);
  const [brandOpen, setBrandOpen] = useState(location.hash === "#brands");
  const [brandQuery, setBrandQuery] = useState("");
  const describing = natural && !!filters.q.trim();

  useEffect(() => {
    if (location.hash === "#brands") setBrandOpen(true);
  }, [location.key, location.hash]);
  useEffect(() => { setVisibleCount(24); }, [searchParams]);

  function change(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value && !(key === "sort" && value === "featured")) next.set(key, String(value));
    else next.delete(key);
    setSearchParams(next, { replace: true });
  }
  function resetFilters() {
    setSearchParams({}, { replace: true });
    setBrandQuery("");
    setBrandOpen(false);
  }
  const availableBrands = brands?.length ? brands : BRAND_HOUSES;
  const activeFilters = Object.entries(filters).filter(([key, value]) =>
    key !== "sort" && value !== "" && value !== false &&
    (!describing || key === "q"),
  );
  const filterLabel = (key, value) => key === "q" ? `Search: ${value}` :
    key === "budget" ? `Up to $${value}` : key === "size" ? `${value}ml` :
    key === "in_stock" ? "In stock" : value;
  const visibleBrands = availableBrands.filter((brand) =>
    brand.toLocaleLowerCase().includes(brandQuery.trim().toLocaleLowerCase()),
  );
  return (
    <section className="section shop">
      <div className="shop-heading">
        <h1>The collection.</h1>
        <Link className="text-link" to="/quiz"><Sparkles size={16} /> Find my scent</Link>
      </div>
      <div className="family-tabs" aria-label="Browse by scent family">
        {["", "Fresh", "Woody", "Floral", "Amber"].map((family) => <button key={family} className={filters.category === family ? "selected" : ""} aria-pressed={filters.category === family} disabled={describing} onClick={() => change("category", family)}>{family || "All scents"}</button>)}
      </div>
      <details
        className="brand-directory"
        id="brands"
        open={brandOpen}
        onToggle={(event) => setBrandOpen(event.currentTarget.open)}
      >
        <summary>
          <span>Browse by brand</span>
          <span className="directory-count">{availableBrands.length} houses <ChevronDown size={17} /></span>
        </summary>
        <div className="brand-directory-content">
          <label className="brand-search-field">
            <Search size={17} />
            <span className="sr-only">Search fragrance houses</span>
            <input
              aria-label="Search fragrance houses"
              placeholder="Find a brand"
              value={brandQuery}
              onChange={(event) => setBrandQuery(event.target.value)}
            />
          </label>
          <div className="brand-grid">
            {visibleBrands.map((brand) => (
              <Link
                className={filters.brand === brand ? "active" : ""}
                key={brand}
                to={`/shop?brand=${encodeURIComponent(brand)}`}
                onClick={() => {
                  setBrandOpen(false);
                  setBrandQuery("");
                }}
              >
                {brand}
                <ArrowUpRight size={13} />
              </Link>
            ))}
          </div>
          {!visibleBrands.length && (
            <p className="metadata">No fragrance houses match “{brandQuery}”.</p>
          )}
        </div>
      </details>
      <div className="collection-search">
        <div className="search-field">
          <Search size={19} />
          <input
            aria-label="Search the collection"
            placeholder={
              natural
                ? "Try “fresh office scent under $150”"
                : "Search a scent, note or house…"
            }
            value={filters.q}
            onChange={(e) => change("q", e.target.value)}
          />
        </div>
        <label className="check-row">
          <input
            type="checkbox"
            checked={natural}
            onChange={(event) => change("natural", event.target.checked ? "1" : "")}
          />{" "}
          Describe your scent in natural language
        </label>
      </div>
      {natural && (
        <div className="search-chips" aria-label="Example searches">
          {[
            "Fresh office scent under $150",
            "Warm evening scent under $200",
            "Woody 100ml fragrance",
            "Clean citrus for summer",
          ].map((query) => (
            <button
              className="outline"
              key={query}
              type="button"
              onClick={() => setSearchParams({ q: query, natural: "1" }, { replace: true })}
            >
              {query}
            </button>
          ))}
        </div>
      )}
      <div className="mobile-filter-controls">
        <button className="outline" aria-expanded={filtersOpen} aria-controls="collection-filters"
          onClick={() => setFiltersOpen(!filtersOpen)}>
          <SlidersHorizontal size={17} /> Filters &amp; sort {activeFilters.length > 0 && `(${activeFilters.length})`}
          <ChevronDown size={15} />
        </button>
      </div>
      <div className={`filter-bar ${filtersOpen ? "expanded" : ""}`} id="collection-filters">
        <SlidersHorizontal size={18} />
        {[
          ["brand", "House", availableBrands],
          ["size", "Size", sizes],
          ["gender", "Gender label", ["Unisex", "Feminine", "Masculine"]],
          ["season", "Season", ["Summer", "Spring", "Autumn", "Winter"]],
          ["budget", "Budget", ["100", "150", "200", "300"]],
        ].map(([key, label, opts]) => (
          <select
            key={key}
            aria-label={label}
            value={filters[key]}
            onChange={(e) => change(key, e.target.value)}
            disabled={describing}
          >
            <option value="">{label}</option>
            {opts.map((v) => (
              <option key={v} value={v}>
                {key === "budget"
                  ? `Up to $${v}`
                  : key === "size"
                    ? `${v}ml`
                    : v}
              </option>
            ))}
          </select>
        ))}
        <label className="check-row">
          <input
            type="checkbox"
            checked={filters.in_stock}
            onChange={(e) => change("in_stock", e.target.checked)}
            disabled={describing}
          />{" "}
          In stock
        </label>
        <select
          aria-label="Sort"
          value={filters.sort}
          onChange={(e) => change("sort", e.target.value)}
        >
          <option value="featured">Featured</option>
          <option value="price-low">Price: low to high</option>
          <option value="price-high">Price: high to low</option>
        </select>
      </div>
      {!!activeFilters.length && (
        <div className="active-filters" aria-label="Active collection filters">
          {activeFilters.map(([key, value]) => (
            <button className="filter-chip" key={key} type="button"
              onClick={() => change(key, key === "in_stock" ? false : "")}
              aria-label={`Remove ${filterLabel(key, value)} filter`}>
              {filterLabel(key, value)} <X size={14} aria-hidden="true" />
            </button>
          ))}
          <button className="clear-filters" type="button" onClick={resetFilters}>Clear all</button>
        </div>
      )}
      {describing && <p className="metadata">Your description controls the results. Clear the search to use individual filters.</p>}
      <div className="results-count" id="products" role="status" aria-live="polite">
        {error ? "" : loading ? "Finding your scents…" : `${data.products.length} ${data.products.length === 1 ? "scent" : "scents"}`}
        {data.parsed && (
          <span>
            {" "}
            · Budget {data.parsed.budget ? money(data.parsed.budget) : "any"} ·
            Available scents
          </span>
        )}
      </div>
      <ErrorBox error={error} />
      {error ? <button className="outline" onClick={retry}>Try again</button> :
        loading ? <ProductSkeleton /> : <Grid products={data.products} limit={visibleCount} priorityCount={4} />}
      {!loading && data.products.length > 0 && <div className="collection-progress">
        <p role="status">Showing {Math.min(visibleCount, data.products.length)} of {data.products.length} scents</p>
        <progress value={Math.min(visibleCount, data.products.length)} max={data.products.length} aria-label="Fragrances shown" />
        {visibleCount < data.products.length && <button className="outline" onClick={() => setVisibleCount((count) => count + 24)}>Discover more scents <Plus size={17} /></button>}
      </div>}
      {!error && !loading && !data.products.length && (
        <div className="empty">
          <h2>No scents in this edit.</h2>
          <p>Try a wider budget or another note.</p>
          <button onClick={resetFilters}>
            Reset filters
          </button>
        </div>
      )}
      <p className="metadata">
        Product photographs are sourced from manufacturers and retailers. Gender labels are catalogue descriptors;
        every scent is for anyone.
      </p>
    </section>
  );
}
function Product() {
  const [params] = useSearchParams();
  const size = Number(params.get("size"));
  const preferred = (item) => item?.variants?.find((v) => v.size_ml === size) ||
    item?.variants?.find((v) => v.stock > 0) || item?.variants?.[0] || null;
  const { slug } = useParams(),
    { add, wish, wishlist, wishlistIds, track, notify, user, sessionReady } = useShop();
  const viewed = useRef(null);
  const initialProduct =
    getCachedProduct(slug) ||
    peekCatalogue()?.products?.find((item) => item.slug === slug) ||
    null;
  const [p, setP] = useState(initialProduct),
    [selected, setSelected] = useState(() => preferred(initialProduct)),
    [attempt, setAttempt] = useState(0),
    [sections, setSections] = useState([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const productName = p?.slug === slug ? p.name : "";
  useEffect(() => {
    if (productName) document.title = `${productName} · SCENTHAUS`;
  }, [productName, slug]);
  useEffect(() => {
    let active = true;
    const cached =
      getCachedProduct(slug) ||
      peekCatalogue()?.products?.find((item) => item.slug === slug) ||
      null;
    setError("");
    setP(cached);
    setSelected(preferred(cached));
    api
      .get(`/products/${slug}`)
      .then((r) => {
        if (!active) return;
        setCachedProduct(slug, r.data);
        setP(r.data);
        setSelected((previous) =>
          r.data.variants.find((v) => v.id === previous?.id) || preferred(r.data),
        );
      })
      .catch((e) => {
        if (active && !cached) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, [slug, size, attempt]);
  useEffect(() => {
    if (!p || !sessionReady) return;
    let active = true;
    setSections([]);
    const types = ["similar", "also-bought", ...(!p.in_stock ? ["substitutes"] : [])];
    Promise.allSettled(types.map((type) => api.get(`/recommend/${type}`, { params: { product_id: p.id } }).then((r) => ({ type, ...r.data }))))
      .then((values) => active && setSections(values.flatMap((r) =>
        r.status === "fulfilled" && r.value.products?.length ? [r.value] : [],
      )))
      .catch(() => {});
    return () => { active = false; };
  }, [p?.id, p?.in_stock, sessionReady, user.consent]);
  useEffect(() => {
    if (p && sessionReady && user.consent && viewed.current !== p.id) {
      viewed.current = p.id;
      track(p.id);
    }
  }, [p?.id, sessionReady, user.consent]);
  if (error)
    return (
      <section className="section">
        <ErrorBox error={error} />
        <div className="button-row">
          <button onClick={() => setAttempt((n) => n + 1)}>Try again</button>
          <Link className="text-link" to="/shop">Back to the collection</Link>
        </div>
      </section>
    );
  if (!p) return <div className="section">Finding your scent…</div>;
  async function addBag() {
    setBusy(true);
    try {
      await add(selected);
    } catch (e) {
      notify(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="breadcrumb">
        <Link to="/shop">The collection</Link> / {p.name}
      </div>
      <section className="product-detail">
        <div className={`detail-image tone-${p.category.toLowerCase()}`}>
          <ProductImage src={p.image} alt={`${p.name} by ${p.brand}, product photograph`} sizes="(max-width: 800px) 90vw, 45vw" width="640" height="640" fetchPriority="high" />
          <Link to={`/shop?category=${encodeURIComponent(p.category)}`}>{p.category} collection <ArrowUpRight size={14} /></Link>
        </div>
        <div className="detail-copy">
          <Link className="eyebrow" to={`/shop?brand=${encodeURIComponent(p.brand)}`}>{p.brand} ↗</Link>
          <h1>{p.name}</h1>
          <p className="metadata">
            {[
              p.concentration !== "Unverified" && p.concentration,
              p.gender,
              p.category,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="detail-description">{p.description}</p>
          <div className="accords">
            {(p.accords || []).map((a) => (
              <span key={a}>{a}</span>
            ))}
          </div>
          <p className="detail-price">{money(selected?.price)}</p>
          <p className="eyebrow">Bottle size</p>
          <div className="sizes" role="group" aria-label="Choose a bottle size">
            {p.variants.map((v) => (
              <button
                key={v.id}
                className={v.id === selected?.id ? "selected" : "outline"}
                aria-pressed={v.id === selected?.id}
                disabled={busy || v.stock < 1}
                onClick={() => setSelected(v)}
              >
                {v.size_ml}ml{v.stock === 0 ? " · Sold out" : ""}
              </button>
            ))}
          </div>
          <p className="metadata">
            {selected?.stock > 0
              ? `${selected.stock} available · SGD`
              : "This size is out of stock"}
          </p>
          <div className="button-row">
            <button
              className="wide"
              disabled={!selected?.stock || busy}
              onClick={addBag}
            >
              {busy ? "Adding…" : "Add to bag"} <ShoppingBag size={17} />
            </button>
            <button
              className="outline"
              aria-label={wishlistIds?.has(p.id) ? "Remove from wishlist" : "Save scent"}
              aria-pressed={
                wishlistIds
                  ? wishlistIds.has(p.id)
                  : wishlist.some((w) => w.id === p.id)
              }
              disabled={busy}
              onClick={() => wish(p).catch((e) => notify(message(e)))}
            >
              <Heart
                size={20}
                fill={
                  (wishlistIds
                    ? wishlistIds.has(p.id)
                    : wishlist.some((w) => w.id === p.id))
                    ? "currentColor"
                    : "none"
                }
              />
            </button>
          </div>
          <div className="note-pyramid">
            {Object.entries(p.notes).filter(([, notes]) => notes.length).map(([level, notes]) => (
              <div key={level}>
                <span className="eyebrow">{level === "heart" && p.source ? "Sourced key notes" : `${level} notes`}</span>
                <p>{notes.join(" · ")}</p>
              </div>
            ))}
          </div>
          <div className="detail-stats">
            <span>
              Longevity <strong>{p.longevity > 0 ? `${p.longevity} hours` : "Varies by skin & climate"}</strong>
            </span>
            <span>
              Sillage <strong>{p.sillage && p.sillage !== "Not rated" ? p.sillage : "Not rated"}</strong>
            </span>
            <span>
              Made for <strong>{p.occasions?.join(" / ") || "Any occasion"}</strong>
            </span>
          </div>
          {p.source && <p className="metadata"><a href={p.source.product_url} target="_blank" rel="noreferrer">View {p.source.source_kind} product source ↗</a><br />Season, accord and occasion labels are curated suggestions. Images remain the property of their respective owners.</p>}
        </div>
      </section>
      {sections.map((s) => (
        <section className="section" key={s.type}>
          <p className="eyebrow">DISCOVER THE CONNECTION</p>
          <h2>
            {s.type === "similar"
              ? "A familiar feeling."
              : s.type === "also-bought"
                ? "Customers also explored."
                : "Available alternatives."}
          </h2>
          <Grid products={s.products} rec={s} limit={4} />
        </section>
      ))}
    </>
  );
}
function Quiz() {
  const { user, consent, consentBusy, ensureSession } = useShop(),
    [answers, setAnswers] = useState({
      mood: "fresh",
      occasion: "office",
      intensity: "balanced",
      budget: 150,
      size: null,
    }),
    [step, setStep] = useState(0),
    [result, setResult] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const questions = [
    [
      "mood",
      "What feels most like you?",
      [
        ["fresh", "Fresh & bright", "Citrus, ocean air, clean beginnings."],
        ["woody", "Grounded & quiet", "Woods, texture, a little stillness."],
        ["floral", "Soft & expressive", "Petals, light, gentle confidence."],
        ["warm", "Warm & magnetic", "Amber, spice, after-dark energy."],
      ],
    ],
    [
      "occasion",
      "Where will it take you?",
      [
        ["office", "The working day", "An easy presence, never too much."],
        ["everyday", "Everywhere", "Your signature, on repeat."],
        ["evening", "After hours", "A little intrigue when the light changes."],
        ["gift", "A thoughtful gift", "Something memorable for someone else."],
      ],
    ],
    [
      "intensity",
      "How close should it stay?",
      [
        ["soft", "A quiet whisper", "Intimate and subtle."],
        [
          "balanced",
          "A comfortable presence",
          "Noticeable, without taking over.",
        ],
        ["bold", "A lasting impression", "Expressive and unapologetic."],
      ],
    ],
  ];
  async function submit() {
    setBusy(true);
    setError("");
    try {
      await ensureSession();
      setResult((await api.post("/recommend/quiz", answers)).data);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  if (result)
    return (
      <section className="section">
        <p className="eyebrow">YOUR PERSONAL SCENT EDIT</p>
        <h1>These feel like you.</h1>
        <p className="intro">A starting point for your next signature.</p>
        <p className="metadata">
          {result.match_note} {user.consent
            ? "Your quiz is saved to your account."
            : "Your answers are used for these suggestions only and are not saved."}
        </p>
        {result.products?.length ? <Grid products={result.products} rec={result} /> :
          <p role="status">No matches for these preferences. Try a wider budget or choose any size.</p>}
        <button
          className="outline"
          onClick={() => {
            setStep(0);
            setResult(null);
          }}
        >
          Retake your quiz
        </button>
      </section>
    );
  return (
    <section className="quiz-page">
      <p className="eyebrow">Scent finder</p>
      <div className="quiz-progress">
        {[0, 1, 2, 3].map((n) => (
          <span key={n} className={n <= step ? "done" : ""} />
        ))}
      </div>
      <p className="metadata">QUESTION {step + 1} OF 4</p>
      <h1 aria-live="polite">{step < 3 ? questions[step][1] : "Find your comfortable range."}</h1>
      <p className="intro">
        There are no wrong answers. Just your preferences.
      </p>
      {step < 3 ? (
        <div className="quiz-options">
          {questions[step][2].map(([value, title, copy]) => (
            <button
              key={value}
              type="button"
              aria-pressed={answers[questions[step][0]] === value}
              className={answers[questions[step][0]] === value ? "chosen" : ""}
              onClick={() =>
                setAnswers((a) => ({ ...a, [questions[step][0]]: value }))
              }
            >
              <span>{title}</span>
              <small>{copy}</small>
              {answers[questions[step][0]] === value && <Check size={19} />}
            </button>
          ))}
        </div>
      ) : (
        <div className="quiz-budget">
          <label>
            Your budget <strong>{money(answers.budget)}</strong>
            <input
              aria-label="Your budget"
              type="range"
              min="60"
              max="350"
              step="10"
              value={answers.budget}
              onChange={(e) =>
                setAnswers((a) => ({ ...a, budget: Number(e.target.value) }))
              }
            />
          </label>
          <label>
            Preferred size
            <select
              aria-label="Preferred size"
              value={answers.size || ""}
              onChange={(e) =>
                setAnswers((a) => ({
                  ...a,
                  size: e.target.value ? Number(e.target.value) : null,
                }))
              }
            >
              <option value="">Any size</option>
              {[30, 50, 100].map((v) => (
                <option key={v} value={v}>
                  {v}ml
                </option>
              ))}
            </select>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={user.consent}
              disabled={consentBusy}
              onChange={(e) =>
                consent(e.target.checked).catch((er) => setError(message(er)))
              }
            />{" "}
            Use my activity to personalize future suggestions
          </label>
          <p className="metadata">
            Optional. Your quiz works with personalization off.
          </p>
        </div>
      )}
      <ErrorBox error={error} />
      <div className="button-row">
        {step > 0 && (
          <button className="outline" disabled={busy} onClick={() => { setError(""); setStep(step - 1); }}>
            Back
          </button>
        )}
        <button
          disabled={busy}
          onClick={() => (step < 3 ? setStep(step + 1) : submit())}
        >
          {step < 3
            ? "Continue"
            : busy
              ? "Finding your scents…"
              : "See my matches"}{" "}
          <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}
function Wishlist() {
  const { wishlist } = useShop();
  return (
    <section className="section">
      <p className="eyebrow">KEEP A LITTLE INSPIRATION CLOSE</p>
      <h1>Your wishlist.</h1>
      {wishlist.length ? (
        <Grid products={wishlist} />
      ) : (
        <div className="empty">
          <Heart size={36} />
          <h2>A space for your favourites.</h2>
          <p>Save scents as you explore. They’ll be here when you return.</p>
          <Link className="button" to="/shop">
            Explore scents <ArrowRight size={16} />
          </Link>
        </div>
      )}
    </section>
  );
}
function Cart() {
  const { cart, refresh, notify } = useShop(),
    [recs, setRecs] = useState(null),
    [updatingId, setUpdatingId] = useState(null);
  useEffect(() => {
    api
      .get("/recommend/cart")
      .then((r) => setRecs(r.data))
      .catch(() => {});
  }, [cart.items.length]);
  async function update(v, q) {
    if (updatingId !== null) return;
    setUpdatingId(v);
    try {
      if (q < 1) await api.delete(`/cart/${v}`);
      else await api.put("/cart", { variant_id: v, quantity: q });
      await refresh();
    } catch (e) {
      notify(message(e));
    } finally {
      setUpdatingId(null);
    }
  }
  return (
    <section className="section">
      <p className="eyebrow">A LITTLE SOMETHING FOR YOU</p>
      <h1>Your bag.</h1>
      {cart.items.length ? (
        <div className="cart-layout">
          <div>
            {cart.items.map((i) => (
              <div className="cart-item" key={i.variant_id}>
                <Link to={`/product/${i.product.slug}?size=${i.size_ml}`}>
                  <ProductImage
                    src={i.product.image}
                    alt={i.product.name}
                    width="110"
                    height="125"
                    sizes="110px"
                    loading="lazy"
                    decoding="async"
                  />
                </Link>
                <div>
                  <p className="eyebrow">{i.product.brand}</p>
                  <Link to={`/product/${i.product.slug}?size=${i.size_ml}`}>
                    <h3>{i.product.name}</h3>
                  </Link>
                  <p className="metadata">
                    {[
                      `${i.size_ml}ml`,
                      i.product.concentration !== "Unverified" &&
                        i.product.concentration,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <div className="quantity">
                    <button
                      className="icon"
                      disabled={updatingId !== null}
                      aria-label={`Reduce ${i.product.name} quantity`}
                      onClick={() => update(i.variant_id, i.quantity - 1)}
                    >
                      <Minus size={14} />
                    </button>
                    <span>{i.quantity}</span>
                    <button
                      className="icon"
                      disabled={
                        updatingId !== null ||
                        i.quantity >= 10 ||
                        i.quantity >= i.stock
                      }
                      aria-label={`Increase ${i.product.name} quantity`}
                      onClick={() => update(i.variant_id, i.quantity + 1)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <div className="cart-price">
                  <strong>{money(i.price * i.quantity)}</strong>
                  <button
                    className="why"
                    disabled={updatingId !== null}
                    onClick={() => update(i.variant_id, 0)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
          <aside className="order-summary">
            <h3>Your order</h3>
            <div>
              <span>Subtotal</span>
              <strong>{money(cart.total)}</strong>
            </div>
            <div>
              <span>Delivery</span>
              <span>Calculated at checkout</span>
            </div>
            <div className="total">
              <span>Total</span>
              <strong>{money(cart.total)}</strong>
            </div>
            {updatingId !== null ? <button className="wide" disabled>Updating bag…</button> :
              <Link className="button wide" to="/checkout">Continue to checkout <ArrowRight size={16} /></Link>}
            <p className="metadata">Secure payment powered by Stripe. Review delivery and your exact total at checkout.</p>
          </aside>
        </div>
      ) : (
        <div className="empty">
          <ShoppingBag size={36} />
          <h2>Room for something you love.</h2>
          <Link className="button" to="/shop">
            Explore the collection
          </Link>
        </div>
      )}
      {cart.items.length > 0 && recs?.products?.length > 0 && (
        <div className="cart-recs">
          <p className="eyebrow">A GOOD PAIRING</p>
          <h2>Better together.</h2>
          <Grid products={recs.products} rec={recs} limit={4} />
        </div>
      )}
    </section>
  );
}
function Account() {
  const { user, accept, consent, consentBusy } = useShop(),
    [mode, setMode] = useState("login"),
    [credentials, setCredentials] = useState({ email: "", password: "" }),
    [orders, setOrders] = useState([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [mfaRequired, setMfaRequired] = useState(false),
    [otpCode, setOtpCode] = useState("");
  useEffect(() => {
    if (!user.guest)
      api
        .get("/orders")
        .then((r) => setOrders(r.data))
        .catch(() => {});
  }, [user.id]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = (await api.post(`/auth/${mode}`, { ...credentials, otp_code: otpCode || undefined })).data;
      if (result.mfa_required) {
        setMfaRequired(true);
      } else {
        await accept(result);
        setCredentials({ email: "", password: "" });
        setOtpCode("");
        setMfaRequired(false);
        setMode("login");
      }
    } catch (er) {
      setError(message(er));
    } finally {
      setBusy(false);
    }
  }
  if (user.guest)
    return (
      <section className="account-page">
        <p className="eyebrow">YOUR SCENT SPACE</p>
        <h1>{mfaRequired ? "One more step." : mode === "login" ? "Welcome back." : "Make it yours."}</h1>
        <p>{mfaRequired ? "Enter a fresh code from your authenticator app or a recovery code." : "Your bag and wishlist will stay with you."}</p>
        <form onSubmit={submit}>
          <label>
            Email
            <input
              required
              type="email"
              autoComplete="email"
              value={credentials.email}
              readOnly={mfaRequired}
              onChange={(e) =>
                setCredentials((c) => ({ ...c, email: e.target.value }))
              }
            />
          </label>
          <label>
            Password
            <input
              required
              type="password"
              minLength={10}
              maxLength={128}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              value={credentials.password}
              readOnly={mfaRequired}
              onChange={(e) =>
                setCredentials((c) => ({ ...c, password: e.target.value }))
              }
            />
          </label>
          {mfaRequired && <label>Verification code<input required autoFocus autoComplete="one-time-code" maxLength={40} value={otpCode} onChange={(e) => setOtpCode(e.target.value)} /></label>}
          <p className="metadata">At least 10 characters.</p>
          <ErrorBox error={error} />
          <button disabled={busy}>
            {busy
              ? "Please wait…"
              : mfaRequired ? "Verify & sign in" : mode === "login"
                ? "Sign in"
                : "Create account"}{" "}
            <ArrowRight size={16} />
          </button>
        </form>
        <button
          className="why"
          disabled={busy}
          onClick={() => {
            setMode(mfaRequired ? "login" : mode === "login" ? "register" : "login");
            setError("");
            setMfaRequired(false);
            setOtpCode("");
          }}
        >
          {mfaRequired ? "Back to sign in" : mode === "login"
            ? "New here? Create an account"
            : "Already have an account? Sign in"}
        </button>
        <p className="metadata">
          Browse, take the quiz and shop in guest mode any time.
        </p>
      </section>
    );
  return (
    <section className="section">
      <p className="eyebrow">YOUR SCENT SPACE</p>
      <h1>Welcome back.</h1>
      <p>{user.email}</p>
      <div className="button-row">
        {user.role === "admin" && (
          <Link className="button" to="/admin">
            Open admin dashboard <ArrowUpRight size={17} />
          </Link>
        )}
        <button
          className="outline"
          onClick={async () => {
            try {
              await accept((await api.post("/auth/logout")).data);
            } catch (e) {
              setError(message(e));
            }
          }}
        >
          Sign out
        </button>
      </div>
      <ErrorBox error={error} />
      <Suspense fallback={<p role="status">Opening account security…</p>}><AccountSecurity /></Suspense>
      <div className="preferences">
        <h3>Your preferences</h3>
        <label className="check-row">
          <input
            type="checkbox"
            checked={user.consent}
            disabled={consentBusy}
            onChange={(e) =>
              consent(e.target.checked).catch((er) => setError(message(er)))
            }
          />{" "}
          Personalize my recommendations
        </label>
        <button
          className="outline"
          onClick={async () => {
            try {
              download(
                (await api.get("/privacy/export")).data,
                "scenthaus-my-data.json",
              );
            } catch (e) {
              setError(message(e));
            }
          }}
        >
          Download my data
        </button>
      </div>
      <h2>Your orders.</h2>
      {orders.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.order_number ? <Link to={`/orders/${o.id}`}>{o.order_number}</Link> : o.id.slice(0, 8)}</td>
                  <td>{o.created_at.slice(0, 10)}</td>
                  <td>{money(o.total)}</td>
                  <td>{o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No orders yet.</p>
      )}
    </section>
  );
}
function Privacy() {
  const { user, consent, consentBusy, sessionReady } = useShop(),
    [error, setError] = useState("");
  return (
    <section className="reading section">
      <p className="eyebrow">ON YOUR TERMS</p>
      <h1>Personal, by choice.</h1>
      <p className="intro">
        You decide how your activity shapes your recommendations.
      </p>
      <div className="preferences">
        {/* Until the session loads, the saved choice is unknown, so do not show it as off. */}
        {sessionReady ? (
          <label className="check-row">
            <input
              type="checkbox"
              checked={user.consent}
              disabled={consentBusy}
              onChange={(e) =>
                consent(e.target.checked).catch((er) => setError(message(er)))
              }
            />{" "}
            Personalize my recommendations
          </label>
        ) : (
          <p role="status">Loading your current choice…</p>
        )}
        <ErrorBox error={error} />
        <p>
          With your consent, we use views, wishlist activity, your quiz and
          purchases to build your scent profile. With it off, you can still take
          the quiz and explore community favourites.
        </p>
      </div>
        <h2>What we keep</h2>
        <p>
          Your bag, wishlist and orders are stored to provide these
          account features. Quiz answers are saved to your scent profile only
          while personalization is on; otherwise they are used for that quiz
          response only. Account email and password hashes stay separate from
          model features. We never ask for card details in this demonstration.
      </p>
      <h2>When you opt out</h2>
      <p>Account security records include sign-in times, device details, IP addresses and approximate locations when available. They protect your account independently of personalization. Security history is kept for 90 days; sessions expire after seven days.</p>
      <p>
        We delete your tracking events, recommendation references and quiz
        profile. Functional cart, wishlist and orders remain available. Your
        records are excluded from future training; aggregate contributions
        already learned by a model clear on retraining, rather than instantly.
      </p>
      <h2>Retention & access</h2>
      <p>
        The daily maintenance worker expires tracking events and recommendation
        references after 180 days. Download your personal data from your
        account. This is a PDPA-aware demonstration, not a legal compliance
        certification.
      </p>
      <h2>Human control</h2>
      <p>
        Administrators can pin or hide products and review uncertain forecasts.
        Recommendations never make consequential decisions about you.
      </p>
    </section>
  );
}
export function MetricsTable({ metrics }) {
  const columns = [
    ["precision", "Precision@10"],
    ["recall", "Recall@10"],
    ["ndcg", "NDCG@10"],
    ["mrr", "MRR@10"],
    ["coverage", "Coverage"],
    ["brand_diversity", "Brand diversity"],
  ];
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Model</th>
            {columns.map(([key, label]) => (
              <th key={key}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(metrics || {}).map(([name, m]) => (
            <tr key={name}>
              <td>{name}</td>
              {columns.map(([key]) => (
                <td key={key}>
                  {Number.isFinite(m[key]) ? m[key].toFixed(3) : "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Intelligence() {
  const [data, setData] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    api
      .get("/intelligence")
      .then((r) => setData(r.data))
      .catch((e) => setError(message(e)));
  }, []);
  return (
    <section className="section">
      <p className="eyebrow">A LITTLE SCIENCE BEHIND THE SCENT</p>
      <h1>Thoughtful discovery.</h1>
      <p className="intro">A transparent pipeline built on simulated data.</p>
      <ErrorBox error={error} />
      <div className="method-grid">
        {[
          [
            "A familiar feeling",
            "Product notes, accords and text support content similarity and shared-note explanations.",
          ],
          [
            "A personal connection",
            "A validation-tuned hybrid combines content, collaborative signals and popularity. Brand diversity helps widen your edit.",
          ],
          [
            "A view of what’s next",
            "Weekly SKU and category forecasts compare seasonal naive and LightGBM baselines with LSTM and N-BEATS on expanding time windows.",
          ],
        ].map(([title, copy]) => (
          <article key={title}>
            <Sparkles size={23} />
            <h3>{title}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </div>
      {data && (
        <>
          <h2>Measured, openly.</h2>
          <p>
            Recommendation metrics use chronological cutoffs. Search labels are
            drafted from catalogue rules and have no human review. Forecast metrics
            average three expanding test origins and score the first four steps at
            each origin. Full comparisons and protocols are in the model cards below.
          </p>
          <MetricsTable metrics={data.recommender.metrics} />
          <div className="notice">
            <strong>Simulated orders, not real commercial evidence.</strong>
            <p>
              We generated 2,000 pseudonymous user profiles and 78 weeks of
              orders. These results show behaviour on generated data; they do
              not establish effectiveness on real customers or commercial
              uplift.
            </p>
          </div>
          <div className="kpi-grid">
            <div>
              <span>LightGBM SKU WAPE</span>
              <strong>{data.forecast.wape.toFixed(1)}%</strong>
            </div>
            <div>
              <span>LightGBM 80% interval coverage</span>
              <strong>{(data.forecast.coverage80 * 100).toFixed(1)}%</strong>
            </div>
            <div>
              <span>LightGBM SKU MASE</span>
              <strong>{data.forecast.mase.toFixed(3)}</strong>
            </div>
          </div>
          <p className="metadata">
            Sparse, noisy SKU demand creates substantial error. Interval
            coverage is measured, not guaranteed. Aggregate bounds are
            conservative.
          </p>
          <h2>Model cards.</h2>
          <div className="method-grid">
            {[
              [
                "Discovery",
                "Purpose: help shoppers explore. Data: product metadata and consented pseudonymous activity. Limits: simulated behaviour, a small catalogue and no certainty of preference.",
              ],
              [
                "Forecasting",
                "Purpose: support inventory review. Data: 78 simulated weeks of SKU sales and calendar features. Limits: short history, observed sales can be stockout-censored, and interval coverage varies by model. Humans review every action.",
              ],
              [
                "Experiments",
                "The two-tower evaluation compares the full model, removed inputs and a BPR loss ablation. Results use one seed and simulated activity; they do not establish real customer preference or commercial uplift.",
              ],
            ].map(([title, copy]) => (
              <article key={title}>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
          <p className="metadata">Model version: {data.version}</p>
        </>
      )}
    </section>
  );
}
export default function App() {
  return (
    // Collection inputs are URL-controlled and must reflect each keystroke synchronously.
    <BrowserRouter useTransitions={false}>
      <ShopProvider>
        <Scroll />
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="shop" element={<Shop />} />
            <Route path="product/:slug" element={<Product />} />
            <Route path="quiz" element={<Quiz />} />
            <Route path="wishlist" element={<SessionBoundary><Wishlist /></SessionBoundary>} />
            <Route path="cart" element={<SessionBoundary><Cart /></SessionBoundary>} />
            <Route path="checkout" element={<SessionBoundary><CheckoutPage /></SessionBoundary>} />
            <Route path="checkout/success" element={<SessionBoundary><CheckoutSuccess /></SessionBoundary>} />
            <Route path="checkout/cancelled" element={<SessionBoundary><CheckoutCancelled /></SessionBoundary>} />
            <Route path="checkout/cancel" element={<SessionBoundary><CheckoutCancelled /></SessionBoundary>} />
            <Route path="orders/:orderId" element={<SessionBoundary><OrderDetail /></SessionBoundary>} />
            <Route path="account" element={<SessionBoundary><Account /></SessionBoundary>} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="intelligence" element={<Intelligence />} />
            <Route
              path="*"
              element={
                <section className="section">
                  <h1>This scent trail ends here.</h1>
                  <Link className="button" to="/shop">
                    Back to the collection
                  </Link>
                </section>
              }
            />
          </Route>
          <Route
            path="admin/*"
            element={
              <Suspense
                fallback={
                  <div className="section">Opening your dashboard…</div>
                }
              >
                <SessionBoundary><Admin /></SessionBoundary>
              </Suspense>
            }
          />
        </Routes>
      </ShopProvider>
    </BrowserRouter>
  );
}
