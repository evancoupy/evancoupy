import { Suspense } from "react";
import Link from "next/link";
import { DocumentDetail } from "@/components/documents/document-detail";
import { Loading } from "@/components/page-header";
import { DOC } from "@/lib/labels";

export default function Page({ params }: PageProps<"/notes-de-credit/[id]">) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <Link href={DOC.CREDIT_NOTE.path} className="text-sm text-muted-foreground hover:underline">
        ← {DOC.CREDIT_NOTE.plural}
      </Link>
      <Suspense fallback={<Loading />}>
        <DocumentDetail type="CREDIT_NOTE" params={params} />
      </Suspense>
    </div>
  );
}
