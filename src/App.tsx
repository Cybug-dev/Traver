import { lazy, Suspense, useEffect, useState } from "react";
import { domAnimation, LazyMotion, useReducedMotion } from "motion/react";
import Navbar from "./components/navigation/Navbar";
import BrandLink from "./components/branding/BrandLink";
import TripSearchForm from "./components/search/TripSearchForm";
import AboutSection from "./sections/about/AboutSection";
import DecemberSection from "./sections/DecemberSection";
import DestinationsSection from "./sections/destinations/DestinationsSection";
import HeroSection from "./sections/hero/HeroSection";
import { FAQSection, FeaturesSection, FieldNotesSection } from "./sections/TravelSections";
import TravelerStoriesSection from "./sections/TravelerStoriesSection";

import { destinations } from "./data/destinations";

const AccountPage = lazy(() => import("./components/account/AccountPage"));
const AppPage = lazy(() => import("./sections/app/AppPage"));
const TravelPage = lazy(() => import("./sections/TravelPage"));

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, "");
  if (path === "/login" || path === "/signup") {
    return (
      <Suspense fallback={null}>
        <AccountPage mode={path === "/signup" ? "signup" : "login"} />
      </Suspense>
    );
  }
  if (path === "/app" || path === "/app/plan" || path === "/app/saved" || path === "/app/profile" || path === "/app/explore" || path.startsWith("/app/explore/")) {
    return <Suspense fallback={null}><AppPage path={path} /></Suspense>;
  }
  if (path === "/explore" || path.startsWith("/explore/")) {
    return <Suspense fallback={null}><AppPage path={`/app${path}`} /></Suspense>;
  }
  if (path === "/destinations" || path.startsWith("/destinations/") || path === "/field-notes"
    || path === "/stories" || path.startsWith("/stories/")) {
    return <Suspense fallback={null}><TravelPage path={path} /></Suspense>;
  }
  return <LandingPage />;
}

function BackToTop() {
  const [visible, setVisible] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const hero = document.getElementById("home");
    if (!hero) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setVisible(!entry.isIntersecting);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  if (!visible) return null;

  return (
    <button aria-label="Back to top" className="back-to-top" onClick={() => {
      document.getElementById("main-content")?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: reduceMotion ? "instant" : "smooth" });
    }} type="button">
      <span aria-hidden="true">↑</span>
    </button>
  );
}

function LandingPage() {
  const [location, setLocation] = useState(() => {
    const place = new URLSearchParams(window.location.search).get("destination");
    return destinations.find(({ id }) => id === place)?.name ?? "";
  });
  const [activeDestination, setActiveDestination] = useState(0);

  useEffect(() => {
    const target = window.location.hash.slice(1);
    if (target) document.getElementById(target)?.scrollIntoView({ behavior: "instant" });
  }, []);

  return (
    <LazyMotion features={domAnimation} strict>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <HeroSection />
        <TripSearchForm location={location} onLocationChange={setLocation} />
        <AboutSection />
        <FeaturesSection />
        <DestinationsSection activeIndex={activeDestination} onPlan={setLocation} onSelect={setActiveDestination} />
        <DecemberSection />
        <FieldNotesSection />
        <TravelerStoriesSection />
        <FAQSection />
        <section aria-labelledby="closing-heading" className="closing-section">
          <div aria-hidden="true" className="closing-sun" />
          <div className="page-shell closing-content">
            <h2 className="editorial-title" id="closing-heading">So, where are <em>we going?</em></h2>
            <a href="/app/plan" className="pill-button dark-button">Plan a day out <span aria-hidden="true" className="diagonal-arrow" /></a>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="page-shell footer-layout">
          <BrandLink href="#home" />
          <nav aria-label="Footer">
            <a href="#about">About</a>
            <a href="#destinations">Lagos picks</a>
            <a href="/stories">Lagos stories</a>
            <a href="#faq">FAQs</a>
            <a href="/photo-credits.html">Credits</a>
          </nav>
        </div>
      </footer>
      <BackToTop />
    </LazyMotion>
  );
}
