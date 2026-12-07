"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { isSwissIBAN, normalizeIBAN } from "@/lib/swiss";
import { formValues, type FormState } from "./types";

const optional = z
  .string()
  .trim()
  .transform((v) => v || null);

const companySchema = z.object({
  name: z.string().trim().min(1, "Le nom est requis").max(70, "Nom : 70 caractères max."),
  address: z.string().trim().min(1, "La rue est requise").max(70),
  buildingNumber: optional,
  zip: z.string().trim().min(1, "Le NPA est requis").max(16),
  city: z.string().trim().min(1, "La localité est requise").max(35),
  country: z.string().length(2),
  iban: z
    .string()
    .transform(normalizeIBAN)
    .refine(isSwissIBAN, "IBAN invalide : un IBAN suisse (CH) ou liechtensteinois (LI) valide est requis"),
  vatNumber: optional,
  email: optional.pipe(z.email("Email invalide").nullable()),
  phone: optional,
});

export async function saveCompany(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = companySchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };

  await db.company.upsert({
    where: { userId: user.id },
    create: { ...parsed.data, userId: user.id },
    update: parsed.data,
  });
  revalidatePath("/profil");
  return { ok: true };
}
