import { lazy, Suspense, useEffect, useState } from "react";
import { domAnimation, LazyMotion } from "motion/react";
import Navbar from "./components/navigation/Navbar";
import BrandLink from "./components/branding/BrandLink";
import TripSearchForm from "./components/search/TripSearchForm";
import AboutSection from "./sections/about/AboutSection";
import DestinationsSection from "./sections/destinations/DestinationsSection";
import HeroSection from "./sections/hero/HeroSection";
import { FeaturesSection, FieldNotesSection } from "./sections/TravelSections";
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
  if (path === "/app" || path === "/app/plan" || path === "/app/explore" || path.startsWith("/app/explore/")) {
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

function LandingPage() {
  const [location, setLocation] = useState(() => {
    const place = new URLSearchParams(window.location.search).get("destination");
    return destinations.find(({ id }) => id === place)?.name ?? "";
  });
  const [activeDestination, setActiveDestination] = useState(0);
  const [ambientPaused, setAmbientPaused] = useState(false);

  useEffect(() => {
    const target = window.location.hash.slice(1);
    if (target) document.getElementById(target)?.scrollIntoView({ behavior: "instant" });
  }, []);

  return (
    <LazyMotion features={domAnimation} strict>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      <main data-ambient-paused={ambientPaused} id="main-content" tabIndex={-1}>
        <HeroSection />
        <TripSearchForm location={location} onLocationChange={setLocation} />
        <AboutSection />
        <FeaturesSection />
        <DestinationsSection activeIndex={activeDestination} onPlan={setLocation} onSelect={setActiveDestination} />
        <FieldNotesSection />
        <TravelerStoriesSection />
        <section aria-labelledby="closing-heading" className="closing-section">
          <div aria-hidden="true" className="closing-sun" />
          <div className="page-shell closing-content">
            <h2 className="editorial-title" id="closing-heading">Your next story <em>starts outside.</em></h2>
            <a href="#trip-search" className="pill-button dark-button">Start planning <span aria-hidden="true" className="diagonal-arrow" /></a>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="page-shell footer-layout">
          <BrandLink href="#home" />
          <nav aria-label="Footer">
            <a href="#about">The journal</a>
            <a href="#destinations">Destinations</a>
            <a href="#field-notes">Field notes</a>
            <a href="/stories">Traveler stories</a>
            <a href="#trip-search">Plan a trip</a>
            <a href="/login">Sign in</a>
            <a href="/signup">Sign up</a>
          </nav>
          <div className="footer-actions">
            <button
              aria-pressed={ambientPaused}
              className="ambient-toggle"
              onClick={() => setAmbientPaused((paused) => !paused)}
              type="button"
            >
              Pause motion
            </button>
            <a className="footer-top" href="#home">Back to top <span aria-hidden="true">↑</span></a>
          </div>
        </div>
      </footer>
    </LazyMotion>
  );
}
