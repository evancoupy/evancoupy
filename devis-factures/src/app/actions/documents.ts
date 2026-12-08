"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { canDeleteInvoice, nextNumber, refreshInvoiceStatus, withUniqueNumber } from "@/lib/documents";
import { addDays, DOC, isEditable, parseNumber, todayUTC } from "@/lib/labels";
import { computeTotals, invoiceBalance, toCents } from "@/lib/money";
import { makeReference } from "@/lib/swiss";
import type { DocumentStatus } from "@/generated/prisma/enums";
import { formValues, type FormState } from "./types";

const lineSchema = z.object({
  description: z.string().trim().min(1, "Chaque ligne doit avoir une description").max(500),
  quantity: z.coerce.number().positive("La quantité doit être positive"),
  unit: z.string().trim().max(20).optional(),
  unitPrice: z.coerce.number().min(0, "Le prix doit être positif ou nul"),
  vatRate: z.coerce.number().min(0).max(100),
});

const documentSchema = z
  .object({
    type: z.enum(["QUOTE", "INVOICE", "CREDIT_NOTE"]),
    clientId: z.string().min(1, "Choisissez un client"),
    creditedInvoiceId: z.string().optional(),
    title: z.string().trim().max(120).optional(),
    issueDate: z.iso.date("Date invalide"),
    dueDate: z.union([z.iso.date("Date d'échéance / de validité invalide"), z.literal("")]).optional(),
    currency: z.enum(["CHF", "EUR"]).default("CHF"),
    exchangeRate: z.string().optional(),
    discountPercent: z.coerce.number().min(0, "Rabais invalide").max(100, "Rabais invalide").default(0),
    notes: z.string().trim().max(2000).optional(),
    lines: z
      .string()
      .transform((s, ctx) => {
        try {
          return JSON.parse(s) as unknown;
        } catch {
          ctx.addIssue({ code: "custom", message: "Lignes invalides" });
          return z.NEVER;
        }
      })
      .pipe(z.array(lineSchema).min(1, "Ajoutez au moins une ligne")),
  })
  .superRefine((d, ctx) => {
    if (d.type !== "CREDIT_NOTE" && !d.dueDate) {
      ctx.addIssue({ code: "custom", message: "Date d'échéance / de validité requise" });
    }
    if (d.currency === "EUR" && d.type !== "CREDIT_NOTE") {
      const rate = Number(d.exchangeRate?.replace(",", "."));
      if (!(rate > 0)) ctx.addIssue({ code: "custom", message: "Indiquez le taux de change (CHF pour 1 EUR)" });
    }
  });

function revalidateDocs() {
  for (const p of ["/devis", "/factures", "/notes-de-credit", "/dashboard", "/clients", "/tva"]) revalidatePath(p);
}

function toLines(lines: z.infer<typeof lineSchema>[]) {
  return lines.map((l, i) => ({
    position: i + 1,
    description: l.description,
    quantity: l.quantity,
    unit: l.unit || null,
    unitPriceCents: toCents(l.unitPrice),
    vatRate: l.vatRate,
  }));
}

type Parsed = z.infer<typeof documentSchema>;

function money(data: Parsed) {
  return {
    currency: data.currency,
    exchangeRate: data.currency === "EUR" ? Number(data.exchangeRate?.replace(",", ".")) : null,
    discountPercent: data.discountPercent,
  };
}

/** Crée un devis, une facture ou une note de crédit (champ caché `type`). */
export async function createDocument(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = documentSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  const data = parsed.data;

  const company = await db.company.findUnique({ where: { userId: user.id } });
  if (!company) return { error: "Complétez d'abord le profil entreprise", values };

  let m = money(data);
  let clientId = data.clientId;
  let creditedInvoiceId: string | null = null;

  // Note de crédit : rattachée à une facture émise, même client et même devise
  if (data.type === "CREDIT_NOTE") {
    const inv = await db.document.findFirst({
      where: { id: data.creditedInvoiceId ?? "", userId: user.id, type: "INVOICE" },
      include: { creditNotes: { select: { totalCents: true } } },
    });
    if (!inv) return { error: "Facture à créditer introuvable", values };
    if (inv.status === "DRAFT") return { error: "Un brouillon se modifie ou se supprime, pas besoin de note de crédit", values };
    clientId = inv.clientId;
    creditedInvoiceId = inv.id;
    m = { currency: inv.currency as "CHF" | "EUR", exchangeRate: inv.exchangeRate, discountPercent: data.discountPercent };
    const remaining = inv.totalCents - invoiceBalance(inv).creditedCents;
    const total = computeTotals(toLines(data.lines), m).totalCents;
    if (total > remaining) {
      return { error: `Le crédit dépasse le montant encore créditable de la facture (${(remaining / 100).toFixed(2)})`, values };
    }
  }

  const client = await db.client.findFirst({ where: { id: clientId, userId: user.id } });
  if (!client) return { error: "Client introuvable", values };

  const lines = toLines(data.lines);
  const totals = computeTotals(lines, m);
  const issueDate = new Date(data.issueDate);
  const year = issueDate.getUTCFullYear();

  const doc = await withUniqueNumber(async () => {
    const { number, seq } = await nextNumber(user.id, data.type, year);
    return db.document.create({
      data: {
        userId: user.id,
        clientId: client.id,
        type: data.type,
        status: data.type === "CREDIT_NOTE" ? "SENT" : "DRAFT",
        number,
        title: data.title || null,
        issueDate,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        notes: data.notes || null,
        ...m,
        reference: data.type === "INVOICE" ? makeReference(company.iban, year, seq) : null,
        discountCents: totals.discountCents,
        subtotalCents: totals.subtotalCents,
        vatCents: totals.vatCents,
        totalCents: totals.totalCents,
        creditedInvoiceId,
        lines: { create: lines },
      },
    });
  });

  if (creditedInvoiceId) await refreshInvoiceStatus(creditedInvoiceId);
  revalidateDocs();
  redirect(`${DOC[data.type].path}/${doc.id}`);
}

/**
 * Modifie un devis (non converti) ou une facture en brouillon.
 * Le numéro ne change pas ; la référence de paiement est recalculée (IBAN actuel).
 */
export async function updateDocument(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = documentSchema.safeParse(values);
  const id = String(formData.get("id") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  const data = parsed.data;

  const [company, client, doc] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id } }),
    db.client.findFirst({ where: { id: data.clientId, userId: user.id } }),
    db.document.findFirst({
      where: { id, userId: user.id, type: data.type },
      include: { invoices: { select: { id: true } } },
    }),
  ]);
  if (!doc) return { error: "Document introuvable", values };
  if (!isEditable(doc.type, doc.status, doc.invoices.length > 0)) {
    return { error: "Ce document ne peut plus être modifié", values };
  }
  if (!company) return { error: "Complétez d'abord le profil entreprise", values };
  if (!client) return { error: "Client introuvable", values };

  const issueDate = new Date(data.issueDate);
  let { year, seq } = parseNumber(doc.number);
  let number = doc.number;
  if (issueDate.getUTCFullYear() !== year) {
    if (doc.type === "INVOICE") {
      return { error: `La date doit rester en ${year} (numéro ${doc.number})`, values };
    }
    // Devis : renuméroté dans la nouvelle année
    ({ number, seq } = await nextNumber(user.id, doc.type, issueDate.getUTCFullYear()));
    year = issueDate.getUTCFullYear();
  }

  const m = money(data);
  const lines = toLines(data.lines);
  const totals = computeTotals(lines, m);

  await db.document.update({
    where: { id: doc.id },
    data: {
      number,
      clientId: client.id,
      title: data.title || null,
      issueDate,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      notes: data.notes || null,
      ...m,
      reference: doc.type === "INVOICE" ? makeReference(company.iban, year, seq) : null,
      discountCents: totals.discountCents,
      subtotalCents: totals.subtotalCents,
      vatCents: totals.vatCents,
      totalCents: totals.totalCents,
      lines: { deleteMany: {}, create: lines },
    },
  });

  revalidatePath(`${DOC[doc.type].path}/${doc.id}`);
  revalidateDocs();
  redirect(`${DOC[doc.type].path}/${doc.id}`);
}

/** Statuts modifiables à la main (ceux des factures payées/annulées sont calculés). */
const MANUAL: Record<string, DocumentStatus[]> = {
  QUOTE: ["DRAFT", "SENT", "ACCEPTED", "REJECTED"],
  INVOICE: ["SENT"],
};

export async function setDocumentStatus(id: string, status: DocumentStatus) {
  const user = await requireUser();
  const doc = await db.document.findFirst({ where: { id, userId: user.id }, select: { type: true, status: true } });
  if (!doc || !MANUAL[doc.type]?.includes(status)) return;
  if (doc.type === "INVOICE" && doc.status !== "DRAFT") return; // seulement brouillon → envoyée
  await db.document.update({ where: { id }, data: { status } });
  revalidatePath(`${DOC[doc.type].path}/${id}`);
  revalidateDocs();
}

export async function deleteDocument(id: string): Promise<{ error?: string }> {
  const user = await requireUser();
  const doc = await db.document.findFirst({ where: { id, userId: user.id }, select: { type: true } });
  if (!doc) return { error: "Document introuvable" };
  if (doc.type === "CREDIT_NOTE") return { error: "Une note de crédit ne peut pas être supprimée" };
  if (doc.type === "INVOICE" && !(await canDeleteInvoice(user.id, id))) {
    return {
      error:
        "Seul le dernier brouillon peut être supprimé (pas de trou dans la numérotation). Pour une facture envoyée, créez une note de crédit.",
    };
  }
  await db.document.delete({ where: { id } });
  revalidateDocs();
  redirect(DOC[doc.type].path);
}

/**
 * Convertit un devis en facture : copie client, objet, lignes, rabais, devise et remarques,
 * nouvelle numérotation F-…, référence de paiement, échéance à 30 jours.
 * Le devis passe au statut « Accepté ». Une seule facture par devis.
 */
export async function convertQuoteToInvoice(quoteId: string): Promise<{ error?: string }> {
  const user = await requireUser();
  const [company, quote] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id } }),
    db.document.findFirst({
      where: { id: quoteId, userId: user.id, type: "QUOTE" },
      include: { lines: { orderBy: { position: "asc" } }, invoices: { select: { id: true } } },
    }),
  ]);
  if (!quote) return { error: "Devis introuvable" };
  if (!company) return { error: "Complétez d'abord le profil entreprise" };
  if (quote.invoices.length > 0) redirect(`/factures/${quote.invoices[0].id}`);
  if (quote.status === "REJECTED") return { error: "Un devis refusé ne peut pas être converti" };

  const issueDate = todayUTC();
  const year = issueDate.getUTCFullYear();
  const totals = computeTotals(quote.lines, { discountPercent: quote.discountPercent, currency: quote.currency });

  const invoice = await withUniqueNumber(async () => {
    const { number, seq } = await nextNumber(user.id, "INVOICE", year);
    return db.$transaction(async (tx) => {
      const inv = await tx.document.create({
        data: {
          userId: user.id,
          clientId: quote.clientId,
          type: "INVOICE",
          number,
          title: quote.title,
          issueDate,
          dueDate: addDays(issueDate, 30),
          notes: quote.notes,
          currency: quote.currency,
          exchangeRate: quote.exchangeRate,
          discountPercent: quote.discountPercent,
          reference: makeReference(company.iban, year, seq),
          discountCents: totals.discountCents,
          subtotalCents: totals.subtotalCents,
          vatCents: totals.vatCents,
          totalCents: totals.totalCents,
          sourceQuoteId: quote.id,
          lines: {
            create: quote.lines.map(({ position, description, quantity, unit, unitPriceCents, vatRate }) => ({
              position,
              description,
              quantity,
              unit,
              unitPriceCents,
              vatRate,
            })),
          },
        },
      });
      await tx.document.update({ where: { id: quote.id }, data: { status: "ACCEPTED" } });
      return inv;
    });
  });

  revalidatePath(`/devis/${quote.id}`);
  revalidateDocs();
  redirect(`/factures/${invoice.id}`);
}
