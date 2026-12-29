import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";

/**
 * Vérifie qu'un appel de cron vient bien de Vercel Cron.
 * Vercel envoie « Authorization: Bearer <CRON_SECRET> » quand la variable est définie.
 *
 * CRON_SECRET est obligatoire : sans lui, tout est refusé (sinon n'importe qui pourrait
 * déclencher les rappels, et donc des emails et des messages WhatsApp payants).
 * Renvoie une réponse d'erreur à retourner telle quelle, ou null si l'appel est autorisé.
 */
export function verifyCronRequest(request: Request, cronName: string): NextResponse | null {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    console.error(`[Cron ${cronName}] CRON_SECRET n'est pas configuré : exécution refusée`);
    Sentry.captureMessage(`Cron ${cronName} : CRON_SECRET manquant, exécution refusée`, {
      level: "error",
      tags: { area: "cron", cron: cronName },
    });
    return NextResponse.json(
      { error: "CRON_SECRET n'est pas configuré sur le serveur" },
      { status: 503 }
    );
  }

  const received = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  const authorized = received.length === expected.length && timingSafeEqual(received, expected);

  return authorized ? null : NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
