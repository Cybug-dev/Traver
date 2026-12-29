import { useLayoutEffect, useRef, useState, type Dispatch, type MouseEvent, type SetStateAction } from "react";
import { editorialPicks } from "../explore/discovery";
import { PhotoCredits, PlaceAttribution } from "../explore/DiscoveryCards";
import AppIcon from "./AppIcon";
import { addPlanStop, formatBudgetRange, formatPlanTime, occasions, planStopGuide, stopDirectionsUrl, stopKey, summarizeBudget, type PlanDraft, type PlanStop } from "./plan";
import PlanBudget from "./PlanBudget";
import PlanPlaceSearch, { PlanPlacePhoto } from "./PlanPlaceSearch";
import PlanSchedule, { PlanSchedulePicker } from "./PlanSchedule";
import PlanTour, { type TourStep } from "./PlanTour";
import "./plan.css";

const tourKey = "wakaday.plannerTourSeen";
const sectionIds = ["plan-details", "plan-stops", "plan-checklist", "plan-review"] as const;
const generalTasks = ["Check opening hours", "Confirm transport"];
const formatDate = new Intl.DateTimeFormat("en-NG", { dateStyle: "long", timeZone: "UTC" });

function firstStep(): TourStep | null {
  try {
    return localStorage.getItem(tourKey) === "yes" ? null : 0;
  } catch {
    return 0;
  }
}

function DirectionsLink({ stop }: { stop: PlanStop }) {
  return (
    <a className="plan-link plan-directions-link" href={stopDirectionsUrl(stop)} rel="noopener noreferrer" target="_blank">
      <span>Get directions<span className="sr-only"> to {stop.name} (opens in a new tab)</span></span>
      <AppIcon name="arrow" />
    </a>
  );
}

function jumpToSection(event: MouseEvent<HTMLAnchorElement>) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(event.currentTarget.hash.slice(1));
  if (!target) return;

  event.preventDefault();
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
}

export default function PlanPage({ draft, selectedStopKey, setDraft, skipIntroTour }: {
  draft: PlanDraft;
  selectedStopKey: string | null;
  setDraft: Dispatch<SetStateAction<PlanDraft>>;
  skipIntroTour: boolean;
}) {
  const [tourStep, setTourStep] = useState(() => skipIntroTour ? null : firstStep());
  const [newTask, setNewTask] = useState("");
  const [stopDatePickerOpen, setStopDatePickerOpen] = useState(false);
  const selectedStopRow = useRef<HTMLLIElement>(null);
  const pickDateButton = useRef<HTMLButtonElement>(null);

  const tips = occasions.find(({ label }) => label === draft.occasion)?.tasks ?? [];
  const taskOptions = [...tips, ...generalTasks];
  const taskName = newTask.trim();
  const hasStop = (candidate: PlanStop) => draft.stops.some((stop) => stopKey(stop) === stopKey(candidate)
    || (!candidate.placeId && stop.name.toLowerCase() === candidate.name.toLowerCase()));
  const hasTask = (text: string) => draft.checklist.some((item) => item.text.toLowerCase() === text.toLowerCase());
  const completedTasks = draft.checklist.filter(({ done }) => done).length;
  const day = new Date(`${draft.date}T00:00:00Z`);
  const dateText = Number.isNaN(day.getTime()) ? draft.date : formatDate.format(day);
  const scheduleText = [dateText, formatPlanTime(draft.time)].filter(Boolean).join(" · ");
  const firstStop = draft.stops[0];
  const selectedStop = draft.stops.find((stop) => stopKey(stop) === selectedStopKey);
  const budgetSummary = summarizeBudget(draft.budget.estimates);

  useLayoutEffect(() => {
    if (!selectedStopKey) return;
    selectedStopRow.current?.scrollIntoView({ block: "center", behavior: "instant" });
    selectedStopRow.current?.focus({ preventScroll: true });
  }, [selectedStopKey]);

  function update<K extends keyof PlanDraft>(field: K, value: PlanDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function closeTour() {
    try {
      localStorage.setItem(tourKey, "yes");
    } catch {
      // The walkthrough can still be dismissed if browser storage is unavailable.
    }
    if (tourStep !== null) document.getElementById(sectionIds[tourStep])?.focus({ preventScroll: true });
    setTourStep(null);
  }

  function tourAt(step: TourStep) {
    return tourStep === step ? <PlanTour onClose={closeTour} onStep={setTourStep} step={step} /> : null;
  }

  function addStop(stop: PlanStop) {
    if (hasStop(stop)) return;
    setDraft((current) => addPlanStop(current, stop));
  }

  function addTask(text: string) {
    if (!text || hasTask(text)) return;
    setDraft((current) => ({ ...current, checklist: [...current.checklist, { text, done: false }] }));
  }

  return (
    <div className="plan-page">
      <header className="app-intro plan-intro">
        <div>
          <h1 className="editorial-title">Plan an <em>outing.</em></h1>
          <p className="plan-guest-note">Guest draft · clears when you refresh or leave the app.</p>
        </div>
        <button aria-label="Replay planner tour" className="plan-help" onClick={() => {
          if (tourStep === 0) document.getElementById("plan-tour-title")?.focus();
          else setTourStep(0);
        }} type="button"><AppIcon name="help" /></button>
      </header>
      <nav aria-label="Plan sections" className="plan-section-nav" data-tour-chrome="planner">
        <a href="#plan-stops" onClick={jumpToSection}>Places</a>
        <a href="#plan-checklist" onClick={jumpToSection}>Checklist</a>
        <a href="#plan-budget" onClick={jumpToSection}>Budget</a>
        <a aria-label="Review outing" className="plan-section-nav-review" href="#plan-review" onClick={jumpToSection}>Review</a>
      </nav>
      {stopDatePickerOpen ? (
        <PlanSchedulePicker
          field="date"
          onClose={() => {
            setStopDatePickerOpen(false);
            (pickDateButton.current ?? selectedStopRow.current)?.focus({ preventScroll: true });
          }}
          onSelect={(date) => update("date", date)}
          value={draft.date}
        />
      ) : null}
      <div className="plan-layout">
        <div className="plan-editor">
          <section aria-labelledby="plan-details" className="plan-card">
            <h2 className="app-section-title" id="plan-details" tabIndex={-1}>Outing details</h2>
            {tourAt(0)}
            <div className="plan-fields">
              <label className="plan-field">
                <span>Plan name</span>
                <input maxLength={100} onChange={(event) => update("title", event.target.value)} placeholder="e.g. Sunday picnic" value={draft.title} />
              </label>
              <fieldset className="plan-options">
                <legend>Occasion</legend>
                {occasions.map(({ label }) => (
                  <button aria-pressed={draft.occasion === label} className="plan-option" key={label} onClick={() => update("occasion", draft.occasion === label ? "" : label)} type="button">
                    {label}
                  </button>
                ))}
              </fieldset>
              <PlanSchedule date={draft.date} onChange={update} time={draft.time} />
              <div className="plan-group">
                <span>People, including you</span>
                <div className="plan-stepper">
                  <button aria-label="Remove one person" disabled={draft.groupSize === 1} onClick={() => setDraft((current) => ({ ...current, groupSize: current.groupSize - 1 }))} type="button">−</button>
                  <output aria-live="polite">{draft.groupSize}</output>
                  <button aria-label="Add one person" onClick={() => setDraft((current) => ({ ...current, groupSize: current.groupSize + 1 }))} type="button">+</button>
                </div>
              </div>
            </div>
          </section>

          <section aria-labelledby="plan-stops" className="plan-card">
            <div className="plan-section-header">
              <h2 className="app-section-title" id="plan-stops" tabIndex={-1}>Places to go</h2>
              <a className="plan-link" href="/app/explore">Explore Nigeria <AppIcon name="arrow" /></a>
            </div>
            {tourAt(1)}
            {!selectedStop || !draft.date ? <PlanPlaceSearch hasStop={hasStop} onSelect={addStop} /> : null}
            {draft.stops.length ? (
              <ol className="plan-list">
                {draft.stops.map((stop, index) => {
                  const caption = planStopGuide(stop)?.gallery[0]?.photoCaption;
                  const selected = stop === selectedStop;
                  return <li className={selected ? "plan-stop-arrival" : undefined} key={stopKey(stop)} ref={selected ? selectedStopRow : undefined} tabIndex={selected ? -1 : undefined}>
                    <div className="plan-stop-preview">
                      <PlanPlacePhoto stop={stop} />
                      <span className="plan-stop-number" aria-hidden="true">{index + 1}</span>
                    </div>
                    <div className="plan-stop-copy">
                      {selected ? <p className="plan-stop-status">In your plan</p> : null}
                      <strong>{stop.name}</strong>
                      {stop.area ? <small>{stop.area}</small> : null}
                      {caption ? <small>{caption}</small> : null}
                      <DirectionsLink stop={stop} />
                      <PhotoCredits {...(stop.photo ? { photo: stop.photo } : {})} {...(stop.attributions ? { sources: stop.attributions } : {})} />
                    </div>
                    <button aria-label={`Remove ${stop.name}`} className="plan-remove" onClick={() => {
                      if (selected) document.getElementById("plan-stops")?.focus();
                      setDraft((current) => ({ ...current, stops: current.stops.filter((item) => stopKey(item) !== stopKey(stop)) }));
                    }} type="button"><AppIcon name="close" /></button>
                    {selected ? (
                      <div className="plan-stop-next">
                        {draft.date ? <PlanPlaceSearch continuing hasStop={hasStop} onSelect={addStop} /> : (
                          <button aria-expanded={stopDatePickerOpen} aria-haspopup="dialog" className="pill-button dark-button plan-stop-action" onClick={() => setStopDatePickerOpen(true)} ref={pickDateButton} type="button">
                            <AppIcon name="calendar" /> Pick a date
                          </button>
                        )}
                      </div>
                    ) : null}
                  </li>;
                })}
              </ol>
            ) : <p className="plan-muted">Pick a suggestion or add a place to get directions.</p>}
            {draft.stops.some((stop) => stop.source === "geoapify") ? <PlaceAttribution /> : null}
            {draft.stops.some((stop) => stop.placeId && stop.source !== "geoapify") ? <img alt="Google Maps" className="explore-attribution" src="/google-maps-attribution.svg" /> : null}
            <div aria-label="Suggested places" className="plan-options" role="group">
              {editorialPicks.map(({ name, area }) => (
                <button aria-label={`Add ${name}`} className="plan-option plan-quick-place" disabled={hasStop({ name })} key={name} onClick={() => addStop({ name, area })} type="button">
                  <PlanPlacePhoto stop={{ name }} /> {name}
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="plan-checklist" className="plan-card">
            <div className="plan-section-header">
              <h2 className="app-section-title" id="plan-checklist" tabIndex={-1}>Checklist and notes</h2>
              {draft.checklist.length ? <p className="plan-task-progress">{completedTasks} of {draft.checklist.length} done</p> : null}
            </div>
            {tourAt(2)}
            <div aria-label="Suggested tasks" className="plan-options" role="group">
              {taskOptions.map((task) => (
                <button aria-label={`Add task: ${task}`} className="plan-option" disabled={hasTask(task)} key={task} onClick={() => addTask(task)} type="button">
                  <span aria-hidden="true">+</span> {task}
                </button>
              ))}
            </div>
            {draft.checklist.length ? (
              <ul className="plan-list">
                {draft.checklist.map((item) => (
                  <li key={item.text}>
                    <label className="plan-task">
                      <input checked={item.done} onChange={(event) => update("checklist", draft.checklist.map((task) => task === item ? { ...task, done: event.target.checked } : task))} type="checkbox" />
                      <span>{item.text}</span>
                    </label>
                    <button aria-label={`Remove task: ${item.text}`} className="plan-remove" onClick={() => update("checklist", draft.checklist.filter((task) => task !== item))} type="button"><AppIcon name="close" /></button>
                  </li>
                ))}
              </ul>
            ) : null}
            <form className="plan-add-row" onSubmit={(event) => {
              event.preventDefault();
              addTask(taskName);
              setNewTask("");
            }}>
              <label className="plan-field">
                <span className="sr-only">Custom task</span>
                <input maxLength={140} onChange={(event) => setNewTask(event.target.value)} placeholder="Add your own task" value={newTask} />
              </label>
              <button className="plan-option" disabled={!taskName || hasTask(taskName)} type="submit">Add task</button>
            </form>
            <label className="plan-field">
              <span>Notes</span>
              <textarea maxLength={1000} onChange={(event) => update("notes", event.target.value)} placeholder="e.g. Meet at the main entrance." rows={3} value={draft.notes} />
            </label>
          </section>
          <PlanBudget budget={draft.budget} groupSize={draft.groupSize} onChange={(budget) => update("budget", budget)} summary={budgetSummary} />
        </div>

        <section aria-labelledby="plan-review" className="plan-card plan-review">
          <div className="plan-review-header">
            <h2 className="app-section-title" id="plan-review" tabIndex={-1}>Your outing</h2>
            <span><AppIcon name="calendar" /></span>
          </div>
          {tourAt(3)}
          {firstStop ? <PlanPlacePhoto cover key={stopKey(firstStop)} stop={firstStop} /> : null}
          {firstStop?.photo ? (
            <>
              <PlaceAttribution source="google" />
              <PhotoCredits photo={firstStop.photo} {...(firstStop.attributions ? { sources: firstStop.attributions } : {})} />
            </>
          ) : null}
          <div className="plan-review-hero">
            <h3>{draft.title.trim() || "Untitled outing"}</h3>
            <p className="plan-review-when" key={scheduleText}>
              <AppIcon name="calendar" />
              <span>{scheduleText || "Pick a date or time"}</span>
            </p>
            <dl className="plan-review-facts">
              <div>
                <dt>Occasion</dt>
                <dd>{draft.occasion || "Any occasion"}</dd>
              </div>
              <div>
                <dt>Group</dt>
                <dd>{draft.groupSize} {draft.groupSize === 1 ? "person" : "people"}</dd>
              </div>
            </dl>
          </div>

          <div className="plan-review-metrics">
            <div className="plan-review-metric">
              <p className="plan-review-label">{budgetSummary.total && budgetSummary.status ? "Budget so far" : "Budget"}</p>
              <p className="plan-review-value">{budgetSummary.total ? formatBudgetRange(budgetSummary.total) : "Not set"}</p>
              {budgetSummary.status ? <p className="plan-review-meta">{budgetSummary.status}</p> : null}
              {draft.groupSize > 1 && draft.budget.splitEvenly && budgetSummary.total ? (
                <p className="plan-review-meta">Even split · {formatBudgetRange(budgetSummary.total, draft.groupSize)} each</p>
              ) : null}
            </div>
            <div className="plan-review-metric">
              <p className="plan-review-label">Checklist</p>
              <p className="plan-review-value">
                {completedTasks}<span>/{draft.checklist.length}</span>
              </p>
              <p className="plan-review-meta">{completedTasks === draft.checklist.length && draft.checklist.length > 0 ? "All done" : "tasks done"}</p>
              <div aria-hidden="true" className="plan-review-progress">
                <span style={{ width: `${draft.checklist.length ? (completedTasks / draft.checklist.length) * 100 : 0}%` }} />
              </div>
            </div>
          </div>

          <div className="plan-review-places">
            <p className="plan-review-label">Places</p>
            {draft.stops.length ? (
              <ol className="plan-review-stops">
                {draft.stops.map((stop) => (
                  <li key={stopKey(stop)}>
                    <span>{stop.name}</span>
                    <DirectionsLink stop={stop} />
                  </li>
                ))}
              </ol>
            ) : <a className="plan-link" href="#plan-stops" onClick={jumpToSection}>Add a place <AppIcon name="arrow" /></a>}
          </div>

          {draft.notes.trim() ? <p className="plan-review-notes">{draft.notes}</p> : null}

          <div className="plan-review-footer">
            <a className="plan-review-back" href="#plan-details" onClick={jumpToSection}>Back to details <AppIcon name="arrow" /></a>
          </div>
        </section>
      </div>
    </div>
  );
}
