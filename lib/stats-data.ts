import type { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { computeStats, type StatsInput } from "@/lib/stats";
import { fetchAll, fetchAllIn } from "@/lib/fetch-all";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

type SpaceRow = { id: string; title: string; type: string; deadline: string; teacher_id: string };
type LinkRow = { space_id: string; class_id: string };
type NameRow = { id: string; full_name: string };
type SubmissionRow = {
  id: string;
  space_id: string;
  student_id: string;
  submitted_at: string;
  is_late: boolean;
  version: number;
};
type ClassRow = { id: string; name: string };
type MembershipRow = { class_id: string; student_id: string };
type ReviewRow = { submission_id: string; grade: number | null; reviewed_at: string };

/**
 * Statistiques d'un professeur (ses espaces) ou d'une université entière (admin).
 * Toujours filtré côté serveur par teacher_id ou university_id.
 */
export async function loadStats(
  supabaseAdmin: SupabaseAdmin,
  scope: { teacherId: string } | { universityId: string },
  now = new Date()
) {
  const spacesRows = await fetchAll<SpaceRow>((from, to) => {
    const q = supabaseAdmin.from("submission_spaces").select("id,title,type,deadline,teacher_id");
    return ("teacherId" in scope ? q.eq("teacher_id", scope.teacherId) : q.eq("university_id", scope.universityId))
      .order("deadline", { ascending: false })
      .range(from, to);
  });
  const spaceIds = spacesRows.map((s) => s.id);
  if (spaceIds.length === 0) {
    return computeStats({ spaces: [], submissions: [], reviews: [], classes: [], memberships: [], now });
  }

  const teacherIds = [...new Set(spacesRows.map((s) => s.teacher_id))];
  const [links, teachers, submissionsRows] = await Promise.all([
    fetchAllIn<LinkRow>(spaceIds, (ids, from, to) =>
      supabaseAdmin.from("submission_space_classes").select("space_id,class_id").in("space_id", ids).range(from, to)),
    fetchAllIn<NameRow>(teacherIds, (ids, from, to) =>
      supabaseAdmin.from("users").select("id,full_name").in("id", ids).range(from, to)),
    fetchAllIn<SubmissionRow>(spaceIds, (ids, from, to) =>
      supabaseAdmin
        .from("submissions")
        .select("id,space_id,student_id,submitted_at,is_late,version")
        .in("space_id", ids)
        .range(from, to)),
  ]);

  const classIds = [...new Set(links.map((l) => l.class_id))];
  const [classesRows, memberships, reviewsRows] = await Promise.all([
    fetchAllIn<ClassRow>(classIds, (ids, from, to) =>
      supabaseAdmin.from("academic_classes").select("id,name").in("id", ids).range(from, to)),
    fetchAllIn<MembershipRow>(classIds, (ids, from, to) =>
      supabaseAdmin.from("class_students").select("class_id,student_id").in("class_id", ids).range(from, to)),
    fetchAllIn<ReviewRow>(submissionsRows.map((s) => s.id), (ids, from, to) =>
      supabaseAdmin.from("reviews").select("submission_id,grade,reviewed_at").in("submission_id", ids).range(from, to)),
  ]);

  const classIdsBySpace = new Map<string, string[]>();
  for (const l of links) classIdsBySpace.set(l.space_id, [...(classIdsBySpace.get(l.space_id) ?? []), l.class_id]);
  const teacherName = new Map(teachers.map((t) => [t.id, t.full_name]));

  const input: StatsInput = {
    now,
    spaces: spacesRows.map((s) => ({
      id: s.id,
      title: s.title,
      type: s.type,
      deadline: s.deadline,
      teacherId: s.teacher_id,
      teacherName: teacherName.get(s.teacher_id) ?? null,
      classIds: classIdsBySpace.get(s.id) ?? [],
    })),
    submissions: submissionsRows.map((s) => ({
      id: s.id,
      spaceId: s.space_id,
      studentId: s.student_id,
      submittedAt: s.submitted_at,
      isLate: Boolean(s.is_late),
      version: Number(s.version ?? 1),
    })),
    reviews: reviewsRows.map((r) => ({
      submissionId: r.submission_id,
      grade: r.grade == null ? null : Number(r.grade),
      reviewedAt: r.reviewed_at,
    })),
    classes: classesRows.map((c) => ({ id: c.id, name: c.name })),
    memberships: memberships.map((m) => ({ classId: m.class_id, studentId: m.student_id })),
  };
  return computeStats(input);
}
