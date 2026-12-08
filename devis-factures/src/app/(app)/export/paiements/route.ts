import { getCurrentUser } from "@/lib/auth/session";
import { todayUTC } from "@/lib/labels";
import { csvAmount, csvDate, csvResponse, paymentsReport, readPeriod } from "@/lib/reports";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Non authentifié", { status: 401 });
  const { year, period, from, to } = readPeriod(new URL(request.url).searchParams, todayUTC());
  const payments = await paymentsReport(user.id, from, to);
  return csvResponse(
    `paiements-${year}-${period}.csv`,
    ["Date", "Facture", "Client", "Devise", "Montant", "Montant CHF", "Note"],
    payments.map((p) => [
      csvDate(p.date), p.document.number, p.document.client.name, p.document.currency, csvAmount(p.amountCents),
      csvAmount(p.document.currency === "CHF" ? p.amountCents : Math.round(p.amountCents * (p.document.exchangeRate ?? 1))),
      p.note ?? "",
    ]),
  );
}
