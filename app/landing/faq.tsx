"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { FadeIn } from "./fade-in";

const QUESTIONS = [
  {
    q: "WhatsApp suffit déjà pour recevoir les devoirs, non ?",
    a: "WhatsApp ne prouve rien : pas d'horodatage certifié, pas de hash cryptographique, pas de suivi de classe. Quand un étudiant dit \"j'ai envoyé à temps\", vous n'avez aucun moyen de vérifier. SamaDepot crée une preuve irréfutable pour chaque dépôt.",
  },
  {
    q: "L'étudiant peut-il présenter une preuve à la scolarité ?",
    a: "Oui. Chaque dépôt donne un récépissé téléchargeable en PDF : nom, travail, date et heure exactes, empreinte SHA-256 du fichier. Son QR code ouvre la page de vérification publique, où la scolarité ou un jury peut confirmer le dépôt sans créer de compte.",
  },
  {
    q: "Mes données sont-elles en sécurité ?",
    a: "Oui. Chaque université est isolée techniquement (Row Level Security) : aucun autre établissement ne peut voir vos données. Les fichiers déposés ne sont pas publics, ils ne se téléchargent que via des liens temporaires réservés aux personnes autorisées.",
  },
  {
    q: "Ça fonctionne sur téléphone ?",
    a: "Oui, entièrement. Pas d'application à installer : un simple navigateur suffit, sur Android comme sur iPhone. Les pages sont légères pour rester utilisables avec une connexion 3G ou 4G.",
  },
  {
    q: "Et si la connexion coupe pendant l'envoi ?",
    a: "L'étudiant suit l'envoi avec une barre de progression. Si la connexion coupe, il le voit tout de suite et peut relancer le dépôt. Le dépôt n'est enregistré, et le récépissé émis, qu'une fois le fichier entièrement reçu : pas de fichier à moitié envoyé.",
  },
  {
    q: "Comment ça se passe pour le paiement ?",
    a: "Le paiement passe par PayTech : Orange Money, Wave, Free Money ou carte bancaire. Tout est en FCFA, aucune carte internationale requise. Les plans payants sont mensuels, et le plan Gratuit n'a pas de limite de durée.",
  },
  {
    q: "Combien de temps pour mettre en place ?",
    a: "Vous remplissez le formulaire en quelques minutes. Après validation de votre demande, vous recevez vos accès, puis vous ajoutez vos étudiants par import CSV ou par lien d'invitation. Les premiers dépôts peuvent commencer aussitôt.",
  },
];

export function FAQ() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section className="py-20 md:py-28">
      <div className="mx-auto max-w-3xl px-4 md:px-8">
        <FadeIn>
          <div className="mb-14 text-center">
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand-600">
              FAQ
            </p>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
              Questions fréquentes
            </h2>
          </div>
        </FadeIn>

        <div className="space-y-3">
          {QUESTIONS.map((item, i) => (
            <FadeIn key={i} delay={i * 0.05}>
              <div className="rounded-2xl border border-slate-100 bg-white transition hover:border-slate-200">
                <button
                  type="button"
                  id={`faq-q-${i}`}
                  aria-expanded={open === i}
                  aria-controls={`faq-a-${i}`}
                  onClick={() => setOpen(open === i ? null : i)}
                  className="flex w-full items-center justify-between gap-4 rounded-2xl px-6 py-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  <span className="text-sm font-semibold text-slate-900">
                    {item.q}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                      open === i ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <div
                  id={`faq-a-${i}`}
                  role="region"
                  aria-labelledby={`faq-q-${i}`}
                  className={`grid transition-all duration-200 motion-reduce:transition-none ${
                    open === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden" inert={open !== i ? true : undefined}>
                    <p className="px-6 pb-5 text-sm leading-relaxed text-slate-500">
                      {item.a}
                    </p>
                  </div>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
