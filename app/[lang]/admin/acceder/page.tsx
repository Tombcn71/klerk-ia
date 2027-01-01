import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminLogin } from "@/components/design/account-screen";
import { adminReady, isAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Admin — Klerk IA", robots: { index: false, follow: false } };

async function Content() {
  if (await isAdmin()) redirect("/admin");
  return <AdminLogin ready={adminReady()} />;
}

export default function AdminLoginPage() {
  return (
    <Suspense>
      <Content />
    </Suspense>
  );
}
