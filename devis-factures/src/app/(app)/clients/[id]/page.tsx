import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, MapPin, Plus } from "lucide-react";
import { ClientDialog } from "@/components/clients/client-dialog";
import { DocumentsTable } from "@/components/documents/documents-table";
import { Loading, PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { COUNTRIES } from "@/lib/swiss";
import { formatMoney, invoiceBalance } from "@/lib/money";

async function ClientDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const client = await db.client.findFirst({
    where: { id, userId: user.id },
    include: {
      documents: {
        where: { type: "INVOICE", status: { not: "DRAFT" } },
        include: { payments: true, reminders: true, creditNotes: { select: { totalCents: true } } },
      },
    },
  });
  if (!client) notFound();

  // Totaux par devise : facturé et solde ouvert
  const byCurrency = new Map<string, { invoiced: number; open: number }>();
  for (const inv of client.documents) {
    const b = invoiceBalance(inv);
    const s = byCurrency.get(inv.currency) ?? { invoiced: 0, open: 0 };
    s.invoiced += inv.totalCents - b.creditedCents;
    s.open += Math.max(b.openCents, 0);
    byCurrency.set(inv.currency, s);
  }
  const info = { id: client.id, name: client.name, address: client.address, buildingNumber: client.buildingNumber, zip: client.zip, city: client.city, country: client.country, email: client.email };

  return (
    <>
      <PageHeader title={client.name} description="Fiche client">
        <div className="flex gap-2">
          <Link href="/devis/nouvelle" className={buttonVariants({ variant: "outline" })}>
            <Plus /> Devis
          </Link>
          <Link href="/factures/nouvelle" className={buttonVariants()}>
            <Plus /> Facture
          </Link>
        </div>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Coordonnées</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 text-muted-foreground" />
              <span>
                {[client.address, client.buildingNumber].filter(Boolean).join(" ")}
                <br />
                {client.zip} {client.city}, {COUNTRIES.find((c) => c.value === client.country)?.label ?? client.country}
              </span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="size-4 text-muted-foreground" />
              {client.email ? <a href={`mailto:${client.email}`} className="underline underline-offset-4">{client.email}</a> : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Chiffres</CardTitle>
            <CardDescription>Factures émises (notes de crédit déduites)</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-1 text-sm tabular-nums">
            {byCurrency.size === 0 && <span className="col-span-2 text-muted-foreground">Aucune facture émise.</span>}
            {[...byCurrency.entries()].map(([cur, s]) => (
              <div key={cur} className="contents">
                <span className="text-muted-foreground">Facturé {cur}</span>
                <span className="text-right">{formatMoney(s.invoiced, cur)}</span>
                <span className="text-muted-foreground">Solde ouvert {cur}</span>
                <span className="text-right font-medium">{formatMoney(s.open, cur)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {(["INVOICE", "QUOTE", "CREDIT_NOTE"] as const).map((type) => (
        <Card key={type}>
          <CardHeader>
            <CardTitle>{type === "INVOICE" ? "Factures" : type === "QUOTE" ? "Devis" : "Notes de crédit"}</CardTitle>
          </CardHeader>
          <CardContent>
            <DocumentsTable type={type} clientId={client.id} />
          </CardContent>
        </Card>
      ))}

      <div>
        <ClientDialog client={info} label="Modifier les informations" />
      </div>
    </>
  );
}

export default function ClientPage({ params }: PageProps<"/clients/[id]">) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <Link href="/recherche" className="text-sm text-muted-foreground hover:underline">
        ← Recherche
      </Link>
      <Suspense fallback={<Loading />}>
        <ClientDetail params={params} />
      </Suspense>
    </div>
  );
}
