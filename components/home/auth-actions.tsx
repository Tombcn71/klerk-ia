"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import type { Locale } from "@/lib/i18n";
import { localePath } from "@/lib/i18n/path";

/** "Inloggen" when signed out, "Dashboard" when signed in. */
function AccountLink({ lang, login, className }: { lang: Locale; login: string; className: string }) {
  const { data } = authClient.useSession();
  return (
    <Link className={className} href={localePath(lang, data ? "/dashboard" : "/acceder")}>
      {data ? "Dashboard" : login} <ArrowUpRight size={13} />
    </Link>
  );
}

type Props = { lang: Locale; login: string };

/** In the header on a wide screen. */
export const AuthActions = (props: Props) => <AccountLink {...props} className="login-button" />;

/** In the menu, on screens where the header has no room for it. */
export const MenuLogin = (props: Props) => <AccountLink {...props} className="menu-login" />;
