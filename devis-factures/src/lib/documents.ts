import "server-only";
import type { DocumentStatus, DocumentType } from "@/generated/prisma/enums";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { DOC, parseNumber } from "@/lib/labels";
import { invoiceBalance } from "@/lib/money";

/**
 * Prochain numéro annuel : D-2026-001, F-2026-001, NC-2026-001.
 * Basé sur le plus grand numéro existant (calcul numérique, pas alphabétique).
 */
export async function nextNumber(userId: string, type: DocumentType, year: number) {
  const prefix = `${DOC[type].prefix}-${year}-`;
  const existing = await db.document.findMany({
    where: { userId, type, number: { startsWith: prefix } },
    select: { number: true },
  });
  const max = existing.reduce((m, d) => Math.max(m, parseNumber(d.number).seq || 0), 0);
  const seq = max + 1;
  return { seq, number: `${prefix}${String(seq).padStart(3, "0")}` };
}

/** Réessaie une création si le numéro vient d'être pris (contrainte unique). */
export async function withUniqueNumber<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt < 3 && e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue;
      throw e;
    }
  }
}

/**
 * Une facture ne peut être supprimée que si c'est un brouillon, le dernier numéro de sa série
 * (pas de trou dans la numérotation) et sans paiement, rappel ni note de crédit.
 */
export async function canDeleteInvoice(userId: string, invoiceId: string) {
  const inv = await db.document.findFirst({
    where: { id: invoiceId, userId, type: "INVOICE" },
    include: { _count: { select: { payments: true, reminders: true, creditNotes: true } } },
  });
  if (!inv || inv.status !== "DRAFT") return false;
  if (inv._count.payments + inv._count.reminders + inv._count.creditNotes > 0) return false;
  const { year } = parseNumber(inv.number);
  const { number: next } = await nextNumber(userId, "INVOICE", year);
  const { seq } = parseNumber(next);
  return parseNumber(inv.number).seq === seq - 1;
}

/** Recalcule le statut d'une facture à partir des paiements et notes de crédit. */
export async function refreshInvoiceStatus(invoiceId: string) {
  const inv = await db.document.findUnique({
    where: { id: invoiceId },
    include: {
      payments: { select: { amountCents: true } },
      reminders: { select: { feeCents: true } },
      creditNotes: { select: { totalCents: true } },
    },
  });
  if (!inv || inv.type !== "INVOICE" || inv.status === "DRAFT") return;
  const b = invoiceBalance(inv);
  let status: DocumentStatus = "SENT";
  if (b.creditedCents >= inv.totalCents && b.paidCents === 0) status = "CANCELLED";
  else if (b.openCents <= 0) status = "PAID";
  else if (b.paidCents > 0 || b.creditedCents > 0) status = "PARTIAL";
  if (status !== inv.status) await db.document.update({ where: { id: inv.id }, data: { status } });
}
