"use client";

import { useTransition } from "react";
import { CheckCircle2, FileOutput, Send, Trash2, Undo2, XCircle } from "lucide-react";
import { convertQuoteToInvoice, deleteDocument, setDocumentStatus } from "@/app/actions/documents";
import { Button } from "@/components/ui/button";
import type { DocumentStatus, DocumentType } from "@/generated/prisma/enums";

type Props = {
  id: string;
  type: DocumentType;
  status: DocumentStatus;
  /** Le devis a déjà été converti en facture. */
  converted?: boolean;
  canDelete: boolean;
};

export function DocumentActions({ id, type, status, converted, canDelete }: Props) {
  const [pending, start] = useTransition();
  const set = (s: DocumentStatus) => start(() => setDocumentStatus(id, s));
  const isQuote = type === "QUOTE";

  return (
    <div className="flex flex-wrap gap-2">
      {isQuote && !converted && status !== "REJECTED" && (
        <Button
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await convertQuoteToInvoice(id);
              if (res?.error) alert(res.error);
            })
          }
        >
          <FileOutput /> Convertir en facture
        </Button>
      )}
      {status === "DRAFT" && type !== "CREDIT_NOTE" && (
        <Button variant="outline" disabled={pending} onClick={() => set("SENT")}>
          <Send /> Marquer {isQuote ? "envoyé" : "envoyée"}
        </Button>
      )}
      {isQuote && !converted && (status === "DRAFT" || status === "SENT") && (
        <>
          <Button variant="outline" disabled={pending} onClick={() => set("ACCEPTED")}>
            <CheckCircle2 /> Marquer accepté
          </Button>
          <Button variant="outline" disabled={pending} onClick={() => set("REJECTED")}>
            <XCircle /> Marquer refusé
          </Button>
        </>
      )}
      {isQuote && !converted && (status === "ACCEPTED" || status === "REJECTED") && (
        <Button variant="outline" disabled={pending} onClick={() => set("SENT")}>
          <Undo2 /> Remettre en attente
        </Button>
      )}
      {canDelete && (
        <Button
          variant="destructive"
          disabled={pending}
          onClick={() => {
            if (confirm(`Supprimer définitivement ${isQuote ? "ce devis" : "cette facture"} ?`)) {
              start(async () => {
                const res = await deleteDocument(id);
                if (res?.error) alert(res.error);
              });
            }
          }}
        >
          <Trash2 /> Supprimer
        </Button>
      )}
    </div>
  );
}
