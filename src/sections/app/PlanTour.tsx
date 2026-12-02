import { useLayoutEffect, useRef } from "react";

const tips = [
  { title: "Start with the basics", copy: "Pick an occasion for checklist ideas. Add a name, date, time, and the total number of people coming, including you." },
  { title: "Choose your stops", copy: "Pick a Lagos suggestion, type a place you already know, or use Add to plan on a place in Explore." },
  { title: "Sort out the little things", copy: "Tap a suggested task or add your own. Use notes for things like where to meet or what everyone should bring." },
  { title: "Review your outing", copy: "See the details, stops, and tasks together. You can go back and edit while Wakaday is open in this tab." },
] as const;

export type TourStep = 0 | 1 | 2 | 3;

export default function PlanTour({ step, onStep, onClose }: {
  step: TourStep;
  onStep: (step: TourStep) => void;
  onClose: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const card = useRef<HTMLElement>(null);
  const tip = tips[step];

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    card.current?.scrollIntoView({ block: "center" });
  }, [step]);

  return (
    <aside aria-labelledby="plan-tour-title" className="plan-tour" ref={card}>
      <div className="plan-tour-progress">
        <span>Planner tour</span>
        <span>Step {step + 1} of {tips.length}</span>
      </div>
      <h3 id="plan-tour-title" ref={heading} tabIndex={-1}>{tip.title}</h3>
      <p>{tip.copy}</p>
      <div className="plan-tour-actions">
        <button className="plan-tour-text" onClick={onClose} type="button">{step === 3 ? "Close tour" : "Skip tour"}</button>
        <div>
          {step > 0 ? <button className="plan-tour-text" onClick={() => onStep((step - 1) as TourStep)} type="button">Back</button> : null}
          <button className="pill-button accent-button" onClick={step === 3 ? onClose : () => onStep((step + 1) as TourStep)} type="button">
            {step === 3 ? "Done" : "Next"}
          </button>
        </div>
      </div>
    </aside>
  );
}
