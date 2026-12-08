import "server-only";
import { db } from "@/lib/db";
import { computeTotals } from "@/lib/money";

/** Périodes de décompte TVA : année, semestres, trimestres. */
export const PERIODS = [
  { value: "T1", label: "1er trimestre", months: [0, 3] },
  { value: "T2", label: "2e trimestre", months: [3, 6] },
  { value: "T3", label: "3e trimestre", months: [6, 9] },
  { value: "T4", label: "4e trimestre", months: [9, 12] },
  { value: "S1", label: "1er semestre", months: [0, 6] },
  { value: "S2", label: "2e semestre", months: [6, 12] },
  { value: "A", label: "Année entière", months: [0, 12] },
] as const;

/** Bornes [from, to[ en UTC (les dates des documents sont stockées à minuit UTC). */
export function periodRange(year: number, period: string) {
  const p = PERIODS.find((x) => x.value === period) ?? PERIODS[6];
  return {
    from: new Date(Date.UTC(year, p.months[0], 1)),
    to: new Date(Date.UTC(year, p.months[1], 1)),
    label: `${p.label} ${year}`,
  };
}

/** Lit `annee` / `periode` depuis les paramètres d'URL, avec repli sur le trimestre en cours. */
export function readPeriod(params: URLSearchParams | Record<string, string | string[] | undefined>, today: Date) {
  const get = (k: string) => {
    const v = params instanceof URLSearchParams ? params.get(k) : params[k];
    return Array.isArray(v) ? v[0] : (v ?? undefined);
  };
  const year = Number(get("annee")) || today.getUTCFullYear();
  const period = PERIODS.some((p) => p.value === get("periode"))
    ? get("periode")!
    : `T${Math.floor(today.getUTCMonth() / 3) + 1}`;
  return { year, period, ...periodRange(year, period) };
}

/** Convertit un montant en centimes CHF (taux EUR→CHF du document). */
const toChf = (cents: number, currency: string, rate: number | null) =>
  currency === "CHF" ? cents : Math.round(cents * (rate ?? 1));

/**
 * Décompte TVA (méthode effective, selon les contre-prestations convenues) :
 * factures émises − notes de crédit, par date d'émission, groupées par taux, en CHF.
 */
export async function vatReport(userId: string, from: Date, to: Date) {
  const docs = await db.document.findMany({
    where: {
      userId,
      type: { in: ["INVOICE", "CREDIT_NOTE"] },
      status: { not: "DRAFT" },
      issueDate: { gte: from, lt: to },
      // Une facture annulée sans note de crédit (ancienne donnée) ne compte pas
      NOT: { type: "INVOICE", status: "CANCELLED", creditNotes: { none: {} } },
    },
    include: { lines: true, client: { select: { name: true } } },
    orderBy: [{ issueDate: "asc" }, { number: "asc" }],
  });

  const byRate = new Map<number, { baseCents: number; vatCents: number }>();
  const rows = docs.map((d) => {
    const sign = d.type === "CREDIT_NOTE" ? -1 : 1;
    const t = computeTotals(d.lines, { discountPercent: d.discountPercent, currency: d.currency });
    for (const r of t.vatByRate) {
      const acc = byRate.get(r.rate) ?? { baseCents: 0, vatCents: 0 };
      acc.baseCents += sign * toChf(r.baseCents, d.currency, d.exchangeRate);
      acc.vatCents += sign * toChf(r.vatCents, d.currency, d.exchangeRate);
      byRate.set(r.rate, acc);
    }
    return {
      id: d.id,
      type: d.type,
      number: d.number,
      issueDate: d.issueDate,
      client: d.client.name,
      currency: d.currency,
      exchangeRate: d.exchangeRate,
      subtotalCents: sign * d.subtotalCents,
      vatCents: sign * d.vatCents,
      totalCents: sign * d.totalCents,
      totalChfCents: sign * toChf(d.totalCents, d.currency, d.exchangeRate),
    };
  });

  const rates = [...byRate.entries()].map(([rate, v]) => ({ rate, ...v })).sort((a, b) => b.rate - a.rate);
  return {
    rows,
    rates,
    baseCents: rates.reduce((s, r) => s + r.baseCents, 0),
    vatCents: rates.reduce((s, r) => s + r.vatCents, 0),
  };
}

/** Paiements reçus sur la période (date de paiement). */
export async function paymentsReport(userId: string, from: Date, to: Date) {
  return db.payment.findMany({
    where: { date: { gte: from, lt: to }, document: { userId } },
    include: { document: { select: { number: true, currency: true, exchangeRate: true, client: { select: { name: true } } } } },
    orderBy: { date: "asc" },
  });
}

// ---------- CSV (séparateur ";" + BOM UTF-8 : s'ouvre directement dans Excel) ----------

const cell = (v: string | number | null | undefined) => {
  const s = v == null ? "" : String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** Montant en centimes → "1234.50" (point décimal, sans séparateur de milliers). */
export const csvAmount = (cents: number) => (cents / 100).toFixed(2);
export const csvDate = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");

export function csvResponse(filename: string, header: string[], rows: (string | number | null | undefined)[][]) {
  const body = [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
  return new Response("﻿" + body + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
