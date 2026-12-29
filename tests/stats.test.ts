import { describe, expect, it } from "vitest";
import { computeStats, type StatsInput } from "@/lib/stats";

const NOW = new Date("2026-07-10T12:00:00Z");
const PAST = "2026-06-30T23:59:00Z";
const FUTURE = "2026-07-20T23:59:00Z";

// Classe L2 : 4 étudiants (a, b, c, d). Classe L3 : 2 étudiants (e, f).
function input(overrides: Partial<StatsInput> = {}): StatsInput {
  return {
    now: NOW,
    classes: [{ id: "L2", name: "L2 Informatique" }, { id: "L3", name: "L3 Informatique" }],
    memberships: [
      ...["a", "b", "c", "d"].map((s) => ({ classId: "L2", studentId: s })),
      ...["e", "f"].map((s) => ({ classId: "L3", studentId: s })),
    ],
    spaces: [
      { id: "tp1", title: "TP 1", deadline: PAST, teacherId: "sow", teacherName: "Dr Sow", classIds: ["L2"] },
      { id: "tp2", title: "TP 2", deadline: FUTURE, teacherId: "sow", teacherName: "Dr Sow", classIds: ["L2"] },
      { id: "exam", title: "Examen", deadline: PAST, teacherId: "ba", teacherName: "Pr Ba", classIds: ["L3"] },
    ],
    submissions: [
      // TP 1 : a à l'heure (noté 14), b en retard puis v2 (notée 10), c à l'heure non évalué, d absent
      { id: "a1", spaceId: "tp1", studentId: "a", submittedAt: "2026-06-29T10:00:00Z", isLate: false, version: 1 },
      { id: "b1", spaceId: "tp1", studentId: "b", submittedAt: "2026-07-01T10:00:00Z", isLate: true, version: 1 },
      { id: "b2", spaceId: "tp1", studentId: "b", submittedAt: "2026-07-03T10:00:00Z", isLate: true, version: 2 },
      { id: "c1", spaceId: "tp1", studentId: "c", submittedAt: "2026-06-30T20:00:00Z", isLate: false, version: 1 },
      // TP 2 (encore ouvert) : a a déjà rendu
      { id: "a2", spaceId: "tp2", studentId: "a", submittedAt: "2026-07-05T10:00:00Z", isLate: false, version: 1 },
      // Examen : e et f à l'heure, validés sans note
      { id: "e1", spaceId: "exam", studentId: "e", submittedAt: "2026-06-30T08:00:00Z", isLate: false, version: 1 },
      { id: "f1", spaceId: "exam", studentId: "f", submittedAt: "2026-06-30T09:00:00Z", isLate: false, version: 1 },
    ],
    reviews: [
      { submissionId: "a1", grade: 14, reviewedAt: "2026-06-30T10:00:00Z" }, // 24 h
      { submissionId: "b1", grade: 6, reviewedAt: "2026-07-02T10:00:00Z" }, // ancienne version : ignorée
      { submissionId: "b2", grade: 10, reviewedAt: "2026-07-05T10:00:00Z" }, // 48 h
      { submissionId: "e1", grade: null, reviewedAt: "2026-07-01T08:00:00Z" }, // 24 h
      { submissionId: "f1", grade: null, reviewedAt: "2026-07-01T09:00:00Z" }, // 24 h
    ],
    ...overrides,
  };
}

describe("computeStats", () => {
  const { totals, spaces, teachers, classes } = computeStats(input());
  const tp1 = spaces.find((s) => s.id === "tp1")!;
  const tp2 = spaces.find((s) => s.id === "tp2")!;

  it("compte un étudiant une seule fois par espace, quelle que soit sa version", () => {
    expect(tp1.submitted).toBe(3);
    expect(tp1.spaceExpected).toBe(4);
    expect(tp1.submissionRate).toBe(0.75);
  });

  it("considère en retard l'étudiant dont le premier dépôt était en retard", () => {
    expect(tp1.late).toBe(1);
    expect(tp1.lateRate).toBeCloseTo(1 / 3);
  });

  it("prend la note de la dernière version", () => {
    expect(tp1.averageGrade).toBe(12); // (14 + 10) / 2, la note 6 de la v1 est ignorée
    expect(tp1.pendingReview).toBe(1); // c
  });

  it("n'inclut pas les espaces encore ouverts dans le taux de rendu", () => {
    expect(tp2.closed).toBe(false);
    expect(tp2.submissionRate).toBeNull();
    expect(tp2.spaceSubmittedExpected).toBe(1);
    // Global : TP1 (3/4) + Examen (2/2) = 5/6 ; TP2 ouvert exclu
    expect(totals.expected).toBe(6);
    expect(totals.submittedExpected).toBe(5);
    expect(totals.submissionRate).toBeCloseTo(5 / 6);
  });

  it("calcule les totaux sur tous les rendus", () => {
    expect(totals.submitted).toBe(6); // a, b, c (TP1) + a (TP2) + e, f
    expect(totals.late).toBe(1);
    expect(totals.averageGrade).toBe(12);
    expect(totals.pendingReview).toBe(2); // c (TP1) et a (TP2)
    expect(totals.averageReviewHours).toBe(30); // (24 + 48 + 24 + 24) / 4
  });

  it("regroupe par professeur", () => {
    const sow = teachers.find((t) => t.id === "sow")!;
    expect(sow.spaces).toBe(2);
    expect(sow.submissionRate).toBe(0.75);
    expect(teachers.find((t) => t.id === "ba")!.submissionRate).toBe(1);
  });

  it("regroupe par classe en ne comptant que ses étudiants", () => {
    const l2 = classes.find((c) => c.id === "L2")!;
    expect(l2.spaces).toBe(2);
    expect(l2.submissionRate).toBe(0.75);
    expect(classes.find((c) => c.id === "L3")!.submissionRate).toBe(1);
  });

  it("ne compte pas comme attendu un étudiant hors des classes de l'espace", () => {
    const r = computeStats(input({
      submissions: [{ id: "z1", spaceId: "tp1", studentId: "intrus", submittedAt: "2026-06-29T10:00:00Z", isLate: false, version: 1 }],
      reviews: [],
    }));
    const s = r.spaces.find((x) => x.id === "tp1")!;
    expect(s.submitted).toBe(1);
    expect(s.submissionRate).toBe(0);
  });

  it("renvoie des valeurs vides sans données, sans diviser par zéro", () => {
    const r = computeStats({ spaces: [], submissions: [], reviews: [], classes: [], memberships: [], now: NOW });
    expect(r.totals).toMatchObject({ submissionRate: null, lateRate: null, averageGrade: null, averageReviewHours: null, pendingReview: 0 });
  });
});
