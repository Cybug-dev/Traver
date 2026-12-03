import { useState } from "react";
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

  return (
    <details className="plan-card plan-budget" open={startsOpen}>
      <summary className="plan-budget-heading" id="plan-budget">
        <h2 className="app-section-title">Outing budget</h2>
        <span className="plan-budget-toggle">
          <span>{total ? formatBudgetRange(total) : "Optional"}</span>
          <AppIcon name="next" />
        </span>
      </summary>
      <div className="plan-budget-body">
        <p className="plan-budget-hint">Estimate the cost for the whole group in naira. Leave uncertain costs blank and enter 0 for anything free.</p>
        <div className="plan-budget-categories">
          {categories.map(({ id, label, low, high, lowError, highError, range }) => (
            <div aria-labelledby={`budget-${id}-title`} className="plan-budget-category" key={id} role="group">
              <div className="plan-budget-category-heading">
                <h3 id={`budget-${id}-title`}>{label}</h3>
                {range ? null : <span>Unpriced{lowError || highError ? " · check amount" : ""}</span>}
              </div>
              <div className="plan-budget-amounts">
                {[
                  { field: "low", value: low, error: lowError, text: "Estimate", placeholder: "Unknown" },
                  { field: "high", value: high, error: highError, text: "High estimate", placeholder: "Optional" },
                ].map(({ field, value, error, text, placeholder }) => {
                  const inputId = `budget-${id}-${field}`;
                  return (
                    <div className="plan-field" key={field}>
                      <label htmlFor={inputId}>{text}</label>
                      <div className="plan-budget-amount">
                        <span aria-hidden="true">₦</span>
                        <input
                          aria-describedby={error ? `${inputId}-error` : undefined}
                          aria-invalid={Boolean(error)}
                          aria-label={`${label} ${text.toLowerCase()} in naira`}
                          id={inputId}
                          inputMode="decimal"
                          maxLength={24}
                          onChange={(event) => onChange({
                            ...budget,
                            estimates: { ...budget.estimates, [id]: { low, high, [field]: event.target.value } },
                          })}
                          placeholder={placeholder}
                          value={value}
                        />
                      </div>
                      {error ? <p className="plan-budget-error" id={`${inputId}-error`}>{error}</p> : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="plan-budget-result">
          <div aria-live="polite" aria-atomic="true">
            <p className="section-kicker">{total && status ? "Estimate so far" : "Estimated total"}</p>
            <p className="plan-budget-total">{total ? formatBudgetRange(total) : "No estimate yet"}</p>
            {status ? <p className="plan-budget-hint">{status}</p> : null}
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
          <p className="plan-budget-hint">Actual spending may vary.</p>
        </div>
      </div>
    </details>
  );
}
