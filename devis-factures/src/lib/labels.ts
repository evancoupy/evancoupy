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
    description: "Offres convertibles en QR-facture.",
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
    description: "QR-factures suisses (CHF ou EUR).",
  },
  CREDIT_NOTE: {
    label: "Note de crédit",
    plural: "Notes de crédit",
    prefix: "NC",
    path: "/notes-de-credit",
    new: "Nouvelle note de crédit",
    create: "Créer la note de crédit",
    dateLabel: "Date",
    dueLabel: "Échéance",
    empty: "Aucune note de crédit pour l'instant.",
    description: "Annulations et corrections de factures. Se créent depuis une facture.",
  },
} as const satisfies Record<DocumentType, unknown>;

const LABELS: Record<DocumentType, Partial<Record<DocumentStatus, string>>> = {
  QUOTE: { DRAFT: "Brouillon", SENT: "Envoyé", ACCEPTED: "Accepté", REJECTED: "Refusé" },
  INVOICE: {
    DRAFT: "Brouillon",
    SENT: "Envoyée",
    PARTIAL: "Partiellement payée",
    PAID: "Payée",
    CANCELLED: "Annulée",
  },
  CREDIT_NOTE: { SENT: "Émise" },
};

export function statusLabel(type: DocumentType, status: DocumentStatus) {
  return LABELS[type][status] ?? status;
}

export const STATUS_VARIANTS: Record<DocumentStatus, "default" | "secondary" | "outline" | "destructive"> = {
  DRAFT: "outline",
  SENT: "secondary",
  ACCEPTED: "default",
  REJECTED: "destructive",
  PARTIAL: "secondary",
  PAID: "default",
  CANCELLED: "destructive",
};

/**
 * Modifiable :
 * - devis tant qu'il n'est pas converti en facture ;
 * - facture uniquement en brouillon (une facture envoyée se corrige par note de crédit) ;
 * - note de crédit jamais.
 */
export function isEditable(type: DocumentType, status: DocumentStatus, converted = false) {
  if (type === "QUOTE") return !converted;
  if (type === "INVOICE") return status === "DRAFT";
  return false;
}

const dateFmt = new Intl.DateTimeFormat("fr-CH", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC", // les dates sont stockées à minuit UTC
});

export function formatDate(d: Date | null | undefined) {
  return d ? dateFmt.format(d) : "—";
}

/** Date au format YYYY-MM-DD pour <input type="date">. */
export function toDateInput(d: Date) {
  return d.toISOString().slice(0, 10);
}

const zurichDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" });

/** Date du jour en Suisse, à minuit UTC (cohérent avec les dates saisies YYYY-MM-DD). */
export function todayUTC(now = new Date()) {
  return new Date(zurichDay.format(now));
}

export function addDays(d: Date, days: number) {
  return new Date(d.getTime() + days * 24 * 60 * 60 * 1000);
}

/** Année et séquence d'un numéro "F-2026-007" / "NC-2026-001". */
export function parseNumber(number: string) {
  const [, year, seq] = number.split("-");
  return { year: Number(year), seq: Number(seq) };
}

export const REMINDER_LABELS = ["", "1er rappel", "2e rappel", "3e rappel"];
export function reminderLabel(level: number) {
  return REMINDER_LABELS[level] ?? `${level}e rappel`;
}
