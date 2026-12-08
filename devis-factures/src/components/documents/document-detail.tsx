import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Eye, FileMinus, Link2, Pencil } from "lucide-react";
import { formatReference } from "swissqrbill/utils";
import { DocumentActions } from "@/components/documents/document-actions";
import {
  DeleteLastReminderButton,
  DeletePaymentButton,
  PaymentDialog,
  ReminderDialog,
} from "@/components/documents/payment-dialogs";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DocumentType } from "@/generated/prisma/enums";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { canDeleteInvoice } from "@/lib/documents";
import {
  addDays,
  DOC,
  formatDate,
  isEditable,
  reminderLabel,
  STATUS_VARIANTS,
  statusLabel,
  toDateInput,
  todayUTC,
} from "@/lib/labels";
import { computeTotals, formatMoney, invoiceBalance, lineNet } from "@/lib/money";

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
      creditedInvoice: { select: { id: true, number: true, issueDate: true } },
      creditNotes: { select: { id: true, number: true, issueDate: true, totalCents: true }, orderBy: { number: "asc" } },
      payments: { orderBy: { date: "asc" } },
      reminders: { orderBy: { level: "asc" } },
    },
  });
  if (!doc) notFound();

  const fmt = (c: number) => formatMoney(c, doc.currency);
  const totals = computeTotals(doc.lines, { discountPercent: doc.discountPercent, currency: doc.currency });
  const invoice = doc.invoices[0];
  const isInvoice = type === "INVOICE";
  const balance = invoiceBalance(doc);
  const today = todayUTC();
  const lastDue = doc.reminders.at(-1)?.dueDate ?? doc.dueDate;
  const overdue =
    isInvoice && (doc.status === "SENT" || doc.status === "PARTIAL") && balance.openCents > 0 && !!lastDue && lastDue < today;
  const canDelete =
    type === "QUOTE" ? true : isInvoice ? await canDeleteInvoice(user.id, doc.id) : false;
  const creditable = doc.totalCents - balance.creditedCents;
  const nextLevel = doc.reminders.length + 1;

  return (
    <>
      <PageHeader title={`${t.label} ${doc.number}`} description={doc.title ?? undefined}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={STATUS_VARIANTS[doc.status]}>{statusLabel(type, doc.status)}</Badge>
          {overdue && <Badge variant="destructive">En retard</Badge>}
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

      {(invoice || doc.sourceQuote || doc.creditedInvoice) && (
        <Card size="sm">
          <CardContent className="flex items-center gap-2 text-sm">
            <Link2 className="size-4 text-muted-foreground" />
            {invoice && (
              <>
                Converti en facture
                <Link href={`/factures/${invoice.id}`} className="font-medium underline underline-offset-4">
                  {invoice.number}
                </Link>
              </>
            )}
            {doc.sourceQuote && (
              <>
                Créée depuis le devis
                <Link href={`/devis/${doc.sourceQuote.id}`} className="font-medium underline underline-offset-4">
                  {doc.sourceQuote.number}
                </Link>
              </>
            )}
            {doc.creditedInvoice && (
              <>
                Crédite la facture
                <Link href={`/factures/${doc.creditedInvoice.id}`} className="font-medium underline underline-offset-4">
                  {doc.creditedInvoice.number}
                </Link>
                du {formatDate(doc.creditedInvoice.issueDate)}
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
            <Link href={`/clients/${doc.client.id}`} className="font-medium underline-offset-4 hover:underline">
              {doc.client.name}
            </Link>
            <p>{[doc.client.address, doc.client.buildingNumber].filter(Boolean).join(" ")}</p>
            <p>
              {doc.client.country !== "CH" && `${doc.client.country}-`}
              {doc.client.zip} {doc.client.city}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{type === "QUOTE" ? "Validité" : "Informations"}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-1 text-sm">
            <span className="text-muted-foreground">Date</span>
            <span>{formatDate(doc.issueDate)}</span>
            {doc.dueDate && (
              <>
                <span className="text-muted-foreground">{t.dueLabel}</span>
                <span>{formatDate(doc.dueDate)}</span>
              </>
            )}
            <span className="text-muted-foreground">Devise</span>
            <span>
              {doc.currency}
              {doc.exchangeRate ? ` (1 EUR = ${doc.exchangeRate} CHF)` : ""}
            </span>
            {isInvoice && (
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
                  <TableCell className="text-right tabular-nums">{fmt(l.unitPriceCents)}</TableCell>
                  <TableCell className="text-right">{l.vatRate} %</TableCell>
                  <TableCell className="text-right tabular-nums">{fmt(lineNet(l))}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              {totals.discountCents > 0 && (
                <>
                  <TotalRow label="Montant brut" value={fmt(totals.grossCents)} />
                  <TotalRow label={`Rabais ${doc.discountPercent} %`} value={`−${fmt(totals.discountCents)}`} />
                </>
              )}
              <TotalRow label="Sous-total HT" value={fmt(doc.subtotalCents)} />
              {totals.vatByRate
                .filter((r) => r.rate > 0)
                .map((r) => (
                  <TotalRow key={r.rate} label={`TVA ${r.rate} %`} value={fmt(r.vatCents)} />
                ))}
              {totals.roundingCents !== 0 && <TotalRow label="Arrondi 0.05" value={fmt(totals.roundingCents)} />}
              <TotalRow label="Total" value={fmt(doc.totalCents)} bold />
            </TableFooter>
          </Table>
          {doc.notes && <p className="mt-4 whitespace-pre-line text-sm text-muted-foreground">{doc.notes}</p>}
        </CardContent>
      </Card>

      {isInvoice && doc.status !== "DRAFT" && (
        <Card>
          <CardHeader>
            <CardTitle>Suivi du paiement</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <dl className="grid max-w-sm grid-cols-2 gap-1 text-sm tabular-nums">
              <dt className="text-muted-foreground">Total facture</dt>
              <dd className="text-right">{fmt(doc.totalCents)}</dd>
              {balance.feesCents > 0 && (
                <>
                  <dt className="text-muted-foreground">Frais de rappel</dt>
                  <dd className="text-right">+{fmt(balance.feesCents)}</dd>
                </>
              )}
              {balance.paidCents > 0 && (
                <>
                  <dt className="text-muted-foreground">Paiements reçus</dt>
                  <dd className="text-right">−{fmt(balance.paidCents)}</dd>
                </>
              )}
              {balance.creditedCents > 0 && (
                <>
                  <dt className="text-muted-foreground">Notes de crédit</dt>
                  <dd className="text-right">−{fmt(balance.creditedCents)}</dd>
                </>
              )}
              <dt className="font-semibold">{balance.openCents < 0 ? "Trop-perçu (à rembourser)" : "Solde ouvert"}</dt>
              <dd className="text-right font-semibold">{fmt(Math.abs(balance.openCents))}</dd>
            </dl>

            <div className="flex flex-wrap gap-2">
              {balance.openCents > 0 && doc.status !== "CANCELLED" && (
                <PaymentDialog
                  invoiceId={doc.id}
                  today={toDateInput(today)}
                  openAmount={(balance.openCents / 100).toFixed(2)}
                  currency={doc.currency}
                />
              )}
              {balance.openCents > 0 && (doc.status === "SENT" || doc.status === "PARTIAL") && (
                <ReminderDialog
                  invoiceId={doc.id}
                  level={reminderLabel(nextLevel)}
                  today={toDateInput(today)}
                  dueDate={toDateInput(addDays(today, 10))}
                  defaultFee={nextLevel === 1 ? "0" : nextLevel === 2 ? "20" : "30"}
                  currency={doc.currency}
                />
              )}
              {creditable > 0 && (
                <Link href={`/notes-de-credit/nouvelle?facture=${doc.id}`} className={buttonVariants({ variant: "outline" })}>
                  <FileMinus /> Créer une note de crédit
                </Link>
              )}
            </div>

            {doc.payments.length > 0 && (
              <Section title="Paiements">
                {doc.payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{formatDate(p.date)}</TableCell>
                    <TableCell className="text-muted-foreground">{p.note ?? ""}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(p.amountCents)}</TableCell>
                    <TableCell className="w-10 text-right">
                      <DeletePaymentButton id={p.id} />
                    </TableCell>
                  </TableRow>
                ))}
              </Section>
            )}

            {doc.reminders.length > 0 && (
              <Section title="Rappels">
                {doc.reminders.map((r, i) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      {reminderLabel(r.level)} du {formatDate(r.date)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      délai {formatDate(r.dueDate)}
                      {r.feeCents > 0 && ` · frais ${fmt(r.feeCents)}`}
                    </TableCell>
                    <TableCell className="text-right">
                      <a href={`/factures/${doc.id}/rappels/${r.id}/pdf`} className="underline underline-offset-4">
                        PDF
                      </a>
                    </TableCell>
                    <TableCell className="w-10 text-right">
                      {i === doc.reminders.length - 1 && <DeleteLastReminderButton invoiceId={doc.id} />}
                    </TableCell>
                  </TableRow>
                ))}
              </Section>
            )}

            {doc.creditNotes.length > 0 && (
              <Section title="Notes de crédit">
                {doc.creditNotes.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Link href={`/notes-de-credit/${c.id}`} className="underline underline-offset-4">
                        {c.number}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(c.issueDate)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(c.totalCents)}</TableCell>
                    <TableCell />
                  </TableRow>
                ))}
              </Section>
            )}
          </CardContent>
        </Card>
      )}

      {type !== "CREDIT_NOTE" && (
        <DocumentActions id={doc.id} type={type} status={doc.status} converted={!!invoice} canDelete={canDelete} />
      )}
    </>
  );
}

function TotalRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <TableRow>
      <TableCell colSpan={5} className={bold ? "text-right font-semibold" : "text-right"}>
        {label}
      </TableCell>
      <TableCell className={bold ? "text-right font-semibold tabular-nums" : "text-right tabular-nums"}>{value}</TableCell>
    </TableRow>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-1 text-sm font-medium">{title}</h3>
      <Table>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  );
}
