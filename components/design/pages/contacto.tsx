"use client";

import { Link } from "@/components/design/link";
import { ArrowUpRight, Mail } from "lucide-react";
import { PublicSupport } from "@/components/design/public-support";
import { CONTACT_EMAIL } from "@/lib/site";

function ContactPage() {
  return (
    <PublicSupport
      title="¿Una pregunta? Te ayudamos encantados."
      intro="Sobre Klerk en tu web, el plan que mejor te encaja o las posibilidades para tu organización."
    >
      <div className="contact-grid">
        <div className="contact-info">
          <Mail size={26} />
          <h2>Contacta con Klerk</h2>
          <p>
            Escríbenos a{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="contact-email">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
          <h2>¿Quieres probarlo tú?</h2>
          <p>Regístrate, escribe la dirección de tu web y Klerk conocerá tu negocio.</p>
          <Link to="/precios" className="button button-dark">
            Prueba 14 días gratis <ArrowUpRight size={16} />
          </Link>
          <Link to="/precios" className="text-link sector-pricing-link">
            Ver planes y preguntas sobre precios <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </PublicSupport>
  );
}

export const Page = ContactPage;
