"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { formValues, type FormState } from "./types";

const optional = z
  .string()
  .trim()
  .transform((v) => v || null);

const clientSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Le nom est requis").max(70, "Nom : 70 caractères max."),
  address: z.string().trim().min(1, "La rue est requise").max(70),
  buildingNumber: optional,
  zip: z.string().trim().min(1, "Le NPA est requis").max(16),
  city: z.string().trim().min(1, "La localité est requise").max(35),
  country: z.string().length(2),
  email: optional.pipe(z.email("Email invalide").nullable()),
});

export async function saveClient(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = clientSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };

  const { id, ...data } = parsed.data;
  if (id) {
    const res = await db.client.updateMany({ where: { id, userId: user.id }, data });
    if (res.count === 0) return { error: "Client introuvable", values };
  } else {
    await db.client.create({ data: { ...data, userId: user.id } });
  }
  revalidatePath("/clients");
  return { ok: true };
}

export async function deleteClient(id: string): Promise<{ error?: string }> {
  const user = await requireUser();
  const docs = await db.document.count({ where: { clientId: id, userId: user.id } });
  if (docs > 0) return { error: "Ce client a des documents : suppression impossible." };
  await db.client.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/clients");
  return {};
}
