import { Suspense } from "react";
import { DocumentsTable } from "@/components/documents/documents-table";
import { Loading, PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { DOC } from "@/lib/labels";

const t = DOC.CREDIT_NOTE;

export default function Page() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title={t.plural} description={t.description} />
      <Card>
        <CardContent>
          <Suspense fallback={<Loading />}>
            <DocumentsTable type="CREDIT_NOTE" />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
