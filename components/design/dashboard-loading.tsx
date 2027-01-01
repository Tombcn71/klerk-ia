/** Shown while a dashboard page is being fetched, so the screen is never empty. */
export function DashboardLoading() {
  return (
    <p className="dash-empty" role="status">
      Cargando…
    </p>
  );
}
