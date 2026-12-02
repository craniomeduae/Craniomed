import logoMark from "@/assets/craniomed-symbol.png";
import logoWordmark from "@/assets/craniomed-wordmark.png";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useState } from "react";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <a
      className={`brand-lockup ${compact ? "brand-lockup-compact" : ""}`}
      href="/"
      aria-label="CRANIOMED home"
    >
      <img alt="" className="brand-symbol" height={52} src={logoMark} width={52} />
      <img
        alt="CRANIOMED"
        className="brand-wordmark"
        height={32}
        src={logoWordmark}
        width={205}
      />
    </a>
  );
}

export type NavSectionKey = "home" | "services" | "equipment" | "academy" | "about";

export function SiteHeader({
  activeNav = "home",
  contactHref = "/#contact",
}: {
  activeNav?: NavSectionKey;
  contactHref?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <BrandLogo />
        <nav
          aria-label="Main navigation"
          className={`desktop-nav ${menuOpen ? "desktop-nav-open" : ""}`}
        >
          <a
            className={activeNav === "home" ? "is-active" : undefined}
            href="/"
            onClick={closeMenu}
          >
            Home
          </a>
          <a
            className={activeNav === "services" ? "is-active" : undefined}
            href="/#services"
            onClick={closeMenu}
          >
            Services
          </a>
          <a
            className={activeNav === "equipment" ? "is-active" : undefined}
            href="/#additional-services"
            onClick={closeMenu}
          >
            Equipment Rental
          </a>
          <a
            className={activeNav === "academy" ? "is-active" : undefined}
            href="/academy"
            onClick={closeMenu}
          >
            Craniomed Academy
          </a>
          <a
            className={activeNav === "about" ? "is-active" : undefined}
            href="/#about"
            onClick={closeMenu}
          >
            About Us
          </a>
        </nav>
        <div className="header-actions">
          <a className="header-contact" href={contactHref}>
            Contact <ArrowUpRight aria-hidden="true" />
          </a>
          <Button
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="mobile-menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            size="icon"
            type="button"
            variant="outline"
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
