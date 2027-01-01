"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import type { OfficeInvitation, OfficeMember } from "@/lib/auth/office";
import { toast } from "./toast";

const ERRORS: Record<string, string> = {
  USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION: "Este compañero ya forma parte.",
  USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION: "Este compañero ya está invitado.",
  INVITATION_LIMIT_REACHED: "Hay demasiadas invitaciones pendientes.",
  INVALID_EMAIL: "Este correo no es correcto.",
};

export function Colleagues({ officeId, me, owner, members, invitations }: { officeId: string; me: string; owner: boolean; members: OfficeMember[]; invitations: OfficeInvitation[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function run(call: Promise<{ error: { code?: string } | null }>, done: string): Promise<boolean> {
    setBusy(true);
    const { error } = await call;
    setBusy(false);
    if (error) toast(ERRORS[error.code ?? ""] ?? "No ha funcionado. Vuelve a intentarlo.", "error");
    else toast(done);
    router.refresh();
    return !error;
  }

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email")).trim();
    if (await run(authClient.organization.inviteMember({ email, role: "member", organizationId: officeId }), "Invitación enviada.")) form.reset();
  }

  return (
    <div className="dash">
      <header className="dash-head">
        <h1>Compañeros</h1>
        <p>Cada uno tiene su propia cuenta y ve las mismas solicitudes y los mismos ajustes.</p>
      </header>

      {owner && (
        <section className="dash-card">
          <h2>Invitar a un compañero</h2>
          <form className="setup-form colleague-form" onSubmit={invite}>
            <input name="email" type="email" required maxLength={200} placeholder="Correo electrónico" aria-label="Correo de tu compañero" />
            <button type="submit" className="button button-dark" disabled={busy}>
              Invitar
            </button>
          </form>
        </section>
      )}

      <section className="dash-card">
        <ul className="doc-list">
          {members.map((m) => (
            <li key={m.id}>
              <span>
                <strong>{m.name}</strong> {m.email}
              </span>
              {m.owner ? (
                <small>Propietario</small>
              ) : (
                owner &&
                m.userId !== me && (
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Eliminar a ${m.name}`}
                    onClick={() => {
                      if (window.confirm(`¿Eliminar a ${m.name}? Este compañero ya no verá vuestras solicitudes.`))
                        void run(authClient.organization.removeMember({ memberIdOrEmail: m.id, organizationId: officeId }), "Compañero eliminado.");
                    }}
                  >
                    <X size={16} />
                  </button>
                )
              )}
            </li>
          ))}
          {invitations.map((i) => (
            <li key={i.id}>
              <span>{i.email}</span>
              <small>Invitado</small>
              <button type="button" disabled={busy} aria-label={`Retirar la invitación a ${i.email}`} onClick={() => run(authClient.organization.cancelInvitation({ invitationId: i.id }), "Invitación retirada.")}>
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
