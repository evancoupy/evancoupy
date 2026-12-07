import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Eye, Link2, Pencil } from "lucide-react";
import { formatReference } from "swissqrbill/utils";
import { DocumentActions } from "@/components/documents/document-actions";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DocumentType } from "@/generated/prisma/enums";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { DOC, formatDate, isEditable, STATUS_VARIANTS, statusLabel } from "@/lib/labels";
import { formatCHF } from "@/lib/money";

export async function DocumentDetail({ type, params }: { type: DocumentType; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const t = DOC[type];
  const doc = await db.document.findFirst({
    where: { id, userId: user.id, type },
    include: {
      client: true,
      lines: { orderBy: { position: "asc" } },
      invoices: { select: { id: true, number: true } },
      sourceQuote: { select: { id: true, number: true } },
    },
  });
  if (!doc) notFound();

  const rounding = doc.totalCents - doc.subtotalCents - doc.vatCents;
  const invoice = doc.invoices[0];

  return (
    <>
      <PageHeader title={`${t.label} ${doc.number}`} description={doc.title ?? undefined}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={STATUS_VARIANTS[doc.status]}>{statusLabel(type, doc.status)}</Badge>
          {isEditable(type, doc.status, !!invoice) && (
            <Link href={`${t.path}/${doc.id}/modifier`} className={buttonVariants({ variant: "outline" })}>
              <Pencil /> Modifier
            </Link>
          )}
          <a href={`${t.path}/${doc.id}/pdf?inline=1`} target="_blank" className={buttonVariants({ variant: "outline" })}>
            <Eye /> Aperçu
          </a>
          <a href={`${t.path}/${doc.id}/pdf`} className={buttonVariants()}>
            <Download /> Télécharger le PDF
          </a>
        </div>
      </PageHeader>

      {(invoice || doc.sourceQuote) && (
        <Card size="sm">
          <CardContent className="flex items-center gap-2 text-sm">
            <Link2 className="size-4 text-muted-foreground" />
            {invoice ? (
              <>
                Converti en facture{" "}
                <Link href={`/factures/${invoice.id}`} className="font-medium underline underline-offset-4">
                  {invoice.number}
                </Link>
              </>
            ) : (
              <>
                Créée depuis le devis{" "}
                <Link href={`/devis/${doc.sourceQuote!.id}`} className="font-medium underline underline-offset-4">
                  {doc.sourceQuote!.number}
                </Link>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Client</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p className="font-medium">{doc.client.name}</p>
            <p>{[doc.client.address, doc.client.buildingNumber].filter(Boolean).join(" ")}</p>
            <p>
              {doc.client.country !== "CH" && `${doc.client.country}-`}
              {doc.client.zip} {doc.client.city}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{type === "QUOTE" ? "Validité" : "Paiement"}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-1 text-sm">
            <span className="text-muted-foreground">Date</span>
            <span>{formatDate(doc.issueDate)}</span>
            <span className="text-muted-foreground">{t.dueLabel}</span>
            <span>{formatDate(doc.dueDate)}</span>
            {type === "INVOICE" && (
              <>
                <span className="text-muted-foreground">Référence</span>
                <span className="font-mono text-xs">{doc.reference ? formatReference(doc.reference) : "—"}</span>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Qté</TableHead>
                <TableHead>Unité</TableHead>
                <TableHead className="text-right">Prix unit.</TableHead>
                <TableHead className="text-right">TVA</TableHead>
                <TableHead className="text-right">Montant</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doc.lines.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="whitespace-normal">{l.description}</TableCell>
                  <TableCell className="text-right">{l.quantity}</TableCell>
                  <TableCell>{l.unit ?? ""}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCHF(l.unitPriceCents)}</TableCell>
                  <TableCell className="text-right">{l.vatRate} %</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCHF(Math.round(l.quantity * l.unitPriceCents))}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={5} className="text-right">Sous-total</TableCell>
                <TableCell className="text-right tabular-nums">{formatCHF(doc.subtotalCents)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell colSpan={5} className="text-right">TVA</TableCell>
                <TableCell className="text-right tabular-nums">{formatCHF(doc.vatCents)}</TableCell>
              </TableRow>
              {rounding !== 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-right">Arrondi 0.05</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCHF(rounding)}</TableCell>
                </TableRow>
              )}
              <TableRow>
                <TableCell colSpan={5} className="text-right font-semibold">Total</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{formatCHF(doc.totalCents)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
          {doc.notes && <p className="mt-4 whitespace-pre-line text-sm text-muted-foreground">{doc.notes}</p>}
        </CardContent>
      </Card>

      <DocumentActions id={doc.id} type={type} status={doc.status} converted={!!invoice} />
    </>
  );
}
