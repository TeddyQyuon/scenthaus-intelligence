import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Globe2, Heart, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useShop } from "./context";
import SearchPanel from "./SearchPanel";

const portfolio = "https://teddy-qyuon-portfolio.vercel.app/";

function Wordmark() {
  return (
    <Link className="store-logo wordmark" to="/" aria-label="SCENTHAUS home">
      <svg viewBox="0 0 40 44" width="34" height="38" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
        <path d="M20 40C7 29 10 14 20 3c10 11 13 26 0 37Z" />
        <path d="M20 40C8 38 2 28 2 13c11 4 18 14 18 27Zm0 0c12-2 18-12 18-27-11 4-18 14-18 27Z" />
        <path d="M20 40V15" />
      </svg>
      SCENTHAUS
    </Link>
  );
}

export default function StoreHeader() {
  const { cart, wishlist } = useShop();
  const quantity = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const header = useRef(null);
  const toggle = useRef(null);
  const menu = useRef(null);

  useEffect(() => {
    setOpen(false);
    setSearchOpen(false);
  }, [location.key]);

  useEffect(() => {
    if (!open) return;
    menu.current.querySelector("a")?.focus({ preventScroll: true });
    const closeOutside = (event) => {
      if (!header.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="utility-bar">
        <span><Globe2 size={14} /> Singapore · SGD</span>
        <Link to="/quiz"><span>Find your signature scent</span> <u>Take the quiz</u> <ArrowRight size={14} /></Link>
        <a href={portfolio} target="_blank" rel="noopener noreferrer" data-demo-badge="portfolio">
          Live demo <span>· Portfolio</span> <ArrowUpRight size={13} />
        </a>
      </div>
      <header className="store-header" ref={header}>
        <Wordmark />
        <nav id="main-navigation" ref={menu} aria-label="Main navigation" className={open ? "open" : ""}>
          <Link to="/shop" aria-current={location.pathname === "/shop" && !location.hash ? "page" : undefined}>Shop all</Link>
          <Link to="/shop#brands" aria-current={location.hash === "#brands" ? "location" : undefined}>Shop by brand</Link>
          <NavLink to="/quiz">Scent finder</NavLink>
          <NavLink to="/intelligence">Our approach</NavLink>
          <Link className="menu-account" to="/account">Your account</Link>
        </nav>
        <div className="store-actions">
          <button className="icon" aria-label="Search scents" aria-haspopup="dialog" onClick={() => { setOpen(false); setSearchOpen(true); }}>
            <Search />
          </button>
          <Link to="/wishlist" aria-label={`Wishlist, ${wishlist.length} ${wishlist.length === 1 ? "scent" : "scents"}`}>
            <Heart />{wishlist.length > 0 && <span>{wishlist.length}</span>}
          </Link>
          <Link className="desktop-account" to="/account" aria-label="Your account"><UserRound /></Link>
          <Link to="/cart" aria-label={`Shopping bag, ${quantity} ${quantity === 1 ? "item" : "items"}`}>
            <ShoppingBag />{quantity > 0 && <span>{quantity}</span>}
          </Link>
          <button className="icon menu-toggle" ref={toggle} aria-label="Toggle navigation"
            aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {searchOpen && <SearchPanel onClose={() => setSearchOpen(false)} />}
    </>
  );
}
