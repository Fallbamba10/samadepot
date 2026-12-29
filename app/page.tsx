import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  FileCheck2,
  GraduationCap,
  Hash,
  Lock,
  Share2,
  ShieldCheck,
  Upload,
  Users,
  X,
  Smartphone,
  BarChart3,
  FileSpreadsheet,
  TrendingUp,
  Zap,
} from "lucide-react";
import { RegistrationForm } from "./registration-form";
import { SchoolMarquee } from "./school-marquee";
import { UseCases } from "./landing/use-cases";
import { FAQ } from "./landing/faq";
import { Personas } from "./landing/personas";
import { FadeIn } from "./landing/fade-in";

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white font-sans">

      {/* ── NAV ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
          <Link href="/" aria-label="SamaDepot, accueil" className="flex shrink-0 items-center gap-2.5">
            <Image src="/logoSD.png" alt="" width={36} height={36} className="h-9 w-9" priority />
            <span className="hidden text-base font-bold text-slate-900 min-[400px]:inline">SamaDepot</span>
          </Link>
          <nav className="hidden items-center gap-8 md:flex">
            <Link href="#fonctionnalites" className="text-sm font-medium text-slate-500 transition hover:text-slate-900">Fonctionnalités</Link>
            <Link href="#cas-usage" className="text-sm font-medium text-slate-500 transition hover:text-slate-900">Cas d&apos;usage</Link>
            <Link href="/pricing" className="text-sm font-medium text-slate-500 transition hover:text-slate-900">Tarifs</Link>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/login" className="whitespace-nowrap px-1 py-2 text-sm font-medium text-slate-500 hover:text-slate-900">Se connecter</Link>
            <Link href="#inscrire" className="whitespace-nowrap rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-500 hover:shadow-lg hover:shadow-brand-600/20">
              <span className="sm:hidden">Commencer</span>
              <span className="hidden sm:inline">Commencer gratuitement</span>
            </Link>
          </div>
        </div>
      </header>

      {/* ── HERO ────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        {/* Subtle gradient background */}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-brand-50/40 via-white to-white" />
        <div aria-hidden="true" className="absolute top-0 left-1/2 -translate-x-1/2 h-[600px] w-[800px] rounded-full bg-brand-50/50 blur-3xl" />

        <div className="relative mx-auto max-w-5xl px-4 pb-16 pt-20 text-center md:px-8 md:pb-28 md:pt-32">
            <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white px-4 py-1.5 text-xs font-semibold text-brand-600 tracking-wide shadow-sm">
            <GraduationCap className="h-3.5 w-3.5" />
            Plateforme éducative · Conçue pour l&apos;Afrique de l&apos;Ouest
            </div>

            <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl md:text-7xl">
            Chaque devoir mérite{" "}
            <span className="bg-gradient-to-r from-brand-600 to-brand-500 bg-clip-text text-transparent">
              une preuve.
            </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-500 md:text-xl">
            Dépôts horodatés, récépissés numériques SHA-256, suivi de classe en temps réel.
            SamaDepot remplace WhatsApp, les emails et les clés USB — en 5 minutes.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="#inscrire"
              className="group flex items-center gap-2 rounded-2xl bg-brand-600 px-8 py-4 text-base font-semibold text-white shadow-xl shadow-brand-600/25 transition hover:bg-brand-500 hover:shadow-2xl hover:shadow-brand-600/30"
            >
              Inscrire mon université
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="#demo"
              className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-8 py-4 text-base font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 hover:shadow-md"
            >
              <Zap className="h-4 w-4 text-brand-600" />
              Voir la démo
            </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500">
            <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-brand-600" />Gratuit pour commencer</span>
            <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-brand-600" />Aucune installation</span>
            <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-brand-600" />Paiement en FCFA</span>
            </div>
        </div>
      </section>

      {/* ── BANDEAU ÉCOLES ──────────────────────────────────────────── */}
      <SchoolMarquee />


      {/* ── AVANT / APRÈS ───────────────────────────────────────────── */}
      <section className="py-20 md:py-28">
        <div className="mx-auto max-w-5xl px-4 md:px-8">
          <FadeIn>
            <div className="mb-14 text-center">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand-600">Le problème</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
                Vous reconnaissez cette scène ?
              </h2>
            </div>
          </FadeIn>

          <div className="grid gap-5 md:grid-cols-2">
            <FadeIn direction="left">
              <div className="h-full rounded-3xl border border-red-100 bg-gradient-to-br from-red-50 to-white p-8">
                <p className="mb-6 text-xs font-bold uppercase tracking-widest text-red-400">Aujourd&apos;hui</p>
                <ul className="space-y-4">
                  {[
                    "40 fichiers nommés « devoir_final.pdf » dans votre WhatsApp",
                    "Un étudiant jure avoir envoyé à temps. Aucune preuve.",
                    "Impossible de savoir qui a rendu, qui est en retard.",
                    "Les corrections disparaissent dans les emails.",
                  ].map(item => (
                    <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-red-800">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </FadeIn>

            <FadeIn direction="right">
              <div className="h-full rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-8">
                <p className="mb-6 text-xs font-bold uppercase tracking-widest text-brand-600">Avec SamaDepot</p>
                <ul className="space-y-4">
                  {[
                    "Chaque dépôt est signé, horodaté, irréfutable.",
                    "L'étudiant reçoit un récépissé en 3 secondes.",
                    "Tableau de bord : rendu, retard, manquant — en 1 clic.",
                    "Note et commentaire arrivent directement à l'étudiant.",
                  ].map(item => (
                    <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-brand-800">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ── POUR QUI ────────────────────────────────────────────────── */}
      <Personas />

      {/* ── APERÇU PRODUIT ──────────────────────────────────────────── */}
      <section id="demo" className="scroll-mt-16 py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4 md:px-8">
          <FadeIn>
            <div className="mb-14 text-center">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand-600">Le produit</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
                Simple. Précis. Fiable.
              </h2>
              <p className="mt-4 text-slate-500">Ce que voit le professeur. Ce que reçoit l&apos;étudiant.</p>
            </div>
          </FadeIn>

          {/* Vue suivi de classe */}
          <FadeIn>
            <div className="mb-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/8">
              <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                <div className="flex gap-1.5">
                  <div className="h-3 w-3 rounded-full bg-red-400" />
                  <div className="h-3 w-3 rounded-full bg-yellow-400" />
                  <div className="h-3 w-3 rounded-full bg-green-400" />
                </div>
                <div className="mx-auto rounded-lg border border-slate-200 bg-white px-4 py-1 font-mono text-xs text-slate-400">
                  samadepot.app / suivi · TP React & Next.js
                </div>
              </div>
              <div className="p-6">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-brand-600">TP · L2 Informatique · UCAD</p>
                    <h3 className="mt-1 text-xl font-bold text-slate-900">TP React & Next.js</h3>
                    <p className="mt-0.5 text-xs text-slate-400">Deadline : 30 juin 2026, 23:59</p>
                  </div>
                  <div className="flex gap-3">
                    {[
                      { label: "18/24", sub: "Rendus", bg: "bg-brand-50", text: "text-brand-600" },
                      { label: "3", sub: "À évaluer", bg: "bg-saffron-50", text: "text-saffron-500" },
                      { label: "6", sub: "Manquants", bg: "bg-coral-50", text: "text-coral-500" },
                    ].map(s => (
                      <div key={s.sub} className={`rounded-2xl px-4 py-2.5 text-center ${s.bg}`}>
                        <p className={`text-xl font-extrabold ${s.text}`}>{s.label}</p>
                        <p className={`text-[10px] font-bold ${s.text} opacity-70`}>{s.sub}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mb-5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-brand-600 to-brand-500" />
                </div>
                <div className="overflow-hidden rounded-2xl border border-slate-100">
                  {[
                    { name: "Aminata Fall", num: "2023-INFO-041", file: "tp_react_aminata.zip", time: "28 juin, 14:32", status: "Validé", badge: "text-brand-600 bg-brand-50" },
                    { name: "Moussa Sarr", num: "2023-INFO-022", file: "projet_final_moussa.zip", time: "29 juin, 09:15", status: "À évaluer", badge: "text-saffron-500 bg-saffron-50" },
                    { name: "Khadija Diallo", num: "2023-INFO-078", file: "—", time: "—", status: "Pas rendu", badge: "text-slate-400 bg-slate-50" },
                  ].map((row, i) => (
                    <div key={i} className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5 last:border-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">{row.name[0]}</div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900">{row.name} <span className="ml-1.5 text-xs font-normal text-slate-400">{row.num}</span></p>
                        <p className="truncate text-xs text-slate-400">{row.file !== "—" ? `${row.file} · ${row.time}` : "Aucun dépôt"}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${row.badge}`}>{row.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </FadeIn>

          {/* Récépissé + Formulaire */}
          <div className="grid gap-5 md:grid-cols-2">
            <FadeIn delay={0.1}>
              {/* Récépissé */}
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
                <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                  <div className="flex gap-1.5"><div className="h-3 w-3 rounded-full bg-red-400" /><div className="h-3 w-3 rounded-full bg-yellow-400" /><div className="h-3 w-3 rounded-full bg-green-400" /></div>
                  <div className="mx-auto rounded-lg border border-slate-200 bg-white px-3 py-1 font-mono text-xs text-slate-400">…/récépissé/SD-2026-00421</div>
                </div>
                <div className="p-6">
                  <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-600">
                    <FileCheck2 className="h-3.5 w-3.5" /> Récépissé officiel de dépôt
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Dépôt n° SD-2026-00421</h3>
                  <p className="mt-1 text-xs text-slate-400">Preuve horodatée · Signature cryptographique SHA-256</p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {[
                      { l: "Étudiant", v: "Aminata Fall" },
                      { l: "Travail", v: "TP React & Next.js" },
                      { l: "Déposé le", v: "28 juin 2026, 14:32" },
                      { l: "Statut", v: "✓ Validé" },
                    ].map(r => (
                      <div key={r.l} className="rounded-xl border border-slate-100 p-3">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">{r.l}</p>
                        <p className="mt-0.5 text-xs font-semibold text-slate-800">{r.v}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 p-3">
                    <Hash className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                    <p className="break-all font-mono text-[10px] text-slate-400">a83c91e4f0b9c8d…2f1b7c3e5d4a8f06</p>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div className="flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] py-2.5 text-xs font-bold text-white">
                      <Share2 className="h-3.5 w-3.5" /> Partager
                    </div>
                    <div className="flex items-center justify-center gap-1.5 rounded-xl border border-brand-600 py-2.5 text-xs font-semibold text-brand-600">
                      <FileCheck2 className="h-3.5 w-3.5" /> PDF
                    </div>
                    <div className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600">
                      <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> Vérifier
                    </div>
                  </div>
                </div>
              </div>
            </FadeIn>

            <FadeIn delay={0.2}>
              {/* Formulaire dépôt */}
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
                <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                  <div className="flex gap-1.5"><div className="h-3 w-3 rounded-full bg-red-400" /><div className="h-3 w-3 rounded-full bg-yellow-400" /><div className="h-3 w-3 rounded-full bg-green-400" /></div>
                  <div className="mx-auto rounded-lg border border-slate-200 bg-white px-3 py-1 font-mono text-xs text-slate-400">…/espaces/tp-react/deposer</div>
                </div>
                <div className="p-6">
                  <p className="text-xs font-bold uppercase tracking-wide text-brand-600">TP · L2 Informatique</p>
                  <h3 className="mt-1 text-lg font-bold text-slate-900">TP React & Next.js</h3>
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5 text-red-400" />
                    Deadline : 30 juin 2026 · <span className="font-semibold text-red-500">1 jour restant</span>
                  </div>
                  <div className="mt-5 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/50 py-10 text-center">
                    <Upload className="h-9 w-9 text-brand-400" />
                    <p className="text-sm font-semibold text-slate-700">Glisse ton fichier ici</p>
                    <p className="text-xs text-slate-400">PDF, ZIP, DOCX · Max 50 Mo</p>
                  </div>
                  <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full w-[65%] rounded-full bg-gradient-to-r from-brand-600 to-brand-500 transition-all" />
                  </div>
                  <p className="mt-1 text-right text-[10px] text-slate-400">Envoi en cours… 65%</p>
                  <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-brand-600 py-3 text-sm font-bold text-white opacity-50">
                    <Upload className="h-4 w-4" /> Confirmer le dépôt
                  </div>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ── COMMENT ÇA MARCHE ───────────────────────────────────────── */}
      <section className="bg-slate-50 py-20 md:py-28">
        <div className="mx-auto max-w-5xl px-4 md:px-8">
          <FadeIn>
            <div className="mb-14 text-center">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand-600">Mise en place</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
                Opérationnel en 3 étapes
              </h2>
            </div>
          </FadeIn>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: <Users className="h-5 w-5" />,
                title: "Le prof crée l'espace",
                desc: "Matière, classe, deadline. 2 minutes. Il partage le lien sur WhatsApp ou par email.",
              },
              {
                step: "02",
                icon: <Upload className="h-5 w-5" />,
                title: "Les étudiants déposent",
                desc: "Depuis leur téléphone, sans inscription compliquée. Récépissé horodaté immédiat.",
              },
              {
                step: "03",
                icon: <BookOpenCheck className="h-5 w-5" />,
                title: "Le prof suit et note",
                desc: "Tableau en temps réel. Notation directe. Export CSV pour les PV en 1 clic.",
              },
            ].map((item, i) => (
              <FadeIn key={item.step} delay={i * 0.12}>
                <div className="group relative h-full rounded-3xl border border-slate-100 bg-white p-7 transition hover:border-brand-100 hover:shadow-lg">
                  <div className="mb-1 text-5xl font-black text-slate-100 transition group-hover:text-brand-100">{item.step}</div>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/20">
                    {item.icon}
                  </div>
                  <h3 className="mb-2 text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-500">{item.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── FONCTIONNALITÉS ─────────────────────────────────────────── */}
      <section id="fonctionnalites" className="scroll-mt-16 py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4 md:px-8">
          <FadeIn>
            <div className="mb-14 text-center">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand-600">Fonctionnalités</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
                Tout ce qu&apos;il faut. Rien de plus.
              </h2>
            </div>
          </FadeIn>

          {/* Feature principale — Récépissé */}
          <FadeIn>
            <div className="mb-8 rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50/60 to-white p-8 md:p-10">
              <div className="grid items-center gap-8 md:grid-cols-2">
                <div>
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/20">
                    <FileCheck2 className="h-6 w-6" />
                  </div>
                  <h3 className="mb-3 text-xl font-bold text-slate-900">Récépissé horodaté instantané</h3>
                  <p className="text-sm leading-relaxed text-slate-500">
                    Chaque dépôt génère un récépissé avec empreinte SHA-256, date exacte, et numéro unique.
                    L&apos;étudiant le reçoit en 3 secondes. C&apos;est sa preuve — personne ne peut la contester.
                  </p>
                  <ul className="mt-4 space-y-2">
                    {["Signature cryptographique inaltérable", "Téléchargeable en PDF, avec QR code de vérification", "Vérifiable publiquement, sans compte", "Partageable sur WhatsApp en 1 tap"].map(item => (
                      <li key={item} className="flex items-center gap-2 text-sm text-slate-600">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg">
                  <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-600">
                    <ShieldCheck className="h-3.5 w-3.5" /> Récépissé vérifié
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { l: "N° dépôt", v: "SD-2026-00421" },
                      { l: "Date", v: "28 juin, 14:32" },
                      { l: "Fichier", v: "tp_react.zip" },
                      { l: "Statut", v: "Validé" },
                    ].map(r => (
                      <div key={r.l} className="rounded-lg border border-slate-100 p-2.5">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">{r.l}</p>
                        <p className="mt-0.5 text-xs font-semibold text-slate-800">{r.v}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 p-2.5">
                    <Hash className="h-3.5 w-3.5 text-brand-600" />
                    <p className="break-all font-mono text-[10px] text-slate-400">a83c91e4f0b9c8d…2f1b7c3e5d4a8f06</p>
                  </div>
                </div>
              </div>
            </div>
          </FadeIn>

          {/* Grille features secondaires */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: <BarChart3 className="h-5 w-5" />,
                title: "Suivi en temps réel",
                desc: "Qui a rendu, qui est en retard, qui manque. Un tableau, zéro ambiguïté.",
              },
              {
                icon: <Upload className="h-5 w-5" />,
                title: "Dépôt en 30 secondes",
                desc: "L'étudiant glisse son fichier et c'est fait. Depuis n'importe quel téléphone.",
              },
              {
                icon: <Share2 className="h-5 w-5" />,
                title: "Partage WhatsApp",
                desc: "Le récépissé se partage en un tap. La preuve circule là où les gens communiquent.",
              },
              {
                icon: <TrendingUp className="h-5 w-5" />,
                title: "Statistiques",
                desc: "Taux de rendu, retards, moyennes et délais de correction, par espace, par classe et par professeur.",
              },
              {
                icon: <FileSpreadsheet className="h-5 w-5" />,
                title: "Export pour les PV",
                desc: "Chaque espace s'exporte en CSV : rendus, dates, retards, notes. Prêt pour les délibérations.",
              },
              {
                icon: <Lock className="h-5 w-5" />,
                title: "Données isolées",
                desc: "Chaque école est cloisonnée. Vos données ne sont visibles que par vous.",
              },
            ].map((feat, i) => (
              <FadeIn key={feat.title} delay={i * 0.08}>
                <div className="h-full rounded-2xl border border-slate-100 bg-white p-5 transition hover:border-brand-100 hover:shadow-md">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    {feat.icon}
                  </div>
                  <h3 className="mb-1.5 text-sm font-bold text-slate-900">{feat.title}</h3>
                  <p className="text-xs leading-relaxed text-slate-500">{feat.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── TÉMOIGNAGES ─────────────────────────────────────────────── */}
      <div id="cas-usage" className="scroll-mt-16">
        <UseCases />
      </div>

      {/* ── CITATION ────────────────────────────────────────────────── */}
      <section className="bg-slate-900 py-20 md:py-28">
        <div className="mx-auto max-w-3xl px-4 text-center md:px-8">
          <FadeIn>
            <div className="mb-6 text-6xl text-brand-500/50 font-serif leading-none">&ldquo;</div>
            <p className="text-xl font-semibold leading-relaxed text-white md:text-2xl">
              Un professeur ne devrait pas passer sa nuit à récupérer des fichiers sur WhatsApp.
              Un étudiant ne devrait pas avoir à prouver qu&apos;il a rendu à temps.
            </p>
            <p className="mt-8 text-sm font-semibold text-brand-500">
              SamaDepot résout les deux.
            </p>
          </FadeIn>
        </div>
      </section>

      {/* ── TARIFS ──────────────────────────────────────────────────── */}
      <section className="py-20 md:py-28">
        <div className="mx-auto max-w-5xl px-4 md:px-8">
          <FadeIn>
            <div className="mb-14 text-center">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand-600">Tarifs</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
                Payez en FCFA. Commencez gratuitement.
              </h2>
              <p className="mt-4 text-slate-500">Aucune carte internationale requise. Orange Money, Wave, Free Money via PayTech.</p>
            </div>
          </FadeIn>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                name: "Gratuit",
                price: "0",
                sub: "FCFA / mois",
                details: ["10 professeurs", "200 étudiants", "3 Go de stockage", "Récépissés PDF avec QR code", "Suivi de classe et statistiques"],
                cta: "Commencer",
                highlight: false,
              },
              {
                name: "Basic",
                price: "15 000",
                sub: "FCFA / mois",
                details: ["40 professeurs", "1 500 étudiants", "20 Go de stockage", "Import CSV étudiants", "Notifications email"],
                cta: "Choisir Basic",
                highlight: true,
                badge: "Le plus populaire",
              },
              {
                name: "Premium",
                price: "35 000",
                sub: "FCFA / mois",
                details: ["Professeurs illimités", "Étudiants illimités", "50 Go de stockage", "Support prioritaire", "Toutes les fonctionnalités"],
                cta: "Choisir Premium",
                highlight: false,
              },
            ].map((plan, i) => (
              <FadeIn key={plan.name} delay={i * 0.1}>
                <div
                  className={`relative flex h-full flex-col rounded-3xl border p-7 transition ${plan.highlight ? "border-brand-600 bg-white shadow-2xl shadow-brand-600/10 scale-[1.02]" : "border-slate-200 bg-white hover:shadow-lg"}`}
                >
                  {plan.badge && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand-600 px-4 py-1 text-xs font-bold text-white shadow-lg shadow-brand-600/20">
                      {plan.badge}
                    </div>
                  )}
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{plan.name}</p>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold text-slate-900">{plan.price}</span>
                    <span className="text-sm text-slate-400">{plan.sub}</span>
                  </div>
                  <ul className="mt-6 flex-1 space-y-3">
                    {plan.details.map(d => (
                      <li key={d} className="flex items-center gap-2.5 text-sm text-slate-600">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" />
                        {d}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="#inscrire"
                    className={`mt-7 flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold transition ${plan.highlight ? "bg-brand-600 text-white shadow-lg shadow-brand-600/20 hover:bg-brand-500" : "border border-slate-200 text-slate-700 hover:bg-slate-50"}`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              </FadeIn>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link href="/pricing" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 transition hover:underline">
              Comparer tous les détails <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────────────── */}
      <div className="bg-slate-50">
        <FAQ />
      </div>

      {/* ── CTA FINAL ───────────────────────────────────────────────── */}
      <section id="inscrire" className="scroll-mt-16 relative overflow-hidden bg-slate-900 py-20 md:py-28">
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-brand-900/50 via-slate-900 to-slate-900" />
        <div aria-hidden="true" className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full bg-brand-600/10 blur-3xl" />

        <div className="relative mx-auto max-w-xl px-4 md:px-8">
          <FadeIn>
            <div className="mb-10 text-center">
              <h2 className="text-3xl font-extrabold text-white md:text-4xl">
                Votre université mérite mieux.
              </h2>
              <p className="mt-4 text-slate-400">Gratuit, sans carte bancaire. Opérationnel en 5 minutes.</p>
            </div>
          </FadeIn>
          <FadeIn delay={0.15}>
            <RegistrationForm />
          </FadeIn>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────────── */}
      <footer className="border-t border-slate-100 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 md:px-8">
          <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
            <div className="max-w-xs">
              <div className="flex items-center gap-2.5">
                <Image src="/logoSD.png" alt="" width={36} height={36} className="h-9 w-9" />
                <span className="text-base font-bold text-slate-900">SamaDepot</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-500">
                Plateforme de dépôt de travaux universitaires avec récépissés horodatés.
                Conçue pour les institutions d&apos;Afrique de l&apos;Ouest.
              </p>
              <p className="mt-3 text-sm text-slate-500">Dakar, Sénégal</p>
            </div>

            <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3">
              <div>
                <p className="mb-4 text-[11px] font-bold uppercase tracking-widest text-slate-500">Produit</p>
                <ul className="space-y-2.5">
                  <li><Link href="#fonctionnalites" className="text-slate-500 transition hover:text-brand-600">Fonctionnalités</Link></li>
                  <li><Link href="/pricing" className="text-slate-500 transition hover:text-brand-600">Tarifs</Link></li>
                  <li><Link href="/verify" className="text-slate-500 transition hover:text-brand-600">Vérifier un récépissé</Link></li>
                </ul>
              </div>
              <div>
                <p className="mb-4 text-[11px] font-bold uppercase tracking-widest text-slate-500">Rejoindre</p>
                <ul className="space-y-2.5">
                  <li><Link href="#inscrire" className="text-slate-500 transition hover:text-brand-600">Inscrire mon école</Link></li>
                  <li><Link href="/login" className="text-slate-500 transition hover:text-brand-600">Se connecter</Link></li>
                </ul>
              </div>
              <div>
                <p className="mb-4 text-[11px] font-bold uppercase tracking-widest text-slate-500">Contact</p>
                <ul className="space-y-2.5">
                  <li>
                    <a href="mailto:contact@samadepot.app" className="text-slate-500 transition hover:text-brand-600">
                      contact@samadepot.app
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center gap-3 border-t border-slate-100 pt-8 text-center text-xs text-slate-500">
            <div className="flex gap-4">
              <Link href="/terms" className="transition hover:text-brand-600">Conditions d&apos;utilisation</Link>
              <Link href="/privacy" className="transition hover:text-brand-600">Confidentialité</Link>
            </div>
            <p>© 2026 SamaDepot · Tous droits réservés</p>
          </div>
        </div>
      </footer>

    </div>
  );
}
