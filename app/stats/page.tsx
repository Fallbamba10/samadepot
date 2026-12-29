import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { loadStats } from "@/lib/stats-data";
import { StatsView } from "./stats-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Statistiques — SamaDepot" };

export default async function StatsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "superadmin") redirect("/superadmin");
  if (user.role !== "teacher" && user.role !== "admin") redirect("/dashboard");

  // Toujours filtré côté serveur : un prof ne voit que ses espaces, un admin que son université
  const isAdmin = user.role === "admin";
  const stats = await loadStats(
    createSupabaseAdminClient(),
    isAdmin ? { universityId: user.universityId } : { teacherId: user.id }
  );

  return (
    <AppShell active="Statistiques">
      <StatsView stats={stats} isAdmin={isAdmin} title={isAdmin ? user.universityName : "Mes espaces de dépôt"} />
    </AppShell>
  );
}
