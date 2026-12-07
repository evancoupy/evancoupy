"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { nextNumber } from "@/lib/documents";
import { addDays, DOC, isEditable, STATUSES, todayUTC } from "@/lib/labels";
import { chfToCents, computeTotals } from "@/lib/money";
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

const documentSchema = z.object({
  type: z.enum(["QUOTE", "INVOICE"]),
  clientId: z.string().min(1, "Choisissez un client"),
  title: z.string().trim().max(120).optional(),
  issueDate: z.iso.date("Date invalide"),
  dueDate: z.iso.date("Date d'échéance / de validité invalide"),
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
});

function revalidateDocs() {
  revalidatePath("/devis");
  revalidatePath("/factures");
  revalidatePath("/dashboard");
}

function toLines(lines: z.infer<typeof lineSchema>[]) {
  return lines.map((l, i) => ({
    position: i + 1,
    description: l.description,
    quantity: l.quantity,
    unit: l.unit || null,
    unitPriceCents: chfToCents(l.unitPrice),
    vatRate: l.vatRate,
  }));
}

/** Crée un devis ou une facture (champ caché `type`). */
export async function createDocument(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = documentSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  const data = parsed.data;

  const [company, client] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id } }),
    db.client.findFirst({ where: { id: data.clientId, userId: user.id } }),
  ]);
  if (!company) return { error: "Complétez d'abord le profil entreprise", values };
  if (!client) return { error: "Client introuvable", values };

  const lines = toLines(data.lines);
  const totals = computeTotals(lines);

  const issueDate = new Date(data.issueDate);
  const year = issueDate.getUTCFullYear();
  const { number, seq } = await nextNumber(user.id, data.type, year);

  const doc = await db.document.create({
    data: {
      userId: user.id,
      clientId: client.id,
      type: data.type,
      number,
      title: data.title || null,
      issueDate,
      dueDate: new Date(data.dueDate),
      notes: data.notes || null,
      reference: data.type === "INVOICE" ? makeReference(company.iban, year, seq) : null,
      subtotalCents: totals.subtotalCents,
      vatCents: totals.vatCents,
      totalCents: totals.totalCents,
      lines: { create: lines },
    },
  });

  revalidateDocs();
  redirect(`${DOC[data.type].path}/${doc.id}`);
}

/**
 * Modifie un devis ou une facture : en-tête et lignes (remplacées), totaux recalculés.
 * Le numéro ne change pas ; la référence de paiement d'une facture est recalculée
 * à partir du numéro et de l'IBAN actuel (au cas où l'IBAN aurait changé).
 */
export async function updateDocument(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = documentSchema.extend({ id: z.string().min(1) }).safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  const data = parsed.data;

  const [company, client, doc] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id } }),
    db.client.findFirst({ where: { id: data.clientId, userId: user.id } }),
    db.document.findFirst({
      where: { id: data.id, userId: user.id, type: data.type },
      include: { invoices: { select: { id: true } } },
    }),
  ]);
  if (!doc) return { error: "Document introuvable", values };
  if (!isEditable(doc.type, doc.status, doc.invoices.length > 0)) {
    return { error: "Ce document ne peut plus être modifié", values };
  }
  if (!company) return { error: "Complétez d'abord le profil entreprise", values };
  if (!client) return { error: "Client introuvable", values };

  const lines = toLines(data.lines);
  const totals = computeTotals(lines);

  // Numéro "F-2026-007" → année 2026, séquence 7
  const [, year, seq] = doc.number.split("-").map(Number);
  const reference = doc.type === "INVOICE" ? makeReference(company.iban, year, seq) : null;

  await db.document.update({
    where: { id: doc.id },
    data: {
      clientId: client.id,
      title: data.title || null,
      issueDate: new Date(data.issueDate),
      dueDate: new Date(data.dueDate),
      notes: data.notes || null,
      reference,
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

export async function setDocumentStatus(id: string, status: DocumentStatus) {
  const user = await requireUser();
  const doc = await db.document.findFirst({ where: { id, userId: user.id }, select: { type: true } });
  if (!doc || !STATUSES[doc.type].includes(status)) return;
  await db.document.update({ where: { id }, data: { status } });
  revalidatePath(`${DOC[doc.type].path}/${id}`);
  revalidateDocs();
}

export async function deleteDocument(id: string) {
  const user = await requireUser();
  const doc = await db.document.findFirst({ where: { id, userId: user.id }, select: { type: true } });
  if (!doc) return;
  await db.document.delete({ where: { id } });
  revalidateDocs();
  redirect(DOC[doc.type].path);
}

/**
 * Convertit un devis en facture : copie client, objet, lignes et remarques,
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
  const { number, seq } = await nextNumber(user.id, "INVOICE", year);
  const totals = computeTotals(quote.lines);

  const invoice = await db.$transaction(async (tx) => {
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
        reference: makeReference(company.iban, year, seq),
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

  revalidatePath(`/devis/${quote.id}`);
  revalidateDocs();
  redirect(`/factures/${invoice.id}`);
}
