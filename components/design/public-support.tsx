"use client";

import { NavSectors } from "./nav-sectors";
import { Link } from "./link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";

export function SupportLinks() {
  return (
    <nav className="support-links" aria-label="Contacto e información legal">
      <Link to="/contacto">Contacto</Link>
      <Link to="/privacidad">Privacidad</Link>
      <Link to="/condiciones">Condiciones</Link>
    </nav>
  );
}

export function supportHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} — Klerk IA` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — Klerk IA` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}

export function PublicSupport({
  title,
  intro,
  legal = false,
  children,
}: {
  title: string;
  intro: string;
  legal?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" aria-label="Página de inicio de Klerk IA">
            klerk<span className="brand-ai">IA.</span>
          </Link>
          <nav className={open ? "main-nav is-open" : "main-nav"} aria-label="Navegación principal">
            <Link to="/" hash="funciones">
              Qué hace Klerk
            </Link>
            <NavSectors />
            <Link to="/precios">Precios</Link>
            <Link to="/contacto">Contacto</Link>
            <Link to="/precios" className="button button-dark menu-cta">
              Prueba gratis <ArrowUpRight size={15} />
            </Link>
          </nav>
          <div className="header-actions">
            <Link to="/precios" className="button button-dark header-cta">
              Prueba gratis <ArrowUpRight size={15} />
            </Link>
            <button
              className="mobile-toggle"
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main className="container support-main">
        <div className="support-intro">
          <span className="eyebrow">
            {legal ? "CLARO Y TRANSPARENTE" : "HABLEMOS"}
          </span>
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
        {children}
      </main>
      <footer className="site-footer container">
        <div className="footer-top">
          <Link to="/" className="brand">
            klerk<span className="brand-ai">IA.</span>
          </Link>
          <Link to="/precios">Precios</Link>
          <Link to="/precios">
            Prueba gratis
          </Link>
        </div>
        <SupportLinks />
      </footer>
    </div>
  );
}
