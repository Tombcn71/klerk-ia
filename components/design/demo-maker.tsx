"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, Loader2, Mail } from "lucide-react";
import { eventAction } from "@/app/[lang]/admin/actions";
import { hostOf, type MadeDemo } from "@/lib/crm";
import { CopyLink } from "./copy-link";
import { toast } from "./toast";

type Demo = MadeDemo & { prospectId: string | null; sent: boolean };

const problems: Record<string, string> = {
  invalid: "Esta no es una dirección web válida.",
  fetch: "Klerk no puede leer esta web.",
  auth: "Se ha cerrado tu sesión. Vuelve a acceder.",
};
const moment = (at: string) => new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" }).format(new Date(at));
const mail = (d: Demo) =>
  `mailto:?subject=${encodeURIComponent(`Klerk en la web de ${d.name}`)}&body=${encodeURIComponent(
    `Hola:\n\nAquí tenéis la demo de Klerk en vuestra web:\n${d.link}\n\nHacedle a Klerk una pregunta, igual que lo haría un visitante.\n\nUn saludo,\nMartina\nKlerk IA`,
  )}`;

export function DemoMaker({ demos, site }: { demos: Demo[]; site: string }) {
  const router = useRouter();
  const [text, setText] = useState(site);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [shown, setShown] = useState<string | null>(null);
  const [saving, start] = useTransition();

  async function make() {
    setBusy(true);
    setProblem("");
    const res = await fetch("/api/demo/admin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: text }) }).catch(() => null);
    if (res?.ok) {
      setText("");
      toast("Tu demo está lista.");
      router.refresh();
    } else {
      const error = ((await res?.json().catch(() => null)) as { error?: string } | null)?.error ?? "";
      setProblem(problems[error] ?? "No ha funcionado. Inténtalo de nuevo.");
    }
    setBusy(false);
  }

  const sent = (d: Demo) =>
    start(async () => {
      try {
        await eventAction(d.prospectId!, "demo");
        toast(`${d.name}: demo enviada.`);
      } catch {
        toast("No ha funcionado. Inténtalo de nuevo.", "error");
      }
    });

  return (
    <div className="dash">
      <header className="dash-head">
        <h1>Demo</h1>
        <p>Escribe una web. Recibirás un enlace con Klerk en esa web. La empresa también se añade a tus leads.</p>
      </header>

      <section className="dash-card">
        <form
          className="crm-filter demo-form"
          onSubmit={(e) => {
            e.preventDefault();
            void make();
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Web, p. ej. gestoriagarcia.es"
            aria-label="Web"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            maxLength={300}
            disabled={busy}
          />
          <button type="submit" className="button button-dark" disabled={busy}>
            {busy && <Loader2 size={15} className="spin" />} {busy ? "Creando…" : "Crear demo"}
          </button>
        </form>
        {(busy || problem) && (
          <p className="dash-empty demo-note" role="status">
            {busy ? "Klerk está leyendo la web. Puede tardar un poco." : problem}
          </p>
        )}
      </section>

      <section className="dash-card crm-list">
        <h2>Demos creadas ({demos.length})</h2>
        {demos.length === 0 && <p className="dash-empty">Todavía no hay demos.</p>}
        {demos.map((d) => (
          <article key={d.id} className="crm-row">
            <header>
              <strong>{d.name}</strong>
              {d.sent && <span className="dash-badge stage-demo">Enviada</span>}
            </header>
            <p className="dash-empty">
              {hostOf(d.site)}, {moment(d.at)}
              <br />
              <span className="demo-link">{d.link}</span>
            </p>
            <div className="crm-steps">
              <CopyLink link={d.link} />
              <a className="button button-outline" href={mail(d)}>
                <Mail size={15} /> Enviar por correo
              </a>
              <button type="button" className="button button-outline" aria-expanded={shown === d.id} onClick={() => setShown(shown === d.id ? null : d.id)}>
                <Eye size={15} /> {shown === d.id ? "Cerrar" : "Ver"}
              </button>
              {d.prospectId && !d.sent && (
                <button type="button" className="button button-dark" disabled={saving} onClick={() => sent(d)}>
                  <Check size={15} /> Enviada
                </button>
              )}
            </div>
            {shown === d.id && <iframe className="demo-frame" src={d.link} title={`Demo de ${d.name}`} allow="microphone" />}
          </article>
        ))}
      </section>
    </div>
  );
}
