import type { Metadata } from "next";
import { ForgotPassword } from "@/components/design/account-screen";

export const metadata: Metadata = {
  title: "Contraseña olvidada — Klerk IA",
  robots: { index: false, follow: false },
};

export default function WachtwoordVergetenPage() {
  return <ForgotPassword />;
}
