import Link from "next/link";
import { initials } from "./Icon";
import { fcfa } from "@/lib/constants";
import type { Provider } from "@/lib/data";

export function ProviderCard({ p, categoryName }: { p: Provider; categoryName: string }) {
  return (
    <article className="card">
      <div className="ph">
        <div className="av">{initials(p.display_name)}</div>
        <div>
          <h3>{p.display_name}</h3>
          <div className="note">{categoryName} · {p.city}</div>
        </div>
      </div>
      <div className="tags">
        {p.verification_status === "verified" && <span className="tag">Identité vérifiée</span>}
        {p.available && <span className="tag y">Disponible</span>}
        <span className="tag">{p.experience_years} ans d&apos;exp.</span>
      </div>
      <div className="row">
        <span className="star">
          {p.rating_count ? <>★ {Number(p.rating_avg).toFixed(1)} <small className="note">({p.rating_count} avis)</small></> : <small className="note">Nouveau</small>}
        </span>
        <span className="price"><small>dès </small>{fcfa(p.price_from)}</span>
      </div>
      <Link className="btn alt" href={`/prestataires/${p.id}`}>Voir le profil</Link>
    </article>
  );
}
