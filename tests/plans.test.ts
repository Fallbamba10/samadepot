import { describe, expect, it } from "vitest";
import { checkPlanLimit, getPlanLimits } from "@/lib/plans";
import { PLAN_PRICES } from "@/lib/paytech";
import { FakeSupabase } from "./helpers/fake-supabase";

const UNI = "uni-1";
const users = (role: string, n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `${role}-${i}`, university_id: UNI, role }));

function db(plan: string, extra: Record<string, any[]> = {}, usedMb: number | string = 0) {
  return new FakeSupabase({
    universities: [{ id: UNI, plan, used_storage_mb: usedMb, max_storage_gb: 10 }],
    users: [],
    submission_spaces: [],
    ...extra,
  }) as any;
}

describe("getPlanLimits", () => {
  it("donne les limites affichées sur la page tarifs", () => {
    expect(getPlanLimits("free")).toMatchObject({ maxTeachers: 10, maxStudents: 200, maxStorageGb: 3, whatsapp: false });
    expect(getPlanLimits("basic")).toMatchObject({ maxTeachers: 40, maxStudents: 1500, maxStorageGb: 20, whatsapp: true });
    expect(getPlanLimits("premium")).toMatchObject({ maxStorageGb: 50, whatsapp: true });
  });

  it("retombe sur le plan Gratuit pour un plan inconnu", () => {
    expect(getPlanLimits("inexistant")).toEqual(getPlanLimits("free"));
  });

  it("a les mêmes prix que PayTech", () => {
    expect(getPlanLimits("basic").priceFcfa).toBe(PLAN_PRICES.basic.priceFcfa);
    expect(getPlanLimits("premium").priceFcfa).toBe(PLAN_PRICES.premium.priceFcfa);
  });
});

describe("checkPlanLimit", () => {
  it("bloque l'ajout d'un professeur au-delà de la limite du plan", async () => {
    expect((await checkPlanLimit(db("free", { users: users("teacher", 9) }), UNI, "teachers")).allowed).toBe(true);
    expect((await checkPlanLimit(db("free", { users: users("teacher", 10) }), UNI, "teachers")).allowed).toBe(false);
    expect((await checkPlanLimit(db("basic", { users: users("teacher", 10) }), UNI, "teachers")).allowed).toBe(true);
  });

  it("compte uniquement les étudiants de l'université", async () => {
    const others = users("student", 300).map((u) => ({ ...u, university_id: "autre" }));
    expect((await checkPlanLimit(db("free", { users: others }), UNI, "students")).allowed).toBe(true);
    expect((await checkPlanLimit(db("free", { users: users("student", 200) }), UNI, "students")).allowed).toBe(false);
  });

  it("bloque un dépôt qui dépasserait le quota de stockage", async () => {
    const full = 3 * 1024 - 10; // 10 Mo restants sur le plan Gratuit
    expect((await checkPlanLimit(db("free", {}, full), UNI, "storage", 5)).allowed).toBe(true);
    const r = await checkPlanLimit(db("free", {}, full), UNI, "storage", 50);
    expect(r.allowed).toBe(false);
  });

  it("additionne correctement un stockage renvoyé en texte par la base (numeric)", async () => {
    // "3000" + 100 ne doit pas donner "3000100"
    expect((await checkPlanLimit(db("free", {}, "3000"), UNI, "storage", 1)).allowed).toBe(true);
  });

  it("utilise la limite du plan et non la colonne max_storage_gb", async () => {
    // max_storage_gb vaut 10 dans la base, mais le plan Gratuit est limité à 3 Go
    expect((await checkPlanLimit(db("free", {}, 4 * 1024), UNI, "storage", 1)).allowed).toBe(false);
  });
});
