"use client";

import { GoogleLogo, MicrosoftLogo } from "./provider-logos";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { toast } from "./toast";
import { useBackToOverview } from "./use-back-to-overview";

type Kind = "phone" | "office" | "video" | "onsite";
type Settings = { days: number[]; startHour: number; endHour: number; minutes: number; mode: "direct" | "ask"; kinds: Kind[]; address: string; videoLink: string };
const KINDS: [Kind, string][] = [
  ["phone", "Por teléfono"],
  ["office", "En la oficina"],
  ["video", "Videollamada"],
  ["onsite", "En casa del cliente"],
];
type View = {
  connection: { provider: "google" | "microsoft"; account: string; settings: Settings } | null;
  /** Colleagues who have connected their own calendar. */
  team: { name: string; provider: "google" | "microsoft" }[];
  available: { google: boolean; microsoft: boolean };
};

const DAYS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];
const MINUTES = [15, 30, 45, 60, 90, 120];
const NAME = { google: "Google Calendar", microsoft: "Outlook" } as const;

const outcome = () => new URLSearchParams(window.location.search).get("agenda");

/** Connect the agenda and choose three things: which days and hours, how long, and whether Klerk books straight away. */
const LOGO = { google: <GoogleLogo />, microsoft: <MicrosoftLogo /> };

export function CalendarSetup() {
  const router = useRouter();
  const backToOverview = useBackToOverview();
  const [view, setView] = useState<View | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const flag = useSyncExternalStore(() => () => {}, outcome, () => null);

  useEffect(() => {
    let alive = true;
    fetch("/api/calendar")
      .then((r) => (r.ok ? (r.json() as Promise<View>) : null))
      .then((v) => {
        if (!alive || !v) return;
        setView(v);
        setSettings(v.connection?.settings ?? null);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  async function save() {
    if (!settings) return;
    if (settings.kinds.includes("office") && !settings.address.trim()) return toast("Escribe la dirección de tu oficina.", "error");
    if (settings.kinds.includes("video") && !/^https:\/\/\S+$/.test(settings.videoLink.trim())) return toast("Pega el enlace completo de tu videollamada (empieza por https://).", "error");
    setBusy(true);
    const res = await fetch("/api/calendar", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(settings) });
    setBusy(false);
    toast(res.ok ? "Los ajustes de tu agenda se han guardado." : "No se ha podido guardar. Vuelve a intentarlo.", res.ok ? "ok" : "error");
    if (res.ok) backToOverview();
  }

  async function disconnect() {
    setBusy(true);
    const res = await fetch("/api/calendar", { method: "DELETE" });
    setBusy(false);
    if (res.ok) {
      setView((await res.json()) as View);
      setSettings(null);
      toast("Tu agenda se ha desconectado.");
      router.refresh();
    }
  }

  const change = (patch: Partial<Settings>) => setSettings((s) => (s ? { ...s, ...patch } : s));

  return (
    <article className="saas-card setup-card" id="agenda">
      <div className="card-heading">
        <div>
          <h2>2. Conecta tu agenda</h2>
          <p>Klerk ve cuándo estás libre y pone las citas directamente en tu agenda. Solo tus horas libres van a nuestro proveedor de IA, nunca lo que hay en tu agenda. Cada compañero conecta aquí su propia agenda.</p>
        </div>
      </div>

      {flag === "conectada" && view?.connection && (
        <p className="setup-note">
          <Check size={14} /> Tu agenda está conectada.
        </p>
      )}
      {flag === "error" && (
        <p className="setup-note" role="alert">
          No se ha podido conectar. Vuelve a intentarlo.
        </p>
      )}

      {flag === "permisos" && (
        <p className="setup-note" role="alert">
          Klerk necesita todas las casillas de la pantalla de Google. Pulsa otra vez Conectar y márcalas todas.
        </p>
      )}

      {flag === "sin-agenda" && (
        <p className="setup-note" role="alert">
          Klerk no encuentra ninguna agenda en esta cuenta. Pulsa otra vez Conectar y elige la cuenta donde está tu agenda.
        </p>
      )}

      {!view && <p className="setup-note">Cargando…</p>}

      {view && (
        <ul className="link-list">
          {(["google", "microsoft"] as const).map((p) => {
            const on = view.connection?.provider === p;
            return (
              <li key={p} className="link-row">
                {LOGO[p]}
                <div className="link-text">
                  <strong>{NAME[p]}</strong>
                  <span className={on ? "link-state on" : "link-state"}>
                    {on ? (
                      <>
                        <Check size={14} /> Conectada{view.connection?.account ? ` (${view.connection.account})` : ""}
                      </>
                    ) : (
                      "No conectada"
                    )}
                  </span>
                </div>
                {!on && !view.connection && (view.available[p] ? (
                  <a className="button button-dark" href={`/api/calendar/connect/${p}`}>
                    Conectar
                  </a>
                ) : (
                  <button className="button button-outline" disabled>
                    Llegará pronto
                  </button>
                ))}
              </li>
            );
          })}
        </ul>
      )}

      {view && view.team.length > 0 && (
        <p className="setup-note">
          También conectadas: {view.team.map((t) => `${t.name} (${NAME[t.provider]})`).join(", ")}. Klerk pone la cita con quien esté libre.
        </p>
      )}

      {view?.connection && settings && (
        <div className="setup-options">
          <div>
            <strong>¿Qué días puede Klerk dar citas?</strong>
            <div className="segmented" role="group" aria-label="Días laborables">
              {DAYS.map((label, i) => (
                <button
                  key={label}
                  className={settings.days.includes(i + 1) ? "active" : ""}
                  aria-pressed={settings.days.includes(i + 1)}
                  onClick={() => {
                    const day = i + 1;
                    const days = settings.days.includes(day) ? settings.days.filter((d) => d !== day) : [...settings.days, day];
                    if (days.length > 0) change({ days: days.sort() });
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <strong>¿En qué horario?</strong>
            <div className="setup-form">
              <select className="setup-select" value={settings.startHour} onChange={(e) => change({ startHour: Number(e.target.value) })} aria-label="Desde">
                {Array.from({ length: 23 }, (_, h) => (
                  <option key={h} value={h} disabled={h >= settings.endHour}>
                    {String(h).padStart(2, "0")}:00
                  </option>
                ))}
              </select>
              <select className="setup-select" value={settings.endHour} onChange={(e) => change({ endHour: Number(e.target.value) })} aria-label="Hasta">
                {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => (
                  <option key={h} value={h} disabled={h <= settings.startHour}>
                    {String(h).padStart(2, "0")}:00
                  </option>
                ))}
              </select>
            </div>
          </div>
          {view.team.length > 0 && <p className="setup-note">Tus días, horas y enlace de vídeo son tuyos. El resto vale para toda la oficina.</p>}
          <div>
            <strong>¿Cómo son las citas?</strong>
            <div className="segmented" role="group" aria-label="Tipo de cita">
              {KINDS.map(([kind, label]) => (
                <button
                  key={kind}
                  className={settings.kinds.includes(kind) ? "active" : ""}
                  aria-pressed={settings.kinds.includes(kind)}
                  onClick={() => change({ kinds: settings.kinds.includes(kind) ? settings.kinds.filter((k) => k !== kind) : [...settings.kinds, kind] })}
                >
                  {label}
                </button>
              ))}
            </div>
            <small>Si eliges más de una, Klerk pregunta al visitante cuál prefiere.</small>
            {settings.kinds.includes("office") && (
              <input className="setup-select setup-wide" value={settings.address} placeholder="Dirección de tu oficina" aria-label="Dirección de tu oficina" onChange={(e) => change({ address: e.target.value })} />
            )}
            {settings.kinds.includes("video") && (
              <input className="setup-select setup-wide" value={settings.videoLink} placeholder="https://meet.google.com/..." aria-label="Enlace de tu videollamada" onChange={(e) => change({ videoLink: e.target.value })} />
            )}
          </div>
          <div>
            <strong>¿Cuánto dura una cita?</strong>
            <select className="setup-select" value={settings.minutes} onChange={(e) => change({ minutes: Number(e.target.value) })} aria-label="Duración">
              {MINUTES.map((m) => (
                <option key={m} value={m}>
                  {m} minutos
                </option>
              ))}
            </select>
          </div>
          <div>
            <strong>¿Qué hace Klerk con una cita?</strong>
            <div className="segmented" role="group" aria-label="Programar">
              <button className={settings.mode === "direct" ? "active" : ""} aria-pressed={settings.mode === "direct"} onClick={() => change({ mode: "direct" })}>
                Reservar directamente
              </button>
              <button className={settings.mode === "ask" ? "active" : ""} aria-pressed={settings.mode === "ask"} onClick={() => change({ mode: "ask" })}>
                Preguntarme primero
              </button>
            </div>
            <small>Con &ldquo;preguntarme primero&rdquo; recibes un aviso y tú pones la cita en tu agenda.</small>
          </div>
          <div className="setup-form">
            <button className="button button-dark" onClick={() => void save()} disabled={busy}>
              {busy ? <Loader2 size={15} className="spin" /> : "Guardar"}
            </button>
            <button className="button button-outline" onClick={() => void disconnect()} disabled={busy}>
              Desconectar agenda
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
