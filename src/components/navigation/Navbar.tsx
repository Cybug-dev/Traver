import { useEffect, useRef, useState } from "react";

const links = [
  { label: "The journal", href: "#about" },
  { label: "Destinations", href: "#destinations" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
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

    desktop.addEventListener("change", closeOnResize);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      desktop.removeEventListener("change", closeOnResize);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  return (
    <header className="site-header">
      <div className="site-header-inner page-shell flex items-center justify-between">
        <a aria-label="Traver home" href="#home" className="wordmark" onClick={() => setMenuOpen(false)}>
          <span className="wordmark-icon" aria-hidden="true" /> Traver
        </a>
        <nav aria-label="Main" className="desktop-nav hidden items-center md:flex">
          {links.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <a href="#trip-search" className="header-plan hidden items-center gap-2 md:inline-flex">
          Plan a trip <span aria-hidden="true" className="diagonal-arrow" />
        </a>
        <button
          aria-controls="mobile-navigation"
          aria-expanded={menuOpen}
          className="menu-toggle inline-flex items-center gap-2 md:hidden"
          onClick={() => setMenuOpen(!menuOpen)}
          ref={toggleRef}
          type="button"
        >
          {menuOpen ? "Close" : "Menu"}
          <span aria-hidden="true" className="menu-glyph"><span /><span /></span>
        </button>
        <nav
          aria-label="Mobile"
          className="mobile-nav md:hidden"
          hidden={!menuOpen}
          id="mobile-navigation"
        >
          {links.map(({ label, href }) => (
            <a href={href} key={href} onClick={() => setMenuOpen(false)}>
              {label} <span aria-hidden="true" className="diagonal-arrow" />
            </a>
          ))}
          <a href="#trip-search" onClick={() => setMenuOpen(false)}>
            Plan a trip <span aria-hidden="true" className="diagonal-arrow" />
          </a>
        </nav>
      </div>
    </header>
  );
}
