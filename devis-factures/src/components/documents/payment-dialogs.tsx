"use client";

import { useActionState, useState, useTransition } from "react";
import { BellRing, Banknote, Trash2 } from "lucide-react";
import { addPayment, addReminder, deleteLastReminder, deletePayment } from "@/app/actions/payments";
import type { FormState } from "@/app/actions/types";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

function useDialogAction(action: (s: FormState, f: FormData) => Promise<FormState>) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const res = await action(prev, fd);
    if (res?.ok) setOpen(false);
    return res;
  }, undefined);
  return { open, setOpen, state, formAction, pending };
}

export function PaymentDialog({
  invoiceId,
  today,
  openAmount,
  currency,
}: {
  invoiceId: string;
  today: string;
  openAmount: string;
  currency: string;
}) {
  const { open, setOpen, state, formAction, pending } = useDialogAction(addPayment);
  const v = (k: string, d: string) => state?.values?.[k] ?? d;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Banknote /> Enregistrer un paiement
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Enregistrer un paiement</DialogTitle>
          <DialogDescription>Paiement total ou partiel, en {currency}.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="grid gap-4">
          <input type="hidden" name="invoiceId" value={invoiceId} />
          <Field label="Date du paiement" name="date" type="date" defaultValue={v("date", today)} required />
          <Field label={`Montant (${currency})`} name="amount" type="number" step="0.01" min="0.01" defaultValue={v("amount", openAmount)} required />
          <Field label="Remarque" name="note" placeholder="ex. virement, espèces…" defaultValue={v("note", "")} />
          {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ReminderDialog({
  invoiceId,
  level,
  today,
  dueDate,
  defaultFee,
  currency,
}: {
  invoiceId: string;
  level: string;
  today: string;
  dueDate: string;
  defaultFee: string;
  currency: string;
}) {
  const { open, setOpen, state, formAction, pending } = useDialogAction(addReminder);
  const v = (k: string, d: string) => state?.values?.[k] ?? d;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        <BellRing /> Créer le {level}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{level[0].toUpperCase() + level.slice(1)}</DialogTitle>
          <DialogDescription>
            Les frais sont ajoutés au solde. Ils ne sont dus que s&apos;ils sont prévus dans vos conditions générales.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="grid gap-4">
          <input type="hidden" name="invoiceId" value={invoiceId} />
          <Field label="Date du rappel" name="date" type="date" defaultValue={v("date", today)} required />
          <Field label="Nouveau délai de paiement" name="dueDate" type="date" defaultValue={v("dueDate", dueDate)} required />
          <Field label={`Frais de rappel (${currency})`} name="fee" type="number" step="0.05" min="0" defaultValue={v("fee", defaultFee)} />
          {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Création…" : "Créer le rappel"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeletePaymentButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Supprimer le paiement"
      disabled={pending}
      onClick={() => confirm("Supprimer ce paiement ?") && start(() => deletePayment(id))}
    >
      <Trash2 />
    </Button>
  );
}

export function DeleteLastReminderButton({ invoiceId }: { invoiceId: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Supprimer le dernier rappel"
      disabled={pending}
      onClick={() => confirm("Supprimer le dernier rappel ?") && start(() => deleteLastReminder(invoiceId))}
    >
      <Trash2 />
    </Button>
  );
}
