import "server-only";
import type { DocumentType } from "@/generated/prisma/enums";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { DOC, reminderLabel } from "@/lib/labels";
import { generateDocumentPdf, generateReminderPdf } from "./document-pdf";

function pdfResponse(request: Request, pdf: Buffer, filename: string) {
  const inline = new URL(request.url).searchParams.has("inline");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

async function render(fn: () => Promise<Buffer>) {
  try {
    return await fn();
  } catch (e) {
    // Erreur de validation swissqrbill (adresse trop longue, IBAN/référence incohérents…)
    return new Response(`Impossible de générer le PDF : ${(e as Error).message}`, { status: 422 });
  }
}

/** Réponse HTTP PDF pour un devis, une facture ou une note de crédit (`?inline=1` = aperçu). */
export async function documentPdfResponse(request: Request, type: DocumentType, id: string) {
  const user = await getCurrentUser();
  if (!user) return new Response("Non authentifié", { status: 401 });

  const [company, doc] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id } }),
    db.document.findFirst({
      where: { id, userId: user.id, type },
      include: {
        client: true,
        lines: { orderBy: { position: "asc" } },
        creditedInvoice: { select: { number: true, issueDate: true } },
      },
    }),
  ]);
  if (!doc) return new Response("Document introuvable", { status: 404 });
  if (!company) return new Response("Profil entreprise manquant", { status: 400 });

  const pdf = await render(() => generateDocumentPdf(company, doc));
  if (pdf instanceof Response) return pdf;
  const filename = `${DOC[type].label.toLowerCase().replaceAll(" ", "-")}-${doc.number}.pdf`;
  return pdfResponse(request, pdf, filename);
}

/** PDF d'un rappel de paiement. */
export async function reminderPdfResponse(request: Request, invoiceId: string, reminderId: string) {
  const user = await getCurrentUser();
  if (!user) return new Response("Non authentifié", { status: 401 });

  const [company, inv] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id } }),
    db.document.findFirst({
      where: { id: invoiceId, userId: user.id, type: "INVOICE" },
      include: {
        client: true,
        payments: true,
        reminders: { orderBy: { level: "asc" } },
        creditNotes: { select: { totalCents: true, issueDate: true } },
      },
    }),
  ]);
  const reminder = inv?.reminders.find((r) => r.id === reminderId);
  if (!inv || !reminder) return new Response("Rappel introuvable", { status: 404 });
  if (!company) return new Response("Profil entreprise manquant", { status: 400 });

  const pdf = await render(() => generateReminderPdf(company, inv, reminder));
  if (pdf instanceof Response) return pdf;
  const filename = `${reminderLabel(reminder.level).replaceAll(" ", "-")}-${inv.number}.pdf`;
  return pdfResponse(request, pdf, filename);
}
