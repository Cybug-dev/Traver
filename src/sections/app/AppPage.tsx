import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import BrandLink from "../../components/branding/BrandLink";
import { BrowseCategories, LagosPicks } from "../explore/DiscoveryCards";
import { exploreUrl } from "../explore/discovery";
import ExplorePage from "../explore/ExplorePage";
import AppIcon from "./AppIcon";
import PlanPage from "./PlanPage";
import { addPlanStop, initialPlan, type PlanStop } from "./plan";
import "./app.css";

const guestSessionKey = "wakaday.guestAcknowledged";
const appPath = /^\/app(?:\/plan|\/explore(?:\/[^/]+)?)?$/;

function readGuestSession() {
  try {
    return sessionStorage.getItem(guestSessionKey) === "yes";
  } catch {
    return false;
  }
}

function GuestEntry({ onContinue }: { onContinue: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const panel = dialog.current;
    if (panel && !panel.open) panel.showModal();
  }, []);

  return (
    <main className="app-entry">
      <BrandLink href="/" />
      <h1 className="editorial-title">Welcome to <em>Wakaday.</em></h1>
      <button className="pill-button dark-button" onClick={() => dialog.current?.showModal()} ref={openButton} type="button">
        Continue as guest
      </button>
      <dialog
        aria-describedby="guest-description"
        aria-labelledby="guest-title"
        className="app-dialog guest-dialog"
        onClose={() => openButton.current?.focus()}
        ref={dialog}
      >
        <div className="guest-dialog-content">
          <div className="guest-dialog-art" aria-hidden="true">
            <img alt="" height="144" src="/wakaday-mark.png" width="144" />
            <span><AppIcon name="compass" /></span>
          </div>
          <h2 className="editorial-title" id="guest-title">Explore as a <em>guest.</em></h2>
          <p id="guest-description">Accounts are coming soon. You can explore now, but any plans and notes you create as a guest won’t be saved.</p>
          <button autoFocus className="pill-button dark-button" onClick={onContinue} type="button">
            Enter Wakaday <AppIcon name="arrow" />
          </button>
          <a className="guest-exit" href="/">Back to the website</a>
        </div>
      </dialog>
    </main>
  );
}

function AppHome({ navigate }: { navigate: (href: string) => void }) {
  return (
    <>
      <header className="app-intro">
        <h1 className="editorial-title">Where to <em>today?</em></h1>
        <p>Find a good place for your next day out in Lagos.</p>
      </header>
      <form action="/app/explore" className="app-search" method="get" onSubmit={(event) => {
        event.preventDefault();
        navigate(exploreUrl({ q: String(new FormData(event.currentTarget).get("q") ?? "").trim() }));
      }}>
        <label className="app-search-field">
          <AppIcon name="search" />
          <span className="sr-only">Find a place in Lagos</span>
          <input maxLength={120} name="q" placeholder="Try Nike Art Gallery" type="search" />
        </label>
        <button aria-label="Search places" className="app-search-submit" type="submit"><AppIcon name="arrow" /></button>
      </form>
      <BrowseCategories />
      <section aria-labelledby="coast-title" className="app-feature">
        <img alt="" decoding="async" src="/images/editorial/la-campagne-tropicana-beach.webp" />
        <div className="app-feature-content">
          <p className="section-kicker"><AppIcon name="pin" /> Ibeju-Lekki</p>
          <h2 id="coast-title">A day by the water.</h2>
          <p>La Campagne Tropicana Beach Resort</p>
          <a className="pill-button accent-button" href={exploreUrl({ q: "La Campagne Tropicana" })}>Find this place <AppIcon name="arrow" /></a>
        </div>
        <a className="app-feature-credit" href="https://commons.wikimedia.org/wiki/File:La_Campagne_Tropicana_Beach_Resort_002.jpg">Photo by Isaacayodele32</a>
      </section>
      <LagosPicks />
    </>
  );
}

export default function AppPage({ path }: { path: string }) {
  const [isGuest, setIsGuest] = useState(readGuestSession);
  const [route, setRoute] = useState(() => ({ path, search: window.location.search }));
  const [plan, setPlan] = useState(initialPlan);
  const content = useRef<HTMLElement>(null);
  const isExplore = route.path === "/app/explore" || route.path.startsWith("/app/explore/");
  const isPlan = route.path === "/app/plan";
  const placeId = isExplore ? route.path.slice("/app/explore/".length) : "";
  const searchHref = placeId ? `/app/explore${route.search}` : "/app/explore";

  useEffect(() => {
    if (!isGuest) document.title = "Enter Wakaday";
    else if (!isExplore) document.title = isPlan ? "Plan an outing · Wakaday" : "Home · Wakaday";
  }, [isGuest, isExplore, isPlan]);

  useLayoutEffect(() => {
    if (isGuest && content.current && !content.current.contains(document.activeElement)) {
      content.current.focus({ preventScroll: true });
    }
  }, [isGuest, route.path, route.search]);

  useEffect(() => {
    function onPopState() {
      const { pathname, search } = window.location;
      const nextPath = pathname.replace(/\/+$/, "").replace(/^\/explore(?=\/|$)/, "/app/explore");
      if (appPath.test(nextPath)) setRoute({ path: nextPath, search });
    }
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) setPlan(initialPlan);
    }
    window.addEventListener("popstate", onPopState);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  function navigate(href: string) {
    const url = new URL(href, window.location.href);
    if (url.pathname === window.location.pathname && url.search === window.location.search) return;
    window.history.pushState(null, "", url);
    content.current?.scrollTo({ top: 0, behavior: "instant" });
    window.scrollTo({ top: 0, behavior: "instant" });
    setRoute({ path: url.pathname, search: url.search });
  }

  function handleAppLink(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
    const url = new URL(link.href);
    if (url.origin !== window.location.origin || url.hash || !appPath.test(url.pathname)) return;
    event.preventDefault();
    navigate(url.href);
  }

  function planVisit(stop: PlanStop) {
    setPlan((current) => addPlanStop(current, stop));
    navigate("/app/plan");
  }

  function startGuestSession() {
    try {
      sessionStorage.setItem(guestSessionKey, "yes");
    } catch {
      // The current page can still open when browser storage is unavailable.
    }
    setIsGuest(true);
  }

  if (!isGuest) return <GuestEntry onContinue={startGuestSession} />;

  return (
    <div className="app-shell" onClick={handleAppLink}>
      <a className="skip-link" href="#app-content">Skip to content</a>
      <header className="app-topbar">
        <BrandLink href="/app" />
        <div className="app-topbar-meta">
          <span className="app-city"><AppIcon name="pin" /> Lagos, NG</span>
          <span className="app-guest-label">Guest mode</span>
        </div>
      </header>
      <nav aria-label="Wakaday app" className="app-navigation">
        <div className="app-tabs" data-active={isExplore ? "explore" : isPlan ? "plan" : "home"}>
          <a aria-current={!isExplore && !isPlan ? "page" : undefined} className="app-tab" href="/app"><AppIcon name="home" /> Home</a>
          <a aria-current={isExplore ? (placeId ? "location" : "page") : undefined} className="app-tab" href={searchHref}><AppIcon name="compass" /> Explore</a>
          <a aria-current={isPlan ? "page" : undefined} className="app-tab" href="/app/plan"><AppIcon name="calendar" /> Plan</a>
          <button aria-label="Journal, coming soon" className="app-tab" disabled type="button"><AppIcon name="journal" /> Journal</button>
        </div>
        <a className="app-site-link" href="/">Wakaday website <AppIcon name="arrow" /></a>
      </nav>
      <main className="app-content" id="app-content" ref={content} tabIndex={-1}>
        <div className="app-screen" key={route.path}>
          {isExplore ? (
            <ExplorePage key={route.search} navigate={navigate} onPlanVisit={planVisit} placeId={placeId} search={route.search} />
          ) : isPlan ? <PlanPage draft={plan} setDraft={setPlan} /> : <AppHome navigate={navigate} />}
        </div>
      </main>
    </div>
  );
}
