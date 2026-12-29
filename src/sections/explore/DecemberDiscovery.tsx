import { useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ekoHotel, mockPlaces } from "../../data/mockPlaces";
import type { SavedPlaces } from "../app/savedPlaces";
import { exploreResultsId } from "./discovery";
import { PlaceCard } from "./DiscoveryCards";
import "./decemberDiscovery.css";

const decemberPlacesId = "december-place-cards";
const banners = [
  {
    image: "where-we-dey-go",
    label: "Where we dey go? See Lagos places",
    href: `/app/explore#${exploreResultsId}`,
  },
  {
    image: "date-night-family-day",
    label: "Date night, family day, sorted. Start exploring",
    href: "/app/explore#explore-filters",
  },
  {
    image: "december-plans",
    label: "December plans, sorted. See December ideas",
    href: `/app/explore#${decemberPlacesId}`,
  },
];

const decemberCards = [
  { id: "guide-freedom-park", idea: "Open-air hangout" },
  { id: "guide-la-campagne-tropicana", idea: "Beach day or resort stay" },
  { id: ekoHotel.id, idea: "Dinner or a hotel stay" },
].flatMap(({ id, idea }) => {
  const place = mockPlaces.find((entry) => entry.id === id);
  return place ? [{ place, idea }] : [];
});

function slideOffset(element: HTMLUListElement, index: number) {
  const first = element.children.item(0);
  const slide = element.children.item(index);
  return first instanceof HTMLElement && slide instanceof HTMLElement ? slide.offsetLeft - first.offsetLeft : 0;
}

const mobileCarouselQuery = "(max-width: 47.999rem)";

export default function DecemberDiscovery({ saved, showCards = false }: {
  saved: SavedPlaces;
  showCards?: boolean;
}) {
  const trackId = useId();
  const carousel = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const reducedMotion = useReducedMotion();
  const [current, setCurrent] = useState(0);
  const [inView, setInView] = useState(false);
  const [isMobileCarousel, setIsMobileCarousel] = useState(() => (
    typeof window !== "undefined" && window.matchMedia(mobileCarouselQuery).matches
  ));

  useEffect(() => {
    const query = window.matchMedia(mobileCarouselQuery);
    const sync = () => setIsMobileCarousel(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!isMobileCarousel) return;
    const element = carousel.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [isMobileCarousel]);

  useEffect(() => {
    if (!isMobileCarousel || reducedMotion || !inView) return;
    const timer = window.setInterval(() => {
      const element = track.current;
      if (!element || document.hidden || carousel.current?.matches(":hover, :focus-within")) return;
      const next = (current + 1) % banners.length;
      element.scrollTo({ left: slideOffset(element, next), behavior: "smooth" });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [current, inView, isMobileCarousel, reducedMotion]);

  function move(index: number) {
    if (!isMobileCarousel) return;
    const element = track.current;
    if (!element) return;
    element.scrollTo({ left: slideOffset(element, index), behavior: reducedMotion ? "instant" : "smooth" });
  }

  return (
    <div className="app-block december-discovery">
      <div aria-label="Featured Wakaday banners" className="december-carousel" ref={carousel} role="region">
        <ul className="december-banner-track" id={trackId} onScroll={(event) => {
          if (!isMobileCarousel) return;
          const element = event.currentTarget;
          const step = slideOffset(element, 1);
          if (step > 0) setCurrent(Math.min(banners.length - 1, Math.round(element.scrollLeft / step)));
        }} ref={track}>
          {banners.map(({ image, label, href }) => (
            <li key={image}>
              <a className="december-banner" href={href}>
                <img alt={label} decoding="async" loading="lazy" src={`/images/banners/${image}.webp`} width={1800} height={600} />
              </a>
            </li>
          ))}
        </ul>
        <div className="december-banner-controls">
          {banners.map(({ image, label }, index) => (
            <button aria-controls={trackId} aria-current={current === index ? "true" : undefined}
              aria-label={`Show banner: ${label}`} className="december-banner-dot"
              key={image} onClick={() => move(index)} type="button">
              <span />
            </button>
          ))}
        </div>
      </div>

      {showCards ? (
        <section aria-labelledby={decemberPlacesId} className="december-guide-section">
          <h2 className="app-section-title" id={decemberPlacesId} tabIndex={-1}>December outings in Lagos</h2>
          <ul aria-label="December place cards" className="app-feed december-place-cards" tabIndex={0}>
            {decemberCards.map(({ place, idea }) => <PlaceCard key={place.id} place={{ ...place, category: idea }} saved={saved} />)}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
