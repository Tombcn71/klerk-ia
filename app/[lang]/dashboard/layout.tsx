import { Suspense, type ReactNode } from "react";
import { SaasLayout } from "@/components/design/saas-layout";
import { WatchBanner } from "@/components/design/watch-banner";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site-shell">
      <SaasLayout>
        <Suspense>
          <WatchBanner />
        </Suspense>
        {children}
      </SaasLayout>
    </div>
  );
}
