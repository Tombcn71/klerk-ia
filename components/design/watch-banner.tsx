import { Eye } from "lucide-react";
import { stopWatchingAction } from "@/app/[lang]/admin/actions";
import { viewer } from "@/lib/auth/session";

/** Above every dashboard page while we look along with a customer, so it is never mistaken for our own. */
export async function WatchBanner() {
  const who = await viewer();
  if (!who?.watching) return null;
  return (
    <form action={stopWatchingAction} className="watch-banner">
      <Eye size={18} />
      <span>
        Estás viendo el panel de <strong>{who.watching}</strong>. Lo que guardes cambia de verdad. La agenda y el pago solo los puede cambiar el cliente.
      </span>
      <button type="submit" className="button button-outline">
        Salir
      </button>
    </form>
  );
}
