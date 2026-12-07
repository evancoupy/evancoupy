import type { DocumentStatus } from "@/generated/prisma/enums";

export const STATUS_LABELS: Record<DocumentStatus, string> = {
  DRAFT: "Brouillon",
  SENT: "Envoyée",
  ACCEPTED: "Acceptée",
  REJECTED: "Refusée",
  PAID: "Payée",
  CANCELLED: "Annulée",
};

export const STATUS_VARIANTS: Record<DocumentStatus, "default" | "secondary" | "outline" | "destructive"> = {
  DRAFT: "outline",
  SENT: "secondary",
  ACCEPTED: "secondary",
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
