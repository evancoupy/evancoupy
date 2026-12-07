import { Suspense } from "react";
import { CompanyForm } from "@/components/company/company-form";
import { Loading, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatIBAN, isQRIBAN } from "@/lib/swiss";

async function CompanyCard() {
  const user = await requireUser();
  const company = await db.company.findUnique({ where: { userId: user.id } });
  const qr = company ? isQRIBAN(company.iban) : false;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Coordonnées
          {company && <Badge variant="secondary">{qr ? "QR-IBAN · référence QRR" : "IBAN · référence SCOR"}</Badge>}
        </CardTitle>
        <CardDescription>
          {company
            ? `Compte actuel : ${formatIBAN(company.iban)}`
            : "Ces informations apparaissent comme créancier sur vos QR-factures."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <CompanyForm defaults={company ?? { country: "CH" }} />
      </CardContent>
    </Card>
  );
}

export default function ProfilPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title="Profil entreprise" description="Émetteur des factures et compte bancaire (IBAN suisse)." />
      <Suspense fallback={<Loading />}>
        <CompanyCard />
      </Suspense>
    </div>
  );
}
