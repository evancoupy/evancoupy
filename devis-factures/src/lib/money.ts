// Règles monétaires : tous les montants sont manipulés en centimes (entiers).

export const CURRENCIES = [
  { value: "CHF", label: "CHF" },
  { value: "EUR", label: "EUR" },
] as const;
export type Currency = "CHF" | "EUR";

/** Arrondi commercial suisse au 0.05 CHF (5 centimes) le plus proche. */
export function roundTo5Rappen(cents: number): number {
  return Math.round(cents / 5) * 5;
}

/** Arrondi du total à payer : 0.05 en CHF, au centime en EUR. */
export function roundTotal(cents: number, currency: string = "CHF"): number {
  return currency === "CHF" ? roundTo5Rappen(cents) : Math.round(cents);
}

/** Convertit un montant (ex. 12.35) en centimes. */
export function chfToCents(amount: number): number {
  return Math.round(amount * 100);
}
export const toCents = chfToCents;

/** Convertit des centimes en unités (ex. 1235 -> 12.35). */
export function centsToChf(cents: number): number {
  return cents / 100;
}

const formatters = new Map<string, Intl.NumberFormat>();

/** Formate des centimes : "CHF 1’234.55" / "EUR 1’234.55". */
export function formatMoney(cents: number, currency: string = "CHF"): string {
  let f = formatters.get(currency);
  if (!f) {
    f = new Intl.NumberFormat("de-CH", { style: "currency", currency, minimumFractionDigits: 2 });
    formatters.set(currency, f);
  }
  return f.format(cents / 100);
}

/** Compatibilité : montant en CHF. */
export function formatCHF(cents: number): string {
  return formatMoney(cents, "CHF");
}

export type LineInput = {
  quantity: number;
  unitPriceCents: number;
  vatRate: number; // en %
};

/** Montant HT brut d'une ligne (avant rabais). */
export function lineNet(l: Pick<LineInput, "quantity" | "unitPriceCents">) {
  return Math.round(l.quantity * l.unitPriceCents);
}

/**
 * Totaux d'un document.
 * - rabais global (%) appliqué à chaque ligne avant TVA ;
 * - TVA calculée par ligne sur le montant après rabais ;
 * - total arrondi à 0.05 en CHF (au centime en EUR).
 */
export function computeTotals(
  lines: LineInput[],
  opts: { discountPercent?: number; currency?: string } = {},
) {
  const discount = opts.discountPercent ?? 0;
  let grossCents = 0;
  let discountCents = 0;
  let vatCents = 0;
  const byRate = new Map<number, { baseCents: number; vatCents: number }>();
  for (const l of lines) {
    const net = lineNet(l);
    const lineDiscount = Math.round((net * discount) / 100);
    const base = net - lineDiscount;
    const vat = Math.round((base * l.vatRate) / 100);
    grossCents += net;
    discountCents += lineDiscount;
    vatCents += vat;
    const r = byRate.get(l.vatRate) ?? { baseCents: 0, vatCents: 0 };
    r.baseCents += base;
    r.vatCents += vat;
    byRate.set(l.vatRate, r);
  }
  const subtotalCents = grossCents - discountCents;
  const totalCents = roundTotal(subtotalCents + vatCents, opts.currency);
  return {
    grossCents,
    discountCents,
    subtotalCents,
    vatCents,
    roundingCents: totalCents - (subtotalCents + vatCents),
    totalCents,
    vatByRate: [...byRate.entries()]
      .map(([rate, v]) => ({ rate, ...v }))
      .sort((a, b) => b.rate - a.rate),
  };
}

/** Solde d'une facture : total + frais de rappel − paiements − notes de crédit. */
export function invoiceBalance(inv: {
  totalCents: number;
  payments?: { amountCents: number }[];
  creditNotes?: { totalCents: number }[];
  reminders?: { feeCents: number }[];
}) {
  const feesCents = (inv.reminders ?? []).reduce((s, r) => s + r.feeCents, 0);
  const paidCents = (inv.payments ?? []).reduce((s, p) => s + p.amountCents, 0);
  const creditedCents = (inv.creditNotes ?? []).reduce((s, c) => s + c.totalCents, 0);
  const dueCents = inv.totalCents + feesCents;
  return { feesCents, paidCents, creditedCents, dueCents, openCents: dueCents - paidCents - creditedCents };
}
