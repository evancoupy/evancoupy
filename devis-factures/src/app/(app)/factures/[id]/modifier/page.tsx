import { Suspense } from "react";
import { EditDocument } from "@/components/documents/edit-document";
import { Loading } from "@/components/page-header";

export default function Page({ params }: PageProps<"/factures/[id]/modifier">) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <Suspense fallback={<Loading />}>
        <EditDocument type="INVOICE" params={params} />
      </Suspense>
    </div>
  );
}
