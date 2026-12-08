import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { DOC, statusLabel, todayUTC } from "@/lib/labels";
import { invoiceBalance } from "@/lib/money";
import { csvAmount, csvDate, csvResponse, readPeriod } from "@/lib/reports";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Non authentifié", { status: 401 });
  const params = new URL(request.url).searchParams;
  const all = params.has("tout");
  const { year, period, from, to } = readPeriod(params, todayUTC());

  const docs = await db.document.findMany({
    where: {
      userId: user.id,
      issueDate: { gte: from, lt: to },
      ...(all ? {} : { type: { in: ["INVOICE", "CREDIT_NOTE"] }, status: { not: "DRAFT" } }),
    },
    include: {
      client: { select: { name: true } },
      payments: { select: { amountCents: true } },
      reminders: { select: { feeCents: true } },
      creditNotes: { select: { totalCents: true } },
      creditedInvoice: { select: { number: true } },
    },
    orderBy: [{ type: "asc" }, { number: "asc" }],
  });

  return csvResponse(
    `${all ? "documents" : "factures"}-${year}-${period}.csv`,
    ["Type", "Numéro", "Date", "Échéance", "Client", "Statut", "Devise", "Taux EUR→CHF", "Rabais %", "HT", "TVA", "Total",
      "Frais de rappel", "Payé", "Crédité", "Solde ouvert", "Facture créditée"],
    docs.map((d) => {
      const sign = d.type === "CREDIT_NOTE" ? -1 : 1;
      const b = d.type === "INVOICE" ? invoiceBalance(d) : null;
      return [
        DOC[d.type].label, d.number, csvDate(d.issueDate), csvDate(d.dueDate), d.client.name,
        statusLabel(d.type, d.status), d.currency, d.exchangeRate ?? "", d.discountPercent || "",
        csvAmount(sign * d.subtotalCents), csvAmount(sign * d.vatCents), csvAmount(sign * d.totalCents),
        b ? csvAmount(b.feesCents) : "", b ? csvAmount(b.paidCents) : "", b ? csvAmount(b.creditedCents) : "",
        b ? csvAmount(b.openCents) : "", d.creditedInvoice?.number ?? "",
      ];
    }),
  );
}
