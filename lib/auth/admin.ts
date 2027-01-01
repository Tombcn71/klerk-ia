import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

/** The admin has one password, ADMIN_PASSWORD, and no account. Without it, or when it is too short to be safe, nobody gets in. */
const password = () => {
  const p = process.env.ADMIN_PASSWORD ?? "";
  return p.length >= 12 ? p : null;
};
export const adminReady = () => password() !== null;

const COOKIE = "klerk_admin";
/** Which customer's dashboard the admin is looking at; only works together with the admin login. */
export const WATCH_COOKIE = "klerk_meekijken";
const DAYS = 30;

const digest = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
/** Signed with the password too: a new password signs out every device. */
const sign = (until: string, p: string) => createHmac("sha256", `${process.env.BETTER_AUTH_SECRET}:${p}`).update(`admin:${until}`).digest("hex");

export async function isAdmin(): Promise<boolean> {
  const p = password();
  const [until, signature] = (await cookies()).get(COOKIE)?.value.split(".") ?? [];
  if (!p || !until || !signature) return false;
  await connection(); // the clock below only counts for a real visit, not for a page prepared in advance
  return Boolean(process.env.BETTER_AUTH_SECRET && Number(until) > Date.now() && same(signature, sign(until, p)));
}

/** True when the password was right; this device then stays signed in for thirty days. */
export async function signInAdmin(given: string): Promise<boolean> {
  const p = password();
  if (!p || !process.env.BETTER_AUTH_SECRET || !same(given, p)) return false;
  const until = String(Date.now() + DAYS * 86_400_000);
  (await cookies()).set(COOKIE, `${until}.${sign(until, p)}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DAYS * 86_400 });
  return true;
}

export async function signOutAdmin(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
  jar.delete(WATCH_COOKIE);
}
