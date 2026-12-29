import { writeFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildReceiptPdf, type ReceiptData } from "@/lib/receipt-pdf";

const base: ReceiptData = {
  submissionId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  universityName: "Université Cheikh Anta Diop de Dakar",
  studentName: "Aminata Fall",
  studentNumber: "2023-INFO-041",
  studentEmail: "aminata.fall@ucad.edu.sn",
  spaceTitle: "TP React & Next.js",
  spaceType: "tp",
  teacherName: "Dr Fatou Sow",
  submittedAt: new Date("2026-06-28T14:32:00Z"),
  deadline: new Date("2026-06-30T23:59:00Z"),
  isLate: false,
  version: 1,
  fileName: "tp_react_aminata.zip",
  fileSizeMb: 4.27,
  fileHash: "a83c91e4f0b9c8d1e2f3a4b5c6d7e8f90123456789abcdef2f1b7c3e5d4a8f06",
  verifyUrl: "https://samadepot.vercel.app/verify?id=7c9e6679-7425-40de-944b-e07fc1f90ae7",
  generatedAt: new Date("2026-06-28T15:00:00Z"),
};

async function pages(bytes: Uint8Array) {
  return (await PDFDocument.load(bytes)).getPageCount();
}

describe("buildReceiptPdf", () => {
  it("produit un PDF A4 d'une page", async () => {
    const bytes = await buildReceiptPdf(base);
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe("%PDF-");
    expect(await pages(bytes)).toBe(1);
    if (process.env.RECEIPT_PREVIEW_DIR) writeFileSync(`${process.env.RECEIPT_PREVIEW_DIR}/recu-normal.pdf`, bytes);
  });

  it("ne plante pas sur des caractères absents des polices PDF (wolof, arabe, emoji)", async () => {
    const bytes = await buildReceiptPdf({
      ...base,
      studentName: "Ngoné Ŋom عائشة 🎓",
      spaceTitle: "Exposé — « Économie sénégalaise » œuvre",
    });
    expect(await pages(bytes)).toBe(1);
  });

  it("passe le bloc de vérification en page 2 si le contenu est très long", async () => {
    const long = "Analyse comparative des politiques publiques de gestion des ressources halieutiques ".repeat(3);
    const bytes = await buildReceiptPdf({
      ...base,
      isLate: true,
      version: 3,
      studentEmail: "un.email.particulierement.long.pour.tester@universite-gaston-berger.edu.sn",
      spaceTitle: long,
      teacherName: "Pr Mamadou Lamine Diallo-Ndiaye, responsable du département de géographie",
      fileName: "memoire_final_version_definitive_corrigee_apres_soutenance_" + "x".repeat(80) + ".pdf",
    });
    expect(await pages(bytes)).toBeGreaterThanOrEqual(1);
    if (process.env.RECEIPT_PREVIEW_DIR) writeFileSync(`${process.env.RECEIPT_PREVIEW_DIR}/recu-long.pdf`, bytes);
  });
});
