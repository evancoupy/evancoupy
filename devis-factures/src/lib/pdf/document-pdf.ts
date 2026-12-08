import "server-only";
import PDFDocument from "pdfkit";
import { SwissQRBill, Table, type PDFRow } from "swissqrbill/pdf";
import { mm2pt } from "swissqrbill/utils";
import type { Client, Company, Document, DocumentLine, Payment, Reminder } from "@/generated/prisma/client";
import { DOC, formatDate, reminderLabel } from "@/lib/labels";
import { computeTotals, invoiceBalance, lineNet } from "@/lib/money";
import { formatIBAN, isQRIBAN } from "@/lib/swiss";

type DocumentForPdf = Document & {
  client: Client;
  lines: DocumentLine[];
  creditedInvoice?: { number: string; issueDate: Date } | null;
};

const num = new Intl.NumberFormat("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (cents: number) => num.format(cents / 100);
const qty = (q: number) => new Intl.NumberFormat("de-CH", { maximumFractionDigits: 3 }).format(q);
const street = (p: { address: string; buildingNumber: string | null }) =>
  [p.address, p.buildingNumber].filter(Boolean).join(" ");
const locality = (p: { country: string; zip: string; city: string }) =>
  `${p.country === "CH" ? "" : p.country + "-"}${p.zip} ${p.city}`;

const LEFT = mm2pt(20);

function createPdf(title: string, author: string) {
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: mm2pt(15), bottom: mm2pt(15), left: mm2pt(20), right: mm2pt(20) },
    info: { Title: title, Author: author },
  });
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  return { doc, done, width: doc.page.width - mm2pt(40) };
}

/** En-tête : émetteur, destinataire (fenêtre à droite), titre et informations. */
function drawHeader(
  doc: PDFKit.PDFDocument,
  company: Company,
  client: Client,
  title: string,
  subtitle: string | null,
  meta: string[],
) {
  doc.font("Helvetica-Bold").fontSize(14).fillColor("#000").text(company.name, LEFT, mm2pt(15));
  doc.font("Helvetica").fontSize(9).fillColor("#444");
  doc.text(street(company));
  doc.text(locality(company));
  [company.email, company.phone, company.vatNumber].filter(Boolean).forEach((l) => doc.text(l!));

  doc.fillColor("#000").fontSize(10).text([client.name, street(client), locality(client)].join("\n"), mm2pt(118), mm2pt(50), {
    width: mm2pt(72),
  });

  doc.font("Helvetica-Bold").fontSize(16).text(title, LEFT, mm2pt(90));
  if (subtitle) doc.font("Helvetica").fontSize(11).text(subtitle);
  doc.moveDown(0.5).font("Helvetica").fontSize(9).fillColor("#444");
  meta.forEach((m) => doc.text(m));
  doc.fillColor("#000").moveDown(1);
}

function makeQrBill(
  company: Company,
  client: Client,
  amountCents: number,
  currency: string,
  reference: string | null,
  message: string,
) {
  return new SwissQRBill(
    {
      currency: currency as "CHF" | "EUR",
      amount: amountCents / 100,
      reference: reference ?? undefined,
      message,
      creditor: {
        name: company.name,
        address: company.address,
        buildingNumber: company.buildingNumber ?? undefined,
        zip: company.zip,
        city: company.city,
        country: company.country,
        account: company.iban,
      },
      debtor: {
        name: client.name,
        address: client.address,
        buildingNumber: client.buildingNumber ?? undefined,
        zip: client.zip,
        city: client.city,
        country: client.country,
      },
    },
    { language: "FR" },
  );
}

function totalRow(width: number, label: string, value: string, bold = false): PDFRow {
  const wTotal = mm2pt(28);
  return {
    fontName: bold ? "Helvetica-Bold" : "Helvetica",
    borderWidth: 0,
    columns: [
      { text: label, width: width - wTotal, align: "right" },
      { text: value, width: wTotal, align: "right" },
    ],
  };
}

/**
 * Génère le PDF (A4) d'un devis, d'une facture ou d'une note de crédit.
 * Facture : section de paiement QR. Devis : bloc « Bon pour accord ». Note de crédit : mention de la facture.
 */
export function generateDocumentPdf(company: Company, d: DocumentForPdf): Promise<Buffer> {
  const isInvoice = d.type === "INVOICE";
  const t = DOC[d.type];
  // Construit d'abord la QR-facture : lève une erreur de validation si les données sont invalides.
  const qrBill = isInvoice
    ? makeQrBill(company, d.client, d.totalCents, d.currency, d.reference, `Facture ${d.number}`)
    : null;

  const { doc, done, width } = createPdf(`${t.label} ${d.number}`, company.name);
  const meta = [`Date : ${formatDate(d.issueDate)}`];
  if (d.dueDate && d.type !== "CREDIT_NOTE") meta.push(`${t.dueLabel} : ${formatDate(d.dueDate)}`);
  if (d.creditedInvoice) meta.push(`Relative à la facture ${d.creditedInvoice.number} du ${formatDate(d.creditedInvoice.issueDate)}`);
  if (isInvoice) meta.push(`${isQRIBAN(company.iban) ? "QR-IBAN" : "IBAN"} : ${formatIBAN(company.iban)}`);
  drawHeader(doc, company, d.client, `${t.label} ${d.number}`, d.title, meta);

  // Lignes
  const w = { qty: mm2pt(16), unit: mm2pt(16), price: mm2pt(26), vat: mm2pt(16), total: mm2pt(28) };
  const wDesc = width - w.qty - w.unit - w.price - w.vat - w.total;
  const rows: PDFRow[] = [
    {
      header: true,
      fontName: "Helvetica-Bold",
      backgroundColor: "#f2f2f2",
      columns: [
        { text: "Description", width: wDesc },
        { text: "Qté", width: w.qty, align: "right" },
        { text: "Unité", width: w.unit },
        { text: "Prix unit.", width: w.price, align: "right" },
        { text: "TVA", width: w.vat, align: "right" },
        { text: `Montant ${d.currency}`, width: w.total, align: "right" },
      ],
    },
    ...d.lines.map((l) => ({
      columns: [
        { text: l.description, width: wDesc },
        { text: qty(l.quantity), width: w.qty, align: "right" as const },
        { text: l.unit ?? "", width: w.unit },
        { text: money(l.unitPriceCents), width: w.price, align: "right" as const },
        { text: `${l.vatRate} %`, width: w.vat, align: "right" as const },
        { text: money(lineNet(l)), width: w.total, align: "right" as const },
      ],
    })),
  ];

  const totals = computeTotals(d.lines, { discountPercent: d.discountPercent, currency: d.currency });
  if (totals.discountCents > 0) {
    rows.push(totalRow(width, "Montant brut", money(totals.grossCents)));
    rows.push(totalRow(width, `Rabais ${d.discountPercent} %`, `-${money(totals.discountCents)}`));
  }
  rows.push(totalRow(width, "Sous-total HT", money(d.subtotalCents)));
  for (const r of totals.vatByRate) {
    if (r.rate > 0) rows.push(totalRow(width, `TVA ${r.rate} % (sur ${money(r.baseCents)})`, money(r.vatCents)));
  }
  if (totals.roundingCents !== 0) rows.push(totalRow(width, "Arrondi (0.05)", money(totals.roundingCents)));
  rows.push(totalRow(width, d.type === "CREDIT_NOTE" ? `Total crédité ${d.currency}` : `Total ${d.currency}`, money(d.totalCents), true));

  new Table({ rows, width, fontSize: 9, padding: [4, 5], borderWidth: [0, 0, 0.5, 0], borderColor: "#cccccc" }).attachTo(doc, LEFT);

  if (d.notes) doc.moveDown(1.5).font("Helvetica").fontSize(9).text(d.notes, LEFT, undefined, { width });

  if (qrBill) {
    qrBill.attachTo(doc); // nouvelle page automatiquement si la place manque
  } else if (d.type === "CREDIT_NOTE") {
    doc.moveDown(2).font("Helvetica").fontSize(9).fillColor("#000");
    doc.text(
      `Ce montant est porté en déduction de la facture ${d.creditedInvoice?.number ?? ""}. ` +
        "S'il a déjà été payé, il vous sera remboursé.",
      LEFT,
      undefined,
      { width },
    );
  } else {
    // Devis : validité + bloc de signature
    doc.moveDown(2).font("Helvetica").fontSize(9).fillColor("#000");
    if (d.dueDate) doc.text(`Offre valable jusqu'au ${formatDate(d.dueDate)}.`, LEFT, undefined, { width });
    doc.moveDown(2).font("Helvetica-Bold").text("Bon pour accord", LEFT);
    doc.moveDown(2.5).font("Helvetica").fillColor("#444");
    const y = doc.y;
    doc.moveTo(LEFT, y).lineTo(LEFT + mm2pt(60), y).moveTo(LEFT + mm2pt(90), y).lineTo(LEFT + width, y).strokeColor("#999").stroke();
    doc.text("Lieu et date", LEFT, y + 4).text("Signature", LEFT + mm2pt(90), y + 4);
  }
  doc.end();
  return done;
}

type InvoiceForReminder = Document & {
  client: Client;
  payments: Payment[];
  reminders: Reminder[];
  creditNotes: { totalCents: number; issueDate: Date }[];
};

/** PDF d'un rappel : récapitulatif du solde (paiements, crédits, frais) + QR-facture du solde. */
export function generateReminderPdf(company: Company, inv: InvoiceForReminder, reminder: Reminder): Promise<Buffer> {
  // État du compte à la date du rappel
  const balance = invoiceBalance({
    totalCents: inv.totalCents,
    payments: inv.payments.filter((p) => p.date <= reminder.date),
    creditNotes: inv.creditNotes.filter((c) => c.issueDate <= reminder.date),
    reminders: inv.reminders.filter((r) => r.level <= reminder.level),
  });
  const label = reminderLabel(reminder.level);
  const qrBill =
    balance.openCents > 0
      ? makeQrBill(company, inv.client, balance.openCents, inv.currency, inv.reference, `Facture ${inv.number} - ${label}`)
      : null;

  const { doc, done, width } = createPdf(`${label} - Facture ${inv.number}`, company.name);
  drawHeader(doc, company, inv.client, `${label[0].toUpperCase()}${label.slice(1)}`, `Facture ${inv.number}`, [
    `Date : ${formatDate(reminder.date)}`,
    `Facture du ${formatDate(inv.issueDate)}, échue le ${formatDate(inv.dueDate)}`,
  ]);

  doc.font("Helvetica").fontSize(10).text(
    "Sauf erreur de notre part, la facture mentionnée ci-dessus n'a pas encore été réglée entièrement. " +
      `Nous vous prions de bien vouloir verser le solde ci-dessous d'ici le ${formatDate(reminder.dueDate)}.`,
    LEFT,
    undefined,
    { width },
  );
  if (reminder.level >= 3) {
    doc.moveDown(0.5).text(
      "Sans paiement dans ce délai, nous nous verrons contraints d'engager une procédure de recouvrement.",
      { width },
    );
  }
  doc.text("Si vous avez réglé ce montant entre-temps, veuillez ne pas tenir compte de ce rappel.", { width });
  doc.moveDown(1);

  const cur = inv.currency;
  const rows: PDFRow[] = [totalRow(width, `Montant de la facture ${inv.number}`, `${cur} ${money(inv.totalCents)}`)];
  if (balance.paidCents > 0) rows.push(totalRow(width, "Paiements reçus", `- ${money(balance.paidCents)}`));
  if (balance.creditedCents > 0) rows.push(totalRow(width, "Notes de crédit", `- ${money(balance.creditedCents)}`));
  if (balance.feesCents > 0) rows.push(totalRow(width, "Frais de rappel", `+ ${money(balance.feesCents)}`));
  rows.push(totalRow(width, "Solde dû", `${cur} ${money(Math.max(balance.openCents, 0))}`, true));
  new Table({ rows, width, fontSize: 10, padding: [4, 5], borderWidth: [0, 0, 0.5, 0], borderColor: "#cccccc" }).attachTo(doc, LEFT);

  if (qrBill) qrBill.attachTo(doc);
  doc.end();
  return done;
}
