import { Suspense } from "react";
import Link from "next/link";
import { ClientDialog } from "@/components/clients/client-dialog";
import { DeleteClientButton } from "@/components/clients/delete-client-button";
import { Loading, PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

async function ClientsTable() {
  const user = await requireUser();
  const clients = await db.client.findMany({
    where: { userId: user.id },
    orderBy: { name: "asc" },
    include: { _count: { select: { documents: true } } },
  });

  if (clients.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">Aucun client pour l&apos;instant.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nom</TableHead>
          <TableHead>Adresse</TableHead>
          <TableHead>Email</TableHead>
          <TableHead className="text-right">Documents</TableHead>
          <TableHead className="w-20" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {clients.map(({ _count, ...c }) => (
          <TableRow key={c.id}>
            <TableCell className="font-medium">
              <Link href={`/clients/${c.id}`} className="underline-offset-4 hover:underline">
                {c.name}
              </Link>
            </TableCell>
            <TableCell>
              {[c.address, c.buildingNumber].filter(Boolean).join(" ")}, {c.country !== "CH" && `${c.country}-`}
              {c.zip} {c.city}
            </TableCell>
            <TableCell>{c.email ?? "—"}</TableCell>
            <TableCell className="text-right">{_count.documents}</TableCell>
            <TableCell className="text-right">
              <ClientDialog client={c} />
              <DeleteClientButton id={c.id} name={c.name} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function ClientsPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title="Clients" description="Débiteurs de vos factures.">
        <ClientDialog />
      </PageHeader>
      <Card>
        <CardContent>
          <Suspense fallback={<Loading />}>
            <ClientsTable />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
