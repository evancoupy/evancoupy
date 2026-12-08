"use client";

import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { createDocument, updateDocument } from "@/app/actions/documents";
import { Field } from "@/components/field";
import { FormSelect } from "@/components/form-select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DocumentType } from "@/generated/prisma/enums";
import { DOC } from "@/lib/labels";
import { computeTotals, CURRENCIES, formatMoney, lineNet, toCents } from "@/lib/money";
import { VAT_RATES } from "@/lib/swiss";

type Line = { key: number; description: string; quantity: string; unit: string; unitPrice: string; vatRate: string };

let nextKey = 1;
const emptyLine = (vatRate: string): Line => ({
  key: nextKey++,
  description: "",
  quantity: "1",
  unit: "",
  unitPrice: "",
  vatRate,
});

/** Valeurs pré-remplies (modification, ou note de crédit créée depuis une facture). */
export type DocumentInitial = {
  id?: string;
  clientId: string;
  title: string;
  notes: string;
  currency: string;
  exchangeRate: string;
  discountPercent: string;
  lines: Omit<Line, "key">[];
  /** Note de crédit : facture créditée. */
  creditedInvoiceId?: string;
};

type Props = {
  type: DocumentType;
  clients: { value: string; label: string }[];
  defaultVatRate: string;
  issueDate: string;
  dueDate: string;
  initial?: DocumentInitial;
};

export function DocumentForm({ type, clients, defaultVatRate, issueDate, dueDate, initial }: Props) {
  const isEdit = !!initial?.id;
  const isCredit = type === "CREDIT_NOTE";
  const [state, action, pending] = useActionState(isEdit ? updateDocument : createDocument, undefined);
  const t = DOC[type];
  const [lines, setLines] = useState<Line[]>(() =>
    initial?.lines.length ? initial.lines.map((l) => ({ ...l, key: nextKey++ })) : [emptyLine(defaultVatRate)],
  );
  const [currency, setCurrency] = useState(initial?.currency ?? "CHF");
  const [discount, setDiscount] = useState(initial?.discountPercent ?? "0");
  const v = (k: string, d = "") => state?.values?.[k] ?? d;

  const update = (key: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const parsedLines = lines.map((l) => ({
    quantity: Number(l.quantity) || 0,
    unitPriceCents: toCents(Number(l.unitPrice) || 0),
    vatRate: Number(l.vatRate) || 0,
  }));
  const totals = computeTotals(parsedLines, { discountPercent: Number(discount) || 0, currency });
  const fmt = (c: number) => formatMoney(c, currency);

  const payload = JSON.stringify(
    lines.map((l) => ({ description: l.description, quantity: l.quantity, unit: l.unit, unitPrice: l.unitPrice, vatRate: l.vatRate })),
  );

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="lines" value={payload} />
      {isEdit && <input type="hidden" name="id" value={initial!.id} />}
      {isCredit && (
        <>
          <input type="hidden" name="creditedInvoiceId" value={initial?.creditedInvoiceId ?? ""} />
          <input type="hidden" name="clientId" value={initial?.clientId ?? ""} />
          <input type="hidden" name="currency" value={currency} />
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Informations</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-6">
          <div className="flex flex-col gap-2 sm:col-span-3">
            <Label htmlFor="clientId">Client *</Label>
            {isCredit ? (
              <Input id="clientId" value={clients[0]?.label ?? ""} disabled />
            ) : (
              <FormSelect
                id="clientId"
                name="clientId"
                items={clients}
                defaultValue={v("clientId", initial?.clientId) || undefined}
                placeholder="Choisir un client"
              />
            )}
          </div>
          <Field className="sm:col-span-3" label="Objet" name="title" placeholder="ex. Honoraires d'architecte" defaultValue={v("title", initial?.title)} />
          <Field className="sm:col-span-2" label={`${t.dateLabel} *`} name="issueDate" type="date" defaultValue={v("issueDate", issueDate)} required />
          {!isCredit && (
            <Field className="sm:col-span-2" label={`${t.dueLabel} *`} name="dueDate" type="date" defaultValue={v("dueDate", dueDate)} required />
          )}
          <div className="flex flex-col gap-2 sm:col-span-1">
            <Label htmlFor="currency">Devise</Label>
            {isCredit ? (
              <Input id="currency" value={currency} disabled />
            ) : (
              <FormSelect id="currency" name="currency" items={CURRENCIES} value={currency} onValueChange={setCurrency} />
            )}
          </div>
          <Field
            className="sm:col-span-1"
            label="Rabais %"
            name="discountPercent"
            type="number"
            step="0.01"
            min="0"
            max="100"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
          />
          {currency === "EUR" && !isCredit && (
            <Field
              className="sm:col-span-3"
              label="Taux de change * (CHF pour 1 EUR, pour la TVA)"
              name="exchangeRate"
              type="number"
              step="0.0001"
              min="0"
              placeholder="ex. 0.9350"
              defaultValue={v("exchangeRate", initial?.exchangeRate)}
              required
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lignes</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="hidden grid-cols-12 gap-2 text-xs text-muted-foreground sm:grid">
            <span className="col-span-4">Description</span>
            <span className="col-span-1">Qté</span>
            <span className="col-span-1">Unité</span>
            <span className="col-span-2">Prix unit. ({currency})</span>
            <span className="col-span-2">TVA</span>
            <span className="col-span-1 text-right">Montant</span>
          </div>
          {lines.map((l, i) => (
            <div key={l.key} className="grid grid-cols-2 items-center gap-2 border-b pb-3 sm:grid-cols-12 sm:border-0 sm:pb-0">
              <Input
                className="col-span-2 sm:col-span-4"
                placeholder="Description"
                aria-label="Description"
                value={l.description}
                onChange={(e) => update(l.key, { description: e.target.value })}
                required
              />
              <Input
                className="sm:col-span-1"
                type="number"
                step="any"
                min="0"
                aria-label="Quantité"
                value={l.quantity}
                onChange={(e) => update(l.key, { quantity: e.target.value })}
                required
              />
              <Input
                className="sm:col-span-1"
                placeholder="h, pce"
                aria-label="Unité"
                value={l.unit}
                onChange={(e) => update(l.key, { unit: e.target.value })}
              />
              <Input
                className="sm:col-span-2"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                aria-label="Prix unitaire"
                value={l.unitPrice}
                onChange={(e) => update(l.key, { unitPrice: e.target.value })}
                required
              />
              <div className="sm:col-span-2">
                <FormSelect items={VAT_RATES} value={l.vatRate} onValueChange={(vatRate) => update(l.key, { vatRate })} />
              </div>
              <span className="text-right text-sm tabular-nums sm:col-span-1">{fmt(lineNet(parsedLines[i]))}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="justify-self-end"
                aria-label="Supprimer la ligne"
                disabled={lines.length === 1}
                onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" className="self-start" onClick={() => setLines((ls) => [...ls, emptyLine(defaultVatRate)])}>
            <Plus /> Ajouter une ligne
          </Button>

          <dl className="ml-auto grid w-full max-w-xs grid-cols-2 gap-1 text-sm tabular-nums">
            {totals.discountCents > 0 && (
              <>
                <dt className="text-muted-foreground">Montant brut</dt>
                <dd className="text-right">{fmt(totals.grossCents)}</dd>
                <dt className="text-muted-foreground">Rabais {discount} %</dt>
                <dd className="text-right">−{fmt(totals.discountCents)}</dd>
              </>
            )}
            <dt className="text-muted-foreground">Sous-total HT</dt>
            <dd className="text-right">{fmt(totals.subtotalCents)}</dd>
            <dt className="text-muted-foreground">TVA</dt>
            <dd className="text-right">{fmt(totals.vatCents)}</dd>
            {currency === "CHF" && (
              <>
                <dt className="text-muted-foreground">Arrondi 0.05</dt>
                <dd className="text-right">{fmt(totals.roundingCents)}</dd>
              </>
            )}
            <dt className="font-semibold">Total</dt>
            <dd className="text-right font-semibold">{fmt(totals.totalCents)}</dd>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="notes">Remarques (imprimées sur le document)</Label>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              defaultValue={v("notes", initial?.notes)}
              className="rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Enregistrement…" : isEdit ? "Enregistrer les modifications" : t.create}
        </Button>
        {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      </div>
    </form>
  );
}
