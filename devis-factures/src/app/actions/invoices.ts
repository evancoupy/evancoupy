"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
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

const invoiceSchema = z.object({
  clientId: z.string().min(1, "Choisissez un client"),
  title: z.string().trim().max(120).optional(),
  issueDate: z.iso.date("Date invalide"),
  dueDate: z.iso.date("Échéance invalide"),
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

export async function createInvoice(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = invoiceSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  const data = parsed.data;

  const [company, client] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id } }),
    db.client.findFirst({ where: { id: data.clientId, userId: user.id } }),
  ]);
  if (!company) return { error: "Complétez d'abord le profil entreprise", values };
  if (!client) return { error: "Client introuvable", values };

  const lines = data.lines.map((l, i) => ({
    position: i + 1,
    description: l.description,
    quantity: l.quantity,
    unit: l.unit || null,
    unitPriceCents: chfToCents(l.unitPrice),
    vatRate: l.vatRate,
  }));
  const totals = computeTotals(lines);

  // Numérotation annuelle : F-2026-001, F-2026-002…
  const issueDate = new Date(data.issueDate);
  const year = issueDate.getUTCFullYear();
  const prefix = `F-${year}-`;
  const last = await db.document.findFirst({
    where: { userId: user.id, type: "INVOICE", number: { startsWith: prefix } },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const seq = last ? Number(last.number.slice(prefix.length)) + 1 : 1;

  const invoice = await db.document.create({
    data: {
      userId: user.id,
      clientId: client.id,
      type: "INVOICE",
      number: `${prefix}${String(seq).padStart(3, "0")}`,
      title: data.title || null,
      issueDate,
      dueDate: new Date(data.dueDate),
      notes: data.notes || null,
      reference: makeReference(company.iban, year, seq),
      subtotalCents: totals.subtotalCents,
      vatCents: totals.vatCents,
      totalCents: totals.totalCents,
      lines: { create: lines },
    },
  });

  revalidatePath("/factures");
  redirect(`/factures/${invoice.id}`);
}

const ALLOWED: DocumentStatus[] = ["DRAFT", "SENT", "PAID", "CANCELLED"];

export async function setInvoiceStatus(id: string, status: DocumentStatus) {
  const user = await requireUser();
  if (!ALLOWED.includes(status)) return;
  await db.document.updateMany({ where: { id, userId: user.id, type: "INVOICE" }, data: { status } });
  revalidatePath(`/factures/${id}`);
  revalidatePath("/factures");
}

export async function deleteInvoice(id: string) {
  const user = await requireUser();
  await db.document.deleteMany({ where: { id, userId: user.id, type: "INVOICE" } });
  revalidatePath("/factures");
  redirect("/factures");
}
