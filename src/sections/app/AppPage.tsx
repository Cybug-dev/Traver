import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import BrandLink from "../../components/branding/BrandLink";
import Dashboard from "./Dashboard";
import ExplorePage from "../explore/ExplorePage";
import { discoveryOccasions, exploreResultsId, readExploreFilters } from "../explore/discovery";
import { clearExploreScroll, readExploreScroll, saveExploreScroll } from "../explore/placeCache";
import AppIcon from "./AppIcon";
import PlanPage from "./PlanPage";
import PreferenceSetup from "./PreferenceSetup";
import ProductTour from "./ProductTour";
import ProfilePage, { type ProfileDraftSnapshot, type ProfileToastPayload } from "./ProfilePage";
import { productTourSteps, readTourOutcome, writeTourOutcome, type TourOutcome } from "./productTourData";
import SavedPage from "./SavedPage";
import { addPlanStop, initialPlan, readPlanHandoff, stopKey, type PlanStop } from "./plan";
import { defaultPreferences, formatArea, readPreferences, requestDeviceLocation, savePreferences, type Coordinates, type Preferences } from "./preferences";
import { useSavedPlaces } from "./savedPlaces";
import "./app.css";

const guestSessionKey = "wakaday.guestAcknowledged";
const sidebarKey = "wakaday.sidebarCollapsed";
const appPath = /^\/app(?:\/plan|\/saved|\/profile|\/explore(?:\/[^/]+)?)?$/;

function readGuestSession() {
  try {
    return sessionStorage.getItem(guestSessionKey) === "yes";
  } catch {
    return false;
  }
}

function readSidebarPreference() {
  try {
    return localStorage.getItem(sidebarKey) === "yes";
  } catch {
    return false;
  }
}

function rememberGuestSession() {
  try {
    sessionStorage.setItem(guestSessionKey, "yes");
  } catch {
    // The current visit still works when browser storage is unavailable.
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

export default function AppPage({ path }: { path: string }) {
  const [preferences, setPreferences] = useState(readPreferences);
  const [handoff] = useState(() => {
    const hash = window.location.hash;
    const draft = path === "/app/plan" ? readPlanHandoff(hash) : null;
    return draft ? { hash, draft } : null;
  });
  const [isGuest, setIsGuest] = useState(() => readGuestSession() || Boolean(handoff && preferences));
  const [route, setRoute] = useState(() => ({ path, search: window.location.search, hash: handoff ? "" : window.location.hash }));
  const [plan, setPlan] = useState(() => handoff?.draft ?? initialPlan);
  const [selectedPlanStop, setSelectedPlanStop] = useState<string | null>(null);
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [tourOutcome, setTourOutcome] = useState(readTourOutcome);
  const [activeTourStep, setActiveTourStep] = useState<number | null>(null);
  const tourNavigated = useRef(false);
  const tourOpener = useRef<HTMLAnchorElement | null>(null);
  const profileButton = useRef<HTMLAnchorElement>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readSidebarPreference);
  const [tooltipDismissed, setTooltipDismissed] = useState(false);
  const [unsavedProfileDraft, setUnsavedProfileDraft] = useState<ProfileDraftSnapshot | null>(null);
  const unsavedProfileRef = useRef<ProfileDraftSnapshot | null>(null);
  unsavedProfileRef.current = unsavedProfileDraft;
  const [profileToast, setProfileToast] = useState<(ProfileToastPayload & { id: number; clearUnsavedOnDismiss?: boolean }) | null>(null);
  const saved = useSavedPlaces();
  const savedDismissRef = useRef(saved.dismissNotice);
  savedDismissRef.current = saved.dismissNotice;
  const content = useRef<HTMLElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const scrollToResultsOnArrival = useRef(false);
  const pendingScrollRestore = useRef<string | null>(null);
  const routeRef = useRef(route);
  routeRef.current = route;
  const homeHistoryState = useRef<unknown>(null);
  const lastFocusedRoute = useRef<typeof route | null>(null);
  const isOnboarding = preferences === null;
  const isExplore = route.path === "/app/explore" || route.path.startsWith("/app/explore/");
  const isPlan = route.path === "/app/plan";
  const isSaved = route.path === "/app/saved";
  const isProfile = route.path === "/app/profile";
  const tourStep = activeTourStep ?? (!tourOutcome && route.path === "/app" && !isProfile && isGuest && !isOnboarding ? 0 : null);
  const placeId = isExplore ? route.path.slice("/app/explore/".length) : "";
  const [lastExploreSearch, setLastExploreSearch] = useState("");
  const openedFromSaved = Boolean(placeId && new URLSearchParams(route.search).has("fromSaved"));
  if (isExplore && !openedFromSaved && tourStep === null && lastExploreSearch !== route.search) setLastExploreSearch(route.search);
  const searchHref = `/app/explore${lastExploreSearch}`;
  const region = (preferences && formatArea(preferences)) || (coordinates ? "Near you" : "Nigeria");
  const sidebarAction = sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar";

  const showProfileToast = useCallback((toast: ProfileToastPayload & { clearUnsavedOnDismiss?: boolean }) => {
    savedDismissRef.current();
    setProfileToast({ ...toast, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!profileToast) return;
    const timer = window.setTimeout(() => {
      if (profileToast.clearUnsavedOnDismiss) setUnsavedProfileDraft(null);
      setProfileToast(null);
    }, 5200);
    return () => window.clearTimeout(timer);
  }, [profileToast]);

  useLayoutEffect(() => {
    if (isSaved && saved.notice?.focusUndo) undoButton.current?.focus({ preventScroll: true });
  }, [isSaved, saved.notice]);

  useLayoutEffect(() => {
    if (!isGuest || isOnboarding || !isPlan || !handoff || window.location.hash !== handoff.hash) return;
    rememberGuestSession();
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  }, [isGuest, isOnboarding, isPlan, handoff]);

  useEffect(() => {
    if (isOnboarding) document.title = "Welcome · Wakaday";
    else if (!isGuest) document.title = "Enter Wakaday";
    else if (!isExplore) document.title = isProfile ? "Profile & settings · Wakaday" : isSaved ? "Saved places · Wakaday" : isPlan ? "Plan an outing · Wakaday" : "Home · Wakaday";
  }, [isGuest, isOnboarding, isExplore, isPlan, isSaved, isProfile]);

  const restoreLocation = preferences?.location === "device" || (isExplore && !placeId && readExploreFilters(route.search).near);
  useEffect(() => {
    if (!isGuest || !restoreLocation || coordinates || !navigator.permissions?.query) return;
    let active = true;
    navigator.permissions.query({ name: "geolocation" }).then(async ({ state }) => {
      if (!active || state !== "granted") return;
      const position = await requestDeviceLocation();
      if (active) setCoordinates(position);
    }).catch(() => { /* Leave manual area selection available. */ });
    return () => { active = false; };
  }, [isGuest, restoreLocation, coordinates]);

  useLayoutEffect(() => {
    if (!isGuest || !content.current) return;
    const exploreKey = `${route.path}${route.search}`;
    if (pendingScrollRestore.current === exploreKey && !route.hash) {
      pendingScrollRestore.current = null;
      const savedScroll = readExploreScroll(exploreKey);
      if (savedScroll) {
        content.current.scrollTo({ top: savedScroll.contentTop, behavior: "instant" });
        window.scrollTo({ top: savedScroll.windowY, behavior: "instant" });
      }
      scrollToResultsOnArrival.current = false;
      return;
    }
    const target = route.hash ? document.getElementById(route.hash.slice(1)) : null;
    if (target && content.current.contains(target)) {
      if (lastFocusedRoute.current === route) return;
      lastFocusedRoute.current = route;
      const isResults = target.id === exploreResultsId;
      const animate = isResults && scrollToResultsOnArrival.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: isResults ? "start" : "center", behavior: animate ? "smooth" : "instant" });
    } else if (!content.current.contains(document.activeElement)) {
      content.current.focus({ preventScroll: true });
    }
    scrollToResultsOnArrival.current = false;
  }, [isGuest, isOnboarding, route]);

  useEffect(() => {
    function onPopState() {
      const { pathname, search, hash } = window.location;
      const nextPath = pathname.replace(/\/+$/, "").replace(/^\/explore(?=\/|$)/, "/app/explore");
      if (appPath.test(nextPath)) {
        const previous = routeRef.current;
        if (previous.path === "/app/explore" && nextPath.startsWith("/app/explore/")) {
          saveExploreScroll(`${previous.path}${previous.search}`, {
            windowY: window.scrollY,
            contentTop: content.current?.scrollTop ?? 0,
          });
        }
        pendingScrollRestore.current = previous.path.startsWith("/app/explore/") && nextPath === "/app/explore" && !hash
          ? `${nextPath}${search}`
          : null;
        if (previous.path === "/app/profile" && nextPath !== "/app/profile" && unsavedProfileRef.current !== null) {
          showProfileToast({
            icon: "pin",
            text: "Profile changes weren’t saved.",
            actionLabel: "Review",
            clearUnsavedOnDismiss: true,
            onAction: () => {
              setProfileToast(null);
              navigate("/app/profile");
            },
          });
        }
        setSelectedPlanStop(null);
        setRoute({ path: nextPath, search, hash });
      }
    }
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) setPlan(handoff && handoff.hash === window.location.hash ? handoff.draft : initialPlan);
    }
    window.addEventListener("popstate", onPopState);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [handoff]);

  function navigate(href: string, replace = false) {
    const url = new URL(href, window.location.href);
    if (url.href === window.location.href) return;
    if (route.path === "/app/profile" && url.pathname !== "/app/profile" && unsavedProfileRef.current !== null) {
      showProfileToast({
        icon: "pin",
        text: "Profile changes weren’t saved.",
        actionLabel: "Review",
        clearUnsavedOnDismiss: true,
        onAction: () => {
          setProfileToast(null);
          navigate("/app/profile");
        },
      });
    } else if (url.pathname === "/app/profile" && profileToast?.clearUnsavedOnDismiss) {
      setProfileToast(null);
    }
    scrollToResultsOnArrival.current = url.pathname === "/app/explore" && url.hash === `#${exploreResultsId}`;
    if (route.path === "/app/explore" && url.pathname.startsWith("/app/explore/")) {
      saveExploreScroll(`${route.path}${route.search}`, {
        windowY: window.scrollY,
        contentTop: content.current?.scrollTop ?? 0,
      });
    }
    const returningFromPlace = route.path.startsWith("/app/explore/") && url.pathname === "/app/explore" && !url.hash;
    if (returningFromPlace) {
      pendingScrollRestore.current = `${url.pathname}${url.search}`;
    } else {
      pendingScrollRestore.current = null;
      if (route.path === "/app/explore" && url.pathname === "/app/explore") {
        clearExploreScroll(`${url.pathname}${url.search}`);
      }
    }
    if (route.path === "/app") homeHistoryState.current = window.history.state;
    const historyState = url.pathname === "/app" ? homeHistoryState.current : null;
    if (replace) window.history.replaceState(historyState, "", url);
    else window.history.pushState(historyState, "", url);
    if (!returningFromPlace && (route.path !== "/app/explore" || url.pathname !== route.path)) {
      content.current?.scrollTo({ top: 0, behavior: "instant" });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    setSelectedPlanStop(null);
    setRoute({ path: url.pathname, search: url.search, hash: url.hash });
  }

  function replaceSavedSearch(search: string) {
    if (search === route.search) return;
    window.history.replaceState(window.history.state, "", `/app/saved${search}`);
    setRoute({ ...route, search });
  }

  function rememberTour(outcome: TourOutcome) {
    const next = tourOutcome === "completed" ? "completed" : outcome;
    setTourOutcome(next);
    writeTourOutcome(next);
  }

  function moveTour(step: number) {
    const next = productTourSteps[step];
    if (!next) return;
    // A tour in progress is considered dismissed if the user leaves or refreshes.
    if (step === 1 && !tourOutcome) rememberTour("dismissed");
    setActiveTourStep(step);
    if (next.route && (next.route !== route.path || route.search || route.hash)) {
      navigate(next.route, tourNavigated.current);
      tourNavigated.current = true;
    }
  }

  function finishTour(outcome: TourOutcome) {
    rememberTour(outcome);
    setActiveTourStep(null);
    const origin = tourOpener.current;
    tourOpener.current = null;
    if (outcome === "completed") navigate(searchHref, tourNavigated.current);
    tourNavigated.current = false;
    window.requestAnimationFrame(() => {
      const target = outcome === "dismissed" && origin?.isConnected ? origin : content.current;
      target?.focus({ preventScroll: true });
    });
  }

  function takeTour() {
    tourOpener.current = profileButton.current;
    tourNavigated.current = false;
    setActiveTourStep(0);
  }

  function handleAppLink(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
    const url = new URL(link.href);
    if (url.origin !== window.location.origin || !appPath.test(url.pathname)) return;
    if (url.hash && url.pathname === window.location.pathname && url.search === window.location.search) return;
    event.preventDefault();
    navigate(url.href);
  }

  function planVisit(stop: PlanStop) {
    const { occasion, customOccasion } = readExploreFilters(route.search);
    const planOccasion = occasion === "custom" ? customOccasion : discoveryOccasions.find(({ id }) => id === occasion)?.planLabel;
    setPlan((current) => addPlanStop(!current.occasion && planOccasion ? { ...current, occasion: planOccasion } : current, stop));
    navigate("/app/plan");
    setSelectedPlanStop(stopKey(stop));
  }

  async function locateForDiscovery(refresh: boolean) {
    setCoordinates(await requestDeviceLocation(refresh));
  }

  function updatePreferences(next: Preferences, location: Coordinates | null) {
    savePreferences(next);
    setPreferences(next);
    setCoordinates(location);
    setUnsavedProfileDraft(null);
  }

  function startGuestSession() {
    rememberGuestSession();
    setIsGuest(true);
  }

  function toggleSidebar() {
    const collapsed = !sidebarCollapsed;
    setSidebarCollapsed(collapsed);
    try {
      localStorage.setItem(sidebarKey, collapsed ? "yes" : "no");
    } catch {
      // The sidebar still toggles when browser storage is unavailable.
    }
  }

  if (isOnboarding) return (
    <PreferenceSetup initial={defaultPreferences} initialCoordinates={null} onSave={(next, location) => {
      updatePreferences(next, location);
      window.scrollTo({ top: 0, behavior: "instant" });
      startGuestSession();
    }} />
  );

  if (!isGuest) return <GuestEntry onContinue={startGuestSession} />;

  return (
    <div className="app-shell" data-sidebar-collapsed={sidebarCollapsed} onClick={handleAppLink}>
      <a className="skip-link" href="#app-content">Skip to content</a>
      <header className="app-topbar" data-tour-chrome="header">
        <BrandLink href="/app" />
        <div className="app-topbar-meta">
          <span className="app-city" title={region}><AppIcon name="pin" /> <span>{region}</span></span>
          <a aria-current={isProfile ? "page" : undefined} aria-label="Profile and settings" className="app-profile" href="/app/profile" ref={profileButton}><AppIcon name="profile" /></a>
        </div>
      </header>
      <nav aria-label="Wakaday app" className="app-navigation" data-tour-chrome="navigation" data-tooltip-dismissed={tooltipDismissed} onFocus={() => setTooltipDismissed(false)} onPointerOver={() => setTooltipDismissed(false)} onKeyDown={(event) => {
        if (event.key === "Escape") setTooltipDismissed(true);
      }}>
        <button aria-controls="app-sidebar-links" aria-expanded={!sidebarCollapsed} aria-label={sidebarAction} className="app-sidebar-toggle" data-tooltip={sidebarAction} onClick={toggleSidebar} type="button">
          <AppIcon name={sidebarCollapsed ? "sidebarOpen" : "sidebarClose"} />
          <span className="app-nav-label">Collapse</span>
        </button>
        <div className="app-navigation-links" id="app-sidebar-links">
          <div className="app-tabs" data-active={isProfile ? "none" : isExplore ? "explore" : isPlan ? "plan" : isSaved ? "saved" : "home"}>
            <a aria-current={route.path === "/app" ? "page" : undefined} aria-label="Home" className="app-tab" data-tooltip="Home" href="/app"><AppIcon name="home" /><span className="app-nav-label">Home</span></a>
            <a aria-current={isExplore ? (placeId ? "location" : "page") : undefined} aria-label="Explore" className="app-tab" data-tooltip="Explore" href={searchHref}><AppIcon name="compass" /><span className="app-nav-label">Explore</span></a>
            <a aria-current={isPlan ? "page" : undefined} aria-label="Plan" className="app-tab" data-tooltip="Plan" href="/app/plan"><AppIcon name="calendar" /><span className="app-nav-label">Plan</span></a>
            <a aria-current={isSaved ? "page" : undefined} aria-label="Saved" className="app-tab" data-tooltip="Saved" href="/app/saved"><AppIcon name="bookmark" /><span className="app-nav-label">Saved</span></a>
          </div>
          <a aria-label="Wakaday website" className="app-site-link" data-tooltip="Wakaday website" href="/"><AppIcon name="arrow" /><span className="app-nav-label">Wakaday website</span></a>
        </div>
      </nav>
      <main className="app-content" id="app-content" ref={content} tabIndex={-1}>
        <div className="app-screen" key={route.path}>
          {isExplore ? (
            <ExplorePage coordinates={coordinates} navigate={navigate} onLocate={locateForDiscovery} onPlanVisit={planVisit} placeId={placeId} preferences={preferences} saved={saved} search={route.search} />
          ) : isPlan ? <PlanPage draft={plan} selectedStopKey={selectedPlanStop} setDraft={setPlan} skipIntroTour={tourStep !== null || Boolean(handoff || selectedPlanStop) || route.hash === "#plan-date"} />
            : isSaved ? <SavedPage onSearchChange={replaceSavedSearch} saved={saved} search={route.search} />
            : isProfile ? (
              <ProfilePage
                coordinates={coordinates}
                initialDraft={unsavedProfileDraft}
                navigate={navigate}
                onDraftChange={setUnsavedProfileDraft}
                onNotify={showProfileToast}
                onSave={updatePreferences}
                onTakeTour={takeTour}
                preferences={preferences}
              />
            )
            : <Dashboard coordinates={coordinates} navigate={navigate} onEditPreferences={() => navigate("/app/profile")} onLocate={locateForDiscovery} preferences={preferences} saved={saved} />}
        </div>
      </main>
      <span aria-atomic="true" className="sr-only" role="status">{saved.notice?.text ?? profileToast?.text}</span>
      {saved.notice ? (
        <div className="app-toast-slot">
          <div className="app-toast">
            <AppIcon name="bookmark" />
            <span>{saved.notice.text}</span>
            {saved.notice.undo ? (
              <>
                <button onClick={() => {
                  content.current?.focus({ preventScroll: true });
                  saved.notice?.undo?.();
                }} ref={undoButton} type="button">Undo</button>
                <button aria-label="Dismiss saved place message" onClick={() => {
                  content.current?.focus({ preventScroll: true });
                  saved.dismissNotice();
                }} type="button"><AppIcon name="close" /></button>
              </>
            ) : null}
          </div>
        </div>
      ) : profileToast ? (
        <div className="app-toast-slot">
          <div className="app-toast" key={profileToast.id}>
            <AppIcon name={profileToast.icon} />
            <span>{profileToast.text}</span>
            {profileToast.actionLabel && profileToast.onAction ? (
              <button onClick={() => {
                const action = profileToast.onAction;
                setProfileToast(null);
                action?.();
              }} type="button">{profileToast.actionLabel}</button>
            ) : null}
            <button aria-label="Dismiss notification" onClick={() => {
              if (profileToast.clearUnsavedOnDismiss) setUnsavedProfileDraft(null);
              setProfileToast(null);
            }} type="button"><AppIcon name="close" /></button>
          </div>
        </div>
      ) : null}
      {tourStep !== null ? <ProductTour onComplete={() => finishTour("completed")} onDismiss={() => finishTour("dismissed")} onStep={moveTour} path={route.path} step={tourStep} /> : null}
    </div>
  );
}
