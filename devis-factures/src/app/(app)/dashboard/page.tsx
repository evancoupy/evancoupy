import { Suspense } from "react";
import Link from "next/link";
import { Building2, FileSignature, Plus } from "lucide-react";
import { Loading, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatCHF } from "@/lib/money";

async function Stats() {
  const user = await requireUser();
  const [company, quotes, open, paid] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id }, select: { id: true } }),
    db.document.aggregate({
      where: { userId: user.id, type: "QUOTE", status: { in: ["DRAFT", "SENT"] } },
      _sum: { totalCents: true },
      _count: true,
    }),
    db.document.aggregate({
      where: { userId: user.id, type: "INVOICE", status: { in: ["DRAFT", "SENT"] } },
      _sum: { totalCents: true },
      _count: true,
    }),
    db.document.aggregate({
      where: { userId: user.id, type: "INVOICE", status: "PAID" },
      _sum: { totalCents: true },
      _count: true,
    }),
  ]);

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
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>À encaisser ({open._count})</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatCHF(open._sum.totalCents ?? 0)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Encaissé ({paid._count})</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatCHF(paid._sum.totalCents ?? 0)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Devis en attente ({quotes._count})</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatCHF(quotes._sum.totalCents ?? 0)}</CardTitle>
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
          <Badge variant="secondary">CHF · arrondi 0.05</Badge>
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
