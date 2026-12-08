import { Suspense } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { Loading, PageHeader } from "@/components/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth/session";
import { DOC, formatDate, todayUTC } from "@/lib/labels";
import { formatMoney } from "@/lib/money";
import { PERIODS, readPeriod, vatReport } from "@/lib/reports";

const selectClass = "h-9 rounded-md border bg-background px-3 text-sm";

async function Report({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const params = await searchParams;
  const today = todayUTC();
  const { year, period, from, to, label } = readPeriod(params, today);
  const report = await vatReport(user.id, from, to);
  const qs = `annee=${year}&periode=${period}`;
  const years = Array.from({ length: 6 }, (_, i) => today.getUTCFullYear() - i);

  return (
    <>
      <form className="flex flex-wrap items-end gap-2" method="get">
        <label className="flex flex-col gap-1 text-sm">
          Année
          <select name="annee" defaultValue={year} className={selectClass}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Période
          <select name="periode" defaultValue={period} className={selectClass}>
            {PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </label>
        <Button type="submit" variant="outline">Afficher</Button>
      </form>

      <Card>
        <CardHeader>
          <CardTitle>Décompte TVA — {label}</CardTitle>
          <CardDescription>
            Méthode effective, contre-prestations convenues : factures émises moins notes de crédit, par date
            d&apos;émission. Montants en CHF (EUR convertis au taux de chaque document).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Taux</TableHead>
                <TableHead className="text-right">Chiffre d&apos;affaires HT</TableHead>
                <TableHead className="text-right">TVA due</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.rates.map((r) => (
                <TableRow key={r.rate}>
                  <TableCell>{r.rate} %</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(r.baseCents)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(r.vatCents)}</TableCell>
                </TableRow>
              ))}
              {report.rates.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">Aucune facture sur cette période.</TableCell>
                </TableRow>
              )}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell>Total</TableCell>
                <TableCell className="text-right tabular-nums">{formatMoney(report.baseCents)}</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{formatMoney(report.vatCents)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
          <p className="mt-3 text-xs text-muted-foreground">
            Aide à la préparation du décompte AFC : à vérifier avec votre fiduciaire (TVA sur les achats / impôt
            préalable non gérée ici).
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Export (CSV pour Excel ou votre fiduciaire)</CardTitle>
          <CardDescription>Pour la période sélectionnée.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <a href={`/export/tva?${qs}`} className={buttonVariants({ variant: "outline" })}><Download /> Décompte TVA</a>
          <a href={`/export/documents?${qs}`} className={buttonVariants({ variant: "outline" })}><Download /> Factures & notes de crédit</a>
          <a href={`/export/paiements?${qs}`} className={buttonVariants({ variant: "outline" })}><Download /> Paiements reçus</a>
          <a href={`/export/documents?${qs}&tout=1`} className={buttonVariants({ variant: "outline" })}><Download /> Tous les documents (y c. devis)</a>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Détail ({report.rows.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>N°</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="text-right">HT</TableHead>
                <TableHead className="text-right">TVA</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Total CHF</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <Link href={`${DOC[r.type].path}/${r.id}`} className="font-medium hover:underline">{r.number}</Link>
                  </TableCell>
                  <TableCell>{formatDate(r.issueDate)}</TableCell>
                  <TableCell>{r.client}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(r.subtotalCents, r.currency)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(r.vatCents, r.currency)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(r.totalCents, r.currency)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(r.totalChfCents)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}

export default function TvaPage({ searchParams }: PageProps<"/tva">) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title="TVA & export" description="Décompte TVA par période et exports comptables." />
      <Suspense fallback={<Loading />}>
        <Report searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
