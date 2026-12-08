import { Suspense } from "react";
import Link from "next/link";
import { Building2, FileSignature, Plus } from "lucide-react";
import { Loading, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { todayUTC } from "@/lib/labels";
import { formatMoney, invoiceBalance } from "@/lib/money";

async function Stats() {
  const user = await requireUser();
  const today = todayUTC();
  const yearStart = new Date(Date.UTC(today.getUTCFullYear(), 0, 1));
  const [company, quotes, invoices, payments] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id }, select: { id: true } }),
    db.document.findMany({
      where: { userId: user.id, type: "QUOTE", status: { in: ["DRAFT", "SENT"] } },
      select: { totalCents: true, currency: true },
    }),
    db.document.findMany({
      where: { userId: user.id, type: "INVOICE", status: { in: ["SENT", "PARTIAL"] } },
      select: {
        totalCents: true, currency: true, dueDate: true,
        payments: { select: { amountCents: true } },
        reminders: { select: { feeCents: true } },
        creditNotes: { select: { totalCents: true } },
      },
    }),
    db.payment.findMany({
      where: { document: { userId: user.id }, date: { gte: yearStart } },
      select: { amountCents: true, document: { select: { currency: true } } },
    }),
  ]);

  const sum = () => new Map<string, number>();
  const add = (m: Map<string, number>, cur: string, v: number) => m.set(cur, (m.get(cur) ?? 0) + v);
  const open = sum();
  const overdue = sum();
  let overdueCount = 0;
  for (const inv of invoices) {
    const o = invoiceBalance(inv).openCents;
    if (o <= 0) continue;
    add(open, inv.currency, o);
    if (inv.dueDate && inv.dueDate < today) {
      add(overdue, inv.currency, o);
      overdueCount++;
    }
  }
  const received = sum();
  for (const p of payments) add(received, p.document.currency, p.amountCents);
  const pending = sum();
  for (const q of quotes) add(pending, q.currency, q.totalCents);

  const show = (m: Map<string, number>) =>
    m.size === 0 ? formatMoney(0) : [...m.entries()].map(([cur, v]) => formatMoney(v, cur)).join(" · ");

  return (
    <div className="flex flex-col gap-4">
      {!company && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="size-5" /> Commencez par votre profil entreprise
            </CardTitle>
            <CardDescription>
              Nom, adresse et IBAN suisse sont nécessaires pour émettre une QR-facture.{" "}
              <Link href="/profil" className="underline">Compléter le profil</Link>
            </CardDescription>
          </CardHeader>
        </Card>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>À encaisser ({invoices.length})</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{show(open)}</CardTitle>
          </CardHeader>
        </Card>
        <Card className={overdueCount ? "ring-destructive/40" : undefined}>
          <CardHeader>
            <CardDescription>En retard ({overdueCount})</CardDescription>
            <CardTitle className={`text-2xl tabular-nums ${overdueCount ? "text-destructive" : ""}`}>{show(overdue)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Encaissé en {today.getUTCFullYear()} ({payments.length})</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{show(received)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Devis en attente ({quotes.length})</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{show(pending)}</CardTitle>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title="Tableau de bord">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">CHF / EUR · arrondi 0.05</Badge>
          <Link href="/devis/nouvelle" className={buttonVariants({ variant: "outline" })}>
            <FileSignature /> Nouveau devis
          </Link>
          <Link href="/factures/nouvelle" className={buttonVariants()}>
            <Plus /> Nouvelle facture
          </Link>
        </div>
      </PageHeader>
      <Suspense fallback={<Loading />}>
        <Stats />
      </Suspense>
    </div>
  );
}
