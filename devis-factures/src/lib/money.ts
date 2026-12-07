// Règles monétaires : tous les montants sont manipulés en centimes (entiers).

/** Arrondi commercial suisse au 0.05 CHF (5 centimes) le plus proche. */
export function roundTo5Rappen(cents: number): number {
  return Math.round(cents / 5) * 5;
}

/** Convertit un montant CHF (ex. 12.35) en centimes. */
export function chfToCents(chf: number): number {
  return Math.round(chf * 100);
}

/** Convertit des centimes en CHF (ex. 1235 -> 12.35). */
export function centsToChf(cents: number): number {
  return cents / 100;
}

const chfFormatter = new Intl.NumberFormat("de-CH", {
  style: "currency",
  currency: "CHF",
  minimumFractionDigits: 2,
});

/** Formate des centimes en "CHF 1’234.55". */
export function formatCHF(cents: number): string {
  return chfFormatter.format(cents / 100);
}

export type LineInput = {
  quantity: number;
  unitPriceCents: number;
  vatRate: number; // en %
};

/** Totaux d'un document : TVA calculée par ligne, total final arrondi à 0.05. */
export function computeTotals(lines: LineInput[]) {
  let subtotalCents = 0;
  let vatCents = 0;
  for (const l of lines) {
    const net = Math.round(l.quantity * l.unitPriceCents);
    subtotalCents += net;
    vatCents += Math.round((net * l.vatRate) / 100);
  }
  const totalCents = roundTo5Rappen(subtotalCents + vatCents);
  return {
    subtotalCents,
    vatCents,
    roundingCents: totalCents - (subtotalCents + vatCents),
    totalCents,
  };
}
