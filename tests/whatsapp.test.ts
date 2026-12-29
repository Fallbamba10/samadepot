import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeSupabase } from "./helpers/fake-supabase";

vi.mock("@sentry/nextjs", () => ({ captureMessage: vi.fn(), captureException: vi.fn() }));

const wa = await import("@/lib/whatsapp");

describe("normalizePhone", () => {
  it.each([
    ["77 123 45 67", "221771234567"],
    ["+221 77 123 45 67", "221771234567"],
    ["00221771234567", "221771234567"],
    ["221771234567", "221771234567"],
    ["78-123-45-67", "221781234567"],
    ["(76) 123.45.67", "221761234567"],
    ["33 821 00 00", "221338210000"],
    ["+33 6 12 34 56 78", "33612345678"],
  ])("%s → %s", (input, expected) => {
    expect(wa.normalizePhone(input)).toBe(expected);
  });

  it.each(["", null, undefined, "12345", "77 123 45", "+221 12 345 67 89", "abc"])("refuse %s", (input) => {
    expect(wa.normalizePhone(input as any)).toBeNull();
  });
});

describe("getWhatsAppRecipient", () => {
  const STUDENT = "etu-1";
  const UNI = "uni-1";

  function db(user: Record<string, any> = {}, plan = "basic") {
    return new FakeSupabase({
      users: [{ id: STUDENT, full_name: "Aminata Fall", phone: "+221771234567", whatsapp_opt_in: true, university_id: UNI, ...user }],
      universities: [{ id: UNI, plan }],
    }) as any;
  }

  beforeEach(() => {
    vi.stubEnv("WHATSAPP_PHONE_ID", "123");
    vi.stubEnv("WHATSAPP_TOKEN", "jeton");
  });

  it("renvoie le numéro et le prénom quand tout est réuni", async () => {
    expect(await wa.getWhatsAppRecipient(db(), STUDENT)).toEqual({ phone: "221771234567", firstName: "Aminata" });
  });

  it("n'envoie rien si WhatsApp n'est pas configuré", async () => {
    vi.stubEnv("WHATSAPP_TOKEN", "");
    expect(await wa.getWhatsAppRecipient(db(), STUDENT)).toBeNull();
  });

  it("n'envoie rien sans l'accord de l'étudiant", async () => {
    expect(await wa.getWhatsAppRecipient(db({ whatsapp_opt_in: false }), STUDENT)).toBeNull();
  });

  it("n'envoie rien sur le plan Gratuit", async () => {
    expect(await wa.getWhatsAppRecipient(db({}, "free"), STUDENT)).toBeNull();
  });

  it("n'envoie rien avec un numéro invalide", async () => {
    expect(await wa.getWhatsAppRecipient(db({ phone: "12345" }), STUDENT)).toBeNull();
  });
});

describe("envoi des modèles", () => {
  beforeEach(() => {
    vi.stubEnv("WHATSAPP_PHONE_ID", "PHONE123");
    vi.stubEnv("WHATSAPP_TOKEN", "jeton");
    vi.stubEnv("WHATSAPP_API_VERSION", "v23.0");
  });

  function mockFetch(status = 200, body: any = { messages: [{ id: "wamid.1" }] }) {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("envoie le récépissé au format attendu par Meta", async () => {
    const fetchMock = mockFetch();
    const res = await wa.sendDepositReceiptWhatsApp({
      to: "221771234567",
      firstName: "Aminata",
      spaceTitle: "TP\nReact     & Next.js",
      submittedAt: new Date("2026-06-28T14:32:00Z"),
      fileHash: "a83c91e4f0b9c8d1a83c91e4f0b9c8d1",
      submissionId: "sub-1",
    });
    expect(res).toEqual({ ok: true, messageId: "wamid.1" });

    const [url, init] = fetchMock.mock.calls[0] as any;
    expect(url).toBe("https://graph.facebook.com/v23.0/PHONE123/messages");
    expect(init.headers.Authorization).toBe("Bearer jeton");

    const body = JSON.parse(init.body);
    expect(body.template.name).toBe("samadepot_depot_recu");
    expect(body.template.language.code).toBe("fr");
    const params = body.template.components[0].parameters.map((p: any) => p.text);
    expect(params).toHaveLength(4);
    expect(params[1]).toBe("TP React   & Next.js"); // pas de retour à la ligne ni 4 espaces consécutifs (refusés par Meta)
    expect(params[2]).toContain("2026");
    expect(params[3]).toBe("a83c91e4f0b9c8d1…");
    expect(body.template.components[1]).toMatchObject({ type: "button", sub_type: "url", parameters: [{ text: "verify?id=sub-1" }] });
  });

  it("décrit la décision du prof dans le message d'évaluation", async () => {
    const fetchMock = mockFetch();
    await wa.sendReviewWhatsApp({ to: "221771234567", firstName: "Awa", spaceTitle: "TP", teacherName: "Dr Sow", decision: "grade", grade: 15, submissionId: "s" });
    const body = JSON.parse((fetchMock.mock.calls[0] as any)[1].body);
    expect(body.template.name).toBe("samadepot_travail_evalue");
    expect(body.template.components[0].parameters[3].text).toBe("noté 15/20");
  });

  it("renvoie l'erreur de Meta sans lever d'exception", async () => {
    mockFetch(400, { error: { message: "Template name does not exist" } });
    const res = await wa.sendDeadlineReminderWhatsApp({ to: "221771234567", firstName: "Awa", spaceTitle: "TP", deadline: new Date(), spaceId: "sp" });
    expect(res).toEqual({ ok: false, error: "Template name does not exist" });
  });

  it("ne lève pas d'exception si le réseau tombe", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNRESET"); }));
    const res = await wa.sendDeadlineReminderWhatsApp({ to: "221771234567", firstName: "Awa", spaceTitle: "TP", deadline: new Date(), spaceId: "sp" });
    expect(res).toEqual({ ok: false, error: "ECONNRESET" });
  });
});
