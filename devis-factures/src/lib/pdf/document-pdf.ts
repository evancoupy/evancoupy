import "server-only";
import PDFDocument from "pdfkit";
import { SwissQRBill, Table, type PDFRow } from "swissqrbill/pdf";
import { mm2pt } from "swissqrbill/utils";
import type { Client, Company, Document, DocumentLine } from "@/generated/prisma/client";
import { DOC, formatDate } from "@/lib/labels";
import { formatIBAN, isQRIBAN } from "@/lib/swiss";

type DocumentForPdf = Document & { client: Client; lines: DocumentLine[] };

const num = new Intl.NumberFormat("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (cents: number) => num.format(cents / 100);
const qty = (q: number) => new Intl.NumberFormat("de-CH", { maximumFractionDigits: 3 }).format(q);
const street = (p: { address: string; buildingNumber: string | null }) =>
  [p.address, p.buildingNumber].filter(Boolean).join(" ");

/**
 * Génère le PDF (A4) d'un devis ou d'une facture.
 * Facture : section de paiement QR en bas de page. Devis : bloc « Bon pour accord ».
 */
export function generateDocumentPdf(company: Company, invoice: DocumentForPdf): Promise<Buffer> {
  const isInvoice = invoice.type === "INVOICE";
  const t = DOC[invoice.type];
  // Construit d'abord la QR-facture : lève une erreur de validation si les données sont invalides.
  const qrBill = isInvoice ? new SwissQRBill(
    {
      currency: "CHF",
      amount: invoice.totalCents / 100,
      reference: invoice.reference ?? undefined,
      message: `Facture ${invoice.number}`,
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
        name: invoice.client.name,
        address: invoice.client.address,
        buildingNumber: invoice.client.buildingNumber ?? undefined,
        zip: invoice.client.zip,
        city: invoice.client.city,
        country: invoice.client.country,
      },
    },
    { language: "FR" },
  ) : null;

  const doc = new PDFDocument({
    size: "A4",
    margins: { top: mm2pt(15), bottom: mm2pt(15), left: mm2pt(20), right: mm2pt(20) },
    info: { Title: `${t.label} ${invoice.number}`, Author: company.name },
  });
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const left = mm2pt(20);
  const width = doc.page.width - mm2pt(40);

  // Émetteur
  doc.font("Helvetica-Bold").fontSize(14).text(company.name, left, mm2pt(15));
  doc.font("Helvetica").fontSize(9).fillColor("#444");
  doc.text(street(company));
  doc.text(`${company.country === "CH" ? "" : company.country + "-"}${company.zip} ${company.city}`);
  [company.email, company.phone, company.vatNumber].filter(Boolean).forEach((l) => doc.text(l!));

  // Destinataire (position fenêtre d'enveloppe à droite)
  const c = invoice.client;
  doc.fillColor("#000").fontSize(10).text(
    [c.name, street(c), `${c.country === "CH" ? "" : c.country + "-"}${c.zip} ${c.city}`].join("\n"),
    mm2pt(118),
    mm2pt(50),
    { width: mm2pt(72) },
  );

  // Titre & méta
  doc.font("Helvetica-Bold").fontSize(16).text(`${t.label} ${invoice.number}`, left, mm2pt(90));
  if (invoice.title) doc.font("Helvetica").fontSize(11).text(invoice.title);
  doc.moveDown(0.5).font("Helvetica").fontSize(9).fillColor("#444");
  doc.text(`Date : ${formatDate(invoice.issueDate)}`);
  if (invoice.dueDate) doc.text(`${t.dueLabel} : ${formatDate(invoice.dueDate)}`);
  if (isInvoice) doc.text(`${isQRIBAN(company.iban) ? "QR-IBAN" : "IBAN"} : ${formatIBAN(company.iban)}`);
  doc.fillColor("#000").moveDown(1);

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
        { text: "Montant CHF", width: w.total, align: "right" },
      ],
    },
    ...invoice.lines.map((l) => ({
      columns: [
        { text: l.description, width: wDesc },
        { text: qty(l.quantity), width: w.qty, align: "right" as const },
        { text: l.unit ?? "", width: w.unit },
        { text: money(l.unitPriceCents), width: w.price, align: "right" as const },
        { text: `${l.vatRate} %`, width: w.vat, align: "right" as const },
        { text: money(Math.round(l.quantity * l.unitPriceCents)), width: w.total, align: "right" as const },
      ],
    })),
  ];

  // Totaux : TVA par taux (calculée ligne par ligne, comme computeTotals)
  const vatByRate = new Map<number, number>();
  for (const l of invoice.lines) {
    const net = Math.round(l.quantity * l.unitPriceCents);
    vatByRate.set(l.vatRate, (vatByRate.get(l.vatRate) ?? 0) + Math.round((net * l.vatRate) / 100));
  }
  const rounding = invoice.totalCents - invoice.subtotalCents - invoice.vatCents;
  const totalRow = (label: string, value: string, bold = false): PDFRow => ({
    fontName: bold ? "Helvetica-Bold" : "Helvetica",
    borderWidth: 0,
    columns: [
      { text: label, width: width - w.total, align: "right" },
      { text: value, width: w.total, align: "right" },
    ],
  });
  rows.push(totalRow("Sous-total", money(invoice.subtotalCents)));
  for (const [rate, cents] of vatByRate) {
    if (rate > 0) rows.push(totalRow(`TVA ${rate} %`, money(cents)));
  }
  if (rounding !== 0) rows.push(totalRow("Arrondi (0.05)", money(rounding)));
  rows.push(totalRow("Total CHF", money(invoice.totalCents), true));

  new Table({
    rows,
    width,
    fontSize: 9,
    padding: [4, 5],
    borderWidth: [0, 0, 0.5, 0],
    borderColor: "#cccccc",
  }).attachTo(doc, left);

  if (invoice.notes) {
    doc.moveDown(1.5).font("Helvetica").fontSize(9).text(invoice.notes, left, undefined, { width });
  }

  if (qrBill) {
    // Section de paiement QR (nouvelle page automatiquement si la place manque)
    qrBill.attachTo(doc);
  } else {
    // Devis : validité + bloc de signature
    doc.moveDown(2).font("Helvetica").fontSize(9).fillColor("#000");
    if (invoice.dueDate) doc.text(`Offre valable jusqu'au ${formatDate(invoice.dueDate)}.`, left, undefined, { width });
    doc.moveDown(2).font("Helvetica-Bold").text("Bon pour accord", left);
    doc.moveDown(2.5).font("Helvetica").fillColor("#444");
    const y = doc.y;
    doc.moveTo(left, y).lineTo(left + mm2pt(60), y).moveTo(left + mm2pt(90), y).lineTo(left + width, y).strokeColor("#999").stroke();
    doc.text("Lieu et date", left, y + 4).text("Signature", left + mm2pt(90), y + 4);
  }
  doc.end();
  return done;
}
