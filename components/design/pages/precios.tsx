"use client";

import { NavSectors } from "@/components/design/nav-sectors";
import { PricingFaq } from "@/components/design/pricing-faq";
import { SupportLinks } from "@/components/design/public-support";
import { Link, useLang } from "@/components/design/link";
import { AuthActions, MenuLogin } from "@/components/home/auth-actions";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Billing } from "@/components/design/saas-screens";


function PricingPage() {
  const lang = useLang();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="site-shell public-pricing">
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" aria-label="Página de inicio de Klerk IA">
            klerk<span className="brand-ai">IA.</span>
          </Link>
          <nav className={menuOpen ? "main-nav is-open" : "main-nav"} aria-label="Navegación principal">
            <Link to="/" hash="funciones">
              Qué hace Klerk
            </Link>
            <Link to="/" hash="como-funciona">
              Cómo funciona
            </Link>
            <NavSectors />
            <Link to="/precios" aria-current="page" onClick={() => setMenuOpen(false)}>
              Precios
            </Link>
            <Link to="/contacto" onClick={() => setMenuOpen(false)}>
              Contacto
            </Link>
            <Link to="/" hash="preguntas">
              Preguntas
            </Link>
            <MenuLogin lang={lang} login="Acceder" />
            <Link to="/precios" hash="planes" className="button button-dark menu-cta">
              Prueba gratis <ArrowUpRight size={15} />
            </Link>
          </nav>
          <div className="header-actions">
            <AuthActions lang={lang} login="Acceder" />
            <Link to="/precios" hash="planes" className="button button-dark header-cta">
              Prueba gratis <ArrowUpRight size={15} />
            </Link>
            <button
              className="mobile-toggle"
              aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>
      <main className="container public-pricing-main">
        <div className="public-pricing-intro">
          <div className="eyebrow">UNA WEB MÁS INTELIGENTE. UN PLAN A TU MEDIDA.</div>
          <h1>
            Más ayuda para tus visitantes.
            <br />
            <em>Margen para crecer.</em>
          </h1>
          <p>
            Klerk responde preguntas, calcula precios y pone las citas directamente en tu agenda. Cada plan lo incluye todo; solo
            eliges el número de conversaciones.
          </p>
        </div>
        <Billing publicPage />
        <p className="pricing-more">
          ¿Necesitas más conversaciones? <Link to="/contacto">Contacta con nosotros</Link>.
        </p>
        <PricingFaq />
        <section className="public-pricing-help">
          <h2>¿Klerk en tu web?</h2>
          <p>Elige un plan, escribe la dirección de tu web y Klerk conocerá tu negocio.</p>
          <Link to="/precios" hash="planes" className="button button-dark">
            Prueba 14 días gratis <ArrowUpRight size={16} />
          </Link>
        </section>
      </main>
      <footer className="site-footer container">
        <div className="footer-top">
          <Link to="/" className="brand">
            klerk<span className="brand-ai">IA.</span>
          </Link>
          <p>
            Un asistente inteligente para tu web.
            <br />
            Más ayuda para tus visitantes.
          </p>
          <Link to="/">Inicio</Link>
          <Link to="/precios">Precios</Link>
          <Link to="/precios" hash="planes">Prueba gratis</Link>
        </div>
        <SupportLinks />
      </footer>
    </div>
  );
}

export const Page = PricingPage;
