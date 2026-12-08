import { Suspense } from "react";
import { NewDocument } from "@/components/documents/new-document";
import { Loading, PageHeader } from "@/components/page-header";

export default function Page({ searchParams }: PageProps<"/notes-de-credit/nouvelle">) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        title="Nouvelle note de crédit"
        description="Pré-remplie avec la facture (crédit total). Modifiez les lignes pour un crédit partiel."
      />
      <Suspense fallback={<Loading />}>
        <NewDocument type="CREDIT_NOTE" searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
