import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DocumentType } from "@/generated/prisma/enums";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { DOC, formatDate, STATUS_VARIANTS, statusLabel, todayUTC } from "@/lib/labels";
import { formatMoney, invoiceBalance } from "@/lib/money";

/** Liste des documents d'un type ; `clientId` pour la fiche client. */
export async function DocumentsTable({ type, clientId }: { type: DocumentType; clientId?: string }) {
  const user = await requireUser();
  const t = DOC[type];
  const docs = await db.document.findMany({
    where: { userId: user.id, type, ...(clientId ? { clientId } : {}) },
    orderBy: [{ issueDate: "desc" }, { number: "desc" }],
    include: {
      client: { select: { name: true } },
      invoices: { select: { id: true, number: true } },
      sourceQuote: { select: { id: true, number: true } },
      creditedInvoice: { select: { id: true, number: true } },
      payments: { select: { amountCents: true } },
      reminders: { select: { feeCents: true, dueDate: true, level: true } },
      creditNotes: { select: { totalCents: true } },
    },
  });

  if (docs.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{t.empty}</p>;
  }

  const today = todayUTC();
  const isInvoice = type === "INVOICE";
  const linkHeader = type === "QUOTE" ? "Facture" : type === "INVOICE" ? "Devis" : "Facture créditée";

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>N°</TableHead>
          {!clientId && <TableHead>Client</TableHead>}
          <TableHead>Date</TableHead>
          {type !== "CREDIT_NOTE" && <TableHead>{t.dueLabel}</TableHead>}
          <TableHead className="text-right">Total</TableHead>
          {isInvoice && <TableHead className="text-right">Solde</TableHead>}
          <TableHead>Statut</TableHead>
          <TableHead>{linkHeader}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {docs.map((d) => {
          const linked =
            type === "QUOTE" ? d.invoices[0] : type === "INVOICE" ? d.sourceQuote : d.creditedInvoice;
          const linkedPath = type === "INVOICE" ? "/devis" : "/factures";
          const b = invoiceBalance(d);
          const lastDue = d.reminders.reduce<Date | null>((m, r) => (r.dueDate > (m ?? new Date(0)) ? r.dueDate : m), null) ?? d.dueDate;
          const overdue = isInvoice && (d.status === "SENT" || d.status === "PARTIAL") && b.openCents > 0 && !!lastDue && lastDue < today;
          return (
            <TableRow key={d.id}>
              <TableCell>
                <Link href={`${t.path}/${d.id}`} className="font-medium underline-offset-4 hover:underline">
                  {d.number}
                </Link>
              </TableCell>
              {!clientId && <TableCell>{d.client.name}</TableCell>}
              <TableCell>{formatDate(d.issueDate)}</TableCell>
              {type !== "CREDIT_NOTE" && <TableCell>{formatDate(d.dueDate)}</TableCell>}
              <TableCell className="text-right tabular-nums">{formatMoney(d.totalCents, d.currency)}</TableCell>
              {isInvoice && (
                <TableCell className="text-right tabular-nums">
                  {d.status === "DRAFT" ? "—" : formatMoney(b.openCents, d.currency)}
                </TableCell>
              )}
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  <Badge variant={STATUS_VARIANTS[d.status]}>{statusLabel(type, d.status)}</Badge>
                  {overdue && <Badge variant="destructive">En retard</Badge>}
                  {d.reminders.length > 0 && b.openCents > 0 && (
                    <Badge variant="outline">{d.reminders.length} rappel{d.reminders.length > 1 ? "s" : ""}</Badge>
                  )}
                </div>
              </TableCell>
              <TableCell>
                {linked ? (
                  <Link href={`${linkedPath}/${linked.id}`} className="text-muted-foreground underline-offset-4 hover:underline">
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
