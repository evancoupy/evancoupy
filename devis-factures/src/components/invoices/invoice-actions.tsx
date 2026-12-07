"use client";

import { useTransition } from "react";
import { CheckCircle2, Send, Trash2, Undo2 } from "lucide-react";
import { deleteInvoice, setInvoiceStatus } from "@/app/actions/invoices";
import { Button } from "@/components/ui/button";
import type { DocumentStatus } from "@/generated/prisma/enums";

export function InvoiceActions({ id, status }: { id: string; status: DocumentStatus }) {
  const [pending, start] = useTransition();
  const set = (s: DocumentStatus) => start(() => setInvoiceStatus(id, s));

  return (
    <div className="flex flex-wrap gap-2">
      {status === "DRAFT" && (
        <Button variant="outline" disabled={pending} onClick={() => set("SENT")}>
          <Send /> Marquer envoyée
        </Button>
      )}
      {(status === "DRAFT" || status === "SENT") && (
        <Button variant="outline" disabled={pending} onClick={() => set("PAID")}>
          <CheckCircle2 /> Marquer payée
        </Button>
      )}
      {status === "PAID" && (
        <Button variant="outline" disabled={pending} onClick={() => set("SENT")}>
          <Undo2 /> Annuler le paiement
        </Button>
      )}
      <Button
        variant="destructive"
        disabled={pending}
        onClick={() => {
          if (confirm("Supprimer définitivement cette facture ?")) start(() => deleteInvoice(id));
        }}
      >
        <Trash2 /> Supprimer
      </Button>
    </div>
  );
}
