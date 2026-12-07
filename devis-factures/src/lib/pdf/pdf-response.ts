import "server-only";
import type { DocumentType } from "@/generated/prisma/enums";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { DOC } from "@/lib/labels";
import { generateDocumentPdf } from "./document-pdf";

/** Réponse HTTP PDF pour un devis ou une facture (`?inline=1` = aperçu). */
export async function documentPdfResponse(request: Request, type: DocumentType, id: string) {
  const user = await getCurrentUser();
  if (!user) return new Response("Non authentifié", { status: 401 });

  const [company, doc] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id } }),
    db.document.findFirst({
      where: { id, userId: user.id, type },
      include: { client: true, lines: { orderBy: { position: "asc" } } },
    }),
  ]);
  if (!doc) return new Response("Document introuvable", { status: 404 });
  if (!company) return new Response("Profil entreprise manquant", { status: 400 });

  let pdf: Buffer;
  try {
    pdf = await generateDocumentPdf(company, doc);
  } catch (e) {
    // Erreur de validation swissqrbill (adresse trop longue, IBAN/référence incohérents…)
    return new Response(`Impossible de générer le PDF : ${(e as Error).message}`, { status: 422 });
  }

  const inline = new URL(request.url).searchParams.has("inline");
  const filename = `${DOC[type].label.toLowerCase()}-${doc.number}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
