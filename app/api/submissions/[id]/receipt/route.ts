import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { getSiteUrl } from "@/lib/env";
import { buildReceiptPdf } from "@/lib/receipt-pdf";

// Récépissé de dépôt en PDF : /api/submissions/<id>/receipt
// Accès : l'étudiant qui a déposé, le prof de l'espace, l'admin de l'université, le superadmin
// (mêmes règles que le téléchargement du fichier).
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { id } = await params;
  const supabaseAdmin = createSupabaseAdminClient();

  const { data: submission } = await supabaseAdmin
    .from("submissions")
    .select("id,student_id,university_id,space_id,file_name,file_size_mb,file_hash,submitted_at,is_late,version")
    .eq("id", id)
    .maybeSingle();

  if (!submission) {
    return NextResponse.json({ error: "Dépôt introuvable" }, { status: 404 });
  }

  const { data: space } = await supabaseAdmin
    .from("submission_spaces")
    .select("title,type,deadline,teacher_id")
    .eq("id", submission.space_id)
    .maybeSingle();

  const allowed =
    submission.student_id === user.id ||
    space?.teacher_id === user.id ||
    user.role === "superadmin" ||
    (user.role === "admin" && submission.university_id === user.universityId);

  if (!allowed) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const [{ data: student }, { data: teacher }, { data: university }] = await Promise.all([
    supabaseAdmin.from("users").select("full_name,email,student_number").eq("id", submission.student_id).maybeSingle(),
    space?.teacher_id
      ? supabaseAdmin.from("users").select("full_name").eq("id", space.teacher_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabaseAdmin.from("universities").select("name").eq("id", submission.university_id).maybeSingle(),
  ]);

  const pdf = await buildReceiptPdf({
    submissionId: submission.id,
    universityName: university?.name ?? "Université",
    studentName: student?.full_name ?? "Étudiant",
    studentNumber: student?.student_number,
    studentEmail: student?.email,
    spaceTitle: space?.title ?? "Dépôt",
    spaceType: space?.type,
    teacherName: (teacher as { full_name?: string } | null)?.full_name,
    submittedAt: new Date(submission.submitted_at),
    deadline: space?.deadline ? new Date(space.deadline) : null,
    isLate: Boolean(submission.is_late),
    version: Number(submission.version ?? 1),
    fileName: submission.file_name,
    fileSizeMb: Number(submission.file_size_mb ?? 0),
    fileHash: submission.file_hash,
    verifyUrl: `${getSiteUrl()}/verify?id=${submission.id}`,
  });

  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="recepisse-samadepot-${submission.id.slice(0, 8)}.pdf"`,
      // Données personnelles : ni cache partagé, ni cache navigateur
      "Cache-Control": "private, no-store",
    },
  });
}
