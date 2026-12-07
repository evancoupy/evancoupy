"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, deleteSession } from "@/lib/auth/session";

// `email` est renvoyé pour pré-remplir le champ (React réinitialise le formulaire après l'action).
export type AuthState = { error?: string; email?: string } | undefined;

const credentials = z.object({
  email: z.email("Email invalide").transform((e) => e.toLowerCase().trim()),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères"),
});

export async function register(_: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = credentials
    .extend({ name: z.string().trim().max(100).optional() })
    .safeParse(Object.fromEntries(formData));
  const rawEmail = String(formData.get("email") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0].message, email: rawEmail };

  const { email, password, name } = parsed.data;
  if (password !== formData.get("confirm")) {
    return { error: "Les mots de passe ne correspondent pas", email: rawEmail };
  }
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) return { error: "Un compte existe déjà avec cet email", email: rawEmail };

  const user = await db.user.create({
    data: { email, name: name || null, passwordHash: await hashPassword(password) },
  });
  await createSession(user.id);
  redirect("/dashboard");
}

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const rawEmail = String(formData.get("email") ?? "");
  const invalid = { error: "Email ou mot de passe incorrect", email: rawEmail };
  const parsed = credentials.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid;

  const { email, password } = parsed.data;
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) return invalid;
  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
