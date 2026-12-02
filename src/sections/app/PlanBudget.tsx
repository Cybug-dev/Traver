import { formatBudgetRange, type PlanDraft, type summarizeBudget } from "./plan";

type Budget = PlanDraft["budget"];

export default function PlanBudget({ budget, groupSize, summary, onChange }: {
  budget: Budget;
  groupSize: number;
  summary: ReturnType<typeof summarizeBudget>;
  onChange: (budget: Budget) => void;
}) {
  const { categories, total, status } = summary;

  return (
    <section aria-labelledby="plan-budget" className="plan-card">
      <div className="plan-budget-heading">
        <div>
          <h2 className="app-section-title" id="plan-budget" tabIndex={-1}>Outing budget</h2>
          <p className="plan-muted">Estimate what to set aside for the whole group. Add a high estimate to give yourself a range.</p>
        </div>
        <span className="plan-budget-currency">NGN</span>
      </div>
      <p className="plan-budget-hint">Leave uncertain costs blank. Enter 0 for anything free or unnecessary.</p>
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
    </section>
  );
}
