import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { StatePicker } from "../../components/search/TripPickers";
import { categories } from "../explore/discovery";
import AppIcon from "./AppIcon";
import {
  fetchLiveLocationSuggestions,
  mergeLocationSuggestions,
  resolveManualSuggestion,
  searchLocalLocations,
  stateDisplayName,
  type LocationSuggestion,
} from "./locationSearch";
import {
  formatArea,
  outingOccasions,
  requestDeviceLocation,
  resolveDeviceArea,
  type Coordinates,
  type Interest,
  type Preferences,
} from "./preferences";
import "./profile.css";

type ProfilePageProps = {
  preferences: Preferences;
  coordinates: Coordinates | null;
  onSave: (preferences: Preferences, coordinates: Coordinates | null) => void;
  onTakeTour: () => void;
  navigate: (href: string) => void;
};

function samePreferences(a: Preferences, b: Preferences, coordsA: Coordinates | null, coordsB: Coordinates | null) {
  if (a.location !== b.location || a.state !== b.state || a.city.trim() !== b.city.trim() || a.occasion !== b.occasion) {
    return false;
  }
  if (a.interests.length !== b.interests.length) return false;
  if (a.interests.some((item, index) => item !== b.interests[index])) return false;
  if (a.location === "device") {
    return coordsA?.latitude === coordsB?.latitude && coordsA?.longitude === coordsB?.longitude;
  }
  return true;
}

function locationSourceMeta(pref: Preferences, coords: Coordinates | null) {
  if (pref.location === "device") {
    const resolvedName = formatArea(pref);
    return {
      badge: "Device GPS",
      badgeKind: "device" as const,
      title: resolvedName || (coords ? "Current device area" : "Device location enabled"),
      detail: resolvedName
        ? "Detected from your device’s GPS position."
        : coords
          ? "Using your device coordinates for nearby places."
          : "GPS preference saved — tap Refresh location or allow browser access to update.",
    };
  }
  if (pref.location === "manual" && pref.state) {
    return {
      badge: "Manual selection",
      badgeKind: "manual" as const,
      title: formatArea(pref),
      detail: "Chosen manually — works without GPS permission.",
    };
  }
  return {
    badge: "Not set",
    badgeKind: "none" as const,
    title: "Anywhere in Nigeria",
    detail: "Choose a city or area manually, or use your current device location.",
  };
}

export default function ProfilePage({
  preferences,
  coordinates,
  onSave,
  onTakeTour,
  navigate,
}: ProfilePageProps) {
  const [draft, setDraft] = useState<Preferences>(preferences);
  const [draftCoordinates, setDraftCoordinates] = useState<Coordinates | null>(coordinates);
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));

  // Manual location autocomplete state
  const [locationQuery, setLocationQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [liveAreas, setLiveAreas] = useState<{ id: string; mainText: string; secondaryText: string; label: string }[]>([]);
  const [liveSearchStatus, setLiveSearchStatus] = useState<"idle" | "loading" | "offline" | "error" | "unconfigured">("idle");
  const [resolvingArea, setResolvingArea] = useState(false);
  const [manualMessage, setManualMessage] = useState("");
  const [stateDrawerOpen, setStateDrawerOpen] = useState(false);

  // GPS detection state
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState("");

  // Save feedback state
  const [savedNotice, setSavedNotice] = useState("");

  const comboboxRef = useRef<HTMLDivElement>(null);
  const locationRequestId = useRef(0);
  const resolveRequestId = useRef(0);
  const listboxId = useId();

  useEffect(() => {
    document.title = "Profile & settings · Wakaday";
  }, []);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // Sync restored device coordinates if preferences haven't been modified yet.
  useEffect(() => {
    if (coordinates && draft.location === "device" && !draftCoordinates && preferences.location === "device") {
      setDraftCoordinates(coordinates);
    }
  }, [coordinates, draft.location, draftCoordinates, preferences.location]);

  const dirty = !samePreferences(draft, preferences, draftCoordinates, coordinates);

  const localSuggestions = useMemo(() => searchLocalLocations(locationQuery, 7), [locationQuery]);
  const suggestions = useMemo(
    () => mergeLocationSuggestions(localSuggestions, liveAreas, 8),
    [localSuggestions, liveAreas],
  );

  // Debounced live area lookup when online and user types >= 2 chars
  useEffect(() => {
    const trimmed = locationQuery.trim();
    if (!dropdownOpen || trimmed.length < 2) {
      setLiveAreas([]);
      setLiveSearchStatus(!online && trimmed.length >= 2 ? "offline" : "idle");
      return;
    }
    if (!online) {
      setLiveAreas([]);
      setLiveSearchStatus("offline");
      return;
    }

    const controller = new AbortController();
    setLiveSearchStatus("loading");
    const timer = window.setTimeout(async () => {
      try {
        const result = await fetchLiveLocationSuggestions(trimmed, controller.signal);
        if (controller.signal.aborted) return;
        setLiveAreas(result.areas);
        setLiveSearchStatus(result.unavailableReason ?? "idle");
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLiveAreas([]);
        setLiveSearchStatus("error");
      }
    }, 240);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [locationQuery, dropdownOpen, online]);

  // Close autocomplete dropdown on outside click
  useEffect(() => {
    if (!dropdownOpen) return;
    function handleOutside(event: PointerEvent) {
      if (comboboxRef.current && !comboboxRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [dropdownOpen]);

  const sourceMeta = locationSourceMeta(draft, draftCoordinates);

  async function selectSuggestion(suggestion: LocationSuggestion) {
    const request = ++resolveRequestId.current;
    setManualMessage("");
    setGpsError("");
    setDropdownOpen(false);
    setActiveIndex(-1);

    if (suggestion.kind === "local") {
      const resolved = await resolveManualSuggestion(suggestion);
      if (!resolved || request !== resolveRequestId.current) return;
      locationRequestId.current += 1;
      setLocating(false);
      setDraftCoordinates(null);
      setDraft((current) => ({ ...current, location: "manual", state: resolved.state, city: resolved.city }));
      setLocationQuery(resolved.city ? `${resolved.city}, ${stateDisplayName(resolved.state)}` : stateDisplayName(resolved.state));
      setSavedNotice("");
      return;
    }

    setResolvingArea(true);
    try {
      const resolved = await resolveManualSuggestion(suggestion);
      if (request !== resolveRequestId.current) return;
      if (!resolved) {
        setManualMessage("We couldn’t match that suggestion to a Nigerian state. Pick a nearby option or use the state list below.");
        return;
      }
      locationRequestId.current += 1;
      setLocating(false);
      setDraftCoordinates(null);
      setDraft((current) => ({ ...current, location: "manual", state: resolved.state, city: resolved.city }));
      setLocationQuery(resolved.city ? `${resolved.city}, ${stateDisplayName(resolved.state)}` : stateDisplayName(resolved.state));
      setSavedNotice("");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      if (request === resolveRequestId.current) {
        setManualMessage("Couldn’t confirm that area right now. Try a built-in area or choose a state below.");
      }
    } finally {
      if (request === resolveRequestId.current) setResolvingArea(false);
    }
  }

  function handleComboboxKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!dropdownOpen && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      setDropdownOpen(true);
      setActiveIndex(0);
      return;
    }
    if (!dropdownOpen) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (suggestions.length ? (current + 1) % suggestions.length : -1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => (suggestions.length ? (current <= 0 ? suggestions.length - 1 : current - 1) : -1));
    } else if (event.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      event.preventDefault();
      void selectSuggestion(suggestions[activeIndex]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setDropdownOpen(false);
      setActiveIndex(-1);
    }
  }

  async function detectCurrentLocation() {
    const request = ++locationRequestId.current;
    setLocating(true);
    setGpsError("");
    setManualMessage("");
    setSavedNotice("");
    try {
      const coords = await requestDeviceLocation(true);
      if (request !== locationRequestId.current) return;
      const area = online ? await resolveDeviceArea(coords) : null;
      if (request !== locationRequestId.current) return;
      setDraftCoordinates(coords);
      setDraft((current) => ({
        ...current,
        location: "device",
        state: area?.state ?? "",
        city: area?.city ?? "",
      }));
      setLocationQuery("");
    } catch (error) {
      if (request !== locationRequestId.current) return;
      setGpsError(error instanceof Error ? error.message : "Couldn’t detect your location.");
    } finally {
      if (request === locationRequestId.current) setLocating(false);
    }
  }

  function clearLocation() {
    locationRequestId.current += 1;
    resolveRequestId.current += 1;
    setLocating(false);
    setResolvingArea(false);
    setGpsError("");
    setManualMessage("");
    setLocationQuery("");
    setDraftCoordinates(null);
    setDraft((current) => ({ ...current, location: "none", state: "", city: "" }));
    setSavedNotice("");
  }

  function toggleInterest(id: Interest) {
    setSavedNotice("");
    setDraft((current) => ({
      ...current,
      interests: current.interests.includes(id)
        ? current.interests.filter((item) => item !== id)
        : [...current.interests, id],
    }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (locating || resolvingArea) return;
    const location = draft.location === "device" ? "device" : draft.state ? "manual" : "none";
    const normalized: Preferences = {
      ...draft,
      location,
      city: draft.city.trim().slice(0, 80),
    };
    const nextCoords = location === "device" ? draftCoordinates : null;
    onSave(normalized, nextCoords);
    setDraft(normalized);
    setDraftCoordinates(nextCoords);
    const savedArea = formatArea(normalized) || (nextCoords ? "Device GPS location" : "Anywhere in Nigeria");
    setSavedNotice(`Preferences saved — Explore and Places Near You now use ${savedArea}.`);
  }

  function resetDraft() {
    locationRequestId.current += 1;
    resolveRequestId.current += 1;
    setLocating(false);
    setResolvingArea(false);
    setGpsError("");
    setManualMessage("");
    setLocationQuery("");
    setDraft(preferences);
    setDraftCoordinates(coordinates);
    setSavedNotice("");
  }

  const activeDescendantId = dropdownOpen && activeIndex >= 0 && suggestions[activeIndex]
    ? `profile-loc-option-${activeIndex}`
    : undefined;

  return (
    <div className="profile-page">
      <header className="profile-header">
        <div>
          <p className="profile-kicker">Guest workspace</p>
          <h1 className="editorial-title">Profile &amp; <em>settings</em></h1>
          <p className="profile-lead">Manage your discovery location, outing interests, and preferred vibe in one place.</p>
        </div>
        <a className="profile-back-link text-link" href="/app">
          <AppIcon name="back" />
          <span>Back to Home</span>
        </a>
      </header>

      <section aria-labelledby="profile-overview-heading" className="profile-card profile-overview">
        <div aria-hidden="true" className="profile-avatar">
          <span>GU</span>
        </div>
        <div className="profile-overview-copy">
          <h2 className="profile-card-title" id="profile-overview-heading">Guest profile</h2>
          <p>Preferences stay saved on this device. Account sign-in and syncing are not active yet.</p>
          <div className="profile-overview-pills">
            <span className="profile-pill" data-kind={sourceMeta.badgeKind}>
              <AppIcon name="pin" />
              <span>{sourceMeta.title}</span>
            </span>
            <span className="profile-pill">
              <AppIcon name="compass" />
              <span>{draft.interests.length ? `${draft.interests.length} interests` : "All interests"}</span>
            </span>
          </div>
        </div>
      </section>

      <form className="profile-form" onSubmit={handleSubmit}>
        <section aria-labelledby="profile-location-heading" className="profile-card">
          <div className="profile-section-head">
            <div>
              <h2 className="profile-section-title" id="profile-location-heading">Location preferences</h2>
              <p className="profile-section-desc">Set where Wakaday looks for outings, Explore results, and Places Near You.</p>
            </div>
            {draft.location !== "none" ? (
              <button className="profile-clear-button text-link" onClick={clearLocation} type="button">
                Clear location
              </button>
            ) : null}
          </div>

          <div className="profile-location-status" data-source={sourceMeta.badgeKind} role="status">
            <div className="profile-location-status-icon">
              <AppIcon name={sourceMeta.badgeKind === "device" ? "locate" : "pin"} />
            </div>
            <div className="profile-location-status-body">
              <div className="profile-location-status-row">
                <strong>{sourceMeta.title}</strong>
                <span className="profile-source-tag" data-source={sourceMeta.badgeKind}>{sourceMeta.badge}</span>
              </div>
              <small>{sourceMeta.detail}</small>
            </div>
          </div>

          {!online ? (
            <div className="profile-inline-notice" data-tone="muted" role="status">
              <AppIcon name="wifiOff" />
              <span>You’re offline. Built-in Nigerian cities, neighbourhoods, and states still work without GPS.</span>
            </div>
          ) : null}

          <div className="profile-location-methods">
            <div className="profile-method-panel">
              <div className="profile-method-head">
                <h3>Choose location manually</h3>
                <p>Search any city, neighbourhood, town, or state across Nigeria—no GPS needed.</p>
              </div>

              <div className="profile-combobox" ref={comboboxRef}>
                <label className="profile-field-label" htmlFor="profile-location-search">
                  Search city, neighbourhood, or area
                </label>
                <div className="profile-search-box" data-open={dropdownOpen}>
                  <AppIcon name="search" />
                  <input
                    aria-activedescendant={activeDescendantId}
                    aria-autocomplete="list"
                    aria-controls={listboxId}
                    aria-expanded={dropdownOpen}
                    autoComplete="off"
                    id="profile-location-search"
                    maxLength={80}
                    onChange={(event) => {
                      setLocationQuery(event.target.value);
                      setDropdownOpen(true);
                      setActiveIndex(-1);
                      setManualMessage("");
                    }}
                    onFocus={() => setDropdownOpen(true)}
                    onKeyDown={handleComboboxKeyDown}
                    placeholder="e.g. Lekki, Wuse 2, Ikeja, Ibadan…"
                    role="combobox"
                    type="search"
                    value={locationQuery}
                  />
                  {locationQuery ? (
                    <button
                      aria-label="Clear location search"
                      className="profile-search-clear"
                      onClick={() => {
                        setLocationQuery("");
                        setDropdownOpen(true);
                        setActiveIndex(-1);
                      }}
                      type="button"
                    >
                      <AppIcon name="close" />
                    </button>
                  ) : null}
                </div>

                {dropdownOpen ? (
                  <div className="profile-autocomplete-panel">
                    {liveSearchStatus === "loading" ? (
                      <p className="profile-autocomplete-status" role="status">
                        <span aria-hidden="true" className="app-spinner profile-mini-spinner" />
                        Searching Nigerian areas…
                      </p>
                    ) : liveSearchStatus === "offline" && locationQuery.trim().length >= 2 ? (
                      <p className="profile-autocomplete-status" role="status">
                        Offline — showing built-in Nigerian locations.
                      </p>
                    ) : liveSearchStatus === "error" ? (
                      <p className="profile-autocomplete-status" role="status">
                        Live area search is unavailable right now. Showing built-in Nigerian locations.
                      </p>
                    ) : null}

                    {suggestions.length ? (
                      <ul aria-label="Location suggestions" className="profile-autocomplete-list" id={listboxId} role="listbox">
                        {suggestions.map((item, index) => {
                          const isSelected = draft.location === "manual"
                            && draft.state === item.state
                            && draft.city.toLowerCase() === item.city.toLowerCase();
                          return (
                            <li
                              aria-selected={isSelected || index === activeIndex}
                              id={`profile-loc-option-${index}`}
                              key={item.id}
                              role="option"
                            >
                              <button
                                className="profile-autocomplete-option"
                                data-active={index === activeIndex}
                                data-selected={isSelected}
                                onClick={() => void selectSuggestion(item)}
                                type="button"
                              >
                                <span className="profile-option-icon" aria-hidden="true">
                                  <AppIcon name="pin" />
                                </span>
                                <span className="profile-option-copy">
                                  <strong>{item.title}</strong>
                                  <small>{item.subtitle}</small>
                                </span>
                                <span className="profile-option-tag">
                                  {isSelected ? <AppIcon name="check" /> : item.kind === "live" ? "Area" : "Quick pick"}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="profile-autocomplete-empty" role="status">
                        No matching areas found. Try another town or pick a state directly below.
                      </p>
                    )}
                  </div>
                ) : null}
              </div>

              {resolvingArea ? (
                <p className="profile-inline-notice" data-tone="muted" role="status">
                  <span aria-hidden="true" className="app-spinner profile-mini-spinner" />
                  <span>Confirming Nigerian state for that area…</span>
                </p>
              ) : null}

              {manualMessage ? (
                <p className="profile-inline-notice" data-tone="error" role="alert">
                  {manualMessage}
                </p>
              ) : null}

              <div className="profile-state-disclosure">
                <button
                  aria-expanded={stateDrawerOpen}
                  className="profile-disclosure-trigger"
                  onClick={() => setStateDrawerOpen((open) => !open)}
                  type="button"
                >
                  <span>Or pick a state and custom town directly</span>
                  <AppIcon name="chevronDown" />
                </button>
                <div className="profile-disclosure-panel" data-open={stateDrawerOpen}>
                  <div className="profile-disclosure-inner">
                    <div className="app-setup-fields">
                      <StatePicker
                        onSelect={(state) => {
                          locationRequestId.current += 1;
                          setLocating(false);
                          setGpsError("");
                          setManualMessage("");
                          setDraftCoordinates(null);
                          setSavedNotice("");
                          setDraft((current) => ({
                            ...current,
                            location: state ? "manual" : "none",
                            state,
                            city: "",
                          }));
                        }}
                        value={draft.state}
                      />
                      <label>
                        <span>Neighbourhood, town, or city (optional)</span>
                        <input
                          disabled={draft.location !== "manual" || !draft.state}
                          maxLength={80}
                          onChange={(event) => {
                            const nextCity = event.target.value;
                            setSavedNotice("");
                            setDraft((current) => ({
                              ...current,
                              location: current.state ? "manual" : current.location,
                              city: nextCity,
                            }));
                          }}
                          placeholder={draft.location === "manual" && draft.state ? "e.g. Surulere, GRA, Bodija" : "Choose a state first"}
                          value={draft.location === "manual" ? draft.city : ""}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="profile-method-panel profile-gps-panel">
              <div className="profile-method-head">
                <h3>Use my current location</h3>
                <p>Ask your browser for GPS permission to detect your current area in Nigeria.</p>
              </div>
              <button
                className="pill-button dark-button profile-gps-button"
                disabled={locating}
                onClick={() => void detectCurrentLocation()}
                type="button"
              >
                {locating ? (
                  <>
                    <span aria-hidden="true" className="app-spinner profile-button-spinner" />
                    <span>Detecting location…</span>
                  </>
                ) : (
                  <>
                    <AppIcon name="locate" />
                    <span>{draft.location === "device" ? "Refresh my location" : "Use my current location"}</span>
                  </>
                )}
              </button>
              {gpsError ? (
                <p className="profile-inline-notice" data-tone="error" role="alert">
                  <span>
                    {gpsError} You can still search and pick any area manually without GPS.
                    {window.self !== window.top ? (
                      <> <a className="text-link" href={window.location.href} rel="noopener noreferrer" target="_blank">Open Wakaday in a new tab</a>.</>
                    ) : null}
                  </span>
                </p>
              ) : null}
            </div>
          </div>
        </section>

        <section aria-labelledby="profile-interests-heading" className="profile-card">
          <div className="profile-section-head">
            <div>
              <h2 className="profile-section-title" id="profile-interests-heading">Discovery interests</h2>
              <p className="profile-section-desc">Choose the types of spots Wakaday should prioritize for you.</p>
            </div>
            <span className="profile-count-badge">
              {draft.interests.length ? `${draft.interests.length} of ${categories.length}` : "None selected"}
            </span>
          </div>

          <fieldset aria-label="Discovery interests" className="profile-interest-grid">
            {categories.map(({ id, label }) => {
              const checked = draft.interests.includes(id);
              return (
                <label className="profile-interest-tile" data-checked={checked} key={id}>
                  <input
                    checked={checked}
                    className="sr-only"
                    onChange={() => toggleInterest(id)}
                    type="checkbox"
                  />
                  <span className="profile-interest-icon" aria-hidden="true">
                    <AppIcon name={id} />
                  </span>
                  <span className="profile-interest-label">{label}</span>
                  <span className="profile-interest-check" aria-hidden="true">
                    <AppIcon name="check" />
                  </span>
                </label>
              );
            })}
          </fieldset>
        </section>

        <section aria-labelledby="profile-occasion-heading" className="profile-card">
          <div className="profile-section-head">
            <div>
              <h2 className="profile-section-title" id="profile-occasion-heading">Discovery preferences</h2>
              <p className="profile-section-desc">Pick a default outing mood for Home and nearby recommendations.</p>
            </div>
          </div>

          <fieldset aria-label="Default outing mood" className="profile-occasion-grid">
            {outingOccasions.map(({ id, label }) => {
              const selected = draft.occasion === id;
              return (
                <label className="profile-occasion-chip" data-selected={selected} key={id}>
                  <input
                    checked={selected}
                    className="sr-only"
                    name="profile-occasion"
                    onChange={() => {
                      setSavedNotice("");
                      setDraft((current) => ({ ...current, occasion: id }));
                    }}
                    type="radio"
                    value={id}
                  />
                  <span>{label}</span>
                </label>
              );
            })}
          </fieldset>
        </section>

        <div className="profile-save-bar" data-dirty={dirty}>
          <div className="profile-save-summary">
            <strong>{dirty ? "You have unsaved changes" : "Preferences are up to date"}</strong>
            <small>{dirty ? "Save to update Explore and Places Near You." : `Active area: ${sourceMeta.title}`}</small>
          </div>
          <div className="profile-save-actions">
            {dirty ? (
              <button className="text-link profile-reset-button" onClick={resetDraft} type="button">
                Reset
              </button>
            ) : null}
            <button
              className="pill-button dark-button profile-save-button"
              disabled={!dirty || locating || resolvingArea}
              type="submit"
            >
              <span>Save changes</span>
              <AppIcon name="check" />
            </button>
          </div>
        </div>

        {savedNotice ? (
          <div className="profile-saved-banner" role="status">
            <span className="profile-saved-icon" aria-hidden="true">
              <AppIcon name="check" />
            </span>
            <div className="profile-saved-copy">
              <strong>Changes saved</strong>
              <p>{savedNotice}</p>
            </div>
            <button
              className="pill-button accent-button profile-saved-cta"
              onClick={() => navigate("/app/explore")}
              type="button"
            >
              <span>Explore places</span>
              <AppIcon name="arrow" />
            </button>
          </div>
        ) : null}
      </form>

      <section aria-labelledby="profile-support-heading" className="profile-card">
        <div className="profile-section-head">
          <div>
            <h2 className="profile-section-title" id="profile-support-heading">Help &amp; support</h2>
            <p className="profile-section-desc">Quick ways to revisit how Wakaday works.</p>
          </div>
        </div>
        <div className="profile-support-list">
          <button className="profile-support-row" onClick={onTakeTour} type="button">
            <span className="profile-support-icon" aria-hidden="true">
              <AppIcon name="help" />
            </span>
            <span className="profile-support-copy">
              <strong>Take a tour</strong>
              <small>Step through Home occasions, Explore filters, Plan, and Saved collections.</small>
            </span>
            <AppIcon name="next" />
          </button>
          <a className="profile-support-row" href="/app/explore">
            <span className="profile-support-icon" aria-hidden="true">
              <AppIcon name="compass" />
            </span>
            <span className="profile-support-copy">
              <strong>Browse Explore Nigeria</strong>
              <small>See places tailored to your active location and discovery interests.</small>
            </span>
            <AppIcon name="arrow" />
          </a>
        </div>
      </section>
    </div>
  );
}
