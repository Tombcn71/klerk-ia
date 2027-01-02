import { after } from "next/server";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { organization } from "better-auth/plugins/organization";
import { getAssistantForOffice } from "@/lib/assistants";
import { getAccount } from "@/lib/billing/accounts";
import { deleteConnectionOf } from "@/lib/calendar/store";
import { makePool } from "@/lib/demo/db";
import { plainName, sendAccountMail } from "./mail";

const baseURL = process.env.BETTER_AUTH_URL;
/** The return address Google and Microsoft already approved for the calendar; that route passes logins on. */
const redirectURI = (provider: "google" | "microsoft") => `${baseURL}/api/calendar/callback/${provider}`;

export const googleLogin = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
/** Off until Microsoft has approved the publisher. */
export const microsoftLogin = () => process.env.MICROSOFT_LOGIN === "1" && Boolean(process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET);

/** Someone who already has a Klerk of their own would lose sight of it by joining another office. */
export async function hasOwnKlerk(officeId: string): Promise<boolean> {
  const [assistant, account] = await Promise.all([getAssistantForOffice(officeId), getAccount(officeId)]);
  return Boolean(assistant || account?.subscriptionId);
}

export const auth = betterAuth({
  appName: "Klerk IA",
  baseURL,
  database: makePool(3),
  user: { modelName: "klerk_users" },
  session: { modelName: "klerk_sessions" },
  account: { modelName: "klerk_logins", encryptOAuthTokens: true },
  verification: { modelName: "klerk_verifications" },
  rateLimit: { storage: "database", modelName: "klerk_rate_limits" },
  advanced: {
    ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for"] },
    // Mails go out after the answer, so the response time does not tell whether an address is known.
    backgroundTasks: { handler: (promise) => after(() => promise) },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: ({ user, url }) =>
      sendAccountMail({
        to: user.email,
        subject: "Elige una contraseña nueva",
        lines: ["Pulsa el botón para elegir una contraseña nueva. El enlace funciona durante una hora."],
        button: { label: "Elegir contraseña nueva", url },
        after: "¿No lo has pedido tú? Entonces no tienes que hacer nada.",
      }),
    // The sign-up screen never says that an address is already known; the owner of the address hears it by mail.
    onExistingUserSignUp: ({ user }) =>
      sendAccountMail({
        to: user.email,
        subject: "Ya tienes una cuenta en Klerk IA",
        lines: ["Te has registrado con este correo, pero ya tienes una cuenta. Puedes acceder sin más."],
        button: { label: "Acceder", url: `${baseURL}/acceder` },
        after: "¿No recuerdas tu contraseña? En la página de acceso elige ¿Has olvidado tu contraseña?",
      }),
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: ({ user, url }) =>
      sendAccountMail({
        to: user.email,
        subject: "Confirma tu correo",
        lines: ["Bienvenido a Klerk IA. Pulsa el botón para confirmar tu correo. El enlace funciona durante 24 horas."],
        button: { label: "Confirmar correo", url },
        after: "¿No te has registrado tú? Entonces no pulses el botón.",
      }),
  },
  socialProviders: {
    ...(googleLogin() && {
      google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET!, redirectURI: redirectURI("google"), prompt: "select_account" as const },
    }),
    ...(microsoftLogin() && {
      // A company can put any address on a Microsoft account, so it has to be confirmed by mail first.
      microsoft: {
        clientId: process.env.MICROSOFT_CLIENT_ID!,
        clientSecret: process.env.MICROSOFT_CLIENT_SECRET!,
        redirectURI: redirectURI("microsoft"),
        prompt: "select_account" as const,
        disableProfilePhoto: true,
        requireEmailVerification: true,
      },
    }),
  },
  // Offices are made automatically (see session.ts); these plugin routes are not used by the site.
  disabledPaths: [
    "/organization/create",
    "/organization/update",
    "/organization/delete",
    "/organization/leave",
    "/organization/set-active",
    "/organization/update-member-role",
  ],
  plugins: [
    organization({
      allowUserToCreateOrganization: false,
      disableOrganizationDeletion: true,
      requireEmailVerificationOnInvitation: true,
      invitationExpiresIn: 60 * 60 * 24 * 7,
      // As many colleagues as an office wants. Only open invitations have a limit, so nobody can use this to send bulk mail.
      membershipLimit: 100_000,
      invitationLimit: 100,
      schema: {
        organization: { modelName: "klerk_offices" },
        member: { modelName: "klerk_office_members" },
        invitation: { modelName: "klerk_office_invitations" },
      },
      // The invitation comes from the office, never from a person or their e-mail address.
      sendInvitationEmail: async ({ email, organization: office }) => {
        const name = plainName((await getAssistantForOffice(office.id))?.data.site.name ?? "") || plainName(office.name) || "Tu oficina";
        return sendAccountMail({
          to: email,
          fromName: `${name} via Klerk IA`,
          subject: `${name} te invita a Klerk IA`,
          lines: [`${name} te invita a usar Klerk IA juntos. Tendrás tu propia cuenta y verás las mismas solicitudes.`],
          button: { label: "Ver la invitación", url: `${baseURL}/invitacion` },
          after: "Regístrate con el correo en el que has recibido este mensaje. La invitación es válida durante 7 días.",
        });
      },
      organizationHooks: {
        beforeAcceptInvitation: async ({ user }) => {
          const { officeOf } = await import("./session");
          const own = await officeOf(user.id);
          if (own && (await hasOwnKlerk(own.officeId))) throw new APIError("CONFLICT", { code: "HAS_OWN_KLERK", message: "This user already has an assistant" });
        },
        afterRemoveMember: async ({ member }) => {
          await deleteConnectionOf(member.organizationId, member.userId);
        },
      },
    }),
  ],
});
