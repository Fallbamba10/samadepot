import { BarChart3 } from "lucide-react";
import { StatGrid } from "@/components/stat-grid";
import type { GroupStats, SpaceStats, StatsResult, Totals } from "@/lib/stats";
import { cn } from "@/lib/utils";

// ── Formats ────────────────────────────────────────────────────────────────
const pct = (v: number | null) => (v == null ? "—" : `${Math.round(v * 100)} %`);
const grade = (v: number | null) =>
  v == null ? "—" : `${v.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/20`;
const delay = (hours: number | null) => {
  if (hours == null) return "—";
  if (hours < 48) return `${Math.max(1, Math.round(hours))} h`;
  return `${(hours / 24).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} j`;
};
const date = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Dakar" });
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;

export function StatsView({ stats, isAdmin, title }: { stats: StatsResult; isAdmin: boolean; title: string }) {
  const { totals, spaces, classes, teachers } = stats;
  return (
    <>
      <div className="mb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-brand-600">
          <BarChart3 className="h-4 w-4" aria-hidden="true" />
          Statistiques
        </div>
        <h1 className="mt-1 text-2xl font-bold text-ink">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {isAdmin
            ? "Rendus, retards et évaluations de toute l'université."
            : "Rendus, retards et évaluations de vos espaces."}{" "}
          Le taux de rendu ne compte que les espaces dont la date limite est passée.
        </p>
      </div>

      {spaces.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <BarChart3 className="mx-auto h-8 w-8 text-muted" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-ink">Pas encore de statistiques</p>
          <p className="mt-1 text-sm text-muted">
            Elles apparaîtront dès {isAdmin ? "qu'un professeur aura créé" : "que vous aurez créé"} un espace de dépôt.
          </p>
        </div>
      ) : (
        <>
          <StatGrid stats={kpis(totals)} className="grid grid-cols-2 gap-3 xl:grid-cols-4" />

          <Section title="Par espace" hint="Les plus récents en premier">
            <SpaceTable spaces={spaces} showTeacher={isAdmin} />
          </Section>

          {isAdmin && classes.length > 0 && (
            <Section title="Par classe" hint="Seuls les étudiants de la classe sont comptés">
              <GroupTable rows={classes} firstColumn="Classe" />
            </Section>
          )}

          {isAdmin && teachers.length > 0 && (
            <Section title="Par professeur">
              <GroupTable rows={teachers} firstColumn="Professeur" />
            </Section>
          )}
        </>
      )}
    </>
  );
}


function kpis(t: Totals) {
  return [
    {
      label: "Taux de rendu",
      value: pct(t.submissionRate),
      detail: t.expected > 0 ? `${t.submittedExpected} rendus sur ${t.expected} attendus` : "Aucun espace clôturé",
    },
    {
      label: "Dépôts en retard",
      value: pct(t.lateRate),
      detail: t.submitted > 0 ? `${t.late} sur ${plural(t.submitted, "dépôt")}` : "Aucun dépôt",
    },
    {
      label: "Moyenne des notes",
      value: grade(t.averageGrade),
      detail: t.graded > 0 ? `Sur ${t.graded} ${t.graded > 1 ? "travaux notés" : "travail noté"}` : "Aucun travail noté",
    },
    {
      label: "À évaluer",
      value: String(t.pendingReview),
      detail: `Délai moyen de correction : ${delay(t.averageReviewHours)}`,
    },
  ];
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold text-ink">{title}</h2>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-line">{children}</div>
    </section>
  );
}

/** Jauge fine : remplissage vert, piste dans un vert plus clair de la même gamme */
function Meter({ value, label }: { value: number | null; label: string }) {
  const width = value == null ? 0 : Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className="flex items-center gap-3">
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value == null ? undefined : width}
        className="h-2 w-28 shrink-0 overflow-hidden rounded-full bg-brand-100"
      >
        {width > 0 && <div className="h-full rounded-full bg-brand-600" style={{ width: `${width}%` }} />}
      </div>
    </div>
  );
}

const th = "whitespace-nowrap px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wide text-muted";
const td = "whitespace-nowrap px-4 py-3 text-sm text-ink";

/** Petit écran : une carte par ligne, la jauge passe sous le nom */
function MobileRow({ title, meta, meter, figures }: {
  title: string;
  meta: React.ReactNode;
  meter: React.ReactNode;
  figures: [string, string][];
}) {
  return (
    <li className="border-b border-line px-4 py-3.5 last:border-0">
      <div className="text-sm font-semibold text-ink">{title}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">{meta}</div>
      <div className="mt-2.5">{meter}</div>
      <dl className="mt-2.5 grid grid-cols-3 gap-2">
        {figures.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[11px] text-muted">{label}</dt>
            <dd className="text-sm font-semibold tabular-nums text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}

function SpaceMeta({ s, showTeacher }: { s: SpaceStats; showTeacher: boolean }) {
  return (
    <>
      <span>{s.closed ? "Clôturé le" : "Jusqu'au"} {date(s.deadline)}</span>
      {!s.closed && (
        <span className="rounded-full bg-lagoon-50 px-2 py-0.5 text-[10px] font-bold text-lagoon-700">En cours</span>
      )}
      {showTeacher && s.teacherName && <span>· {s.teacherName}</span>}
    </>
  );
}

function SpaceRendus({ s }: { s: SpaceStats }) {
  const rate = s.spaceExpected ? s.spaceSubmittedExpected / s.spaceExpected : null;
  if (s.spaceExpected == null) {
    return <span className="text-xs text-muted">{plural(s.submitted, "rendu")} · aucune classe liée</span>;
  }
  return (
    <div className="flex items-center gap-3">
      <Meter value={rate} label={`Taux de rendu de ${s.title}`} />
      <span className="whitespace-nowrap text-sm tabular-nums text-ink">
        {s.spaceSubmittedExpected}/{s.spaceExpected}
        <span className="ml-1.5 text-muted">· {pct(rate)}</span>
      </span>
    </div>
  );
}

function SpaceTable({ spaces, showTeacher }: { spaces: SpaceStats[]; showTeacher: boolean }) {
  return (
    <>
    <ul className="md:hidden">
      {spaces.map((s) => (
        <MobileRow
          key={s.id}
          title={s.title}
          meta={<SpaceMeta s={s} showTeacher={showTeacher} />}
          meter={<SpaceRendus s={s} />}
          figures={[
            ["Retards", s.submitted > 0 ? `${s.late} · ${pct(s.lateRate)}` : "0"],
            ["Moyenne", grade(s.averageGrade)],
            ["À évaluer", String(s.pendingReview)],
          ]}
        />
      ))}
    </ul>
    <table className="hidden w-full border-collapse md:table">
      <thead className="border-b border-line bg-slate-50">
        <tr>
          <th scope="col" className={th}>Espace</th>
          <th scope="col" className={th}>Rendus</th>
          <th scope="col" className={cn(th, "text-right")}>Retards</th>
          <th scope="col" className={cn(th, "text-right")}>Moyenne</th>
          <th scope="col" className={cn(th, "text-right")}>À évaluer</th>
        </tr>
      </thead>
      <tbody>
        {spaces.map((s) => (
            <tr key={s.id} className="border-b border-line last:border-0">
              <td className="max-w-[320px] px-4 py-3">
                <div className="truncate text-sm font-semibold text-ink" title={s.title}>{s.title}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                  <SpaceMeta s={s} showTeacher={showTeacher} />
                </div>
              </td>
              <td className={td}>
                <SpaceRendus s={s} />
              </td>
              <td className={cn(td, "text-right tabular-nums")}>
                {s.late}
                {s.submitted > 0 && <span className="ml-1.5 text-muted">· {pct(s.lateRate)}</span>}
              </td>
              <td className={cn(td, "text-right tabular-nums")}>{grade(s.averageGrade)}</td>
              <td className={cn(td, "text-right tabular-nums", s.pendingReview > 0 && "font-semibold")}>{s.pendingReview}</td>
            </tr>
        ))}
      </tbody>
    </table>
    </>
  );
}

function GroupRate({ r }: { r: GroupStats }) {
  if (r.expected === 0) return <span className="text-xs text-muted">Aucun espace clôturé</span>;
  return (
    <div className="flex items-center gap-3">
      <Meter value={r.submissionRate} label={`Taux de rendu, ${r.name}`} />
      <span className="whitespace-nowrap text-sm tabular-nums text-ink">
        {pct(r.submissionRate)}
        <span className="ml-1.5 text-muted">· {r.submittedExpected}/{r.expected}</span>
      </span>
    </div>
  );
}

function GroupTable({ rows, firstColumn }: { rows: GroupStats[]; firstColumn: string }) {
  return (
    <>
    <ul className="md:hidden">
      {rows.map((r) => (
        <MobileRow
          key={r.id}
          title={r.name}
          meta={<span>{plural(r.spaces, "espace")} · correction {delay(r.averageReviewHours)}</span>}
          meter={<GroupRate r={r} />}
          figures={[
            ["Retards", pct(r.lateRate)],
            ["Moyenne", grade(r.averageGrade)],
            ["À évaluer", String(r.pendingReview)],
          ]}
        />
      ))}
    </ul>
    <table className="hidden w-full border-collapse md:table">
      <thead className="border-b border-line bg-slate-50">
        <tr>
          <th scope="col" className={th}>{firstColumn}</th>
          <th scope="col" className={th}>Taux de rendu</th>
          <th scope="col" className={cn(th, "text-right")}>Retards</th>
          <th scope="col" className={cn(th, "text-right")}>Moyenne</th>
          <th scope="col" className={cn(th, "text-right")}>À évaluer</th>
          <th scope="col" className={cn(th, "text-right")}>Correction</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} className="border-b border-line last:border-0">
            <td className="px-4 py-3">
              <div className="text-sm font-semibold text-ink">{r.name}</div>
              <div className="mt-0.5 text-xs text-muted">{plural(r.spaces, "espace")}</div>
            </td>
            <td className={td}>
              <GroupRate r={r} />
            </td>
            <td className={cn(td, "text-right tabular-nums")}>{pct(r.lateRate)}</td>
            <td className={cn(td, "text-right tabular-nums")}>{grade(r.averageGrade)}</td>
            <td className={cn(td, "text-right tabular-nums", r.pendingReview > 0 && "font-semibold")}>{r.pendingReview}</td>
            <td className={cn(td, "text-right tabular-nums")}>{delay(r.averageReviewHours)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    </>
  );
}
