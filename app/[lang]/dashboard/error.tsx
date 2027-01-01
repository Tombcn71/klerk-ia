"use client";

/** When a page cannot be fetched the menu stays and one click tries again. */
export default function DashboardError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="dash" role="alert">
      <header className="dash-head">
        <h1>Esta página no carga ahora mismo.</h1>
        <p>Tus datos están guardados.</p>
      </header>
      <div>
        <button className="button button-dark" onClick={retry}>
          Volver a intentarlo
        </button>
      </div>
    </div>
  );
}
