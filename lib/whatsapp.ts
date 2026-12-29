import * as Sentry from "@sentry/nextjs";
import { getPlanLimits } from "@/lib/plans";
import type { createSupabaseAdminClient } from "@/lib/supabase-admin";

// ============================================================
// Notifications WhatsApp — WhatsApp Business Platform (Cloud API officielle de Meta)
// ============================================================
// Envoi uniquement par modèles (templates) validés par Meta : c'est obligatoire
// pour écrire à quelqu'un en premier. Les modèles sont décrits dans docs/WHATSAPP.md
// et doivent être créés à l'identique dans le WhatsApp Manager.
//
// Un message n'est envoyé que si :
//   1. WhatsApp est configuré (WHATSAPP_PHONE_ID + WHATSAPP_TOKEN)
//   2. le plan de l'université l'inclut (lib/plans.ts → whatsapp)
//   3. l'utilisateur a donné son accord et renseigné un numéro valide
// Un échec d'envoi ne bloque jamais l'action principale (dépôt, notation…).

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

export const WHATSAPP_TEMPLATES = {
  depotRecu: "samadepot_depot_recu",
  travailEvalue: "samadepot_travail_evalue",
  rappelDeadline: "samadepot_rappel_deadline",
} as const;

type TemplateName = (typeof WHATSAPP_TEMPLATES)[keyof typeof WHATSAPP_TEMPLATES];

export function hasWhatsAppConfig() {
  return Boolean(process.env.WHATSAPP_PHONE_ID && process.env.WHATSAPP_TOKEN);
}

/**
 * Normalise un numéro au format international sans « + » (ex : 221771234567).
 * Accepte les numéros sénégalais sans indicatif (77 123 45 67) et les numéros
 * internationaux commençant par + ou 00. Renvoie null si le numéro est invalide.
 */
export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let value = raw.trim().replace(/[\s.\-()]/g, "");
  if (value.startsWith("+")) value = value.slice(1);
  else if (value.startsWith("00")) value = value.slice(2);
  else if (/^(7[05678]|3[03])\d{7}$/.test(value)) value = `221${value}`; // mobile ou fixe sénégalais

  if (!/^\d{8,15}$/.test(value)) return null;
  // Un numéro sénégalais a toujours 9 chiffres après l'indicatif
  if (value.startsWith("221") && !/^221(7[05678]|3[03])\d{7}$/.test(value)) return null;
  return value;
}

// Meta refuse les paramètres avec retours à la ligne, tabulations ou plus de 4 espaces consécutifs
function cleanParam(value: string, max = 200): string {
  const text = value.replace(/[\r\n\t]+/g, " ").replace(/ {4,}/g, "   ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text || "-";
}

async function sendTemplate(opts: {
  to: string;
  template: TemplateName;
  bodyParams: string[];
  /** Fin de l'URL du bouton : le modèle définit « https://<site>/{{1}} » */
  buttonUrlSuffix?: string;
}): Promise<{ ok: true; messageId?: string } | { ok: false; error: string }> {
  const phoneId = process.env.WHATSAPP_PHONE_ID;
  const token = process.env.WHATSAPP_TOKEN;
  if (!phoneId || !token) return { ok: false, error: "WhatsApp non configuré" };

  const version = process.env.WHATSAPP_API_VERSION ?? "v23.0";
  const components: unknown[] = [
    {
      type: "body",
      parameters: opts.bodyParams.map((text) => ({ type: "text", text: cleanParam(text) })),
    },
  ];
  if (opts.buttonUrlSuffix) {
    components.push({
      type: "button",
      sub_type: "url",
      index: "0",
      parameters: [{ type: "text", text: opts.buttonUrlSuffix }],
    });
  }

  try {
    const res = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: opts.to,
        type: "template",
        template: { name: opts.template, language: { code: "fr" }, components },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error = json?.error?.message ?? `HTTP ${res.status}`;
      console.error(`[WhatsApp] ${opts.template} → échec :`, error);
      Sentry.captureMessage(`WhatsApp ${opts.template} : ${error}`, {
        level: "error",
        tags: { area: "whatsapp", template: opts.template, status: String(res.status) },
      });
      return { ok: false, error };
    }
    return { ok: true, messageId: json?.messages?.[0]?.id };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    console.error(`[WhatsApp] ${opts.template} → erreur réseau :`, error);
    Sentry.captureException(err, { tags: { area: "whatsapp", template: opts.template } });
    return { ok: false, error };
  }
}

/** Le plan de l'université inclut-il WhatsApp ? */
export async function universityHasWhatsApp(supabaseAdmin: SupabaseAdmin, universityId: string) {
  const { data } = await supabaseAdmin
    .from("universities")
    .select("plan")
    .eq("id", universityId)
    .maybeSingle();
  return getPlanLimits(data?.plan ?? "free").whatsapp;
}

/**
 * Numéro WhatsApp d'un utilisateur s'il peut recevoir un message, sinon null.
 * Vérifie la configuration, le plan de l'université et l'accord de l'utilisateur.
 */
export async function getWhatsAppRecipient(
  supabaseAdmin: SupabaseAdmin,
  userId: string
): Promise<{ phone: string; firstName: string } | null> {
  if (!hasWhatsAppConfig()) return null;

  const { data: user, error } = await supabaseAdmin
    .from("users")
    .select("full_name,phone,whatsapp_opt_in,university_id")
    .eq("id", userId)
    .maybeSingle();
  if (error || !user?.whatsapp_opt_in) return null;

  const phone = normalizePhone(user.phone);
  if (!phone) return null;
  if (!(await universityHasWhatsApp(supabaseAdmin, user.university_id))) return null;

  return { phone, firstName: firstNameOf(user.full_name) };
}

export function firstNameOf(fullName: string | null | undefined) {
  return (fullName ?? "").trim().split(/\s+/)[0] || "étudiant";
}

function formatDate(date: Date) {
  return date.toLocaleString("fr-FR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Africa/Dakar",
  });
}

// ── Messages ─────────────────────────────────────────────────────────────

/** Récépissé de dépôt (étudiant) */
export function sendDepositReceiptWhatsApp(opts: {
  to: string;
  firstName: string;
  spaceTitle: string;
  submittedAt: Date;
  fileHash: string;
  submissionId: string;
}) {
  return sendTemplate({
    to: opts.to,
    template: WHATSAPP_TEMPLATES.depotRecu,
    bodyParams: [
      opts.firstName,
      opts.spaceTitle,
      formatDate(opts.submittedAt),
      `${opts.fileHash.slice(0, 16)}…`,
    ],
    buttonUrlSuffix: `verify?id=${opts.submissionId}`,
  });
}

/** Travail évalué (étudiant) */
export function sendReviewWhatsApp(opts: {
  to: string;
  firstName: string;
  spaceTitle: string;
  teacherName: string;
  decision: "validate" | "grade" | "return" | "reject";
  grade?: number | null;
  submissionId: string;
}) {
  const outcome = {
    validate: "validé",
    grade: opts.grade != null ? `noté ${opts.grade}/20` : "noté",
    return: "retourné pour corrections",
    reject: "rejeté",
  }[opts.decision];

  return sendTemplate({
    to: opts.to,
    template: WHATSAPP_TEMPLATES.travailEvalue,
    bodyParams: [opts.firstName, opts.spaceTitle, opts.teacherName, outcome],
    buttonUrlSuffix: `submissions/${opts.submissionId}`,
  });
}

/** Rappel de deadline (étudiant qui n'a pas encore déposé) */
export function sendDeadlineReminderWhatsApp(opts: {
  to: string;
  firstName: string;
  spaceTitle: string;
  deadline: Date;
  spaceId: string;
}) {
  return sendTemplate({
    to: opts.to,
    template: WHATSAPP_TEMPLATES.rappelDeadline,
    bodyParams: [opts.firstName, opts.spaceTitle, formatDate(opts.deadline)],
    buttonUrlSuffix: `spaces/${opts.spaceId}/submit`,
  });
}

