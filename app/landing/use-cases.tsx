import { BookOpenCheck, FileSpreadsheet, ShieldCheck } from "lucide-react";
import { FadeIn } from "./fade-in";

// Situations concrètes, sans noms ni établissements : à remplacer par de vrais
// témoignages (avec l'accord des personnes) quand les premières écoles utilisent SamaDepot.
const CASES = [
  {
    icon: <BookOpenCheck className="h-5 w-5" />,
    who: "Professeur",
    situation: "120 TP à récupérer avant les délibérations",
    outcome:
      "Il crée l'espace, partage le lien dans le groupe WhatsApp de la classe. Le soir de la deadline, le tableau affiche qui a rendu, qui est en retard, qui manque. Il relance seulement les absents.",
  },
  {
    icon: <ShieldCheck className="h-5 w-5" />,
    who: "Étudiant",
    situation: "« Je n'ai jamais reçu ton devoir. »",
    outcome:
      "Il télécharge son récépissé en PDF : numéro de dépôt, date et heure exactes, empreinte SHA-256. Le QR code mène à la page de vérification publique, accessible à tous sans compte.",
  },
  {
    icon: <FileSpreadsheet className="h-5 w-5" />,
    who: "Administration",
    situation: "Les PV de fin de semestre",
    outcome:
      "Chaque espace s'exporte en CSV : étudiants, fichiers, dates, retards, notes. Plus besoin de reconstituer les rendus à partir des emails et des clés USB.",
  },
];

export function UseCases() {
  return (
    <section className="py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <FadeIn>
          <div className="mb-14 text-center">
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand-600">
              Cas d&apos;usage
            </p>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
              Ce que ça change, concrètement
            </h2>
          </div>
        </FadeIn>

        <div className="grid gap-6 md:grid-cols-3">
          {CASES.map((c, i) => (
            <FadeIn key={c.who} delay={i * 0.12}>
              <article className="flex h-full flex-col rounded-3xl border border-slate-100 bg-white p-7 shadow-soft">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    {c.icon}
                  </div>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-500">{c.who}</p>
                </div>
                <h3 className="text-base font-bold text-slate-900">{c.situation}</h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{c.outcome}</p>
              </article>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
