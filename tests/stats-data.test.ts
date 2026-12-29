import { describe, expect, it } from "vitest";
import { loadStats } from "@/lib/stats-data";
import { FakeSupabase } from "./helpers/fake-supabase";

const NOW = new Date("2026-07-10T12:00:00Z");
const PAST = "2026-06-30T23:59:00Z";

function db(studentsInL2 = 3, submittersInL2 = 2) {
  const students = Array.from({ length: studentsInL2 }, (_, i) => `etu-${i}`);
  return new FakeSupabase({
    submission_spaces: [
      { id: "tp-sow", title: "TP Sow", type: "tp", deadline: PAST, teacher_id: "sow", university_id: "ucad" },
      { id: "tp-ba", title: "TP Ba", type: "tp", deadline: PAST, teacher_id: "ba", university_id: "ucad" },
      { id: "tp-ugb", title: "TP autre école", type: "tp", deadline: PAST, teacher_id: "diop", university_id: "ugb" },
    ],
    submission_space_classes: [
      { space_id: "tp-sow", class_id: "L2" },
      { space_id: "tp-ba", class_id: "L2" },
      { space_id: "tp-ugb", class_id: "M1" },
    ],
    academic_classes: [{ id: "L2", name: "L2 Info" }, { id: "M1", name: "M1 UGB" }],
    class_students: [
      ...students.map((s) => ({ class_id: "L2", student_id: s })),
      { class_id: "M1", student_id: "ugb-1" },
    ],
    users: [{ id: "sow", full_name: "Dr Sow" }, { id: "ba", full_name: "Pr Ba" }, { id: "diop", full_name: "Dr Diop" }],
    submissions: [
      ...students.slice(0, submittersInL2).map((s, i) => ({
        id: `sub-${i}`, space_id: "tp-sow", student_id: s, submitted_at: "2026-06-29T10:00:00Z", is_late: false, version: 1,
      })),
      { id: "sub-ugb", space_id: "tp-ugb", student_id: "ugb-1", submitted_at: "2026-06-29T10:00:00Z", is_late: true, version: 1 },
    ],
    reviews: [{ submission_id: "sub-0", grade: 16, reviewed_at: "2026-06-30T10:00:00Z" }],
  }) as any;
}

describe("loadStats", () => {
  it("ne montre au prof que ses propres espaces", async () => {
    const r = await loadStats(db(), { teacherId: "sow" }, NOW);
    expect(r.spaces.map((s) => s.id)).toEqual(["tp-sow"]);
    expect(r.totals.submissionRate).toBeCloseTo(2 / 3);
    expect(r.totals.averageGrade).toBe(16);
    expect(r.teachers.map((t) => t.name)).toEqual(["Dr Sow"]);
  });

  it("ne montre à l'admin que son université", async () => {
    const r = await loadStats(db(), { universityId: "ucad" }, NOW);
    expect(r.spaces.map((s) => s.id).sort()).toEqual(["tp-ba", "tp-sow"]);
    expect(r.totals.late).toBe(0); // le dépôt en retard de l'autre école n'apparaît pas
    expect(r.classes.map((c) => c.name)).toEqual(["L2 Info"]);
  });

  it("lit tout au-delà de la limite de 1 000 lignes de Supabase", async () => {
    const r = await loadStats(db(2500, 2300), { teacherId: "sow" }, NOW);
    expect(r.spaces[0].submitted).toBe(2300);
    expect(r.spaces[0].spaceExpected).toBe(2500);
  });

  it("renvoie des statistiques vides pour un prof sans espace", async () => {
    const r = await loadStats(db(), { teacherId: "nouveau" }, NOW);
    expect(r.spaces).toEqual([]);
    expect(r.totals.submissionRate).toBeNull();
  });
});
