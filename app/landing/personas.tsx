"use client";

import { FadeIn } from "./fade-in";
import { BookOpenCheck, GraduationCap, Building2 } from "lucide-react";

const PERSONAS = [
  {
    icon: <BookOpenCheck className="h-6 w-6" />,
    title: "Professeurs",
    subtitle: "Gagnez du temps, pas des cheveux blancs",
    points: [
      "Créez un espace de dépôt en 2 minutes",
      "Voyez qui a rendu, qui est en retard — en temps réel",
      "Notez et commentez directement sur la plateforme",
      "Suivez taux de rendu, retards et moyennes par espace",
    ],
    accent: "brand",
  },
  {
    icon: <GraduationCap className="h-6 w-6" />,
    title: "Étudiants",
    subtitle: "Déposez tranquille, avec la preuve",
    points: [
      "Déposez depuis votre téléphone en 30 secondes",
      "Recevez un récépissé horodaté, téléchargeable en PDF",
      "Partagez la preuve sur WhatsApp si besoin",
      "Consultez vos notes et retours au même endroit",
    ],
    accent: "lagoon",
  },
  {
    icon: <Building2 className="h-6 w-6" />,
    title: "Administration",
    subtitle: "Pilotez sans papier",
    points: [
      "Statistiques par classe et par professeur",
      "Import CSV de 500 étudiants en un clic",
      "Quotas et plans adaptés à votre taille",
      "Données isolées, conformes, exportables",
    ],
    accent: "saffron",
  },
];

const accentStyles: Record<string, { card: string; icon: string; bullet: string }> = {
  brand: {
    card: "border-brand-100 hover:border-brand-500/30 hover:shadow-brand-600/5",
    icon: "bg-brand-600 text-white",
    bullet: "text-brand-600",
  },
  lagoon: {
    card: "border-lagoon-50 hover:border-lagoon-500/30 hover:shadow-lagoon-500/5",
    icon: "bg-lagoon-500 text-white",
    bullet: "text-lagoon-500",
  },
  saffron: {
    card: "border-saffron-50 hover:border-saffron-500/30 hover:shadow-saffron-500/5",
    icon: "bg-saffron-500 text-white",
    bullet: "text-saffron-500",
  },
};

export function Personas() {
  return (
    <section className="bg-slate-50 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <FadeIn>
          <div className="mb-14 text-center">
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand-600">
              Pour qui ?
            </p>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
              Chacun y trouve son compte
            </h2>
          </div>
        </FadeIn>

        <div className="grid gap-6 md:grid-cols-3">
          {PERSONAS.map((p, i) => {
            const s = accentStyles[p.accent];
            return (
              <FadeIn key={p.title} delay={i * 0.12}>
                <div
                  className={`flex h-full flex-col rounded-3xl border bg-white p-7 shadow-soft transition ${s.card}`}
                >
                  <div
                    className={`mb-5 flex h-12 w-12 items-center justify-center rounded-2xl ${s.icon}`}
                  >
                    {p.icon}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{p.title}</h3>
                  <p className="mb-5 mt-1 text-sm text-slate-500">{p.subtitle}</p>
                  <ul className="flex-1 space-y-3">
                    {p.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-sm text-slate-600"
                      >
                        <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current ${s.bullet}`} />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
