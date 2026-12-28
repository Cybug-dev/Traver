import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import AppIcon from "./AppIcon";
import { productTourSteps } from "./productTourData";
import { useTourPlacement } from "./useTourPlacement";
import "./productTour.css";

export default function ProductTour({ step, path, onStep, onDismiss, onComplete }: {
  step: number;
  path: string;
  onStep: (step: number) => void;
  onDismiss: () => void;
  onComplete: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const current = productTourSteps[step] ?? productTourSteps[0]!;
  const welcome = step === 0;
  const last = step === productTourSteps.length - 1;
  const placement = useTourPlacement({ panel, stage: step, targetName: current.target, routeReady: !current.route || current.route === path });
  const spotlight = placement?.spotlight;
  const waiting = !welcome && !placement;
  const panelBelow = spotlight && placement.top > spotlight.bottom;
  const pointer = spotlight && placement ? {
    left: Math.max(placement.left + 24, Math.min(spotlight.left + spotlight.width / 2, placement.left + placement.width - 24)),
    top: panelBelow ? placement.top : placement.top + placement.maxHeight,
  } : undefined;
  const dismissOnNavigation = useEffectEvent(onDismiss);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  useLayoutEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
    title.current?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    function leave() { dismissOnNavigation(); }
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, []);

  return (
    <dialog
      aria-describedby="product-tour-description"
      aria-labelledby="product-tour-title"
      className="product-tour"
      data-welcome={welcome}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
      ref={dialog}
    >
      <div aria-hidden="true" className="product-tour-scrim" data-spotlight={Boolean(spotlight)}
        style={spotlight ? { left: spotlight.left, top: spotlight.top, width: spotlight.width, height: spotlight.height } : undefined} />
      {pointer ? <span aria-hidden="true" className="product-tour-pointer" style={pointer} /> : null}
      <article className="product-tour-panel" ref={panel}
        style={placement ? { left: placement.left, top: placement.top, width: placement.width, maxHeight: placement.maxHeight } : undefined}>
        <div className="product-tour-panel-content">
          <div className="product-tour-top">
            {welcome ? <img alt="" className="product-tour-mark" height="52" src="/wakaday-mark.png" width="52" />
              : <div className="product-tour-step-heading">
                {current.icon ? <span className="product-tour-step-icon"><AppIcon name={current.icon} /></span> : null}
                <div>
                  <p className="product-tour-area">{current.area}</p>
                  <p className="product-tour-progress" id="product-tour-progress">Step {step + 1} of {productTourSteps.length}</p>
                </div>
              </div>}
            <button aria-label={welcome ? "Close tour invitation" : "Close product tour"} className="product-tour-close" onClick={onDismiss} type="button">
              <AppIcon name="close" />
            </button>
          </div>
          {!welcome ? <div aria-hidden="true" className="product-tour-meter">
            {productTourSteps.map(({ title: label }, index) => <span data-reached={index <= step} data-current={index === step} key={label} />)}
          </div> : null}
          <h2 aria-describedby={welcome ? undefined : "product-tour-progress product-tour-description"} id="product-tour-title" ref={title} tabIndex={-1}>{current.title}</h2>
          <p className="product-tour-description" id="product-tour-description">{current.description}</p>
          {placement?.missingTarget && current.missingTargetCopy ? <p className="product-tour-description">{current.missingTargetCopy}</p> : null}
          {current.closing ? <p className="product-tour-closing">{current.closing}</p> : null}
          {waiting ? <p className="sr-only" role="status">Finding the control to highlight.</p> : null}
          <div className="product-tour-actions">
            {welcome ? (
              <>
                <button className="product-tour-text" onClick={onDismiss} type="button">Maybe later</button>
                <button className="pill-button dark-button" onClick={() => onStep(1)} type="button">Start tour <AppIcon name="arrow" /></button>
              </>
            ) : (
              <>
                <button className="product-tour-text" onClick={onDismiss} type="button">Skip tour</button>
                <button className="product-tour-back" onClick={() => onStep(step - 1)} type="button"><AppIcon name="back" /> Back</button>
                <button aria-disabled={waiting} className="pill-button dark-button" onClick={() => {
                  if (waiting) return;
                  if (last) onComplete();
                  else onStep(step + 1);
                }} type="button">{last ? "Start exploring" : "Next"} <AppIcon name="arrow" /></button>
              </>
            )}
          </div>
        </div>
      </article>
    </dialog>
  );
}
