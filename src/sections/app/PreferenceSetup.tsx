import { useLayoutEffect, useRef, useState } from "react";
import { StatePicker } from "../../components/search/TripPickers";
import { categories } from "../explore/discovery";
import AppIcon from "./AppIcon";
import { formatArea, outingOccasions, requestDeviceLocation, resolveDeviceArea, type Coordinates, type Preferences } from "./preferences";

const steps = [
  { title: "Welcome to Wakaday", copy: "Find somewhere worth going out for, then make a day of it.", icon: "home" },
  { title: "Where are you looking?", copy: "Use your device location or choose a state in Nigeria to find places nearby.", icon: "pin" },
  { title: "What do you enjoy?", copy: "Pick the kinds of places you’d like to see more of.", icon: "compass" },
  { title: "What’s the occasion?", copy: "Tell us what you’re in the mood for today.", icon: "calendar" },
] as const;

function LocationPending() {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    title.current?.focus();
  }, []);

  return (
    <dialog aria-describedby="location-pending-message" aria-labelledby="location-pending-title" className="app-dialog location-pending" onCancel={(event) => event.preventDefault()} ref={dialog}>
      <div className="location-pending-content">
        <span aria-hidden="true" className="app-spinner" />
        <h2 className="app-section-title" id="location-pending-title" ref={title} tabIndex={-1}>Finding your location</h2>
        <p id="location-pending-message">Allow location access if your browser asks. This can take up to 20 seconds.</p>
      </div>
    </dialog>
  );
}

export default function PreferenceSetup({ editing = false, initial, initialCoordinates, onSave, onClose, onTakeTour }: {
  editing?: boolean;
  initial: Preferences;
  initialCoordinates: Coordinates | null;
  onSave: (preferences: Preferences, coordinates: Coordinates | null) => void;
  onClose?: () => void;
  onTakeTour?: () => void;
}) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(initial);
  const [coordinates, setCoordinates] = useState(initialCoordinates);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const locationRequest = useRef(0);
  const screen = steps[step] ?? steps[0];
  const lastStep = step === steps.length - 1;
  const hasLocation = draft.location === "device" ? coordinates !== null : Boolean(draft.state);
  const usingDevice = draft.location === "device" && (coordinates !== null || Boolean(draft.state));

  useLayoutEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => { locationRequest.current += 1; };
  }, []);
  useLayoutEffect(() => {
    if (!editing) window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [editing, step]);

  function chooseManual() {
    locationRequest.current += 1;
    setLocating(false);
    setLocationError("");
    setDraft((current) => ({ ...current, location: "manual" }));
  }

  async function useLocation() {
    const request = ++locationRequest.current;
    setLocating(true);
    setLocationError("");
    try {
      const location = await requestDeviceLocation(true);
      if (request !== locationRequest.current) return;
      const area = await resolveDeviceArea(location);
      if (request !== locationRequest.current) return;
      setCoordinates(location);
      setDraft((current) => ({ ...current, location: "device", state: area?.state ?? "", city: area?.city ?? "" }));
    } catch (error) {
      if (request === locationRequest.current) setLocationError(error instanceof Error ? error.message : "Couldn’t get your location.");
    } finally {
      if (request === locationRequest.current) setLocating(false);
    }
  }

  function save(next = draft) {
    const location = next.location === "device" ? "device" : next.state ? "manual" : "none";
    onSave({ ...next, location, city: next.city.trim() }, location === "device" ? coordinates : null);
    dialog.current?.close();
  }

  function skipStep() {
    if (step === 1) {
      locationRequest.current += 1;
      setLocating(false);
      setLocationError("");
      setCoordinates(null);
      setDraft((current) => ({ ...current, location: "none", state: "", city: "" }));
    } else if (step === 2) {
      setDraft((current) => ({ ...current, interests: [] }));
    }
    if (lastStep) save({ ...draft, occasion: "browsing" });
    else setStep((current) => current + 1);
  }

  const form = (
    <form className="app-setup-form" onSubmit={(event) => {
      event.preventDefault();
      if (locating) return;
      if (editing || lastStep) save();
      else if (step !== 1 || hasLocation) setStep((current) => current + 1);
    }}>
      {editing ? (
        <div className="setup-editor-header">
          <div>
            <h2 className="setup-title" id="preference-heading" ref={heading} tabIndex={-1}>Edit preferences</h2>
            <p>Update where you’re looking and what you’d like to see.</p>
          </div>
          <button aria-label="Close preferences" className="explore-filter-close" onClick={() => dialog.current?.close()} type="button"><AppIcon name="close" /></button>
        </div>
      ) : (
        <div className="setup-progress">
          <div aria-hidden="true" className="setup-progress-track">
            {steps.map(({ title }, index) => <span data-reached={index <= step} key={title} />)}
          </div>
          <span>Step {step + 1} of {steps.length}</span>
        </div>
      )}
      <div className="setup-page" key={editing ? "edit" : step}>
        {!editing ? (
          <div>
            <h1 className="setup-title" id="preference-heading" ref={heading} tabIndex={-1}>
              {step === 0 ? <>Welcome to <em>Wakaday</em></> : screen.title}
            </h1>
            <p>{screen.copy}</p>
            {step === 0 ? <p className="setup-guest-note">You’re exploring as a guest. Your preferences stay on this device. Plans and notes won’t be saved.</p> : null}
          </div>
        ) : null}

        {editing || step === 1 ? (
          <fieldset aria-label="Location">
            {editing ? <legend>Location</legend> : null}
            {usingDevice ? (
              <div className="setup-detected-area" role="status">
                <AppIcon name="pin" />
                <div>
                  <strong>{formatArea(draft) || "Device location found"}</strong>
                  <small>{draft.state ? "Detected area" : "Nearby search can use your device location."}</small>
                  {!draft.state ? <p className="rounded-lg bg-red-50 p-2 text-sm text-red-800!">Couldn’t look up your city and state. You can refresh or choose a state.</p> : null}
                </div>
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button className="pill-button dark-button" disabled={locating} onClick={useLocation} type="button">
                {locating ? "Finding your area…" : usingDevice ? "Refresh my location" : "Use my location"} <AppIcon name="pin" />
              </button>
              {usingDevice && !draft.state ? <button className="pill-button accent-button" onClick={chooseManual} type="button">Pick a state</button> : null}
            </div>
            {!usingDevice ? <p>We use your approximate position to look up your state and city.</p> : null}
            {locationError ? <p className="rounded-lg bg-red-50 p-2 text-sm text-red-800!" role="alert">{locationError}{usingDevice ? " Your previous location is still selected." : " You can also choose a state manually."}
              {window.self !== window.top ? <> <a className="text-link" href={window.location.href} rel="noopener noreferrer" target="_blank">Open Wakaday in a new tab</a>.</> : null}
            </p> : null}
            {!usingDevice ? (
              <div className="app-setup-fields">
                <StatePicker onSelect={(state) => {
                  chooseManual();
                  setDraft((current) => ({ ...current, state, city: "" }));
                }} value={draft.state} />
                <label>
                  <span>Town or city (optional)</span>
                  <input maxLength={80} onChange={(event) => setDraft((current) => ({ ...current, city: event.target.value }))} placeholder="e.g. Ibadan" value={draft.city} />
                </label>
              </div>
            ) : null}
          </fieldset>
        ) : null}

        {editing || step === 2 ? (
          <fieldset aria-label="Interests" className="explore-filter-options setup-options">
            {editing ? <legend>Interests</legend> : null}
            {categories.map(({ id, label }) => (
              <label key={id}>
                <input checked={draft.interests.includes(id)} className="sr-only" onChange={() => setDraft((current) => ({
                  ...current,
                  interests: current.interests.includes(id) ? current.interests.filter((item) => item !== id) : [...current.interests, id],
                }))} type="checkbox" />
                <span><AppIcon name={id} />{label}</span>
              </label>
            ))}
          </fieldset>
        ) : null}
        {editing || step === 3 ? (
          <fieldset aria-label="Occasion" className="explore-filter-options setup-options">
            {editing ? <legend>Occasion</legend> : null}
            {outingOccasions.map(({ id, label }) => (
              <label key={id}>
                <input checked={draft.occasion === id} className="sr-only" name="occasion" onChange={() => setDraft((current) => ({
                  ...current, occasion: id,
                }))} type="radio" />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        ) : null}
      </div>
      {editing && onTakeTour ? <button className="text-link product-tour-profile-link self-start" disabled={locating} onClick={() => {
        dialog.current?.close();
        onTakeTour();
      }} type="button">Take a tour</button> : null}
      <div className="setup-actions">
        {!editing && step > 0 ? (
          <button className="text-link" onClick={() => {
            locationRequest.current += 1;
            setLocating(false);
            setStep((current) => current - 1);
          }} type="button">Back</button>
        ) : null}
        <button className="text-link" onClick={() => {
          if (editing) dialog.current?.close();
          else if (step === 0) save(initial);
          else skipStep();
        }} type="button">
          {editing ? "Cancel" : step === 0 ? "Skip setup" : "Skip"}
        </button>
        <button className="pill-button dark-button" disabled={locating || (!editing && step === 1 && !hasLocation)} type="submit">
          {editing ? "Save preferences" : lastStep ? "See suggestions" : "Next"} <AppIcon name="arrow" />
        </button>
      </div>
      {locating ? <LocationPending /> : null}
    </form>
  );

  if (editing) return (
    <dialog aria-labelledby="preference-heading" className="app-dialog app-setup" onClose={onClose} ref={dialog}>
      {form}
    </dialog>
  );

  return (
    <main aria-labelledby="preference-heading" className="app-onboarding">
      <div className="onboarding-frame" data-step={step}>
        {step === 0 ? (
          <div className="setup-welcome">
            <img alt="Friends enjoying a day at the beach in Lagos" height="853" src="/images/editorial/lagos-beach-hangout.webp" width="1280" />
          </div>
        ) : (
          <div aria-hidden="true" className="setup-step-art" key={step}>
            <span><AppIcon name={screen.icon} /></span>
            <i /><i />
          </div>
        )}
        {form}
      </div>
    </main>
  );
}
