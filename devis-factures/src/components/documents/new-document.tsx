import Link from "next/link";
import { io } from "next/cache";
import { DocumentForm, type DocumentInitial } from "@/components/documents/document-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { DocumentLine } from "@/generated/prisma/client";
import type { DocumentType } from "@/generated/prisma/enums";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { addDays, toDateInput, todayUTC } from "@/lib/labels";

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

export function linesToForm(lines: DocumentLine[]): DocumentInitial["lines"] {
  return lines.map((l) => ({
    description: l.description,
    quantity: String(l.quantity),
    unit: l.unit ?? "",
    unitPrice: (l.unitPriceCents / 100).toFixed(2),
    vatRate: String(l.vatRate),
  }));
}

export async function NewDocument({
  type,
  searchParams,
}: {
  type: DocumentType;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const [company, clients] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id } }),
    db.client.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  if (!company) return <Missing title="Profil entreprise manquant" href="/profil" label="Compléter le profil" />;
  if (clients.length === 0) return <Missing title="Aucun client" href="/clients" label="Ajouter un client" />;

  await io();
  const today = todayUTC();
  const dates = { issueDate: toDateInput(today), dueDate: toDateInput(addDays(today, 30)) };
  const defaultVatRate = company.vatNumber ? "8.1" : "0";

  // Note de crédit : pré-remplie avec les lignes de la facture (crédit total par défaut)
  if (type === "CREDIT_NOTE") {
    const invoiceId = (await searchParams)?.facture;
    const inv = typeof invoiceId === "string"
      ? await db.document.findFirst({
          where: { id: invoiceId, userId: user.id, type: "INVOICE" },
          include: { client: true, lines: { orderBy: { position: "asc" } } },
        })
      : null;
    if (!inv) return <Missing title="Choisissez d'abord la facture à créditer" href="/factures" label="Voir les factures" />;
    return (
      <DocumentForm
        type="CREDIT_NOTE"
        clients={[{ value: inv.clientId, label: inv.client.name }]}
        defaultVatRate={defaultVatRate}
        {...dates}
        initial={{
          clientId: inv.clientId,
          creditedInvoiceId: inv.id,
          title: `Crédit sur facture ${inv.number}`,
          notes: "",
          currency: inv.currency,
          exchangeRate: inv.exchangeRate ? String(inv.exchangeRate) : "",
          discountPercent: String(inv.discountPercent),
          lines: linesToForm(inv.lines),
        }}
      />
    );
  }

  return (
    <DocumentForm
      type={type}
      clients={clients.map((c) => ({ value: c.id, label: c.name }))}
      defaultVatRate={defaultVatRate}
      {...dates}
    />
  );
}
