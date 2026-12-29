import { NextRequest, NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { getCurrentUser } from "@/lib/auth";
import { initiatePayment, generateRef, PLAN_PRICES, type PlanId } from "@/lib/paytech";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

export async function POST(request: NextRequest) {
  const currentUser = await getCurrentUser();
  if (!currentUser || !["admin", "superadmin"].includes(currentUser.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const plan = body.plan as PlanId;

  if (!plan || !Object.hasOwn(PLAN_PRICES, plan)) {
    return NextResponse.json({ error: "Plan invalide" }, { status: 400 });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  const { data: uni } = await supabaseAdmin
    .from("universities")
    .select("id, name")
    .eq("id", currentUser.universityId)
    .single();

  if (!uni) {
    return NextResponse.json({ error: "Université introuvable" }, { status: 404 });
  }

  const refCommand = generateRef(uni.id);

  // Sauvegarder la commande en attente
  const { error: orderError } = await supabaseAdmin.from("payment_orders").insert({
    ref_command:    refCommand,
    university_id:  uni.id,
    plan,
    amount_fcfa:    PLAN_PRICES[plan].priceFcfa,
    status:         "pending",
  });

  // Sans commande en base, le webhook ne pourrait pas activer le plan : on
  // n'envoie pas l'utilisateur payer.
  if (orderError) {
    console.error("[PayTech] Échec création commande", orderError);
    Sentry.captureMessage("PayTech : commande non créée", { level: "error", tags: { area: "payment" }, extra: { error: orderError.message } });
    return NextResponse.json({ error: "Impossible de créer la commande." }, { status: 500 });
  }

  const result = await initiatePayment({
    plan,
    universityId:   uni.id,
    universityName: uni.name,
    refCommand,
  });

  if (!result.success) {
    Sentry.captureMessage(`PayTech : initialisation refusée — ${result.error}`, { level: "error", tags: { area: "payment" } });
    return NextResponse.json({ error: result.error }, { status: 502 });
  }

  return NextResponse.json({ redirectUrl: result.redirectUrl });
}
