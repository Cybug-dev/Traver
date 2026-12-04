import { useLayoutEffect, useState, type RefObject } from "react";

const viewportMargin = 12;
const spotlightPadding = 5;
const panelGap = 10;
const waitForTarget = 1200;

type Bounds = { left: number; top: number; right: number; bottom: number };
type Spotlight = Bounds & { width: number; height: number };
type Placement = {
  width: number;
  left: number;
  top: number;
  maxHeight: number;
  spotlight?: Spotlight;
  missingTarget?: boolean;
};

function availableViewport(): Bounds {
  const viewport = window.visualViewport;
  const left = viewport?.offsetLeft ?? 0;
  const top = viewport?.offsetTop ?? 0;
  const right = left + (viewport?.width ?? window.innerWidth);
  const bottom = top + (viewport?.height ?? window.innerHeight);
  const header = document.querySelector('[data-tour-chrome="header"]')?.getBoundingClientRect();
  const nav = document.querySelector('[data-tour-chrome="navigation"]')?.getBoundingClientRect();
  const planner = document.querySelector('[data-tour-chrome="planner"]');
  const headerBottom = Math.max(top, header?.bottom ?? 0);
  const stickyPlannerHeight = planner && getComputedStyle(planner).position === "sticky"
    ? planner.getBoundingClientRect().height : 0;
  const mobileNav = nav && nav.height > 0 && nav.width > (right - left) / 2;

  return {
    left: left + viewportMargin,
    right: right - viewportMargin,
    top: headerBottom + stickyPlannerHeight + viewportMargin,
    bottom: Math.min(bottom, mobileNav ? nav.top : bottom) - viewportMargin,
  };
}

function findTarget(name: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)).find((element) => {
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0 || getComputedStyle(element).visibility !== "visible") return false;
    // A carousel can render save controls on several cards beyond its horizontal viewport.
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      if (parent.scrollWidth <= parent.clientWidth || getComputedStyle(parent).overflowX === "visible") continue;
      const clip = parent.getBoundingClientRect();
      if (rect.left < clip.left - 1 || rect.right > clip.right + 1) return false;
    }
    return true;
  });
}

function scrollTargetIntoSpace(target: HTMLElement, bounds: Bounds, panelHeight: number) {
  const rect = target.getBoundingClientRect();
  const content = document.getElementById("app-content");
  const scroller = content && /auto|scroll/.test(getComputedStyle(content).overflowY) ? content : document.scrollingElement;
  if (!scroller || rect.height > bounds.bottom - bounds.top) return;

  const scrollTop = scroller.scrollTop;
  const max = scroller.scrollHeight - scroller.clientHeight;
  // Compare how much space each edge can provide after accounting for the actual scroll limits.
  const deltaToTop = rect.top - bounds.top - spotlightPadding;
  const deltaToBottom = rect.bottom - bounds.bottom + spotlightPadding;
  const topScroll = Math.max(0, Math.min(scrollTop + deltaToTop, max));
  const bottomScroll = Math.max(0, Math.min(scrollTop + deltaToBottom, max));
  const below = bounds.bottom - rect.bottom + topScroll - scrollTop - spotlightPadding - panelGap;
  const above = rect.top - bounds.top - bottomScroll + scrollTop - spotlightPadding - panelGap;
  if (rect.top >= bounds.top && rect.bottom <= bounds.bottom) {
    if (bounds.bottom - rect.bottom >= panelHeight + panelGap + spotlightPadding
      || rect.top - bounds.top >= panelHeight + panelGap + spotlightPadding) return;
  }
  const next = below >= above ? topScroll : bottomScroll;
  scroller.scrollTo({ top: next, behavior: "instant" });
}

export function useTourPlacement({ panel, stage, targetName, routeReady }: {
  panel: RefObject<HTMLElement | null>;
  stage: number;
  targetName: string | undefined;
  routeReady: boolean;
}) {
  const [result, setResult] = useState<{ stage: number; placement: Placement }>();

  useLayoutEffect(() => {
    const element = panel.current;
    if (!element) return;
    const visual = window.visualViewport;
    const app = document.querySelector(".app-shell");
    let frame = 0;
    let expired = false;
    let reveal = true;
    let lastTarget: HTMLElement | undefined;
    let lastKey = "";
    let previousWidth = Math.min(368, window.innerWidth - viewportMargin * 2);

    function measure() {
      const bounds = availableViewport();
      const width = Math.min(368, Math.max(0, bounds.right - bounds.left));
      const height = Math.max(1, bounds.bottom - bounds.top);
      if (!element) return;
      if (width !== previousWidth) {
        // Set the width before measuring wrapped copy on an orientation change.
        element.style.width = `${width}px`;
        previousWidth = width;
      }
      const panelHeight = Math.min(element.scrollHeight, height);
      const target = targetName && routeReady ? findTarget(targetName) : undefined;
      if (target !== lastTarget) {
        if (lastTarget) resizeObserver.unobserve(lastTarget);
        if (target) resizeObserver.observe(target);
        lastTarget = target;
        reveal = true;
      }

      let placement: Placement = {
        width,
        left: bounds.left + (bounds.right - bounds.left - width) / 2,
        top: bounds.top + (height - panelHeight) / 2,
        maxHeight: height,
        ...(targetName && expired && !target ? { missingTarget: true } : {}),
      };

      if (target) {
        if (reveal) {
          reveal = false;
          scrollTargetIntoSpace(target, bounds, panelHeight);
        }
        const rect = target.getBoundingClientRect();
        const spotlight = {
          left: rect.left - spotlightPadding,
          top: rect.top - spotlightPadding,
          right: rect.right + spotlightPadding,
          bottom: rect.bottom + spotlightPadding,
          width: rect.width + spotlightPadding * 2,
          height: rect.height + spotlightPadding * 2,
        };
        const above = spotlight.top - bounds.top - panelGap;
        const below = bounds.bottom - spotlight.bottom - panelGap;
        const fitsBelow = below >= Math.min(panelHeight, above);
        const room = fitsBelow ? below : above;
        if (spotlight.top >= bounds.top - spotlightPadding && spotlight.bottom <= bounds.bottom + spotlightPadding
          && rect.left >= bounds.left - viewportMargin && rect.right <= bounds.right + viewportMargin
          && room >= Math.min(panelHeight, 175)) {
          const left = Math.max(bounds.left, Math.min(
            rect.left + (rect.width - width) / 2,
            bounds.right - width,
          ));
          const maxHeight = Math.min(panelHeight, room);
          placement = {
            width, left, maxHeight, spotlight,
            top: fitsBelow ? spotlight.bottom + panelGap : spotlight.top - panelGap - maxHeight,
          };
        }
      }

      if (targetName && !target && !expired) return;
      const key = JSON.stringify(placement);
      if (key !== lastKey) {
        lastKey = key;
        setResult({ stage, placement });
      }
    }

    function schedule() {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(measure);
    }

    function resize() {
      reveal = true;
      schedule();
    }

    const resizeObserver = new ResizeObserver(schedule);
    if (element.firstElementChild) resizeObserver.observe(element.firstElementChild);
    const mutationObserver = new MutationObserver(schedule);
    if (app && targetName) mutationObserver.observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "style", "data-tour"] });
    function settleScreen(event: Event) {
      if (event.target instanceof HTMLElement && event.target.classList.contains("app-screen")) resize();
    }

    app?.addEventListener("animationend", settleScreen);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", schedule, true);
    visual?.addEventListener("resize", resize);
    visual?.addEventListener("scroll", schedule);
    const timeout = window.setTimeout(() => { expired = true; schedule(); }, waitForTarget);
    schedule();

    return () => {
      window.clearTimeout(timeout);
      window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      app?.removeEventListener("animationend", settleScreen);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", schedule, true);
      visual?.removeEventListener("resize", resize);
      visual?.removeEventListener("scroll", schedule);
    };
  }, [panel, routeReady, stage, targetName]);

  return result?.stage === stage ? result.placement : undefined;
}
