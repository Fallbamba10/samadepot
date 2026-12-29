import { describe, expect, it } from "vitest";
import { createSpaceSchema, createUserSchema, reviewSubmissionSchema } from "@/lib/validation";

const DEMO_UCAD = "00000000-0000-0000-0000-000000000001";

describe("schémas de validation", () => {
  it("accepte les identifiants des universités de démo (zod 4 les refuse avec .uuid())", () => {
    const r = createUserSchema.safeParse({ email: "a@ucad.sn", fullName: "Awa Ba", role: "student", universityId: DEMO_UCAD });
    expect(r.success).toBe(true);
  });

  it("refuse un email invalide", () => {
    const r = createUserSchema.safeParse({ email: "pas-un-email", fullName: "Awa Ba", role: "student", universityId: DEMO_UCAD });
    expect(r.success).toBe(false);
  });

  it("valide un espace de dépôt complet", () => {
    const r = createSpaceSchema.safeParse({
      title: "TP React",
      type: "tp",
      deadline: new Date().toISOString(),
      formatsAllowed: ["pdf", "zip"],
      maxSizeMb: 50,
      classIds: [DEMO_UCAD],
    });
    expect(r.success).toBe(true);
  });

  it("refuse une deadline qui n'est pas au format ISO", () => {
    const r = createSpaceSchema.safeParse({ title: "TP React", type: "tp", deadline: "30/06/2026", formatsAllowed: ["pdf"], maxSizeMb: 50 });
    expect(r.success).toBe(false);
  });

  it("exige une note entre 0 et 20 quand le prof note", () => {
    expect(reviewSubmissionSchema.safeParse({ decision: "grade" }).success).toBe(false);
    expect(reviewSubmissionSchema.safeParse({ decision: "grade", grade: 21 }).success).toBe(false);
    expect(reviewSubmissionSchema.safeParse({ decision: "grade", grade: 15 }).success).toBe(true);
    expect(reviewSubmissionSchema.safeParse({ decision: "validate" }).success).toBe(true);
  });
});
