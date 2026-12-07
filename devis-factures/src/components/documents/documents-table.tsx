import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DocumentType } from "@/generated/prisma/enums";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { DOC, formatDate, STATUS_VARIANTS, statusLabel } from "@/lib/labels";
import { formatCHF } from "@/lib/money";

export async function DocumentsTable({ type }: { type: DocumentType }) {
  const user = await requireUser();
  const t = DOC[type];
  const docs = await db.document.findMany({
    where: { userId: user.id, type },
    orderBy: [{ issueDate: "desc" }, { number: "desc" }],
    include: {
      client: { select: { name: true } },
      invoices: { select: { id: true, number: true } },
      sourceQuote: { select: { id: true, number: true } },
    },
  });

  if (docs.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{t.empty}</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>N°</TableHead>
          <TableHead>Client</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>{t.dueLabel}</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead>Statut</TableHead>
          <TableHead>{type === "QUOTE" ? "Facture" : "Devis"}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {docs.map((d) => {
          const linked = type === "QUOTE" ? d.invoices[0] : d.sourceQuote;
          return (
            <TableRow key={d.id}>
              <TableCell>
                <Link href={`${t.path}/${d.id}`} className="font-medium underline-offset-4 hover:underline">
                  {d.number}
                </Link>
              </TableCell>
              <TableCell>{d.client.name}</TableCell>
              <TableCell>{formatDate(d.issueDate)}</TableCell>
              <TableCell>{formatDate(d.dueDate)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatCHF(d.totalCents)}</TableCell>
              <TableCell>
                <Badge variant={STATUS_VARIANTS[d.status]}>{statusLabel(type, d.status)}</Badge>
              </TableCell>
              <TableCell>
                {linked ? (
                  <Link
                    href={`${type === "QUOTE" ? "/factures" : "/devis"}/${linked.id}`}
                    className="text-muted-foreground underline-offset-4 hover:underline"
                  >
                    {linked.number}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
