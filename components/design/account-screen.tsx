"use client";

import { useActionState, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { adminLoginAction } from "@/app/[lang]/admin/actions";
import { authClient } from "@/lib/auth/client";
import { Link } from "./link";
import { GoogleLogo, MicrosoftLogo } from "./provider-logos";

type Provider = "google" | "microsoft";

/** The frame around every account screen: just the form, centred. */
export function AccountFrame({ title, lead, middle = false, children }: { title: ReactNode; lead?: ReactNode; /** In the middle of the screen, from top to bottom too. */ middle?: boolean; children: ReactNode }) {
  return (
    <div className="site-shell">
      <main className={`account-page container ${middle ? "account-middle" : ""}`}>
        <Link to="/" className="text-link">
          <ArrowLeft size={15} />
          Volver a Klerk IA
        </Link>
        <div className="account-grid account-single">
          <div>
            <h1>{title}</h1>
            {lead && <p className="account-lead">{lead}</p>}
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

const FAILED = "No ha funcionado. Vuelve a intentarlo dentro de un minuto.";

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Este correo o esta contraseña no son correctos.",
  INVALID_EMAIL: "Este correo no es correcto.",
  EMAIL_NOT_VERIFIED: "Confirma primero tu correo. Te acabamos de enviar un nuevo mensaje.",
  PASSWORD_TOO_SHORT: "Elige una contraseña de al menos 8 caracteres.",
  PASSWORD_TOO_LONG: "Esta contraseña es demasiado larga.",
  INVALID_TOKEN: "Este enlace ha caducado. Pide uno nuevo.",
};
const message = (e: { code?: string; status?: number }) => (e.status === 429 ? "Demasiados intentos. Espera un minuto y vuelve a intentarlo." : (MESSAGES[e.code ?? ""] ?? FAILED));

/** What Google, Microsoft or a mail link says when it brings someone back to the login page. */
const RETURNED: Record<string, string> = {
  TOKEN_EXPIRED: "Este enlace ha caducado. Accede y te enviaremos uno nuevo.",
  INVALID_TOKEN: "Este enlace ya no funciona. Accede y te enviaremos uno nuevo.",
  account_not_linked: "Ya tienes una cuenta con este correo. Accede con tu contraseña.",
  email_not_verified: "Te hemos enviado un correo. Confirma tu dirección para continuar.",
  access_denied: "Se ha cancelado el acceso.",
};

export function AccountScreen({
  mode,
  next,
  google,
  microsoft,
  returned,
  invited,
  started,
}: {
  mode: "login" | "signup";
  /** Where to go after signing in; already checked to be on this site. */
  next: string;
  google: boolean;
  microsoft: boolean;
  /** Error code from an earlier step. */
  returned?: string;
  invited?: boolean;
  /** Just left their payment details: what Stripe already knows is filled in. */
  started?: { email: string; name: string };
}) {
  const [busy, setBusy] = useState<Provider | "form" | null>(null);
  const [error, setError] = useState(returned ? (RETURNED[returned] ?? FAILED) : "");
  const [sentTo, setSentTo] = useState("");
  const search = { redirect_url: next };
  // Back through the login page: signed in it sends on to `next`, otherwise it shows what went wrong.
  const back = `/acceder?redirect_url=${encodeURIComponent(next)}`;

  async function social(provider: Provider) {
    setBusy(provider);
    setError("");
    const { error: e } = await authClient.signIn.social({ provider, callbackURL: next, errorCallbackURL: back });
    if (e) {
      setError(message(e));
      setBusy(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    setBusy("form");
    setError("");
    if (mode === "signup") {
      const { error: e } = await authClient.signUp.email({ name: String(form.get("name")).trim(), email, password, callbackURL: back });
      if (e) setError(message(e));
      else setSentTo(email);
      setBusy(null);
      return;
    }
    const { error: e } = await authClient.signIn.email({ email, password, callbackURL: back });
    if (e) {
      setError(message(e));
      setBusy(null);
      return;
    }
    window.location.assign(next);
  }

  if (sentTo) {
    return (
      <AccountFrame title={<>Casi <em>listo.</em></>} lead={<>Hemos enviado un correo a <strong>{sentTo}</strong>. Pulsa el botón que aparece en él para confirmar tu dirección.</>}>
        <p className="account-switch">¿No te ha llegado? Mira también en la carpeta de spam.</p>
      </AccountFrame>
    );
  }

  return (
    <AccountFrame
      title={started ? <>Ya estás <em>dentro.</em></> : mode === "login" ? <>Hola de <em>nuevo.</em></> : <>Encantado, soy <em>Klerk.</em></>}
      lead={started ? "Tus 14 días gratis han empezado. Elige una contraseña; con ella accederás a partir de ahora." : invited ? "Crea una cuenta con el correo al que te han invitado." : undefined}
    >
      <div className="login-card">
        {google && (
          <button type="button" className="button button-outline" disabled={busy !== null} onClick={() => social("google")}>
            <GoogleLogo /> Continuar con Google
          </button>
        )}
        {microsoft && (
          <button type="button" className="button button-outline" disabled={busy !== null} onClick={() => social("microsoft")}>
            <MicrosoftLogo /> Continuar con Microsoft
          </button>
        )}
        {(google || microsoft) && <p className="login-or">o</p>}
        <form onSubmit={submit}>
          {mode === "signup" && (
            <label className="field-label">
              Nombre
              <input name="name" autoComplete="name" required maxLength={80} defaultValue={started?.name} />
            </label>
          )}
          <label className="field-label">
            Correo electrónico
            <input name="email" type="email" autoComplete="email" required maxLength={200} defaultValue={started?.email} />
          </label>
          <label className="field-label">
            Contraseña
            <input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "signup" ? 8 : undefined} maxLength={128} />
            {mode === "signup" && <small>Al menos 8 caracteres</small>}
          </label>
          {error && <p className="login-error" role="alert">{error}</p>}
          <button type="submit" className="button button-dark" disabled={busy !== null}>
            {mode === "login" ? "Acceder" : started ? "Ir a mi panel" : "Crear cuenta"}
          </button>
        </form>
        {mode === "login" && (
          <Link to="/olvide-contrasena" className="login-forgot">
            ¿Has olvidado tu contraseña?
          </Link>
        )}
      </div>
      <p className="account-switch">
        {mode === "login" ? "¿Todavía no tienes cuenta? " : "¿Ya tienes una cuenta? "}
        <Link to={mode === "signup" ? "/acceder" : invited ? "/registro" : "/precios"} search={mode === "signup" || invited ? search : undefined}>
          {mode === "signup" ? "Acceder" : invited ? "Crear cuenta" : "Prueba 14 días gratis"}
        </Link>
      </p>
      {mode === "signup" && (
        <p className="account-legal">
          Al registrarte aceptas nuestras <Link to="/condiciones">condiciones</Link> y nuestra <Link to="/privacidad">política de privacidad</Link>.
        </p>
      )}
    </AccountFrame>
  );
}

/** One password, no account: see ADMIN_PASSWORD. */
export function AdminLogin({ ready }: { ready: boolean }) {
  const [error, action, busy] = useActionState(adminLoginAction, "");
  return (
    <AccountFrame title={<>Hola <em>Martina.</em></>} middle>
      <div className="login-card">
        {ready ? (
          <form action={action}>
            <label className="field-label">
              Contraseña
              <input name="password" type="password" autoComplete="current-password" required maxLength={200} autoFocus />
            </label>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button type="submit" className="button button-dark" disabled={busy}>
              Acceder
            </button>
          </form>
        ) : (
          <p>Primero pon ADMIN_PASSWORD en la configuración, con al menos 12 caracteres.</p>
        )}
      </div>
    </AccountFrame>
  );
}

export function ForgotPassword() {
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setState("busy");
    setError("");
    const { error: e } = await authClient.requestPasswordReset({ email, redirectTo: "/nueva-contrasena" });
    if (e) setError(message(e));
    setState(e ? "idle" : "sent");
  }

  return (
    <AccountFrame
      title={<>¿Has olvidado tu <em>contraseña?</em></>}
      lead={state === "sent" ? "Si conocemos este correo, recibirás un mensaje con un enlace para elegir una contraseña nueva." : "Escribe tu correo. Recibirás un enlace para elegir una contraseña nueva."}
    >
      {state !== "sent" && (
        <div className="login-card">
          <form onSubmit={submit}>
            <label className="field-label">
              Correo electrónico
              <input name="email" type="email" autoComplete="email" required maxLength={200} />
            </label>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button type="submit" className="button button-dark" disabled={state === "busy"}>
              Enviar el enlace
            </button>
          </form>
        </div>
      )}
      <p className="account-switch">
        <Link to="/acceder">Volver a acceder</Link>
      </p>
    </AccountFrame>
  );
}

export function NewPassword({ token }: { token?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "expired">(token ? "idle" : "expired");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("busy");
    setError("");
    const { error: e } = await authClient.resetPassword({ newPassword: String(new FormData(event.currentTarget).get("password")), token });
    if (e?.code === "INVALID_TOKEN") return setState("expired");
    if (e) setError(message(e));
    setState(e ? "idle" : "done");
  }

  if (state === "expired" || state === "done") {
    return (
      <AccountFrame
        title={state === "done" ? <>Todo <em>listo.</em></> : <>Enlace <em>caducado.</em></>}
        lead={state === "done" ? "Ya puedes acceder con tu nueva contraseña." : "Pide un enlace nuevo para elegir tu contraseña."}
      >
        <p className="account-switch">
          {state === "done" ? <Link to="/acceder">Acceder</Link> : <Link to="/olvide-contrasena">Pedir un enlace nuevo</Link>}
        </p>
      </AccountFrame>
    );
  }
  return (
    <AccountFrame title={<>Nueva <em>contraseña.</em></>}>
      <div className="login-card">
        <form onSubmit={submit}>
          <label className="field-label">
            Nueva contraseña
            <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} />
            <small>Al menos 8 caracteres</small>
          </label>
          {error && <p className="login-error" role="alert">{error}</p>}
          <button type="submit" className="button button-dark" disabled={state === "busy"}>
            Guardar
          </button>
        </form>
      </div>
    </AccountFrame>
  );
}

export function InvitationScreen({ email, invitations, hasOffice }: { email: string; invitations: { id: string; inviter: string; inviterEmail: string }[]; hasOffice: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const first = invitations[0];

  async function answer(accept: boolean) {
    setBusy(true);
    setError("");
    const body = { invitationId: first.id };
    const { error: e } = accept ? await authClient.organization.acceptInvitation(body) : await authClient.organization.rejectInvitation(body);
    if (!e) return window.location.assign("/dashboard");
    setError(e.code === "HAS_OWN_KLERK" ? "Este correo ya tiene su propio Klerk. Pide a tu compañero que invite otro correo." : message(e));
    setBusy(false);
  }

  async function signOut() {
    await authClient.signOut();
    window.location.assign("/acceder?redirect_url=/invitacion");
  }

  if (!first) {
    return (
      <AccountFrame title={<>No hay <em>invitación.</em></>} lead={<>No hay ninguna invitación para <strong>{email}</strong>.</>}>
        <p className="account-switch">
          {hasOffice && <><Link to="/dashboard">Ir al panel</Link> · </>}
          <button type="button" onClick={signOut}>Acceder con otro correo</button>
        </p>
      </AccountFrame>
    );
  }
  return (
    <AccountFrame title={<>Juntos con <em>Klerk.</em></>} lead={<><strong>{first.inviter}</strong> ({first.inviterEmail}) te invita. Veréis las mismas solicitudes y los mismos ajustes.</>}>
      <div className="login-card">
        {error && <p className="login-error" role="alert">{error}</p>}
        <button type="button" className="button button-dark" disabled={busy} onClick={() => answer(true)}>
          Aceptar la invitación
        </button>
        <button type="button" className="button button-outline" disabled={busy} onClick={() => answer(false)}>
          Rechazar
        </button>
      </div>
    </AccountFrame>
  );
}
