import { AppShell } from "@/components/app-shell";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { createSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";
import { hasWhatsAppConfig, universityHasWhatsApp } from "@/lib/whatsapp";
import { ProfileClient } from "./profile-client";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Pré-remplir le téléphone et le choix WhatsApp (sinon un enregistrement effaçait le numéro)
  const supabase = await createSupabaseServerClient();
  const full = await supabase
    .from("users")
    .select("phone,whatsapp_opt_in")
    .eq("id", user.id)
    .maybeSingle();
  let profile: { phone: string | null; whatsapp_opt_in?: boolean | null } | null = full.data;
  if (full.error) {
    // Migration whatsapp_notifications.sql pas encore exécutée : on lit au moins le téléphone
    const fallback = await supabase.from("users").select("phone").eq("id", user.id).maybeSingle();
    profile = fallback.data;
  }

  const whatsappAvailable =
    hasWhatsAppConfig() &&
    hasSupabaseAdminConfig() &&
    (await universityHasWhatsApp(createSupabaseAdminClient(), user.universityId));

  return (
    <AppShell active="Dashboard">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-ink">Mon profil</h1>
        <p className="mt-1 text-sm text-muted">Modifie tes informations personnelles et ton mot de passe.</p>
      </div>
      <ProfileClient
        user={user}
        initialPhone={profile?.phone ?? ""}
        initialWhatsAppOptIn={Boolean((profile as any)?.whatsapp_opt_in)}
        whatsappAvailable={whatsappAvailable}
      />
    </AppShell>
  );
}
