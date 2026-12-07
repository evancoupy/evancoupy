import { Suspense } from "react";
import { EditDocument } from "@/components/documents/edit-document";
import { Loading } from "@/components/page-header";

export default function Page({ params }: PageProps<"/devis/[id]/modifier">) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <Suspense fallback={<Loading />}>
        <EditDocument type="QUOTE" params={params} />
      </Suspense>
    </div>
  );
}
