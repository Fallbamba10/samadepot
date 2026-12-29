import { describe, expect, it, vi } from "vitest";
import { FakeSupabase } from "./helpers/fake-supabase";

// lib/data importe l'authentification (cookies Next) : inutile ici
vi.mock("@/lib/auth", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/supabase-server", () => ({ createSupabaseServerClient: vi.fn() }));

const { loadAdminDashboard } = await import("@/lib/data");

const SOON = new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString();

/** 30 étudiants en L2, 25 ont déposé (dont certains deux fois) */
function db() {
  const students = Array.from({ length: 30 }, (_, i) => `etu-${i}`);
  const deposits = students.slice(0, 25).flatMap((s, i) => {
    const first = { id: `sub-${i}`, space_id: "tp", student_id: s, submitted_at: SOON, is_late: false, university_id: "ucad" };
    // Les 5 premiers ont redéposé une nouvelle version
    return i < 5 ? [first, { ...first, id: `sub-${i}-v2` }] : [first];
  });
  return new FakeSupabase({
    submission_spaces: [
      { id: "tp", title: "TP React", type: "tp", deadline: SOON, teacher_id: "sow", university_id: "ucad", is_active: true },
      { id: "autre", title: "Autre école", type: "tp", deadline: SOON, teacher_id: "diop", university_id: "ugb", is_active: true },
    ],
    submission_space_classes: [
      { space_id: "tp", class_id: "L2", academic_classes: { id: "L2", name: "L2 Info", code: "L2-INFO" } },
    ],
    academic_classes: [
      { id: "L2", name: "L2 Info", code: "L2-INFO", level: "L2", university_id: "ucad", is_active: true },
      { id: "M1", name: "M1 UGB", code: "M1", level: "M1", university_id: "ugb", is_active: true },
    ],
    class_students: students.map((s) => ({ class_id: "L2", student_id: s })),
    users: [
      { id: "sow", full_name: "Dr Sow", email: "sow@ucad.sn", role: "teacher", university_id: "ucad", is_active: true },
      { id: "ndiaye", full_name: "Pr Ndiaye", email: "ndiaye@ucad.sn", role: "teacher", university_id: "ucad", is_active: true },
    ],
    submissions: deposits,
  }) as never;
}

describe("loadAdminDashboard", () => {
  it("calcule rendus et attendus sur tous les dépôts, un étudiant compté une fois", async () => {
    const r = await loadAdminDashboard(db(), "ucad");

    expect(r.activeSpaces).toHaveLength(1);
    expect(r.activeSpaces[0]).toMatchObject({
      id: "tp",
      teacherName: "Dr Sow",
      classes: ["L2 Info"],
      totalSubmitted: 25, // 30 dépôts, mais 25 étudiants
      totalExpected: 30,
    });
  });

  it("participation par classe sur tous les dépôts (pas seulement les plus récents)", async () => {
    const r = await loadAdminDashboard(db(), "ucad");
    const l2 = r.classStats.find((c) => c.id === "L2");
    expect(l2).toMatchObject({ totalStudents: 30, totalSubmissions: 25, participationPct: 83 });
    // Les classes d'une autre école n'apparaissent pas
    expect(r.classStats.map((c) => c.id)).toEqual(["L2"]);
  });

  it("liste les professeurs sans espace", async () => {
    const r = await loadAdminDashboard(db(), "ucad");
    expect(r.teachersWithoutSpace).toEqual([{ id: "ndiaye", fullName: "Pr Ndiaye", email: "ndiaye@ucad.sn" }]);
  });
});
