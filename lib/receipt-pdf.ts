import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";

// ============================================================
// Récépissé de dépôt en PDF (A4), généré côté serveur
// ============================================================

export type ReceiptData = {
  submissionId: string;
  universityName: string;
  studentName: string;
  studentNumber?: string | null;
  studentEmail?: string | null;
  spaceTitle: string;
  spaceType?: string | null;
  teacherName?: string | null;
  submittedAt: Date;
  deadline?: Date | null;
  isLate: boolean;
  version: number;
  fileName: string;
  fileSizeMb: number;
  fileHash: string;
  verifyUrl: string;
  generatedAt?: Date;
};

const BRAND = rgb(0x14 / 255, 0x68 / 255, 0x3c / 255);
const BRAND_LIGHT = rgb(0xea / 255, 0xf8 / 255, 0xf0 / 255);
const INK = rgb(0x0f / 255, 0x17 / 255, 0x2a / 255);
const MUTED = rgb(0x64 / 255, 0x74 / 255, 0x8b / 255);
const LINE = rgb(0xe2 / 255, 0xe8 / 255, 0xf0 / 255);
const LATE = rgb(0xbe / 255, 0x32 / 255, 0x36 / 255);

const TYPE_LABEL: Record<string, string> = {
  devoir: "Devoir",
  examen: "Examen",
  tp: "Travaux pratiques",
  rapport_stage: "Rapport de stage",
  pfe: "Projet de fin d'études",
  memoire: "Mémoire",
  expose: "Exposé",
  projet: "Projet",
  rapport: "Rapport",
  autre: "Autre",
};

export function formatDakar(date: Date) {
  return date.toLocaleString("fr-FR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Africa/Dakar",
  });
}

/**
 * Les polices standard du PDF ne couvrent que l'alphabet latin occidental (WinAnsi).
 * Les caractères absents (ex : ŋ en wolof, écritures non latines) sont remplacés
 * pour que la génération n'échoue jamais.
 */
function safeText(font: PDFFont, text: string) {
  let out = "";
  for (const char of text.normalize("NFC")) {
    try {
      font.encodeText(char);
      out += char;
    } catch {
      const base = char.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      try {
        font.encodeText(base);
        out += base;
      } catch {
        out += "?";
      }
    }
  }
  return out;
}

/** Découpe un texte en lignes qui tiennent dans la largeur donnée (coupe aussi les mots trop longs) */
function wrap(font: PDFFont, text: string, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  const fits = (t: string) => font.widthOfTextAtSize(t, size) <= maxWidth;

  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (fits(candidate)) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    // Mot plus long que la ligne (nom de fichier, empreinte) : on le coupe
    let rest = word;
    while (!fits(rest)) {
      let cut = rest.length - 1;
      while (cut > 1 && !fits(rest.slice(0, cut))) cut--;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    line = rest;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

/** Comme wrap, limité à maxLines : la dernière ligne se termine par « … » si le texte est tronqué */
function wrapClamp(font: PDFFont, text: string, size: number, maxWidth: number, maxLines: number): string[] {
  const lines = wrap(font, text, size, maxWidth);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last.length > 1 && font.widthOfTextAtSize(`${last}…`, size) > maxWidth) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last.trimEnd()}…`;
  return kept;
}

export async function buildReceiptPdf(data: ReceiptData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Récépissé de dépôt ${data.submissionId}`);
  pdf.setAuthor("SamaDepot");
  pdf.setSubject(`Dépôt de ${data.studentName} — ${data.spaceTitle}`);
  pdf.setCreator("SamaDepot");
  pdf.setProducer("SamaDepot");
  pdf.setCreationDate(data.generatedAt ?? new Date());

  const page = pdf.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const mono = await pdf.embedFont(StandardFonts.Courier);

  const M = 48; // marge
  const contentWidth = width - 2 * M;

  const text = (
    p: PDFPage,
    value: string,
    x: number,
    y: number,
    opts: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb> } = {}
  ) => {
    const font = opts.font ?? regular;
    p.drawText(safeText(font, value), { x, y, font, size: opts.size ?? 10, color: opts.color ?? INK });
  };

  // ── En-tête ──────────────────────────────────────────────
  page.drawRectangle({ x: 0, y: height - 96, width, height: 96, color: BRAND });
  text(page, "SamaDepot", M, height - 48, { font: bold, size: 22, color: rgb(1, 1, 1) });
  text(page, "Récépissé numérique de dépôt", M, height - 70, { size: 11, color: rgb(0.83, 0.94, 0.87) });
  const uni = safeText(regular, data.universityName);
  const uniSize = 10;
  const uniLines = wrapClamp(regular, uni, uniSize, 220, 2);
  uniLines.forEach((l, i) => {
    const w = regular.widthOfTextAtSize(l, uniSize);
    text(page, l, width - M - w, height - 48 - i * 14, { size: uniSize, color: rgb(1, 1, 1) });
  });

  // ── Titre ────────────────────────────────────────────────
  let y = height - 140;
  text(page, "Dépôt n°", M, y, { size: 10, color: MUTED });
  text(page, data.submissionId, M, y - 18, { font: mono, size: 12 });

  // Pastille « à l'heure / en retard »
  const badge = data.isLate ? "Déposé en retard" : "Déposé dans les délais";
  const badgeSize = 10;
  const badgeW = bold.widthOfTextAtSize(safeText(bold, badge), badgeSize) + 20;
  page.drawRectangle({
    x: width - M - badgeW,
    y: y - 22,
    width: badgeW,
    height: 24,
    color: data.isLate ? rgb(1, 0.94, 0.93) : BRAND_LIGHT,
    borderColor: data.isLate ? LATE : BRAND,
    borderWidth: 0.8,
  });
  text(page, badge, width - M - badgeW + 10, y - 14, { font: bold, size: badgeSize, color: data.isLate ? LATE : BRAND });

  // ── Informations ─────────────────────────────────────────
  y -= 52;
  const rows: [string, string][] = [
    ["Étudiant", data.studentName],
    ["N° étudiant", data.studentNumber || "Non renseigné"],
    ["Email", data.studentEmail || "Non renseigné"],
    ["Travail", data.spaceTitle],
    ["Type", TYPE_LABEL[data.spaceType ?? ""] ?? data.spaceType ?? "Dépôt"],
    ["Professeur", data.teacherName || "Non renseigné"],
    ["Date de dépôt", `${formatDakar(data.submittedAt)} (heure de Dakar)`],
    ["Date limite", data.deadline ? formatDakar(data.deadline) : "Non renseignée"],
    ["Version", `Version ${data.version}`],
    ["Fichier", data.fileName],
    ["Taille", `${data.fileSizeMb.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} Mo`],
  ];

  const labelW = 120;
  const valueW = contentWidth - labelW - 16;
  const rowSize = 10.5;
  page.drawLine({ start: { x: M, y: y + 8 }, end: { x: width - M, y: y + 8 }, thickness: 0.8, color: LINE });
  for (const [label, value] of rows) {
    const lines = wrapClamp(bold, safeText(bold, value), rowSize, valueW, 3);
    text(page, label, M, y - 8, { size: 9.5, color: MUTED });
    lines.forEach((l, i) => text(page, l, M + labelW + 16, y - 8 - i * 14, { font: bold, size: rowSize }));
    y -= 14 * lines.length + 14;
    page.drawLine({ start: { x: M, y: y + 8 }, end: { x: width - M, y: y + 8 }, thickness: 0.5, color: LINE });
  }

  // ── Empreinte SHA-256 ────────────────────────────────────
  y -= 18;
  text(page, "Empreinte SHA-256 du fichier", M, y, { font: bold, size: 10.5 });
  y -= 12;
  const hashLines = wrap(mono, data.fileHash, 10, contentWidth - 24);
  const boxH = hashLines.length * 14 + 18;
  page.drawRectangle({ x: M, y: y - boxH, width: contentWidth, height: boxH, color: rgb(0.97, 0.98, 0.99), borderColor: LINE, borderWidth: 0.8 });
  hashLines.forEach((l, i) => text(page, l, M + 12, y - 20 - i * 14, { font: mono, size: 10 }));
  y -= boxH + 10;
  for (const l of wrap(regular, "Cette empreinte identifie le fichier de façon unique : la moindre modification du fichier donnerait une empreinte différente.", 9, contentWidth)) {
    text(page, l, M, y - 4, { size: 9, color: MUTED });
    y -= 12;
  }

  // ── Vérification (QR code) ───────────────────────────────
  const qrSize = 104;
  const qrPng = await QRCode.toBuffer(data.verifyUrl, { type: "png", margin: 1, width: 312, errorCorrectionLevel: "M" });
  const qr = await pdf.embedPng(qrPng);
  const FOOTER_TOP = 86;
  let qrPage = page;
  let blockTop = Math.min(y - 20, 250);
  if (blockTop - qrSize - 24 < FOOTER_TOP) {
    // Contenu trop long (titre, nom de fichier…) : le bloc de vérification passe en page 2
    qrPage = pdf.addPage([width, height]);
    text(qrPage, `SamaDepot — Récépissé de dépôt n° ${data.submissionId} (suite)`, M, height - M, { font: bold, size: 10, color: MUTED });
    blockTop = height - M - 24;
  }
  const page2 = qrPage;
  page2.drawRectangle({ x: M, y: blockTop - qrSize - 24, width: contentWidth, height: qrSize + 24, color: BRAND_LIGHT });
  page2.drawImage(qr, { x: M + 12, y: blockTop - qrSize - 12, width: qrSize, height: qrSize });
  const tx = M + qrSize + 32;
  const tw = contentWidth - qrSize - 44;
  text(page2, "Vérifier l'authenticité de ce récépissé", tx, blockTop - 30, { font: bold, size: 12, color: BRAND });
  let ty = blockTop - 50;
  for (const l of wrap(regular, "Scannez le QR code ou ouvrez le lien ci-dessous. Toute personne peut vérifier ce dépôt sans compte SamaDepot.", 9.5, tw)) {
    text(page2, l, tx, ty, { size: 9.5 });
    ty -= 13;
  }
  ty -= 4;
  for (const l of wrap(mono, data.verifyUrl, 8.5, tw).slice(0, 3)) {
    text(page2, l, tx, ty, { font: mono, size: 8.5, color: BRAND });
    ty -= 11;
  }

  // ── Pied de page (sur chaque page) ───────────────────────
  for (const p of pdf.getPages()) {
    p.drawLine({ start: { x: M, y: 74 }, end: { x: width - M, y: 74 }, thickness: 0.5, color: LINE });
    let fy = 60;
    for (const l of wrap(regular, "Ce récépissé atteste que le fichier décrit ci-dessus a été reçu par SamaDepot à la date et à l'heure indiquées. Il ne préjuge pas de l'évaluation du travail.", 8.5, contentWidth)) {
      text(p, l, M, fy, { size: 8.5, color: MUTED });
      fy -= 11;
    }
    text(p, `Document généré le ${formatDakar(data.generatedAt ?? new Date())}`, M, fy - 4, { size: 8.5, color: MUTED });
  }

  return pdf.save();
}
