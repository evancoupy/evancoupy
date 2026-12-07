import "server-only";
import type { DocumentType } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { DOC } from "@/lib/labels";

/** Prochain numéro annuel : D-2026-001 (devis), F-2026-001 (facture). */
export async function nextNumber(userId: string, type: DocumentType, year: number) {
  const prefix = `${DOC[type].prefix}-${year}-`;
  const last = await db.document.findFirst({
    where: { userId, type, number: { startsWith: prefix } },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const seq = last ? Number(last.number.slice(prefix.length)) + 1 : 1;
  return { seq, number: `${prefix}${String(seq).padStart(3, "0")}` };
}
