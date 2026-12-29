import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeSupabase } from "./helpers/fake-supabase";

let db: FakeSupabase;
let currentUser: any = null;
vi.mock("@/lib/supabase-admin", () => ({ createSupabaseAdminClient: () => db }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: async () => currentUser }));

const { GET } = await import("@/app/api/submissions/[id]/receipt/route");

const SUB = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const UNI = "uni-ucad";
const user = (id: string, role: string, universityId = UNI) => ({ id, role, universityId, fullName: id, email: `${id}@x.sn`, universityName: "UCAD" });
const get = (id = SUB) => GET(new Request(`http://test/api/submissions/${id}/receipt`), { params: Promise.resolve({ id }) });

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://samadepot.vercel.app");
  currentUser = null;
  db = new FakeSupabase({
    submissions: [{
      id: SUB, student_id: "etu-1", university_id: UNI, space_id: "esp-1",
      file_name: "tp.zip", file_size_mb: 2.5, file_hash: "a".repeat(64),
      submitted_at: "2026-06-28T14:32:00Z", is_late: false, version: 1,
    }],
    submission_spaces: [{ id: "esp-1", title: "TP React", type: "tp", deadline: "2026-06-30T23:59:00Z", teacher_id: "prof-1" }],
    users: [
      { id: "etu-1", full_name: "Aminata Fall", email: "aminata@ucad.sn", student_number: "2023-041" },
      { id: "prof-1", full_name: "Dr Sow" },
    ],
    universities: [{ id: UNI, name: "UCAD" }],
  });
});

describe("GET /api/submissions/[id]/receipt", () => {
  it("demande d'être connecté", async () => {
    expect((await get()).status).toBe(401);
  });

  it("renvoie 404 pour un dépôt inconnu", async () => {
    currentUser = user("etu-1", "student");
    expect((await get("inconnu")).status).toBe(404);
  });

  it.each([
    ["l'étudiant qui a déposé", user("etu-1", "student")],
    ["le prof de l'espace", user("prof-1", "teacher")],
    ["l'admin de l'université", user("admin-1", "admin")],
    ["le superadmin", user("super", "superadmin", "autre-uni")],
  ])("donne le PDF à %s", async (_label, u) => {
    currentUser = u;
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toContain("recepisse-samadepot-7c9e6679.pdf");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  });

  it.each([
    ["un autre étudiant", user("etu-2", "student")],
    ["un autre prof", user("prof-2", "teacher")],
    ["l'admin d'une autre université", user("admin-2", "admin", "uni-ugb")],
  ])("refuse le PDF à %s", async (_label, u) => {
    currentUser = u;
    expect((await get()).status).toBe(403);
  });
});
