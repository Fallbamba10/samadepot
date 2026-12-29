// ============================================================
// Statistiques de dépôt (profs et admins) — calculs purs, sans accès à la base
// ============================================================
// Règles :
//  - un étudiant compte une seule fois par espace, quel que soit son nombre de versions ;
//  - « en retard » : son PREMIER dépôt est arrivé après la deadline ;
//  - la note et l'état « à évaluer » se lisent sur sa DERNIÈRE version ;
//  - le taux de rendu global ne prend que les espaces clôturés (deadline passée),
//    pour qu'un espace encore ouvert ne fasse pas baisser le chiffre.

export type StatsSpace = {
  id: string;
  title: string;
  type?: string | null;
  deadline: string;
  teacherId: string;
  teacherName?: string | null;
  classIds: string[];
};
export type StatsSubmission = {
  id: string;
  spaceId: string;
  studentId: string;
  submittedAt: string;
  isLate: boolean;
  version: number;
};
export type StatsReview = { submissionId: string; grade: number | null; reviewedAt: string };
export type StatsClass = { id: string; name: string };
export type StatsMembership = { classId: string; studentId: string };

export type StatsInput = {
  spaces: StatsSpace[];
  submissions: StatsSubmission[];
  reviews: StatsReview[];
  classes: StatsClass[];
  memberships: StatsMembership[];
  now?: Date;
};

export type Totals = {
  /** Étudiants attendus (somme sur les espaces clôturés) */
  expected: number;
  /** Étudiants attendus qui ont rendu (espaces clôturés) */
  submittedExpected: number;
  /** null si aucun espace clôturé avec des étudiants attendus */
  submissionRate: number | null;
  /** Étudiants ayant rendu (tous espaces) */
  submitted: number;
  late: number;
  lateRate: number | null;
  graded: number;
  averageGrade: number | null;
  pendingReview: number;
  /** Délai moyen entre dépôt et évaluation, en heures */
  averageReviewHours: number | null;
};

export type SpaceStats = Totals & {
  id: string;
  title: string;
  type?: string | null;
  deadline: string;
  closed: boolean;
  teacherId: string;
  teacherName?: string | null;
  /** Attendus pour cet espace (même s'il est encore ouvert) ; null si aucune classe liée */
  spaceExpected: number | null;
  spaceSubmittedExpected: number;
};
export type GroupStats = Totals & { id: string; name: string; spaces: number };

type Acc = {
  expected: number;
  submittedExpected: number;
  submitted: number;
  late: number;
  grades: number[];
  pendingReview: number;
  reviewHours: number[];
};
const emptyAcc = (): Acc => ({ expected: 0, submittedExpected: 0, submitted: 0, late: 0, grades: [], pendingReview: 0, reviewHours: [] });

const avg = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
const ratio = (a: number, b: number) => (b > 0 ? a / b : null);

function finish(acc: Acc): Totals {
  return {
    expected: acc.expected,
    submittedExpected: acc.submittedExpected,
    submissionRate: ratio(acc.submittedExpected, acc.expected),
    submitted: acc.submitted,
    late: acc.late,
    lateRate: ratio(acc.late, acc.submitted),
    graded: acc.grades.length,
    averageGrade: avg(acc.grades),
    pendingReview: acc.pendingReview,
    averageReviewHours: avg(acc.reviewHours),
  };
}

/** Une ligne par (espace, étudiant) qui a rendu */
type Rendu = {
  spaceId: string;
  studentId: string;
  late: boolean;
  grade: number | null;
  reviewed: boolean;
  reviewHours: number | null;
};

export function computeStats(input: StatsInput) {
  const now = input.now ?? new Date();
  const reviewBySubmission = new Map(input.reviews.map((r) => [r.submissionId, r]));

  const studentsByClass = new Map<string, Set<string>>();
  for (const m of input.memberships) {
    if (!studentsByClass.has(m.classId)) studentsByClass.set(m.classId, new Set());
    studentsByClass.get(m.classId)!.add(m.studentId);
  }

  // Regrouper les versions par (espace, étudiant)
  const versions = new Map<string, StatsSubmission[]>();
  for (const s of input.submissions) {
    const key = `${s.spaceId}|${s.studentId}`;
    if (!versions.has(key)) versions.set(key, []);
    versions.get(key)!.push(s);
  }
  const rendus = new Map<string, Rendu[]>(); // par espace
  for (const list of versions.values()) {
    list.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt) || a.version - b.version);
    const first = list[0];
    const last = list[list.length - 1];
    const review = reviewBySubmission.get(last.id);
    const rendu: Rendu = {
      spaceId: first.spaceId,
      studentId: first.studentId,
      late: first.isLate,
      grade: review?.grade ?? null,
      reviewed: Boolean(review),
      reviewHours: review
        ? Math.max(0, (Date.parse(review.reviewedAt) - Date.parse(last.submittedAt)) / 3_600_000)
        : null,
    };
    if (!rendus.has(rendu.spaceId)) rendus.set(rendu.spaceId, []);
    rendus.get(rendu.spaceId)!.push(rendu);
  }

  const addRendu = (acc: Acc, r: Rendu) => {
    acc.submitted++;
    if (r.late) acc.late++;
    if (r.grade != null) acc.grades.push(Number(r.grade));
    if (!r.reviewed) acc.pendingReview++;
    if (r.reviewHours != null) acc.reviewHours.push(r.reviewHours);
  };

  const overall = emptyAcc();
  const byTeacher = new Map<string, { name: string; spaces: number; acc: Acc }>();
  const byClass = new Map<string, { spaces: number; acc: Acc }>();

  const spaces: SpaceStats[] = input.spaces.map((space) => {
    const closed = Date.parse(space.deadline) <= now.getTime();
    const expectedSet = new Set<string>();
    for (const c of space.classIds) for (const st of studentsByClass.get(c) ?? []) expectedSet.add(st);
    const spaceRendus = rendus.get(space.id) ?? [];
    const submittedExpected = spaceRendus.filter((r) => expectedSet.has(r.studentId)).length;

    const acc = emptyAcc();
    spaceRendus.forEach((r) => addRendu(acc, r));
    if (closed) {
      acc.expected = expectedSet.size;
      acc.submittedExpected = submittedExpected;
    }

    // Global
    spaceRendus.forEach((r) => addRendu(overall, r));
    overall.expected += acc.expected;
    overall.submittedExpected += acc.submittedExpected;

    // Par prof
    const t = byTeacher.get(space.teacherId) ?? { name: space.teacherName ?? "Professeur", spaces: 0, acc: emptyAcc() };
    t.spaces++;
    spaceRendus.forEach((r) => addRendu(t.acc, r));
    t.acc.expected += acc.expected;
    t.acc.submittedExpected += acc.submittedExpected;
    byTeacher.set(space.teacherId, t);

    // Par classe : seuls les étudiants de la classe comptent
    for (const classId of space.classIds) {
      const members = studentsByClass.get(classId) ?? new Set<string>();
      const c = byClass.get(classId) ?? { spaces: 0, acc: emptyAcc() };
      c.spaces++;
      const classRendus = spaceRendus.filter((r) => members.has(r.studentId));
      classRendus.forEach((r) => addRendu(c.acc, r));
      if (closed) {
        c.acc.expected += members.size;
        c.acc.submittedExpected += classRendus.length;
      }
      byClass.set(classId, c);
    }

    return {
      ...finish(acc),
      id: space.id,
      title: space.title,
      type: space.type,
      deadline: space.deadline,
      closed,
      teacherId: space.teacherId,
      teacherName: space.teacherName,
      spaceExpected: space.classIds.length ? expectedSet.size : null,
      spaceSubmittedExpected: submittedExpected,
    };
  });

  spaces.sort((a, b) => b.deadline.localeCompare(a.deadline));

  const classNames = new Map(input.classes.map((c) => [c.id, c.name]));
  const teachers: GroupStats[] = [...byTeacher.entries()]
    .map(([id, t]) => ({ ...finish(t.acc), id, name: t.name, spaces: t.spaces }))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
  const classes: GroupStats[] = [...byClass.entries()]
    .map(([id, c]) => ({ ...finish(c.acc), id, name: classNames.get(id) ?? "Classe", spaces: c.spaces }))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));

  return { totals: finish(overall), spaces, teachers, classes };
}

export type StatsResult = ReturnType<typeof computeStats>;
