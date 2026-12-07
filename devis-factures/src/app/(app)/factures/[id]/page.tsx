import { Suspense } from "react";
import Link from "next/link";
import { DocumentDetail } from "@/components/documents/document-detail";
import { Loading } from "@/components/page-header";
import { DOC } from "@/lib/labels";

export default function Page({ params }: PageProps<"/factures/[id]">) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <Link href={DOC.INVOICE.path} className="text-sm text-muted-foreground hover:underline">
        ← {DOC.INVOICE.plural}
      </Link>
      <Suspense fallback={<Loading />}>
        <DocumentDetail type="INVOICE" params={params} />
      </Suspense>
    </div>
  );
}
