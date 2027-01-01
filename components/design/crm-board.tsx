"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Globe2, Loader2, MapPin, Phone, Search, X } from "lucide-react";
import { addAction, deleteAction, eventAction, followUpAction, searchAction, undoAction, updateAction, type SearchResult } from "@/app/[lang]/admin/actions";
import { hostOf, stageLabel, stageOf, type Day, type Prospect, type Stage } from "@/lib/crm";
import { CopyLink } from "./copy-link";
import { Link } from "./link";
import { Stat } from "./dashboard-views";
import { toast } from "./toast";

const dayName = (d: string) => new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
const moment = (at: string) => new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" }).format(new Date(at));
const field = (form: HTMLFormElement, name: string) => String(new FormData(form).get(name) ?? "");

/** Runs a change on the server; the list refreshes by itself. */
function useChange() {
  const [busy, start] = useTransition();
  const run = (work: () => Promise<unknown>, done?: string) =>
    start(async () => {
      try {
        await work();
        if (done) toast(done);
      } catch {
        toast("No ha funcionado. Inténtalo de nuevo.", "error");
      }
    });
  return [busy, run] as const;
}

export function CrmBoard({ links, prospects, days, today, tomorrow }: { /** Website to demo link. */ links: Record<string, string>; prospects: Prospect[]; days: Day[]; today: string; tomorrow: string }) {
  const [filter, setFilter] = useState<Stage | "alle">("alle");
  const [query, setQuery] = useState("");
  const due = prospects.filter((p) => p.followUp).sort((a, b) => a.followUp!.localeCompare(b.followUp!));
  const q = query.trim().toLowerCase();
  const shown = prospects.filter((p) => (filter === "alle" || stageOf(p) === filter) && (!q || `${p.name} ${p.city} ${p.phone} ${p.contact}`.toLowerCase().includes(q)));
  const count = (s: Stage) => prospects.filter((p) => stageOf(p) === s).length;
  const now = days[0];

  return (
    <div className="dash">
      <header className="dash-head">
        <h1>Leads</h1>
        <p>Esto es lo que has hecho hoy.</p>
      </header>

      <section className="dash-stats" aria-label="Hoy">
        <Stat label="Llamadas" value={now.gebeld} note="hoy" />
        <Stat label="Demos enviadas" value={now.demo} note="hoy" />
        <Stat label="Nuevos clientes" value={now.klant} note="hoy" />
      </section>

      {due.length > 0 && (
        <section className="dash-card">
          <h2>Seguimiento ({due.length})</h2>
          <div className="crm-tiles">
            {due.map((p) => (
              <FollowUp key={p.id} p={p} link={links[hostOf(p.website)]} today={today} />
            ))}
          </div>
        </section>
      )}

      <section className="dash-card">
        <h2>Buscar empresas</h2>
        <PlacesSearch />
      </section>

      <section className="dash-card crm-list">
        <h2>Mi lista ({prospects.length})</h2>
        <div className="crm-filter">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar en tu lista" aria-label="Buscar en tu lista" />
          <select value={filter} onChange={(e) => setFilter(e.target.value as Stage | "alle")} aria-label="Estado">
            <option value="alle">Todas</option>
            {(Object.keys(stageLabel) as Stage[]).map((s) => (
              <option key={s} value={s}>
                {stageLabel[s]} ({count(s)})
              </option>
            ))}
          </select>
        </div>
        {shown.length === 0 && <p className="dash-empty">{prospects.length === 0 ? "Todavía no hay empresas. Búscalas arriba o añade una tú." : "No se han encontrado empresas."}</p>}
        {shown.map((p) => (
          <Company key={p.id} p={p} link={links[hostOf(p.website)]} tomorrow={tomorrow} />
        ))}
        <AddOne />
      </section>

      <section className="dash-card">
        <h2>Últimos 7 días</h2>
        <table className="crm-days">
          <thead>
            <tr>
              <th>Día</th>
              <th>Llamadas</th>
              <th>Demo</th>
              <th>Clientes</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.day}>
                <td>{d.day === today ? "hoy" : dayName(d.day)}</td>
                <td>{d.gebeld}</td>
                <td>{d.demo}</td>
                <td>{d.klant}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Contact({ p }: { p: { phone: string; website: string; city: string } }) {
  return (
    <p className="dash-contact">
      {p.phone && (
        <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}>
          <Phone size={14} /> {p.phone}
        </a>
      )}
      {p.website && (
        <a href={p.website} target="_blank" rel="noopener noreferrer">
          <Globe2 size={14} /> Web
        </a>
      )}
      {p.website && <CopyLink small link={p.website} label="Copiar web" done="Web copiada." />}
      {p.city && (
        <span>
          <MapPin size={14} /> {p.city}
        </span>
      )}
    </p>
  );
}

function Steps({ p, link, busy, run, children }: { p: Prospect; link?: string; busy: boolean; run: ReturnType<typeof useChange>[1]; children?: ReactNode }) {
  return (
    <div className="crm-steps">
      <button type="button" className="button button-dark" disabled={busy} onClick={() => run(() => eventAction(p.id, "gebeld"), `${p.name}: llamada.`)}>
        Llamada
      </button>
      {link ? (
        <CopyLink link={link} label="Copiar enlace de demo" />
      ) : (
        p.website && (
          <Link className="button button-outline" to="/admin/demo" search={{ site: p.website }}>
            Crear demo
          </Link>
        )
      )}
      <button type="button" className="button button-outline" disabled={busy} onClick={() => run(() => eventAction(p.id, "demo"), `${p.name}: demo enviada.`)}>
        Demo enviada
      </button>
      {children}
    </div>
  );
}

function FollowUp({ p, link, today }: { p: Prospect; link?: string; today: string }) {
  const [busy, run] = useChange();
  const late = p.followUp! <= today;
  return (
    <article className={`crm-tile ${late ? "due" : ""}`}>
      <small>{p.followUp === today ? "Hoy" : late ? `Desde ${dayName(p.followUp!)}` : dayName(p.followUp!)}</small>
      <strong>{p.name}</strong>
      <Contact p={p} />
      {p.notes && <p className="crm-note">{p.notes}</p>}
      <Steps p={p} link={link} busy={busy} run={run}>
        <button type="button" className="button button-ghost" disabled={busy} onClick={() => run(() => followUpAction(p.id, null))}>
          Hecho
        </button>
      </Steps>
    </article>
  );
}

function Company({ p, link, tomorrow }: { p: Prospect; link?: string; tomorrow: string }) {
  const [busy, run] = useChange();
  const [open, setOpen] = useState(false);
  const stage = stageOf(p);
  return (
    <article className="crm-row">
      <header>
        <strong>{p.name}</strong>
        <span className={`dash-badge stage-${stage}`}>{stageLabel[stage]}</span>
      </header>
      <Contact p={p} />
      {p.notes && !open && <p className="crm-note">{p.notes}</p>}
      <Steps p={p} link={link} busy={busy} run={run}>
        {!p.followUp && (
          <button type="button" className="button button-outline" disabled={busy} onClick={() => run(() => followUpAction(p.id, tomorrow), `${p.name} aparece mañana en Seguimiento.`)}>
            Seguimiento
          </button>
        )}
        <button type="button" className="button button-ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Cerrar" : "Más"}
        </button>
      </Steps>
      {open && <Details p={p} busy={busy} run={run} />}
    </article>
  );
}

function Details({ p, busy, run }: { p: Prospect; busy: boolean; run: ReturnType<typeof useChange>[1] }) {
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    const day = field(f, "followUp") || null;
    run(async () => {
      await updateAction(p.id, { name: field(f, "name"), phone: field(f, "phone"), website: field(f, "website"), city: field(f, "city"), contact: field(f, "contact"), notes: field(f, "notes") });
      if (day !== p.followUp) await followUpAction(p.id, day);
    }, "Guardado.");
  }
  return (
    <div className="crm-details">
      <div className="crm-steps">
        <button type="button" className="button button-outline" disabled={busy} onClick={() => run(() => eventAction(p.id, "klant"), `${p.name} es cliente.`)}>
          Nuevo cliente
        </button>
        <button type="button" className="button button-outline" disabled={busy} onClick={() => run(() => eventAction(p.id, "geen"))}>
          Sin interés
        </button>
      </div>
      <form className="crm-form" onSubmit={save} key={p.followUp}>
        <label className="wide">
          Nota
          <textarea name="notes" rows={3} defaultValue={p.notes} maxLength={2000} />
        </label>
        <label>
          Seguimiento el
          <input type="date" name="followUp" defaultValue={p.followUp ?? ""} />
        </label>
        <label>
          Persona de contacto
          <input name="contact" defaultValue={p.contact} maxLength={80} />
        </label>
        <label>
          Empresa
          <input name="name" defaultValue={p.name} required maxLength={120} />
        </label>
        <label>
          Teléfono
          <input name="phone" type="tel" defaultValue={p.phone} maxLength={40} />
        </label>
        <label>
          Web
          <input name="website" defaultValue={p.website} maxLength={300} />
        </label>
        <label>
          Localidad
          <input name="city" defaultValue={p.city} maxLength={80} />
        </label>
        <button type="submit" className="button button-dark" disabled={busy}>
          Guardar
        </button>
      </form>
      {p.events.length > 0 && (
        <ul className="crm-history">
          {p.events.map((e) => (
            <li key={e.id}>
              {stageLabel[e.kind]}, {moment(e.at)}
              <button type="button" disabled={busy} aria-label={`Quitar ${stageLabel[e.kind]} del ${moment(e.at)}`} onClick={() => run(() => undoAction(e.id))}>
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="crm-delete" disabled={busy} onClick={() => window.confirm(`¿Quitar ${p.name} de tu lista?`) && run(() => deleteAction(p.id), "Eliminado.")}>
        Eliminar
      </button>
    </div>
  );
}

function PlacesSearch() {
  const [busy, run] = useChange();
  const [asked, setAsked] = useState({ what: "", where: "" });
  const [result, setResult] = useState<SearchResult | null>(null);
  const [picked, setPicked] = useState<string[]>([]);

  const search = (what: string, where: string, page?: string) =>
    run(async () => {
      const r = await searchAction(what, where, page);
      const old = page && result ? result.found : [];
      setResult({ ...r, found: [...old, ...r.found.filter((f) => !old.some((o) => o.placeId === f.placeId))] });
      if (!page) setPicked([]);
      setAsked({ what, where });
    });

  const free = result?.found.filter((f) => !f.known) ?? [];
  const add = () =>
    run(async () => {
      const n = await addAction(free.filter((f) => picked.includes(f.placeId)).map((f) => ({ placeId: f.placeId, name: f.name, phone: f.phone, website: f.website, city: f.city })));
      setResult((r) => r && { ...r, found: r.found.map((f) => (picked.includes(f.placeId) ? { ...f, known: true } : f)) });
      setPicked([]);
      toast(n === 1 ? "1 empresa añadida." : `${n} empresas añadidas.`);
    });

  return (
    <>
      <form
        className="crm-filter"
        onSubmit={(e) => {
          e.preventDefault();
          search(field(e.currentTarget, "what"), field(e.currentTarget, "where"));
        }}
      >
        <input name="what" required maxLength={80} placeholder="Qué, p. ej. gestoría" aria-label="Qué buscas" />
        <input name="where" required maxLength={80} placeholder="Dónde, p. ej. Valencia" aria-label="En qué localidad" />
        <button type="submit" className="button button-dark" disabled={busy}>
          {busy ? <Loader2 size={15} className="spin" /> : <Search size={15} />} Buscar
        </button>
      </form>
      {result?.error && (
        <p className="dash-empty" role="alert">
          {result.error}
        </p>
      )}
      {result && !result.error && result.found.length === 0 && <p className="dash-empty">No se ha encontrado nada.</p>}
      {result && result.found.length > 0 && (
        <>
          <ul className="crm-found">
            {result.found.map((f) => (
              <li key={f.placeId}>
                <label>
                  <input
                    type="checkbox"
                    disabled={f.known}
                    checked={f.known || picked.includes(f.placeId)}
                    onChange={(e) => setPicked(e.target.checked ? [...picked, f.placeId] : picked.filter((x) => x !== f.placeId))}
                  />
                  <strong>{f.name}</strong>
                  {f.known && <span className="dash-badge">En tu lista</span>}
                </label>
                <Contact p={f} />
              </li>
            ))}
          </ul>
          <div className="crm-steps">
            <button type="button" className="button button-dark" disabled={busy || picked.length === 0} onClick={add}>
              {picked.length > 0 ? `Añadir ${picked.length}` : "Añadir"}
            </button>
            {free.length > picked.length && (
              <button type="button" className="button button-outline" onClick={() => setPicked(free.map((f) => f.placeId))}>
                Marcar todas
              </button>
            )}
            {result.next && (
              <button type="button" className="button button-ghost" disabled={busy} onClick={() => search(asked.what, asked.where, result.next!)}>
                Cargar más
              </button>
            )}
          </div>
        </>
      )}
    </>
  );
}

function AddOne() {
  const [busy, run] = useChange();
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" className="button button-outline" onClick={() => setOpen(true)}>
        Añadir una empresa tú
      </button>
    );
  return (
    <form
      className="crm-form"
      onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget;
        run(async () => {
          await addAction([{ name: field(f, "name"), phone: field(f, "phone"), website: field(f, "website"), city: field(f, "city"), notes: field(f, "notes") }]);
          setOpen(false);
        }, "Añadida.");
      }}
    >
      <label>
        Empresa
        <input name="name" required maxLength={120} autoFocus />
      </label>
      <label>
        Teléfono
        <input name="phone" type="tel" maxLength={40} />
      </label>
      <label>
        Web
        <input name="website" maxLength={300} />
      </label>
      <label>
        Localidad
        <input name="city" maxLength={80} />
      </label>
      <label className="wide">
        Nota
        <textarea name="notes" rows={2} maxLength={2000} />
      </label>
      <div className="crm-steps wide">
        <button type="submit" className="button button-dark" disabled={busy}>
          Añadir
        </button>
        <button type="button" className="button button-ghost" onClick={() => setOpen(false)}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
