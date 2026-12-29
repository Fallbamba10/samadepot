import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig
} from "@/lib/supabase-admin";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getPlanLimits } from "@/lib/plans";
import type {
  AcademicOptions,
  AdminDashboard,
  AdminOverview,
  AdminUser,
  Notification,
  Stat,
  Submission,
  SubmissionSpace,
  SpaceTracking,
  SubmissionStatus,
  UserRole
} from "@/types";
import * as Sentry from "@sentry/nextjs";
import { fetchAllIn } from "@/lib/fetch-all";

// ─── Formes des lignes lues dans Supabase ───────────────────────────────────
// Le client Supabase n'est pas typé (pas de types générés) : ces formes
// documentent les colonnes lues et font échouer le typecheck en cas de faute.

type Embedded<T> = T | T[] | null;
/** Relation embarquée PostgREST : objet ou tableau selon la cardinalité */
const one = <T,>(value: Embedded<T> | undefined): T | null =>
  Array.isArray(value) ? value[0] ?? null : value ?? null;
const rows = <T,>(data: unknown): T[] => (data ?? []) as T[];

type NameRow = { id: string; name: string };
type PersonRow = { id: string; full_name: string };
type ClassLabel = { id?: string; name: string | null; code: string };
type ClassLinkRow = { space_id: string; class_id: string; academic_classes: Embedded<ClassLabel> };
type UserRow = {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  university_id: string;
  phone: string | null;
  student_number: string | null;
  department_code: string | null;
  level: string | null;
  is_active: boolean;
  created_at: string;
};
type AcademicClassRow = {
  id: string;
  name: string;
  code: string;
  level: string;
  academic_year: string;
  departments?: Embedded<{ name: string }>; // absent dans la requête de repli
};
type SubjectRow = { id: string; name: string; code: string; departments?: Embedded<{ name: string }> };
type SubmissionViewRow = {
  id: string;
  space_id: string | null;
  student_name: string | null;
  student_email: string | null;
  student_number: string | null;
  file_name: string;
  space_title: string;
  space_type: string | null;
  submitted_at: string;
  deadline: string | null;
  status: SubmissionStatus;
  grade: number | null;
  grade_max: number | null;
  file_size_mb: number | string;
  file_hash: string;
  student_comment: string | null;
  review_comment: string | null;
  reviewed_at: string | null;
  version: number | null;
  is_late: boolean | null;
};

// ─── Stats dashboard ────────────────────────────────────────────────────────

export async function getDashboardStats(): Promise<Stat[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("v_university_stats")
    .select("*")
    .limit(1)
    .single();

  if (error || !data) return [];

  return [
    {
      label: "Depots recus",
      value: String(data.total_submissions ?? 0),
      detail: "Tous les espaces de l'universite",
      trend: `${data.submissions_today ?? 0} aujourd'hui`
    },
    {
      label: "A traiter",
      value: String(data.pending_submissions ?? 0),
      detail: "En attente d'evaluation"
    },
    {
      label: "Utilisateurs",
      value: String(
        Number(data.total_students ?? 0) + Number(data.total_teachers ?? 0)
      ),
      detail: "Etudiants et professeurs actifs"
    },
    {
      label: "Stockage",
      value: `${Math.round(Number(data.used_storage_mb ?? 0))} Mo`,
      detail: `Sur ${getPlanLimits(data.plan ?? "free").maxStorageGb} Go disponibles`
    }
  ];
}

// ─── Espaces ────────────────────────────────────────────────────────────────

export async function getSpaces(): Promise<SubmissionSpace[]> {
  const currentUser = await getCurrentUser();
  if (!currentUser) return [];

  if (hasSupabaseAdminConfig()) {
    const supabaseAdmin = createSupabaseAdminClient();
    let query = supabaseAdmin
      .from("submission_spaces")
      .select(
        "id,university_id,teacher_id,department_id,subject_id,title,type,target_level,deadline,formats_allowed,max_size_mb,is_active"
      )
      .eq("is_active", true)
      .order("deadline", { ascending: true });

    if (currentUser.role === "teacher") {
      query = query.eq("teacher_id", currentUser.id);
    } else if (currentUser.role !== "superadmin") {
      query = query.eq("university_id", currentUser.universityId);
    }

    const { data, error } = await query;

    if (!error && data) {
      const visibleData = await filterSpacesForUser(data, currentUser, supabaseAdmin);
      const teacherIds = [...new Set(data.map((s) => s.teacher_id))];
      const departmentIds = [...new Set(data.map((s) => s.department_id).filter(Boolean))];
      const subjectIds = [...new Set(visibleData.map((s) => s.subject_id).filter(Boolean))];
      const spaceIds = visibleData.map((s) => s.id);

      const [teachersResult, departmentsResult, subjectsResult, countsResult, classLinksResult] =
        await Promise.all([
          teacherIds.length > 0
            ? supabaseAdmin.from("users").select("id,full_name").in("id", teacherIds)
            : Promise.resolve({ data: [] }),
          departmentIds.length > 0
            ? supabaseAdmin.from("departments").select("id,name").in("id", departmentIds)
            : Promise.resolve({ data: [] }),
          subjectIds.length > 0
            ? supabaseAdmin.from("subjects").select("id,name").in("id", subjectIds)
            : Promise.resolve({ data: [] }),
          spaceIds.length > 0
            ? supabaseAdmin.from("submissions").select("space_id").in("space_id", spaceIds)
            : Promise.resolve({ data: [] }),
          spaceIds.length > 0
            ? supabaseAdmin
                .from("submission_space_classes")
                .select("space_id,academic_classes(name,code)")
                .in("space_id", spaceIds)
            : Promise.resolve({ data: [] })
        ]);

      const teacherNames = new Map(
        rows<PersonRow>(teachersResult.data).map((t) => [t.id, t.full_name])
      );
      const departmentNames = new Map(
        rows<NameRow>(departmentsResult.data).map((d) => [d.id, d.name])
      );
      const subjectNames = new Map(
        rows<NameRow>(subjectsResult.data).map((s) => [s.id, s.name])
      );
      const submissionCounts = new Map<string, number>();
      rows<{ space_id: string }>(countsResult.data).forEach((s) => {
        submissionCounts.set(s.space_id, (submissionCounts.get(s.space_id) ?? 0) + 1);
      });
      const classNames = new Map<string, string[]>();
      rows<ClassLinkRow>(classLinksResult.data).forEach((link) => {
        const classes = Array.isArray(link.academic_classes)
          ? link.academic_classes
          : link.academic_classes
            ? [link.academic_classes]
            : [];
        const labels = classes.map((c) => c.name ?? c.code);
        classNames.set(link.space_id, [...(classNames.get(link.space_id) ?? []), ...labels]);
      });

      return visibleData.map((space) => ({
        id: space.id,
        title: space.title,
        type: space.type,
        teacher: teacherNames.get(space.teacher_id) ?? "Professeur",
        department: space.department_id
          ? departmentNames.get(space.department_id) ?? "Departement"
          : "Tous departements",
        targetLevel: space.target_level ?? "Tous",
        subject: space.subject_id ? subjectNames.get(space.subject_id) : undefined,
        classes: classNames.get(space.id) ?? [],
        deadline: formatDate(space.deadline) ?? "",
        status: getDeadlineStatus(space.deadline),
        formats: space.formats_allowed ?? [],
        maxSizeMb: space.max_size_mb,
        submissions: submissionCounts.get(space.id) ?? 0,
        expected: 100
      }));
    }
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("v_active_spaces")
    .select("*")
    .order("deadline", { ascending: true });

  if (error || !data) return [];

  return data.map((space) => ({
    id: space.id,
    title: space.title,
    type: space.type,
    teacher: space.teacher_name ?? "Professeur",
    department: space.department_name ?? "Tous departements",
    targetLevel: space.target_level ?? "Tous",
    deadline: new Date(space.deadline).toLocaleString("fr-FR", {
      dateStyle: "medium",
      timeStyle: "short"
    }),
    status: space.deadline_status,
    formats: space.formats_allowed ?? [],
    maxSizeMb: space.max_size_mb,
    submissions: Number(space.submission_count ?? 0),
    expected: 100
  }));
}

// ─── Options académiques ─────────────────────────────────────────────────────

export async function getAcademicOptions(): Promise<AcademicOptions> {
  if (!hasSupabaseAdminConfig()) {
    return { classes: [], subjects: [], students: [], teachers: [] };
  }

  const currentUser = await getCurrentUser();
  if (!currentUser || !["teacher", "admin", "superadmin"].includes(currentUser.role)) {
    return { classes: [], subjects: [], students: [], teachers: [] };
  }

  const supabaseAdmin = createSupabaseAdminClient();
  const universityId = currentUser.universityId;

  // Avec le nom du département ; sans lui si la relation n'est pas disponible
  const withDepartment = async (table: "academic_classes" | "subjects", columns: string) => {
    const run = (select: string) => {
      const query = supabaseAdmin
        .from(table)
        .select(select)
        .eq("university_id", universityId)
        .eq("is_active", true);
      return table === "academic_classes"
        ? query.order("level", { ascending: true }).order("name", { ascending: true })
        : query.order("name", { ascending: true });
    };
    const result = await run(`${columns},departments(name)`);
    return result.error ? run(columns) : result;
  };

  const [classesResult, subjectsResult, usersResult] = await Promise.all([
    withDepartment("academic_classes", "id,name,code,level,academic_year"),
    withDepartment("subjects", "id,name,code"),
    supabaseAdmin
      .from("users")
      .select(
        "id,email,full_name,role,university_id,phone,student_number,department_code,level,is_active,created_at"
      )
      .eq("university_id", universityId)
      .in("role", ["student", "teacher"])
      .order("full_name", { ascending: true })
  ]);

  return {
    // Filière, semestre, type de groupe et capacité n'existent pas (encore) en base
    classes: rows<AcademicClassRow>(classesResult.data).map((item) => ({
      id: item.id,
      name: item.name,
      code: item.code,
      level: item.level,
      department: one(item.departments)?.name ?? "Autres",
      filiere: item.level,
      academicYear: item.academic_year
    })),
    subjects: rows<SubjectRow>(subjectsResult.data).map((item) => ({
      id: item.id,
      name: item.name,
      code: item.code,
      department: one(item.departments)?.name ?? undefined
    })),
    students: rows<UserRow>(usersResult.data)
      .filter((item) => item.role === "student")
      .map(mapAdminUserWithoutUniversity),
    teachers: rows<UserRow>(usersResult.data)
      .filter((item) => item.role === "teacher")
      .map(mapAdminUserWithoutUniversity)
  };
}

// ─── Soumissions ─────────────────────────────────────────────────────────────

export async function getSubmissions(): Promise<Submission[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("v_submissions_full")
    .select("*")
    .order("submitted_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];

  return data.map(mapSubmission);
}

export async function getSubmissionById(id: string): Promise<Submission> {
  const user = await getCurrentUser();
  if (!user) notFound();

  const supabase = await createSupabaseServerClient();
  const supabaseAdmin = createSupabaseAdminClient();

  const [{ data, error }, { data: spaceRow }] = await Promise.all([
    supabase.from("v_submissions_full").select("*").eq("id", id).single(),
    supabaseAdmin
      .from("submissions")
      .select("space_id, submission_spaces(allow_resubmit)")
      .eq("id", id)
      .single()
  ]);

  if (error || !data) notFound();

  const spaceData = spaceRow?.submission_spaces;
  const allowResubmit = spaceData
    ? Boolean((Array.isArray(spaceData) ? spaceData[0] : spaceData)?.allow_resubmit)
    : true;

  return { ...mapSubmission(data), spaceId: spaceRow?.space_id ?? "", allowResubmit };
}

// ─── Overview admin ───────────────────────────────────────────────────────────

export async function getAdminOverview(): Promise<AdminOverview> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("v_university_stats")
    .select("*")
    .limit(1)
    .single();

  if (error || !data) {
    return {
      totalUsers: 0,
      totalStudents: 0,
      totalTeachers: 0,
      totalSpaces: 0,
      usedStorageMb: 0,
      maxStorageGb: getPlanLimits("free").maxStorageGb,
      universityName: "Université",
      plan: "free"
    };
  }

  const totalStudents = Number(data.total_students ?? 0);
  const totalTeachers = Number(data.total_teachers ?? 0);

  return {
    totalUsers: totalStudents + totalTeachers,
    totalStudents,
    totalTeachers,
    totalSpaces: Number(data.total_spaces ?? 0),
    usedStorageMb: Number(data.used_storage_mb ?? 0),
    maxStorageGb: getPlanLimits(data.plan ?? "free").maxStorageGb,
    universityName: data.name ?? "Université",
    plan: data.plan ?? "free"
  };
}

// ─── Utilisateurs admin ───────────────────────────────────────────────────────

export async function getAdminUsers(): Promise<AdminUser[]> {
  const currentUser = await getCurrentUser();
  if (!currentUser || !["admin", "superadmin"].includes(currentUser.role)) return [];

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("users")
    .select(
      "id,email,full_name,role,university_id,phone,student_number,department_code,level,is_active,created_at,universities(name)"
    )
    .order("created_at", { ascending: false })
    .limit(80);

  if (currentUser.role === "admin") {
    query = query.eq("university_id", currentUser.universityId);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  return data.map((user) => {
    const university = Array.isArray(user.universities)
      ? user.universities[0]
      : user.universities;

    return {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      universityId: user.university_id,
      universityName: university?.name ?? "Université",
      phone: user.phone ?? undefined,
      studentNumber: user.student_number ?? undefined,
      departmentCode: user.department_code ?? undefined,
      level: user.level ?? undefined,
      isActive: Boolean(user.is_active),
      createdAt: formatDate(user.created_at) ?? ""
    };
  });
}

// ─── Tracking espace ─────────────────────────────────────────────────────────

export async function getSpaceTracking(spaceId: string): Promise<SpaceTracking | null> {
  if (!hasSupabaseAdminConfig()) return null;

  const currentUser = await getCurrentUser();
  if (!currentUser || !["teacher", "admin", "superadmin"].includes(currentUser.role)) {
    return null;
  }

  const supabaseAdmin = createSupabaseAdminClient();

  const { data: space, error: spaceError } = await supabaseAdmin
    .from("submission_spaces")
    .select("id,title,type,deadline,subject_id,teacher_id")
    .eq("id", spaceId)
    .single();

  if (spaceError || !space) return null;
  if (currentUser.role === "teacher" && space.teacher_id !== currentUser.id) return null;

  const [classLinksResult, submissionsResult] = await Promise.all([
    supabaseAdmin
      .from("submission_space_classes")
      .select("class_id,academic_classes(id,name,code)")
      .eq("space_id", spaceId),
    supabaseAdmin
      .from("submissions")
      .select("id,student_id,file_name,file_size_mb,submitted_at,status,is_late")
      .eq("space_id", spaceId)
      .order("submitted_at", { ascending: false })
  ]);

  const classLinks = rows<Omit<ClassLinkRow, "space_id">>(classLinksResult.data);
  const classIds = classLinks.map((l) => l.class_id);
  const classNames = classLinks.map((l) => {
    const c = one(l.academic_classes);
    return c?.name ?? c?.code ?? "Classe";
  });

  type StudentRow = { id: string; full_name: string; student_number: string | null };
  type TrackedSubmission = {
    id: string;
    student_id: string;
    file_name: string;
    file_size_mb: number | string;
    submitted_at: string;
    status: SubmissionStatus;
    is_late: boolean;
  };
  type TrackedReview = { submission_id: string; grade: number | null; grade_max: number | null };

  let allStudents: StudentRow[] = [];
  if (classIds.length > 0) {
    const { data: memberships } = await supabaseAdmin
      .from("class_students")
      .select("student_id")
      .in("class_id", classIds);

    const studentIds = [
      ...new Set(rows<{ student_id: string }>(memberships).map((m) => m.student_id))
    ];

    if (studentIds.length > 0) {
      const { data: userRows } = await supabaseAdmin
        .from("users")
        .select("id,full_name,student_number")
        .in("id", studentIds);
      allStudents = rows<StudentRow>(userRows);
    }
  }

  const subMap = new Map<string, TrackedSubmission>();
  for (const s of rows<TrackedSubmission>(submissionsResult.data)) {
    if (!subMap.has(s.student_id)) subMap.set(s.student_id, s);
  }

  const submissionIds = [...subMap.values()].map((s) => s.id);
  const reviewMap = new Map<string, TrackedReview>();
  if (submissionIds.length > 0) {
    const { data: reviews } = await supabaseAdmin
      .from("reviews")
      .select("submission_id,grade,grade_max,comment,decision")
      .in("submission_id", submissionIds);
    for (const r of rows<TrackedReview>(reviews)) {
      reviewMap.set(r.submission_id, r);
    }
  }

  const subjectName = space.subject_id
    ? (
        await supabaseAdmin
          .from("subjects")
          .select("name")
          .eq("id", space.subject_id)
          .single()
      ).data?.name
    : undefined;

  const totalSubmitted = subMap.size;
  const totalLate = [...subMap.values()].filter((s) => s.is_late).length;
  const totalPending = allStudents.filter((s) => !subMap.has(s.id)).length;

  return {
    spaceId: space.id,
    spaceTitle: space.title,
    spaceType: space.type,
    deadline: formatDate(space.deadline) ?? "",
    subject: subjectName ?? undefined,
    classes: classNames,
    totalExpected: allStudents.length || totalSubmitted,
    totalSubmitted,
    totalLate,
    totalPending,
    students: allStudents.map((student) => {
      const sub = subMap.get(student.id);
      const review = sub ? reviewMap.get(sub.id) : undefined;
      return {
        id: student.id,
        fullName: student.full_name,
        studentNumber: student.student_number ?? undefined,
        submission: sub
          ? {
              id: sub.id,
              fileName: sub.file_name,
              submittedAt: formatDate(sub.submitted_at) ?? "",
              status: sub.status,
              grade:
                review?.grade != null ? `${review.grade}/${review.grade_max ?? 20}` : undefined,
              isLate: Boolean(sub.is_late),
              sizeMb: Number(sub.file_size_mb)
            }
          : undefined
      };
    })
  };
}

// ─── Dashboard admin ──────────────────────────────────────────────────────────

export async function getAdminDashboard(): Promise<AdminDashboard> {
  const empty: AdminDashboard = {
    activeSpaces: [],
    classStats: [],
    teachersWithoutSpace: [],
    recentSubmissions: []
  };

  if (!hasSupabaseAdminConfig()) return empty;

  const currentUser = await getCurrentUser();
  if (!currentUser || !["admin", "superadmin"].includes(currentUser.role)) return empty;

  const supabaseAdmin = createSupabaseAdminClient();

  try {
    return await loadAdminDashboard(supabaseAdmin, currentUser.universityId);
  } catch (error) {
    Sentry.captureException(error);
    return empty;
  }
}

export async function loadAdminDashboard(
  supabaseAdmin: ReturnType<typeof createSupabaseAdminClient>,
  universityId: string
): Promise<AdminDashboard> {
  type SpaceRow = { id: string; title: string; type: string; deadline: string; teacher_id: string };
  type RecentRow = {
    id: string;
    submitted_at: string;
    is_late: boolean;
    users: Embedded<{ full_name: string }>;
    submission_spaces: Embedded<{ title: string }>;
  };
  type ClassRow = { id: string; name: string; code: string; level: string };
  type TeacherRow = { id: string; full_name: string; email: string };

  const { data: spacesData } = await supabaseAdmin
    .from("submission_spaces")
    .select("id,title,type,deadline,teacher_id")
    .eq("university_id", universityId)
    .eq("is_active", true)
    .order("deadline", { ascending: true })
    .limit(20);
  const spaces = rows<SpaceRow>(spacesData);
  const spaceIds = spaces.map((s) => s.id);
  const teacherIds = [...new Set(spaces.map((s) => s.teacher_id))];

  const [teachersRes, allTeachersRes, classesRes, recentRes, classLinks, deposits] = await Promise.all([
    teacherIds.length > 0
      ? supabaseAdmin.from("users").select("id,full_name").in("id", teacherIds)
      : Promise.resolve({ data: [] }),
    supabaseAdmin
      .from("users")
      .select("id,full_name,email")
      .eq("university_id", universityId)
      .eq("role", "teacher")
      .eq("is_active", true),
    supabaseAdmin
      .from("academic_classes")
      .select("id,name,code,level")
      .eq("university_id", universityId)
      .eq("is_active", true),
    spaceIds.length > 0
      ? supabaseAdmin
          .from("submissions")
          .select("id,submitted_at,is_late,users(full_name),submission_spaces(title)")
          .in("space_id", spaceIds)
          .order("submitted_at", { ascending: false })
          .limit(8)
      : Promise.resolve({ data: [] }),
    fetchAllIn<ClassLinkRow>(spaceIds, (ids, from, to) =>
      supabaseAdmin
        .from("submission_space_classes")
        .select("space_id,class_id,academic_classes(id,name,code)")
        .in("space_id", ids)
        .range(from, to)
    ),
    // Tous les dépôts des espaces actifs (pas seulement les plus récents)
    fetchAllIn<{ space_id: string; student_id: string }>(spaceIds, (ids, from, to) =>
      supabaseAdmin.from("submissions").select("space_id,student_id").in("space_id", ids).range(from, to)
    )
  ]);

  const classes = rows<ClassRow>(classesRes.data);
  const memberships = await fetchAllIn<{ class_id: string; student_id: string }>(
    classes.map((c) => c.id),
    (ids, from, to) =>
      supabaseAdmin.from("class_students").select("class_id,student_id").in("class_id", ids).range(from, to)
  );

  const studentsByClass = new Map<string, Set<string>>();
  for (const m of memberships) {
    if (!studentsByClass.has(m.class_id)) studentsByClass.set(m.class_id, new Set());
    studentsByClass.get(m.class_id)!.add(m.student_id);
  }

  const classNamesBySpace = new Map<string, string[]>();
  const expectedBySpace = new Map<string, Set<string>>();
  for (const link of classLinks) {
    const cls = one(link.academic_classes);
    if (cls) {
      classNamesBySpace.set(link.space_id, [...(classNamesBySpace.get(link.space_id) ?? []), cls.name ?? cls.code]);
    }
    const expected = expectedBySpace.get(link.space_id) ?? new Set<string>();
    for (const sid of studentsByClass.get(link.class_id) ?? []) expected.add(sid);
    expectedBySpace.set(link.space_id, expected);
  }

  // Un étudiant compte une fois par espace, même s'il a redéposé
  const submittersBySpace = new Map<string, Set<string>>();
  for (const d of deposits) {
    if (!submittersBySpace.has(d.space_id)) submittersBySpace.set(d.space_id, new Set());
    submittersBySpace.get(d.space_id)!.add(d.student_id);
  }
  const submittedStudents = new Set(deposits.map((d) => d.student_id));

  const teacherNames = new Map(rows<PersonRow>(teachersRes.data).map((t) => [t.id, t.full_name]));

  const activeSpaces = spaces.map((s) => ({
    id: s.id,
    title: s.title,
    type: s.type,
    teacherName: teacherNames.get(s.teacher_id) ?? "Professeur",
    classes: classNamesBySpace.get(s.id) ?? [],
    deadline: formatDate(s.deadline) ?? "",
    status: getDeadlineStatus(s.deadline) as import("@/types").SpaceStatus,
    totalSubmitted: submittersBySpace.get(s.id)?.size ?? 0,
    totalExpected: expectedBySpace.get(s.id)?.size ?? 0
  }));

  const teachersWithSpace = new Set(teacherIds);
  const teachersWithoutSpace = rows<TeacherRow>(allTeachersRes.data)
    .filter((t) => !teachersWithSpace.has(t.id))
    .map((t) => ({ id: t.id, fullName: t.full_name, email: t.email }));

  const classStats = classes
    .map((c) => {
      const students = studentsByClass.get(c.id) ?? new Set<string>();
      const submitted = [...students].filter((sid) => submittedStudents.has(sid)).length;
      const total = students.size;
      return {
        id: c.id,
        name: c.name,
        code: c.code,
        level: c.level,
        totalStudents: total,
        totalSubmissions: submitted,
        participationPct: total > 0 ? Math.round((submitted / total) * 100) : 0
      };
    })
    .sort((a, b) => b.totalStudents - a.totalStudents);

  const recentSubmissions = rows<RecentRow>(recentRes.data).map((s) => ({
    id: s.id,
    studentName: one(s.users)?.full_name ?? "Étudiant",
    spaceTitle: one(s.submission_spaces)?.title ?? "Espace",
    submittedAt: formatDate(s.submitted_at) ?? "",
    isLate: Boolean(s.is_late)
  }));

  return { activeSpaces, classStats, teachersWithoutSpace, recentSubmissions };
}

// ─── Notifications ────────────────────────────────────────────────────────────

export async function getNotifications(): Promise<Notification[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];

  type NotificationRow = {
    id: string;
    type: Notification["type"];
    title: string;
    body: string;
    is_read: boolean;
    created_at: string;
    link: string | null;
    meta: Notification["meta"] | null;
  };
  return rows<NotificationRow>(data).map((n) => ({
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    isRead: Boolean(n.is_read),
    createdAt: n.created_at,
    link: n.link ?? undefined,
    meta: n.meta ?? undefined
  }));
}

export async function markNotificationsRead(ids: string[]): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.from("notifications").update({ is_read: true }).in("id", ids);
}

// ─── Audit logs ───────────────────────────────────────────────────────────────

export type AuditLog = {
  id: string;
  action: string;
  resourceType: string | null;
  resourceId: string | null;
  actorName: string;
  actorEmail: string;
  createdAt: string;
};

export async function getAuditLogs(limit = 50): Promise<AuditLog[]> {
  if (!hasSupabaseAdminConfig()) return [];

  const currentUser = await getCurrentUser();
  if (!currentUser || !["admin", "superadmin"].includes(currentUser.role)) return [];

  const supabaseAdmin = createSupabaseAdminClient();

  const { data } = await supabaseAdmin
    .from("audit_logs")
    .select("id,action,resource_type,resource_id,created_at,users(full_name,email)")
    .eq("university_id", currentUser.universityId)
    .order("created_at", { ascending: false })
    .limit(limit);

  type AuditRow = {
    id: string;
    action: string;
    resource_type: string | null;
    resource_id: string | null;
    created_at: string;
    users: Embedded<{ full_name: string; email: string }>;
  };
  return rows<AuditRow>(data).map((row) => {
    const actor = one(row.users);
    return {
      id: row.id,
      action: row.action,
      resourceType: row.resource_type ?? null,
      resourceId: row.resource_id ?? null,
      actorName: actor?.full_name ?? "Système",
      actorEmail: actor?.email ?? "",
      createdAt: row.created_at
    };
  });
}

// ─── Helpers privés ───────────────────────────────────────────────────────────

async function filterSpacesForUser<T extends { id: string }>(
  spacesData: T[],
  currentUser: { id: string; role: string; universityId: string },
  supabaseAdmin: ReturnType<typeof createSupabaseAdminClient>
) {
  if (currentUser.role !== "student") return spacesData;

  const { data: memberships, error: membershipsError } = await supabaseAdmin
    .from("class_students")
    .select("class_id")
    .eq("student_id", currentUser.id);

  if (membershipsError) return spacesData;

  const classIds = rows<{ class_id: string }>(memberships).map((item) => item.class_id);

  const { data: links, error: linksError } = await supabaseAdmin
    .from("submission_space_classes")
    .select("space_id,class_id")
    .in("space_id", spacesData.map((s) => s.id));

  if (linksError) return spacesData;

  const linkRows = rows<{ space_id: string; class_id: string }>(links);
  const linkedSpaceIds = new Set(linkRows.map((item) => item.space_id));
  const visibleSpaceIds = new Set(
    linkRows.filter((item) => classIds.includes(item.class_id)).map((item) => item.space_id)
  );

  return spacesData.filter(
    (space) => visibleSpaceIds.has(space.id) || !linkedSpaceIds.has(space.id)
  );
}

function mapAdminUserWithoutUniversity(user: UserRow): AdminUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
    universityId: user.university_id,
    universityName: "Université",
    phone: user.phone ?? undefined,
    studentNumber: user.student_number ?? undefined,
    departmentCode: user.department_code ?? undefined,
    level: user.level ?? undefined,
    isActive: Boolean(user.is_active),
    createdAt: formatDate(user.created_at) ?? ""
  };
}

function formatDate(value: string | null | undefined) {
  if (!value) return undefined;
  return new Date(value).toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function getDeadlineStatus(value: string) {
  const now = Date.now();
  const deadline = new Date(value).getTime();
  const hoursLeft = (deadline - now) / 1000 / 60 / 60;

  if (hoursLeft < 0) return "expired";
  if (hoursLeft <= 48) return "urgent";
  if (hoursLeft <= 168) return "soon";
  return "open";
}

function mapSubmission(submission: SubmissionViewRow): Submission {
  return {
    id: submission.id,
    spaceId: submission.space_id ?? "",
    student: submission.student_name ?? "Etudiant",
    studentEmail: submission.student_email ?? undefined,
    studentNumber: submission.student_number ?? undefined,
    fileName: submission.file_name,
    spaceTitle: submission.space_title,
    spaceType: submission.space_type ?? undefined,
    submittedAt: formatDate(submission.submitted_at) ?? "",
    deadline: formatDate(submission.deadline),
    status: submission.status,
    grade: submission.grade != null
      ? `${submission.grade}/${submission.grade_max ?? 20}`
      : undefined,
    sizeMb: Number(submission.file_size_mb),
    hash: submission.file_hash,
    comment: submission.student_comment ?? undefined,
    reviewComment: submission.review_comment ?? undefined,
    reviewedAt: formatDate(submission.reviewed_at),
    version: Number(submission.version ?? 1),
    isLate: Boolean(submission.is_late)
  };
}
