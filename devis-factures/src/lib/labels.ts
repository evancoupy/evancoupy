import type { DocumentStatus, DocumentType } from "@/generated/prisma/enums";

/** Libellés et chemins propres à chaque type de document. */
export const DOC = {
  QUOTE: {
    label: "Devis",
    plural: "Devis",
    prefix: "D",
    path: "/devis",
    new: "Nouveau devis",
    create: "Créer le devis",
    dateLabel: "Date du devis",
    dueLabel: "Valable jusqu'au",
    empty: "Aucun devis pour l'instant.",
    description: "Offres en CHF, convertibles en QR-facture.",
  },
  INVOICE: {
    label: "Facture",
    plural: "Factures",
    prefix: "F",
    path: "/factures",
    new: "Nouvelle facture",
    create: "Créer la facture",
    dateLabel: "Date de facture",
    dueLabel: "Échéance",
    empty: "Aucune facture pour l'instant.",
    description: "QR-factures suisses en CHF.",
  },
} as const satisfies Record<DocumentType, unknown>;

/** Statuts utilisables par type (ordre d'affichage). */
export const STATUSES: Record<DocumentType, DocumentStatus[]> = {
  QUOTE: ["DRAFT", "SENT", "ACCEPTED", "REJECTED"],
  INVOICE: ["DRAFT", "SENT", "PAID", "CANCELLED"],
};

/**
 * Un document est modifiable tant qu'il n'est pas « figé » :
 * devis non converti en facture ; facture en brouillon ou envoyée (pas payée ni annulée).
 */
export function isEditable(type: DocumentType, status: DocumentStatus, converted = false) {
  if (type === "QUOTE") return !converted;
  return status === "DRAFT" || status === "SENT";
}

const LABELS: Record<DocumentType, Record<DocumentStatus, string>> = {
  QUOTE: {
    DRAFT: "Brouillon",
    SENT: "Envoyé",
    ACCEPTED: "Accepté",
    REJECTED: "Refusé",
    PAID: "Payé",
    CANCELLED: "Annulé",
  },
  INVOICE: {
    DRAFT: "Brouillon",
    SENT: "Envoyée",
    ACCEPTED: "Acceptée",
    REJECTED: "Refusée",
    PAID: "Payée",
    CANCELLED: "Annulée",
  },
};

export function statusLabel(type: DocumentType, status: DocumentStatus) {
  return LABELS[type][status];
}

export const STATUS_VARIANTS: Record<DocumentStatus, "default" | "secondary" | "outline" | "destructive"> = {
  DRAFT: "outline",
  SENT: "secondary",
  ACCEPTED: "default",
  REJECTED: "destructive",
  PAID: "default",
  CANCELLED: "destructive",
};

const dateFmt = new Intl.DateTimeFormat("fr-CH", { day: "2-digit", month: "2-digit", year: "numeric" });

export function formatDate(d: Date | null | undefined) {
  return d ? dateFmt.format(d) : "—";
}

/** Date au format YYYY-MM-DD pour <input type="date">. */
export function toDateInput(d: Date) {
  return d.toISOString().slice(0, 10);
}

/** Date du jour à minuit UTC (cohérent avec les dates saisies YYYY-MM-DD). */
export function todayUTC(now = new Date()) {
  return new Date(toDateInput(now));
}

export function addDays(d: Date, days: number) {
  return new Date(d.getTime() + days * 24 * 60 * 60 * 1000);
}
