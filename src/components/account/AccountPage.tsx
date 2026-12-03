import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { nikeArtGallery, tamberma } from "../../data/destinations";
import BrandLink from "../branding/BrandLink";
import "./account.css";

type AccountMode = "login" | "signup";
type FieldName = "name" | "email" | "password" | "confirmPassword";
type FormErrors = Partial<Record<FieldName | "account", string>>;

const demoAccount = {
  email: "traveler@example.com",
  password: "WakadayDemo2026",
};
const fields: readonly { name: FieldName; label: string; placeholder: string }[] = [
  { name: "name", label: "Full name", placeholder: "e.g. Tolu Adeyemi" },
  { name: "email", label: "Email address", placeholder: "you@example.com" },
  { name: "password", label: "Password", placeholder: "Enter a password" },
  { name: "confirmPassword", label: "Confirm password", placeholder: "Enter it again" },
];

function getInput(form: HTMLFormElement, name: FieldName) {
  const input = form.elements.namedItem(name);
  return input instanceof HTMLInputElement ? input : null;
}

function validate(form: HTMLFormElement, mode: AccountMode): FormErrors {
  const name = getInput(form, "name")?.value.trim();
  const emailField = getInput(form, "email");
  const email = emailField?.value.trim() ?? "";
  const password = getInput(form, "password")?.value ?? "";
  const confirmation = getInput(form, "confirmPassword")?.value ?? "";
  const errors: FormErrors = {};

  if (mode === "signup" && !name) errors.name = "Enter your name.";
  if (!email) errors.email = "Enter your email address.";
  else if (emailField?.validity.typeMismatch) errors.email = "Enter a valid email address, like you@example.com.";
  if (!password.trim()) errors.password = "Enter a password.";
  else if (mode === "signup" && password.length < 8) errors.password = "Use at least 8 characters.";

  if (mode === "signup") {
    if (!confirmation) errors.confirmPassword = "Confirm your password.";
    else if (confirmation !== password) errors.confirmPassword = "The passwords don’t match.";
  } else if (!errors.email && !errors.password
    && (email.toLowerCase() !== demoAccount.email || password !== demoAccount.password)) {
    errors.account = "These details don’t match the demo account. Use the demo details below to try again.";
  }

  return errors;
}

export default function AccountPage({ mode }: { mode: AccountMode }) {
  const isSignup = mode === "signup";
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const submitButton = useRef<HTMLButtonElement>(null);
  const modalClose = useRef<HTMLButtonElement>(null);
  const accountError = useRef<HTMLParagraphElement>(null);
  const title = isSignup ? "Sign up" : "Log in";

  useEffect(() => {
    document.title = isSignup ? "Sign up · Wakaday" : "Log in · Wakaday";
  }, [isSignup]);

  useLayoutEffect(() => {
    if (errors.account) accountError.current?.focus();
  }, [errors.account]);

  function clearError(field: FieldName) {
    setErrors((previous) => {
      if (!previous[field] && !previous.account && (field !== "password" || !previous.confirmPassword)) return previous;
      const next = { ...previous };
      delete next[field];
      delete next.account;
      if (field === "password") delete next.confirmPassword;
      return next;
    });
  }

  function fillDemoDetails() {
    const form = formRef.current;
    if (!form) return;
    const email = getInput(form, "email");
    const password = getInput(form, "password");
    if (email) email.value = demoAccount.email;
    if (password) password.value = demoAccount.password;
    setErrors({});
    submitButton.current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const nextErrors = validate(form, mode);
    setErrors(nextErrors);
    const firstInvalid = fields.find(({ name }) => nextErrors[name]);

    if (firstInvalid) {
      getInput(form, firstInvalid.name)?.focus();
      return;
    }
    if (nextErrors.account) return;

    dialog.current?.showModal();
    modalClose.current?.focus();
    setShowPassword(false);
    form.reset();
  }

  return (
    <main className="account-page">
      <header className="account-header">
        <BrandLink href="/" />
        <a className="account-back" href="/">Back to Wakaday <span aria-hidden="true" className="diagonal-arrow" /></a>
      </header>

      <div className="account-layout">
        <div className="account-panel">
          <p className="section-kicker"><span aria-hidden="true" className="signal-dot" /> Account preview</p>
          <h1 className="editorial-title">{title}<em>.</em></h1>
          <p className="account-intro">
            {isSignup ? "Try signing up with sample details." : "Use the demo details below to try logging in."}
          </p>

          <form className="account-form" noValidate onSubmit={handleSubmit} ref={formRef}>
            {fields.filter(({ name }) => isSignup || (name !== "name" && name !== "confirmPassword")).map(({ name, label, placeholder }) => {
              const isPassword = name === "password" || name === "confirmPassword";
              const fieldId = `account-${name}`;
              const hintId = `${fieldId}-hint`;
              const errorId = `${fieldId}-error`;
              const hint = isSignup && name === "password" ? "Use at least 8 characters." : undefined;
              const error = errors[name];

              return (
                <div className="account-field" key={name}>
                  <label htmlFor={fieldId}>{label}</label>
                  <div className="account-input-wrap">
                    <input
                      aria-describedby={error ? errorId : hint ? hintId : undefined}
                      aria-invalid={Boolean(error)}
                      autoComplete={isPassword ? (isSignup ? "new-password" : "current-password") : name}
                      id={fieldId}
                      maxLength={name === "name" ? 120 : name === "email" ? 254 : 128}
                      name={name}
                      onInput={() => clearError(name)}
                      placeholder={placeholder}
                      required
                      type={name === "email" ? "email" : isPassword && !(name === "password" && showPassword) ? "password" : "text"}
                    />
                    {name === "password" && (
                      <button
                        aria-controls={fieldId}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="account-visibility"
                        onClick={() => setShowPassword((visible) => !visible)}
                        type="button"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    )}
                  </div>
                  {error ? <p className="account-error" id={errorId} role="alert">{error}</p>
                    : hint ? <p className="account-hint" id={hintId}>{hint}</p> : null}
                </div>
              );
            })}
            <p className="account-error account-form-error" ref={accountError} role="alert" tabIndex={-1}>{errors.account}</p>
            <button className="pill-button dark-button account-submit" ref={submitButton} type="submit">
              {isSignup ? "Sign up" : "Log in"} <span aria-hidden="true" className="diagonal-arrow" />
            </button>
            {!isSignup && <button className="account-text-button" onClick={fillDemoDetails} type="button">Use demo details</button>}
          </form>
          <p className="account-switch">
            {isSignup ? "Want to try logging in?" : "Want to try signing up?"}{" "}
            <a href={isSignup ? "/login" : "/signup"}>{isSignup ? "Log in" : "Sign up"}</a>
          </p>
          <div className="account-guest">
            <p>You can explore Nigeria and plan a day out as a guest.</p>
            <a className="pill-button account-guest-link" href="/app">Continue as guest <span aria-hidden="true" className="diagonal-arrow" /></a>
          </div>
        </div>

        <figure className="account-visual">
          <img alt={tamberma.imageAlt} src={tamberma.image} width="720" height="1091" />
          <figcaption>
            <span aria-hidden="true" className="signal-dot" />
            Tamberma, Victoria Island
          </figcaption>
        </figure>
      </div>

      <dialog
        aria-labelledby="account-preview-title"
        className="account-dialog"
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        ref={dialog}
      >
        <div className="account-dialog-content">
          <button aria-label="Close account preview" className="account-dialog-close" onClick={() => dialog.current?.close()} ref={modalClose} type="button">×</button>
          <div aria-hidden="true" className="account-postcard">
            <div className="account-postcard-orbit" />
            <div className="account-postcard-frame">
              <img alt="" src={nikeArtGallery.image} width="1600" height="1200" />
            </div>
            <img alt="" className="account-postcard-mark" height="144" src="/wakaday-mark.png" width="144" />
          </div>
          <h2 className="editorial-title" id="account-preview-title">Accounts are <em>coming soon.</em></h2>
          <p>{isSignup ? "Sign-up is still in preview." : "Log-in is still in preview."} Your details weren’t sent or saved.</p>
          <a className="pill-button dark-button" href="/app">Continue as guest <span aria-hidden="true" className="diagonal-arrow" /></a>
        </div>
      </dialog>
    </main>
  );
}
