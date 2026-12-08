import { Suspense } from "react";
import { ClientSearch } from "@/components/clients/client-search";
import { Loading, PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

async function SearchList() {
  const user = await requireUser();
  const clients = await db.client.findMany({
    where: { userId: user.id },
    orderBy: { name: "asc" },
    select: { id: true, name: true, city: true, email: true, _count: { select: { documents: true } } },
  });
  return <ClientSearch clients={clients.map(({ _count, ...c }) => ({ ...c, docs: _count.documents }))} />;
}

export default function RecherchePage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title="Recherche" description="Les clients apparaissent au fur et à mesure que vous tapez." />
      <Suspense fallback={<Loading />}>
        <SearchList />
      </Suspense>
    </div>
  );
}
