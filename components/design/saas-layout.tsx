"use client";

import { adminLogoutAction } from "@/app/[lang]/admin/actions";
import { Link } from "./link";
import { authClient } from "@/lib/auth/client";
import { Toaster } from "./toast";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";
import { CalendarCheck, CreditCard, ChevronUp, Globe2, LogOut, LayoutDashboard, Menu, MessageSquare, MonitorPlay, Palette, Phone, Sparkles, Users, X } from "lucide-react";

const navigation = [
  { to: "/dashboard", name: "Resumen", icon: LayoutDashboard },
  { to: "/dashboard/solicitudes", name: "Solicitudes", icon: CalendarCheck },
  { to: "/dashboard/entrenar", name: "Entrena a Klerk", icon: Sparkles },
  { to: "/dashboard/asistente", name: "Conexiones", icon: Globe2 },
  { to: "/dashboard/apariencia", name: "El aspecto de Klerk", icon: Palette },
] as const;

const adminNavigation = [
  { to: "/admin", name: "Clientes", icon: Users },
  { to: "/admin/demo", name: "Demo", icon: MonitorPlay },
  { to: "/admin/leads", name: "Leads", icon: Phone },
] as const;

export function SaasLayout({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const pathname = usePathname().replace(/^\/(es|en|nl)(?=\/|$)/, "").replace(/\/$/, "") || "/dashboard";
  const [open, setOpen] = useState(false);
  return (
    <div className="saas-app">
      <aside className={`saas-sidebar ${open ? "sidebar-open" : ""}`}>
        <Link to="/" className="brand">
          <span className="brand-icon">
            <MessageSquare size={23} strokeWidth={2.1} />
            <span />
          </span>
          <span>
            klerk<span className="brand-ai">IA</span>
            <span className="brand-period">.</span>
          </span>
        </Link>
        <nav aria-label="Navegación del panel">
          {(admin ? adminNavigation : navigation).map((item) => (
            <Link key={item.to} to={item.to} className={pathname === item.to ? "active" : ""} onClick={() => setOpen(false)}>
              <item.icon size={19} />
              {item.name}
            </Link>
          ))}
        </nav>
        {admin ? (
          <form action={adminLogoutAction} className="sidebar-account">
            <button type="submit" className="sidebar-profile">
              <LogOut size={18} /> Cerrar sesión
            </button>
          </form>
        ) : (
          <Profile onNavigate={() => setOpen(false)} />
        )}
      </aside>
      {open && <button className="sidebar-backdrop" aria-label="Cerrar navegación" onClick={() => setOpen(false)} />}
      <div className="saas-main">
        <header className="saas-topbar">
          <button className="saas-menu" aria-label={open ? "Cerrar navegación" : "Abrir navegación"} onClick={() => setOpen(!open)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>
        <div className="saas-content">{children}</div>
      </div>
      <Toaster />
    </div>
  );
}

/** Who is signed in, with colleagues, subscription and signing out behind it. */
function Profile({ onNavigate }: { onNavigate: () => void }) {
  const { data } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const name = data?.user.name || "Cuenta";
  const close = () => {
    setOpen(false);
    onNavigate();
  };
  async function signOut() {
    await authClient.signOut();
    window.location.assign("/");
  }
  return (
    <div className="sidebar-account" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      {open && (
        <div className="sidebar-menu" id="account-menu">
          <Link to="/dashboard/companeros" onClick={close}>
            <Users size={16} /> Compañeros
          </Link>
          <Link to="/dashboard/suscripcion" onClick={close}>
            <CreditCard size={16} /> Suscripción
          </Link>
          <button type="button" onClick={signOut}>
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      )}
      <button type="button" className="sidebar-profile" aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen(!open)}>
        <span className="profile-avatar" aria-hidden="true">
          {name.charAt(0).toUpperCase()}
        </span>
        <span className="sidebar-profile-label">
          <strong>{name}</strong>
          <small>{data?.user.email ?? "Suscripción y cerrar sesión"}</small>
        </span>
        <ChevronUp size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
