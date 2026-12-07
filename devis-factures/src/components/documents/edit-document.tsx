import Link from "next/link";
import { notFound } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { DocumentForm } from "@/components/documents/document-form";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { DocumentType } from "@/generated/prisma/enums";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { DOC, isEditable, statusLabel, toDateInput } from "@/lib/labels";

export async function EditDocument({ type, params }: { type: DocumentType; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const t = DOC[type];
  const [doc, clients] = await Promise.all([
    db.document.findFirst({
      where: { id, userId: user.id, type },
      include: { lines: { orderBy: { position: "asc" } }, invoices: { select: { id: true } } },
    }),
    db.client.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!doc) notFound();

  const detailUrl = `${t.path}/${doc.id}`;
  const header = <PageHeader title={`Modifier ${t.label.toLowerCase()} ${doc.number}`} />;

  if (!isEditable(type, doc.status, doc.invoices.length > 0)) {
    return (
      <>
        {header}
        <Card>
          <CardHeader>
            <CardTitle>Modification impossible</CardTitle>
            <CardDescription>
              {type === "QUOTE"
                ? "Ce devis a déjà été converti en facture."
                : `Une facture « ${statusLabel(type, doc.status)} » ne peut plus être modifiée.`}
              <br />
              <Link href={detailUrl} className={buttonVariants({ variant: "outline", className: "mt-3" })}>
                Retour
              </Link>
            </CardDescription>
          </CardHeader>
        </Card>
      </>
    );
  }

  return (
    <>
      {header}
      {type === "INVOICE" && doc.status === "SENT" && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <TriangleAlert className="size-4 shrink-0" />
          Cette facture a déjà été envoyée : pensez à renvoyer le PDF corrigé au client.
        </div>
      )}
      <DocumentForm
        type={type}
        clients={clients.map((c) => ({ value: c.id, label: c.name }))}
        defaultVatRate="8.1"
        issueDate={toDateInput(doc.issueDate)}
        dueDate={toDateInput(doc.dueDate ?? doc.issueDate)}
        initial={{
          id: doc.id,
          clientId: doc.clientId,
          title: doc.title ?? "",
          notes: doc.notes ?? "",
          lines: doc.lines.map((l) => ({
            description: l.description,
            quantity: String(l.quantity),
            unit: l.unit ?? "",
            unitPrice: (l.unitPriceCents / 100).toFixed(2),
            vatRate: String(l.vatRate),
          })),
        }}
      />
    </>
  );
}
