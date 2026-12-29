import { useRef, useState } from "react";
import AppIcon from "./AppIcon";
import { formatBudgetRange, type PlanDraft, type summarizeBudget } from "./plan";

type Budget = PlanDraft["budget"];

export default function PlanBudget({ budget, groupSize, summary, onChange }: {
  budget: Budget;
  groupSize: number;
  summary: ReturnType<typeof summarizeBudget>;
  onChange: (budget: Budget) => void;
}) {
  const { categories, total, status } = summary;
  const [startsOpen] = useState(() => window.matchMedia("(min-width: 48rem)").matches);
  const [expandedRanges, setExpandedRanges] = useState<Record<string, boolean>>({});
  const maxInputs = useRef<Record<string, HTMLInputElement | null>>({});
  const rangeButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasValidationIssue = categories.some(({ lowError, highError }) => Boolean(lowError || highError));

  function openRange(id: string) {
    setExpandedRanges((current) => ({ ...current, [id]: true }));
    requestAnimationFrame(() => maxInputs.current[id]?.focus());
  }

  function closeRange(id: string, low: string) {
    setExpandedRanges((current) => ({ ...current, [id]: false }));
    onChange({
      ...budget,
      estimates: { ...budget.estimates, [id]: { low, high: "" } },
    });
    requestAnimationFrame(() => rangeButtons.current[id]?.focus());
  }

  return (
    <details className="plan-card plan-budget" open={startsOpen}>
      <summary className="plan-budget-heading" id="plan-budget">
        <h2 className="app-section-title">Outing budget</h2>
        <span className="plan-budget-toggle" data-empty={!total}>
          <span>{total ? formatBudgetRange(total) : "Add estimates"}</span>
          <AppIcon name="next" />
        </span>
      </summary>
      <div className="plan-budget-body">
        <p className="plan-budget-hint">Estimate for the whole group in naira. Leave anything unsure blank, or enter 0 if it’s free.</p>
        <div className="plan-budget-categories">
          {categories.map(({ id, label, low, high, lowError, highError }) => {
            const showRange = Boolean(expandedRanges[id] || high);
            const lowId = `budget-${id}-low`;
            const highId = `budget-${id}-high`;
            const errorText = lowError || highError;

            return (
              <div aria-labelledby={`budget-${id}-title`} className="plan-budget-category" key={id} role="group">
                <div className="plan-budget-category-heading">
                  <h3 id={`budget-${id}-title`}>{label}</h3>
                  {showRange ? (
                    <button
                      aria-label={`Use a single estimate for ${label}`}
                      className="plan-budget-range-toggle"
                      onClick={() => closeRange(id, low)}
                      ref={(node) => { rangeButtons.current[id] = node; }}
                      type="button"
                    >
                      Single amount
                    </button>
                  ) : (
                    <button
                      aria-label={`Add a min–max range for ${label}`}
                      className="plan-budget-range-toggle"
                      onClick={() => openRange(id)}
                      ref={(node) => { rangeButtons.current[id] = node; }}
                      type="button"
                    >
                      + Add range
                    </button>
                  )}
                </div>
                <div className="plan-budget-amounts" data-range={showRange}>
                  <div className="plan-field">
                    <label className="sr-only" htmlFor={lowId}>{showRange ? `${label} minimum estimate in naira` : `${label} estimate in naira`}</label>
                    <div className="plan-budget-amount" data-invalid={Boolean(lowError)}>
                      <span aria-hidden="true">₦</span>
                      <input
                        aria-describedby={lowError ? `${lowId}-error` : undefined}
                        aria-invalid={Boolean(lowError)}
                        id={lowId}
                        inputMode="decimal"
                        maxLength={24}
                        onChange={(event) => onChange({
                          ...budget,
                          estimates: { ...budget.estimates, [id]: { low: event.target.value, high } },
                        })}
                        placeholder={showRange ? "Min" : "e.g. 5,000"}
                        value={low}
                      />
                    </div>
                  </div>
                  {showRange ? (
                    <>
                      <span aria-hidden="true" className="plan-budget-dash">–</span>
                      <div className="plan-field">
                        <label className="sr-only" htmlFor={highId}>{`${label} maximum estimate in naira`}</label>
                        <div className="plan-budget-amount" data-invalid={Boolean(highError)}>
                          <span aria-hidden="true">₦</span>
                          <input
                            aria-describedby={highError ? `${highId}-error` : undefined}
                            aria-invalid={Boolean(highError)}
                            id={highId}
                            inputMode="decimal"
                            maxLength={24}
                            onChange={(event) => onChange({
                              ...budget,
                              estimates: { ...budget.estimates, [id]: { low, high: event.target.value } },
                            })}
                            placeholder="Max"
                            ref={(node) => { maxInputs.current[id] = node; }}
                            value={high}
                          />
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
                {errorText ? (
                  <p className="plan-budget-error" id={lowError ? `${lowId}-error` : `${highId}-error`}>
                    {errorText}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
        <div className="plan-budget-result" data-empty={!total}>
          <div aria-live="polite" aria-atomic="true">
            <p className="section-kicker">{total ? (status ? "Estimate so far" : "Estimated total") : "Group total"}</p>
            <p className="plan-budget-total">
              {total ? formatBudgetRange(total) : "Ready when you are"}
            </p>
            {total && status ? <p className="plan-budget-hint">{status}</p> : null}
            {!total ? (
              <p className="plan-budget-hint">
                {hasValidationIssue ? status : "Add any amount above to calculate a total."}
              </p>
            ) : null}
            {groupSize > 1 && budget.splitEvenly && total ? (
              <p className="plan-budget-share">If split evenly · <strong>{formatBudgetRange(total, groupSize)} per person</strong></p>
            ) : null}
          </div>
          {groupSize > 1 ? (
            <label className="plan-budget-split">
              <input checked={budget.splitEvenly} onChange={(event) => onChange({ ...budget, splitEvenly: event.target.checked })} type="checkbox" />
              Show an even split
            </label>
          ) : null}
          <p className="plan-budget-footnote">Actual venue prices may vary.</p>
        </div>
      </div>
    </details>
  );
}
