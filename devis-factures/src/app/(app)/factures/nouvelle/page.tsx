import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { InvoiceForm } from "@/components/invoices/invoice-form";
import { Loading, PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { toDateInput } from "@/lib/labels";

function Missing({ title, href, label }: { title: string; href: string; label: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          <Link href={href} className={buttonVariants({ variant: "outline", className: "mt-2" })}>
            {label}
          </Link>
        </CardDescription>
      </CardHeader>
    </Card>
  );
}

async function NewInvoice() {
  const user = await requireUser();
  const [company, clients] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id } }),
    db.client.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  if (!company) return <Missing title="Profil entreprise manquant" href="/profil" label="Compléter le profil" />;
  if (clients.length === 0) return <Missing title="Aucun client" href="/clients" label="Ajouter un client" />;

  await io();
  const today = new Date();
  const due = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

  return (
    <InvoiceForm
      clients={clients.map((c) => ({ value: c.id, label: c.name }))}
      defaultVatRate={company.vatNumber ? "8.1" : "0"}
      issueDate={toDateInput(today)}
      dueDate={toDateInput(due)}
    />
  );
}

export default function NouvelleFacturePage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title="Nouvelle facture" description="Total arrondi automatiquement à 0.05 CHF." />
      <Suspense fallback={<Loading />}>
        <NewInvoice />
      </Suspense>
    </div>
  );
}
