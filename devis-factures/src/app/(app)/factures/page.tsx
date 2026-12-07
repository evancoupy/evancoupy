import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { DocumentsTable } from "@/components/documents/documents-table";
import { Loading, PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DOC } from "@/lib/labels";

const t = DOC.INVOICE;

export default function Page() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title={t.plural} description={t.description}>
        <Link href={`${t.path}/nouvelle`} className={buttonVariants()}>
          <Plus /> {t.new}
        </Link>
      </PageHeader>
      <Card>
        <CardContent>
          <Suspense fallback={<Loading />}>
            <DocumentsTable type="INVOICE" />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
