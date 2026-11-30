import { useEffect, useRef, useState } from "react";

const links = [
  { label: "The journal", href: "#about" },
  { label: "Destinations", href: "#destinations" },
  { label: "Field notes", href: "#field-notes" },
];

export default function Navbar({ onLanding = true }: { onLanding?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const homePath = onLanding ? "" : "/";
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const desktop = window.matchMedia("(min-width: 48rem)");

    function closeOnResize() {
      if (desktop.matches) setMenuOpen(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      toggleRef.current?.focus();
    }

    function closeOnOutsidePress(event: PointerEvent) {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) setMenuOpen(false);
    }

    desktop.addEventListener("change", closeOnResize);
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => {
      desktop.removeEventListener("change", closeOnResize);
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOnOutsidePress);
    };
  }, [menuOpen]);

  return (
    <header className="site-header" ref={headerRef}>
      <div className="site-header-inner page-shell flex items-center justify-between">
        <a aria-label="Traver home" href={`${homePath}#home`} className="wordmark" onClick={() => setMenuOpen(false)}>
          <span className="wordmark-icon" aria-hidden="true" /> Traver
        </a>
        <nav aria-label="Main" className="desktop-nav hidden items-center md:flex">
          {links.map(({ label, href }) => <a key={href} href={`${homePath}${href}`}>{label}</a>)}
        </nav>
        <div className="header-actions flex items-center">
          <a href={`${homePath}#trip-search`} className="header-plan hidden items-center gap-2 lg:inline-flex">
            Plan a trip <span aria-hidden="true" className="diagonal-arrow" />
          </a>
          <a href="/login" className="header-account">Sign in</a>
          <a href="/signup" className="header-account header-account-primary">Sign up</a>
          <button
            aria-controls="mobile-navigation"
            aria-expanded={menuOpen}
            className="menu-toggle inline-flex items-center gap-2 md:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            ref={toggleRef}
            type="button"
          >
            <span className="sr-only">{menuOpen ? "Close" : "Menu"}</span>
            <span aria-hidden="true" className="menu-glyph"><span /><span /></span>
          </button>
        </div>
        <nav
          aria-label="Mobile"
          className="mobile-nav md:hidden"
          hidden={!menuOpen}
          id="mobile-navigation"
        >
          {links.map(({ label, href }) => (
            <a href={`${homePath}${href}`} key={href} onClick={() => setMenuOpen(false)}>
              {label} <span aria-hidden="true" className="diagonal-arrow" />
            </a>
          ))}
          <a href={`${homePath}#trip-search`} onClick={() => setMenuOpen(false)}>
            Plan a trip <span aria-hidden="true" className="diagonal-arrow" />
          </a>
        </nav>
      </div>
    </header>
  );
}
