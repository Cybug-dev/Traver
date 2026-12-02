import { useEffect, useLayoutEffect, useRef, useState } from "react";
import BrandLink from "../../components/branding/BrandLink";
import { BrowseCategories, LagosPicks } from "../explore/DiscoveryCards";
import { exploreUrl } from "../explore/discovery";
import ExplorePage from "../explore/ExplorePage";
import AppIcon from "./AppIcon";
import "./app.css";

const guestSessionKey = "wakaday.guestAcknowledged";
const futureTabs = [
  { name: "Plan", icon: "calendar" },
  { name: "Journal", icon: "journal" },
] as const;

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

function AppHome() {
  return (
    <>
      <header className="app-intro">
        <h1 className="editorial-title">Where to <em>today?</em></h1>
        <p>Find a good place for your next day out in Lagos.</p>
      </header>
      <form action="/app/explore" className="app-search" method="get">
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
  const content = useRef<HTMLElement>(null);
  const isExplore = path === "/app/explore" || path.startsWith("/app/explore/");
  const placeId = path.slice("/app/explore/".length);
  const searchHref = placeId ? `/app/explore${window.location.search}` : "/app/explore";

  useEffect(() => {
    if (!isGuest || !isExplore) document.title = isGuest ? "Home · Wakaday" : "Enter Wakaday";
  }, [isGuest, isExplore]);

  useLayoutEffect(() => {
    if (isGuest) content.current?.focus({ preventScroll: true });
  }, [isGuest]);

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
    <div className="app-shell">
      <a className="skip-link" href="#app-content">Skip to content</a>
      <header className="app-topbar">
        <BrandLink href="/app" />
        <div className="app-topbar-meta">
          <span className="app-city"><AppIcon name="pin" /> Lagos, NG</span>
          <span className="app-guest-label">Guest mode</span>
        </div>
      </header>
      <nav aria-label="Wakaday app" className="app-navigation">
        <div className="app-tabs">
          <a aria-current={!isExplore ? "page" : undefined} className="app-tab" href="/app"><AppIcon name="home" /> Home</a>
          <a aria-current={isExplore ? (placeId ? "location" : "page") : undefined} className="app-tab" href={searchHref}><AppIcon name="compass" /> Explore</a>
          {futureTabs.map(({ name, icon }) => (
            <button aria-label={`${name}, coming soon`} className="app-tab" disabled key={name} type="button">
              <AppIcon name={icon} /> {name}
            </button>
          ))}
        </div>
        <a className="app-site-link" href="/">Wakaday website <AppIcon name="arrow" /></a>
      </nav>
      <main className="app-content" id="app-content" ref={content} tabIndex={-1}>
        {isExplore ? <ExplorePage placeId={placeId} /> : <AppHome />}
      </main>
    </div>
  );
}
