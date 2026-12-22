import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BRAND_HOUSES } from "./brands";

const families = [
  ["fresh", "Fresh", "Bergamot, citrus & sea salt"],
  ["woody", "Woody", "Cedar, sandalwood & vetiver"],
  ["floral", "Floral", "Rose, jasmine & iris"],
  ["amber", "Amber", "Vanilla, resin & spice"],
];

export default function Discovery() {
  return (
    <>
      <section className="campaign">
        <img src="/images/atelier.webp" srcSet="/images/atelier-small.webp 1250w, /images/atelier.webp 2043w" sizes="(max-width: 700px) 180vw, 100vw" width="2043" height="770" alt="An amber SCENTHAUS perfume bottle in sunlight with bergamot and white blossoms" fetchPriority="high" />
        <div className="campaign-copy">
          <p className="eyebrow">Fine fragrance discovery</p>
          <h1>Less ordinary.<br /><em>More you.</em></h1>
          <p>Explore 150 fragrances from 35 houses, or take our short quiz to find a scent that feels like you.</p>
          <div className="campaign-actions">
            <Link className="button" to="/shop">Explore the collection <ArrowRight size={17} /></Link>
            <Link className="finder-link" to="/quiz">Find my scent <ArrowUpRight size={16} /></Link>
          </div>
        </div>
      </section>
      <section className="section family-section" aria-labelledby="family-title">
        <div className="section-heading">
          <h2 id="family-title">Shop by scent family</h2>
          <Link to="/shop" className="text-link">View all <span>fragrances</span><ArrowRight size={16} /></Link>
        </div>
        <div className="family-grid">
          {families.map(([id, family, notes]) => (
            <Link className="family-tile" key={id} to={`/shop?category=${family}`}>
              <img src={`/images/family-${id}.webp`} loading="lazy" alt="" width="618" height="618" />
              <div><h3>{family}</h3><p>{notes}</p></div>
              <ArrowUpRight size={20} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
      <div className="house-strip">
        {BRAND_HOUSES.slice(0, 6).map((house) => (
          <Link key={house} to={`/shop?brand=${encodeURIComponent(house)}`}>{house}</Link>
        ))}
        <Link to="/shop#brands">All 35 houses <ArrowRight size={15} /></Link>
      </div>
    </>
  );
}
