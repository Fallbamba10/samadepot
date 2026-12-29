import { NextRequest, NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { verifyWebhookSignature, PLAN_DURATION_MONTHS, PLAN_PRICES, type PlanId } from "@/lib/paytech";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

// PayTech envoie un POST IPN quand le paiement est confirmé ou annulé.
// On ne fait confiance qu'à la commande enregistrée en base (payment_orders) :
// le plan, l'université et le montant attendu viennent de là, jamais du
// custom_field envoyé dans la requête.
export async function POST(request: NextRequest) {
  const body = await request.formData().catch(() => null);
  if (!body) return NextResponse.json({ ok: false }, { status: 400 });

  const typeEvent   = String(body.get("type_event") ?? "");
  const refCommand  = String(body.get("ref_command") ?? "");
  const amount      = Number(body.get("item_price") ?? NaN);

  if (!verifyWebhookSignature({
    api_key_sha256:    body.get("api_key_sha256") as string | null,
    api_secret_sha256: body.get("api_secret_sha256") as string | null,
  })) {
    return NextResponse.json({ ok: false, error: "Signature invalide" }, { status: 401 });
  }

  if (!refCommand) {
    return NextResponse.json({ ok: false, error: "ref_command manquant" }, { status: 400 });
  }

  const supabaseAdmin = createSupabaseAdminClient();

  const { data: order } = await supabaseAdmin
    .from("payment_orders")
    .select("ref_command, university_id, plan, amount_fcfa, status")
    .eq("ref_command", refCommand)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ ok: false, error: "Commande introuvable" }, { status: 404 });
  }

  // Déjà traitée (PayTech peut renvoyer le même IPN plusieurs fois)
  if (order.status !== "pending") {
    return NextResponse.json({ ok: true, alreadyProcessed: true });
  }

  if (typeEvent !== "sale_complete") {
    await supabaseAdmin
      .from("payment_orders")
      .update({ status: "cancelled" })
      .eq("ref_command", refCommand)
      .eq("status", "pending");
    return NextResponse.json({ ok: true });
  }

  const plan = order.plan as PlanId;
  if (!Object.hasOwn(PLAN_PRICES, plan)) {
    console.error("[PayTech IPN] Plan inconnu sur la commande", refCommand, order.plan);
    return NextResponse.json({ ok: false, error: "Plan invalide" }, { status: 400 });
  }

  if (!Number.isFinite(amount) || amount < order.amount_fcfa) {
    console.error("[PayTech IPN] Montant incorrect", refCommand, { recu: amount, attendu: order.amount_fcfa });
    Sentry.captureMessage("PayTech : montant incorrect", {
      level: "warning",
      tags: { area: "payment" },
      extra: { refCommand, recu: amount, attendu: order.amount_fcfa },
    });
    return NextResponse.json({ ok: false, error: "Montant incorrect" }, { status: 400 });
  }

  // Passer la commande à "paid" de façon atomique : si deux IPN arrivent en
  // même temps, un seul obtient la ligne et prolonge l'abonnement.
  const { data: claimed } = await supabaseAdmin
    .from("payment_orders")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("ref_command", refCommand)
    .eq("status", "pending")
    .select("ref_command");

  if (!claimed || claimed.length === 0) {
    return NextResponse.json({ ok: true, alreadyProcessed: true });
  }

  // Renouvellement du même plan encore actif : on prolonge à partir de
  // l'échéance actuelle. Sinon (nouveau plan, ou plan expiré) : à partir de maintenant.
  const { data: uni } = await supabaseAdmin
    .from("universities")
    .select("plan, plan_expires_at")
    .eq("id", order.university_id)
    .single();

  const now = new Date();
  const currentExpiry = uni?.plan_expires_at ? new Date(uni.plan_expires_at) : null;
  const start =
    uni?.plan === plan && currentExpiry && currentExpiry > now ? currentExpiry : now;
  const expiresAt = new Date(start);
  expiresAt.setMonth(expiresAt.getMonth() + PLAN_DURATION_MONTHS);

  const { error: uniError } = await supabaseAdmin
    .from("universities")
    .update({ plan, plan_expires_at: expiresAt.toISOString() })
    .eq("id", order.university_id);

  if (uniError) {
    console.error("[PayTech IPN] Échec mise à jour université", refCommand, uniError);
    Sentry.captureMessage("PayTech : paiement reçu mais plan non activé", {
      level: "error",
      tags: { area: "payment" },
      extra: { refCommand, error: uniError.message },
    });
    // Remettre la commande en attente pour que le prochain IPN réessaie
    await supabaseAdmin
      .from("payment_orders")
      .update({ status: "pending", paid_at: null })
      .eq("ref_command", refCommand);
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
