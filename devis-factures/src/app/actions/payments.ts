"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { refreshInvoiceStatus } from "@/lib/documents";
import { invoiceBalance, roundTotal, toCents } from "@/lib/money";
import { formValues, type FormState } from "./types";

function revalidateInvoice(id: string) {
  revalidatePath(`/factures/${id}`);
  for (const p of ["/factures", "/dashboard", "/clients", "/tva"]) revalidatePath(p);
}

async function findOpenInvoice(userId: string, id: string) {
  return db.document.findFirst({
    where: { id, userId, type: "INVOICE" },
    include: { payments: true, reminders: true, creditNotes: { select: { totalCents: true } } },
  });
}

const amount = z
  .string()
  .transform((s) => Number(s.replace(",", ".")))
  .pipe(z.number().positive("Montant invalide"));

/** Enregistre un paiement (partiel ou total). */
export async function addPayment(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = z
    .object({
      invoiceId: z.string().min(1),
      date: z.iso.date("Date invalide"),
      amount,
      note: z.string().trim().max(200).optional(),
    })
    .safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  const d = parsed.data;

  const inv = await findOpenInvoice(user.id, d.invoiceId);
  if (!inv) return { error: "Facture introuvable", values };
  if (inv.status === "DRAFT") return { error: "Marquez d'abord la facture comme envoyée", values };
  if (inv.status === "CANCELLED") return { error: "Cette facture est annulée", values };

  await db.payment.create({
    data: { documentId: inv.id, date: new Date(d.date), amountCents: toCents(d.amount), note: d.note || null },
  });
  await refreshInvoiceStatus(inv.id);
  revalidateInvoice(inv.id);
  return { ok: true };
}

export async function deletePayment(id: string) {
  const user = await requireUser();
  const p = await db.payment.findFirst({ where: { id, document: { userId: user.id } } });
  if (!p) return;
  await db.payment.delete({ where: { id } });
  await refreshInvoiceStatus(p.documentId);
  revalidateInvoice(p.documentId);
}

/** Crée le rappel suivant (1er, 2e, 3e…) avec frais éventuels et nouveau délai. */
export async function addReminder(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = z
    .object({
      invoiceId: z.string().min(1),
      date: z.iso.date("Date invalide"),
      dueDate: z.iso.date("Délai invalide"),
      fee: z
        .string()
        .transform((s) => Number((s || "0").replace(",", ".")))
        .pipe(z.number().min(0, "Frais invalides")),
    })
    .safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  const d = parsed.data;

  const inv = await findOpenInvoice(user.id, d.invoiceId);
  if (!inv) return { error: "Facture introuvable", values };
  if (inv.status !== "SENT" && inv.status !== "PARTIAL") {
    return { error: "Un rappel n'est possible que pour une facture envoyée et pas encore réglée", values };
  }
  if (invoiceBalance(inv).openCents <= 0) return { error: "Cette facture est déjà réglée", values };

  await db.reminder.create({
    data: {
      documentId: inv.id,
      level: inv.reminders.length + 1,
      date: new Date(d.date),
      dueDate: new Date(d.dueDate),
      feeCents: roundTotal(toCents(d.fee), inv.currency),
    },
  });
  await refreshInvoiceStatus(inv.id);
  revalidateInvoice(inv.id);
  return { ok: true };
}

/** Supprime le dernier rappel (pour corriger une erreur). */
export async function deleteLastReminder(invoiceId: string) {
  const user = await requireUser();
  const last = await db.reminder.findFirst({
    where: { documentId: invoiceId, document: { userId: user.id } },
    orderBy: { level: "desc" },
  });
  if (!last) return;
  await db.reminder.delete({ where: { id: last.id } });
  await refreshInvoiceStatus(invoiceId);
  revalidateInvoice(invoiceId);
}
