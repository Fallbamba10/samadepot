import { describe, expect, it, vi } from "vitest";

const sentry = { captureMessage: vi.fn(), captureException: vi.fn() };
vi.mock("@sentry/nextjs", () => sentry);

const { verifyCronRequest } = await import("@/lib/cron-auth");

const call = (auth?: string) =>
  verifyCronRequest(
    new Request("http://test/api/cron/x", { headers: auth ? { authorization: auth } : {} }),
    "test"
  );

describe("verifyCronRequest", () => {
  it("refuse tout (503) et alerte Sentry si CRON_SECRET n'est pas configuré", () => {
    vi.stubEnv("CRON_SECRET", "");
    expect(call()?.status).toBe(503);
    expect(call("Bearer ")?.status).toBe(503);
    expect(sentry.captureMessage).toHaveBeenCalled();
  });

  it("refuse un appel sans en-tête (401)", () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    expect(call()?.status).toBe(401);
  });

  it("refuse un mauvais secret (401)", () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    expect(call("Bearer mauvais")?.status).toBe(401);
    expect(call("s3cret")?.status).toBe(401);
  });

  it("accepte l'appel de Vercel Cron avec le bon secret", () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    expect(call("Bearer s3cret")).toBeNull();
  });
});
