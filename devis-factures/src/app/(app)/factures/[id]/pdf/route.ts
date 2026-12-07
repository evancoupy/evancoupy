import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { generateInvoicePdf } from "@/lib/pdf/invoice-pdf";

export async function GET(request: Request, ctx: RouteContext<"/factures/[id]/pdf">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Non authentifié", { status: 401 });

  const { id } = await ctx.params;
  const [company, invoice] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id } }),
    db.document.findFirst({
      where: { id, userId: user.id, type: "INVOICE" },
      include: { client: true, lines: { orderBy: { position: "asc" } } },
    }),
  ]);
  if (!invoice) return new Response("Facture introuvable", { status: 404 });
  if (!company) return new Response("Profil entreprise manquant", { status: 400 });

  let pdf: Buffer;
  try {
    pdf = await generateInvoicePdf(company, invoice);
  } catch (e) {
    // Erreur de validation swissqrbill (adresse trop longue, IBAN/référence incohérents…)
    return new Response(`Impossible de générer la QR-facture : ${(e as Error).message}`, { status: 422 });
  }

  const inline = new URL(request.url).searchParams.has("inline");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="facture-${invoice.number}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
