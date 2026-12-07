import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";

async function Stats() {
  const user = await requireUser();
  const [quotes, invoices] = await Promise.all([
    db.document.count({ where: { userId: user.id, type: "QUOTE" } }),
    db.document.count({ where: { userId: user.id, type: "INVOICE" } }),
  ]);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Devis</CardTitle>
          <CardDescription>{quotes} document(s)</CardDescription>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>QR-factures</CardTitle>
          <CardDescription>{invoices} document(s)</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">Tableau de bord</h1>
        <Badge variant="secondary">CHF · arrondi 0.05</Badge>
      </div>
      <Suspense fallback={<Card><CardContent>Chargement…</CardContent></Card>}>
        <Stats />
      </Suspense>
    </div>
  );
}
