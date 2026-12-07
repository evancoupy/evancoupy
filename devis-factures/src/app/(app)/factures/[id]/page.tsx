import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Eye } from "lucide-react";
import { InvoiceActions } from "@/components/invoices/invoice-actions";
import { Loading, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDate, STATUS_LABELS, STATUS_VARIANTS } from "@/lib/labels";
import { formatCHF } from "@/lib/money";
import { formatReference } from "swissqrbill/utils";

async function InvoiceDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const inv = await db.document.findFirst({
    where: { id, userId: user.id, type: "INVOICE" },
    include: { client: true, lines: { orderBy: { position: "asc" } } },
  });
  if (!inv) notFound();

  const rounding = inv.totalCents - inv.subtotalCents - inv.vatCents;

  return (
    <>
      <PageHeader title={`Facture ${inv.number}`} description={inv.title ?? undefined}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={STATUS_VARIANTS[inv.status]}>{STATUS_LABELS[inv.status]}</Badge>
          <a href={`/factures/${inv.id}/pdf?inline=1`} target="_blank" className={buttonVariants({ variant: "outline" })}>
            <Eye /> Aperçu
          </a>
          <a href={`/factures/${inv.id}/pdf`} className={buttonVariants()}>
            <Download /> Télécharger le PDF
          </a>
        </div>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Client</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p className="font-medium">{inv.client.name}</p>
            <p>{[inv.client.address, inv.client.buildingNumber].filter(Boolean).join(" ")}</p>
            <p>
              {inv.client.country !== "CH" && `${inv.client.country}-`}
              {inv.client.zip} {inv.client.city}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Paiement</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-1 text-sm">
            <span className="text-muted-foreground">Date</span>
            <span>{formatDate(inv.issueDate)}</span>
            <span className="text-muted-foreground">Échéance</span>
            <span>{formatDate(inv.dueDate)}</span>
            <span className="text-muted-foreground">Référence</span>
            <span className="font-mono text-xs">{inv.reference ? formatReference(inv.reference) : "—"}</span>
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
              {inv.lines.map((l) => (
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
                <TableCell className="text-right tabular-nums">{formatCHF(inv.subtotalCents)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell colSpan={5} className="text-right">TVA</TableCell>
                <TableCell className="text-right tabular-nums">{formatCHF(inv.vatCents)}</TableCell>
              </TableRow>
              {rounding !== 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-right">Arrondi 0.05</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCHF(rounding)}</TableCell>
                </TableRow>
              )}
              <TableRow>
                <TableCell colSpan={5} className="text-right font-semibold">Total</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{formatCHF(inv.totalCents)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
          {inv.notes && <p className="mt-4 whitespace-pre-line text-sm text-muted-foreground">{inv.notes}</p>}
        </CardContent>
      </Card>

      <InvoiceActions id={inv.id} status={inv.status} />
    </>
  );
}

export default function FacturePage({ params }: PageProps<"/factures/[id]">) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <Link href="/factures" className="text-sm text-muted-foreground hover:underline">
        ← Toutes les factures
      </Link>
      <Suspense fallback={<Loading />}>
        <InvoiceDetail params={params} />
      </Suspense>
    </div>
  );
}
