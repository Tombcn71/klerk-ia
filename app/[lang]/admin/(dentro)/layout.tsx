import type { ReactNode } from "react";
import { SaasLayout } from "@/components/design/saas-layout";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site-shell">
      <SaasLayout admin>{children}</SaasLayout>
    </div>
  );
}
