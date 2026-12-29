import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";
import { normalizePhone } from "@/lib/whatsapp";

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non authentifie" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const fullName = String(body.fullName ?? "").trim();
  const rawPhone = String(body.phone ?? "").trim();
  const whatsappOptIn = body.whatsappOptIn === true;

  if (fullName.length < 2) return NextResponse.json({ error: "Nom trop court" }, { status: 400 });

  // Numéro stocké au format international (+221771234567)
  let phone: string | null = null;
  if (rawPhone) {
    const normalized = normalizePhone(rawPhone);
    if (!normalized) {
      return NextResponse.json(
        { error: "Numéro invalide. Exemple : 77 123 45 67 ou +221 77 123 45 67" },
        { status: 400 }
      );
    }
    phone = `+${normalized}`;
  }
  if (whatsappOptIn && !phone) {
    return NextResponse.json(
      { error: "Renseigne ton numéro pour recevoir les notifications WhatsApp." },
      { status: 400 }
    );
  }

  if (!hasSupabaseAdminConfig()) return NextResponse.json({ data: { updated: true } });

  const supabaseAdmin = createSupabaseAdminClient();
  const update: Record<string, unknown> = { full_name: fullName, phone };

  // Ne toucher au consentement que s'il change (garde la date du premier accord)
  if ("whatsappOptIn" in body) {
    const { data: current } = await supabaseAdmin
      .from("users")
      .select("whatsapp_opt_in")
      .eq("id", user.id)
      .maybeSingle();
    if (current && current.whatsapp_opt_in !== whatsappOptIn) {
      update.whatsapp_opt_in = whatsappOptIn;
      update.whatsapp_opt_in_at = whatsappOptIn ? new Date().toISOString() : null;
    }
  }

  const { error } = await supabaseAdmin.from("users").update(update).eq("id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data: { updated: true, phone } });
}
