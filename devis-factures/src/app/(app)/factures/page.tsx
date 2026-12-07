import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Loading, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDate, STATUS_LABELS, STATUS_VARIANTS } from "@/lib/labels";
import { formatCHF } from "@/lib/money";

async function InvoicesTable() {
  const user = await requireUser();
  const invoices = await db.document.findMany({
    where: { userId: user.id, type: "INVOICE" },
    orderBy: [{ issueDate: "desc" }, { number: "desc" }],
    include: { client: { select: { name: true } } },
  });

  if (invoices.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">Aucune facture pour l&apos;instant.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>N°</TableHead>
          <TableHead>Client</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Échéance</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead>Statut</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((inv) => (
          <TableRow key={inv.id}>
            <TableCell>
              <Link href={`/factures/${inv.id}`} className="font-medium underline-offset-4 hover:underline">
                {inv.number}
              </Link>
            </TableCell>
            <TableCell>{inv.client.name}</TableCell>
            <TableCell>{formatDate(inv.issueDate)}</TableCell>
            <TableCell>{formatDate(inv.dueDate)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatCHF(inv.totalCents)}</TableCell>
            <TableCell>
              <Badge variant={STATUS_VARIANTS[inv.status]}>{STATUS_LABELS[inv.status]}</Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function FacturesPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title="Factures" description="QR-factures suisses en CHF.">
        <Link href="/factures/nouvelle" className={buttonVariants()}>
          <Plus /> Nouvelle facture
        </Link>
      </PageHeader>
      <Card>
        <CardContent>
          <Suspense fallback={<Loading />}>
            <InvoicesTable />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
