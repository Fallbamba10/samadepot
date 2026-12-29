import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeSupabase } from "./helpers/fake-supabase";

let db: FakeSupabase;
vi.mock("@/lib/supabase-admin", () => ({
  createSupabaseAdminClient: () => db,
  hasSupabaseAdminConfig: () => true,
}));
vi.mock("@sentry/nextjs", () => ({ captureMessage: vi.fn(), captureException: vi.fn() }));

const { POST } = await import("@/app/api/payment/webhook/route");
const { verifyWebhookSignature } = await import("@/lib/paytech");

const KEY = "cle-api-test";
const SECRET = "secret-api-test";
const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const UNI = "00000000-0000-0000-0000-000000000001";
const DAY = 24 * 60 * 60 * 1000;

function ipn(fields: Record<string, string | number>, signed = true) {
  const form = new FormData();
  const all = {
    type_event: "sale_complete",
    ref_command: "SD-TEST-1",
    item_price: 15000,
    ...(signed ? { api_key_sha256: sha(KEY), api_secret_sha256: sha(SECRET) } : {}),
    ...fields,
  };
  for (const [k, v] of Object.entries(all)) form.set(k, String(v));
  return POST(new Request("http://test/api/payment/webhook", { method: "POST", body: form }) as any);
}

function seed(opts: { order?: Record<string, any>; uni?: Record<string, any> } = {}) {
  db = new FakeSupabase({
    payment_orders: [
      { ref_command: "SD-TEST-1", university_id: UNI, plan: "basic", amount_fcfa: 15000, status: "pending", ...opts.order },
    ],
    universities: [{ id: UNI, plan: "free", plan_expires_at: null, ...opts.uni }],
  });
}
const order = () => db.tables.payment_orders[0];
const uni = () => db.tables.universities[0];

beforeEach(() => {
  vi.stubEnv("PAYTECH_API_KEY", KEY);
  vi.stubEnv("PAYTECH_API_SECRET", SECRET);
  seed();
});

describe("verifyWebhookSignature", () => {
  it("accepte les bons hash", () => {
    expect(verifyWebhookSignature({ api_key_sha256: sha(KEY), api_secret_sha256: sha(SECRET) })).toBe(true);
  });

  it("refuse un mauvais hash", () => {
    expect(verifyWebhookSignature({ api_key_sha256: sha("autre"), api_secret_sha256: sha(SECRET) })).toBe(false);
  });

  it("refuse tout si les clés PayTech ne sont pas configurées (hash de chaîne vide)", () => {
    vi.stubEnv("PAYTECH_API_KEY", "");
    vi.stubEnv("PAYTECH_API_SECRET", "");
    expect(verifyWebhookSignature({ api_key_sha256: sha(""), api_secret_sha256: sha("") })).toBe(false);
  });

  it("refuse des hash absents", () => {
    expect(verifyWebhookSignature({ api_key_sha256: null, api_secret_sha256: null })).toBe(false);
  });
});

describe("POST /api/payment/webhook", () => {
  it("rejette un IPN non signé sans rien modifier", async () => {
    const res = await ipn({}, false);
    expect(res.status).toBe(401);
    expect(uni().plan).toBe("free");
    expect(order().status).toBe("pending");
  });

  it("rejette une commande inconnue", async () => {
    const res = await ipn({ ref_command: "SD-INCONNUE" });
    expect(res.status).toBe(404);
    expect(uni().plan).toBe("free");
  });

  it("active le plan de la commande pour 1 mois", async () => {
    const before = Date.now();
    const res = await ipn({});
    expect(res.status).toBe(200);
    expect(order().status).toBe("paid");
    expect(uni().plan).toBe("basic");

    const expires = new Date(uni().plan_expires_at).getTime();
    expect(expires - before).toBeGreaterThan(27 * DAY);
    expect(expires - before).toBeLessThan(32 * DAY);
  });

  it("ignore le plan et l'université envoyés dans custom_field", async () => {
    await ipn({ custom_field: JSON.stringify({ university_id: "autre-universite", plan: "premium" }) });
    expect(uni().plan).toBe("basic");
    expect(db.tables.universities).toHaveLength(1);
  });

  it("refuse un montant inférieur à celui de la commande", async () => {
    const res = await ipn({ item_price: 100 });
    expect(res.status).toBe(400);
    expect(uni().plan).toBe("free");
    expect(order().status).toBe("pending");
  });

  it("ne traite pas deux fois la même commande", async () => {
    await ipn({});
    const firstExpiry = uni().plan_expires_at;
    const res = await ipn({});
    expect(await res.json()).toMatchObject({ ok: true, alreadyProcessed: true });
    expect(uni().plan_expires_at).toBe(firstExpiry);
  });

  it("marque la commande annulée quand le paiement n'aboutit pas", async () => {
    const res = await ipn({ type_event: "sale_canceled" });
    expect(res.status).toBe(200);
    expect(order().status).toBe("cancelled");
    expect(uni().plan).toBe("free");
  });

  it("prolonge depuis l'échéance actuelle pour un renouvellement du même plan", async () => {
    const currentExpiry = new Date(Date.now() + 10 * DAY);
    seed({ uni: { plan: "basic", plan_expires_at: currentExpiry.toISOString() } });
    await ipn({});
    const expires = new Date(uni().plan_expires_at).getTime();
    expect(expires - currentExpiry.getTime()).toBeGreaterThan(27 * DAY);
  });

  it("repart d'aujourd'hui pour un changement de plan", async () => {
    seed({
      order: { plan: "premium", amount_fcfa: 35000 },
      uni: { plan: "basic", plan_expires_at: new Date(Date.now() + 10 * DAY).toISOString() },
    });
    await ipn({ item_price: 35000 });
    expect(uni().plan).toBe("premium");
    const expires = new Date(uni().plan_expires_at).getTime();
    expect(expires - Date.now()).toBeLessThan(32 * DAY);
  });

  it("remet la commande en attente si l'activation du plan échoue", async () => {
    db.failures["universities.update"] = "panne base";
    const res = await ipn({});
    expect(res.status).toBe(500);
    expect(order().status).toBe("pending");
  });
});
