import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

// Envoie une erreur de test à Sentry pour vérifier la configuration.
// Réservé au superadmin : ouvrir /api/superadmin/sentry-test une fois connecté.
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) {
    return NextResponse.json({ error: "NEXT_PUBLIC_SENTRY_DSN n'est pas configuré" }, { status: 503 });
  }
  throw new Error(`Test Sentry SamaDepot — ${new Date().toISOString()}`);
}
