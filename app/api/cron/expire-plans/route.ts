import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { verifyCronRequest } from "@/lib/cron-auth";
import { createSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";

// Appelé par Vercel Cron chaque jour à 1h du matin
// Rétrograde les universités dont le plan payant a expiré vers le plan gratuit
// Surveillé par Sentry (Crons) : alerte si le job échoue ou ne tourne pas à l'heure prévue
export function GET(request: Request) {
  // Refus avant le suivi Sentry : un appel non autorisé ne compte pas comme une exécution
  const denied = verifyCronRequest(request, "expire-plans");
  if (denied) return denied;

  return Sentry.withMonitor("expire-plans", () => runCron(), {
    schedule: { type: "crontab", value: "0 1 * * *" },
    timezone: "UTC",
  });
}

async function runCron() {
  if (!hasSupabaseAdminConfig()) {
    return NextResponse.json({ error: "Admin non configuré" }, { status: 500 });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  const now = new Date().toISOString();

  // Universités dont le plan est payant, plan_expires_at est passé
  const { data: expired, error } = await supabaseAdmin
    .from("universities")
    .select("id, name, plan, plan_expires_at")
    .neq("plan", "free")
    .not("plan_expires_at", "is", null)
    .lt("plan_expires_at", now);

  if (error) {
    console.error("Cron expire-plans error:", error.message);
    Sentry.captureMessage(`Cron expire-plans : ${error.message}`, { level: "error", tags: { area: "cron", cron: "expire-plans" } });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!expired || expired.length === 0) {
    return NextResponse.json({ downgraded: 0, message: "Aucun plan expiré" });
  }

  const unis = expired as { id: string; name: string; plan: string; plan_expires_at: string }[];
  const ids = unis.map((u) => u.id);

  const { error: updateError } = await supabaseAdmin
    .from("universities")
    .update({ plan: "free", plan_expires_at: null })
    .in("id", ids);

  if (updateError) {
    console.error("Cron expire-plans update error:", updateError.message);
    Sentry.captureMessage(`Cron expire-plans : ${updateError.message}`, { level: "error", tags: { area: "cron", cron: "expire-plans" } });
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  for (const uni of unis) {
    console.log(`Plan expiré: ${uni.name} (${uni.plan} → free)`);
  }

  return NextResponse.json({
    downgraded: expired.length,
    universities: unis.map((u) => ({ id: u.id, name: u.name, was: u.plan })),
    message: `${expired.length} université(s) rétrogradée(s) vers le plan gratuit`
  });
}
