import { Sparkles } from "lucide-react";
import { Link } from "./link";

/** Shown where Klerk has to know the website first. */
export function TrainFirst() {
  return (
    <article className="saas-card setup-card">
      <div className="card-heading">
        <div>
          <h2>Primero, entrena a Klerk</h2>
          <p>En cuanto Klerk conozca tu web, podrás seguir aquí.</p>
        </div>
      </div>
      <div className="setup-form">
        <Link className="button button-dark" to="/dashboard/entrenar">
          <Sparkles size={16} /> Entrena a Klerk
        </Link>
      </div>
    </article>
  );
}
