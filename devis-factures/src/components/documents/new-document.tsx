import Link from "next/link";
import { io } from "next/cache";
import { DocumentForm } from "@/components/documents/document-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

export async function NewDocument({ type }: { type: DocumentType }) {
  const user = await requireUser();
  const [company, clients] = await Promise.all([
    db.company.findUnique({ where: { userId: user.id } }),
    db.client.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  if (!company) return <Missing title="Profil entreprise manquant" href="/profil" label="Compléter le profil" />;
  if (clients.length === 0) return <Missing title="Aucun client" href="/clients" label="Ajouter un client" />;

  await io();
  const today = todayUTC();

  return (
    <DocumentForm
      type={type}
      clients={clients.map((c) => ({ value: c.id, label: c.name }))}
      defaultVatRate={company.vatNumber ? "8.1" : "0"}
      issueDate={toDateInput(today)}
      dueDate={toDateInput(addDays(today, 30))}
    />
  );
}
