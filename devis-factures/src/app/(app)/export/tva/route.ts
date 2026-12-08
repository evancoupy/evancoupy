import { getCurrentUser } from "@/lib/auth/session";
import { todayUTC } from "@/lib/labels";
import { csvAmount, csvDate, csvResponse, readPeriod, vatReport } from "@/lib/reports";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Non authentifié", { status: 401 });
  const { year, period, from, to, label } = readPeriod(new URL(request.url).searchParams, todayUTC());
  const r = await vatReport(user.id, from, to);
  return csvResponse(
    `tva-${year}-${period}.csv`,
    ["Période", "Taux TVA %", "Chiffre d'affaires HT CHF", "TVA CHF"],
    [
      ...r.rates.map((x) => [label, x.rate, csvAmount(x.baseCents), csvAmount(x.vatCents)]),
      [label, "Total", csvAmount(r.baseCents), csvAmount(r.vatCents)],
      [],
      ["Du", csvDate(from), "Au (exclu)", csvDate(to)],
    ],
  );
}
