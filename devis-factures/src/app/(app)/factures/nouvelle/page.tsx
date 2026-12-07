import { Suspense } from "react";
import { NewDocument } from "@/components/documents/new-document";
import { Loading, PageHeader } from "@/components/page-header";
import { DOC } from "@/lib/labels";

export default function Page() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title={DOC.INVOICE.new} description="Total arrondi automatiquement à 0.05 CHF." />
      <Suspense fallback={<Loading />}>
        <NewDocument type="INVOICE" />
      </Suspense>
    </div>
  );
}
