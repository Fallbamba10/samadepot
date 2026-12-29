import { NextResponse, after } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { reviewSubmissionSchema } from "@/lib/validation";
import { sendReviewNotificationEmail } from "@/lib/email";
import { getWhatsAppRecipient, sendReviewWhatsApp } from "@/lib/whatsapp";

const statusByDecision = {
  validate: "validated",
  grade: "graded",
  return: "returned",
  reject: "rejected"
} as const;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Non authentifie" }, { status: 401 });
  }

  if (!["teacher", "admin", "superadmin"].includes(user.role)) {
    return NextResponse.json(
      { error: "Seuls les professeurs et admins peuvent evaluer" },
      { status: 403 }
    );
  }

  const body = await request.json();
  const parsed = reviewSubmissionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Payload invalide", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  const { data: submission, error: submissionError } = await supabaseAdmin
    .from("submissions")
    .select("id,university_id,status,space_id,submission_spaces(teacher_id)")
    .eq("id", id)
    .single();

  if (submissionError || !submission) {
    return NextResponse.json({ error: "Depot introuvable" }, { status: 404 });
  }

  const space = Array.isArray(submission.submission_spaces)
    ? submission.submission_spaces[0]
    : submission.submission_spaces;
  const canReview =
    space?.teacher_id === user.id ||
    user.role === "superadmin" ||
    (user.role === "admin" && submission.university_id === user.universityId);

  if (!canReview) {
    return NextResponse.json({ error: "Acces refuse" }, { status: 403 });
  }

  const nextStatus = statusByDecision[parsed.data.decision];

  await supabaseAdmin.from("reviews").delete().eq("submission_id", id);

  const { data: review, error: reviewError } = await supabaseAdmin
    .from("reviews")
    .insert({
      submission_id: id,
      teacher_id: user.id,
      decision: parsed.data.decision,
      grade: parsed.data.decision === "grade" ? parsed.data.grade : null,
      grade_max: 20,
      comment: parsed.data.comment,
      is_visible: true
    })
    .select("id,decision,grade,grade_max,comment,reviewed_at")
    .single();

  if (reviewError || !review) {
    return NextResponse.json(
      { error: reviewError?.message ?? "Evaluation impossible" },
      { status: 400 }
    );
  }

  const { error: updateError } = await supabaseAdmin
    .from("submissions")
    .update({ status: nextStatus })
    .eq("id", id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 400 });
  }

  await supabaseAdmin.from("audit_logs").insert({
    user_id: user.id,
    university_id: submission.university_id,
    action: "REVIEW_SUBMISSION",
    resource_type: "submission",
    resource_id: id,
    old_value: { status: submission.status },
    new_value: { status: nextStatus, decision: parsed.data.decision }
  });

  // Notification in-app + email + WhatsApp à l'étudiant, après la réponse
  // (after() : exécuté même une fois la réponse envoyée sur Vercel)
  after(async () => {
    const { data: sub } = await supabaseAdmin
      .from("submissions")
      .select("student_id,file_name,university_id,submission_spaces(title)")
      .eq("id", id)
      .single();
    {
      if (!sub) return;
      type SpaceTitle = { title: string };
      const spaces = sub.submission_spaces as SpaceTitle | SpaceTitle[] | null;
      const spaceTitle = (Array.isArray(spaces) ? spaces[0] : spaces)?.title ?? "Dépôt";

      const notifTypeMap: Record<string, string> = {
        validate: "submission_validated",
        grade: "submission_graded",
        return: "submission_returned",
        reject: "submission_rejected",
      };
      const notifTitleMap: Record<string, string> = {
        validate: `Dépôt validé — ${spaceTitle}`,
        grade: `Dépôt noté — ${spaceTitle}`,
        return: `Dépôt retourné — ${spaceTitle}`,
        reject: `Dépôt rejeté — ${spaceTitle}`,
      };
      const notifBodyMap: Record<string, string> = {
        validate: `Votre dépôt a été validé par ${user.fullName}.`,
        grade: `Vous avez reçu la note ${parsed.data.grade}/20 de ${user.fullName}.`,
        return: `Votre dépôt a été retourné par ${user.fullName}. Corrections demandées.`,
        reject: `Votre dépôt a été rejeté par ${user.fullName}.`,
      };

      // Notification in-app
      await supabaseAdmin.from("notifications").insert({
        user_id: sub.student_id,
        university_id: sub.university_id,
        type: notifTypeMap[parsed.data.decision],
        title: notifTitleMap[parsed.data.decision],
        body: notifBodyMap[parsed.data.decision],
        link: `/submissions/${id}`,
        is_read: false,
      }).then(
        ({ error }) => {
          if (error) {
            Sentry.captureMessage("Notification in-app non enregistrée (évaluation)", {
              level: "error",
              extra: { code: error.code, message: error.message },
            });
          }
        },
        () => null
      );

      // Email
      const { data: student } = await supabaseAdmin
        .from("users")
        .select("email,full_name")
        .eq("id", sub.student_id)
        .single();
      const results = await Promise.allSettled([
        student?.email
          ? sendReviewNotificationEmail({
              studentEmail: student.email,
              studentName: student.full_name ?? "Étudiant",
              teacherName: user.fullName,
              spaceTitle,
              decision: parsed.data.decision,
              grade: parsed.data.grade,
              comment: parsed.data.comment,
              submissionId: id
            })
          : Promise.resolve(),
        getWhatsAppRecipient(supabaseAdmin, sub.student_id).then((recipient) => {
          if (!recipient) return;
          return sendReviewWhatsApp({
            to: recipient.phone,
            firstName: recipient.firstName,
            spaceTitle,
            teacherName: user.fullName,
            decision: parsed.data.decision,
            grade: parsed.data.grade,
            submissionId: id
          });
        })
      ]);
      for (const r of results) {
        if (r.status === "rejected") {
          console.error("[Évaluation] notification échouée :", r.reason);
          Sentry.captureException(r.reason, { tags: { area: "notifications", event: "review" } });
        }
      }
    }
  });

  return NextResponse.json({
    data: {
      submissionId: id,
      status: nextStatus,
      ...review
    }
  });
}
