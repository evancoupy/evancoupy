/** État renvoyé par les formulaires (useActionState). */
export type FormState =
  | {
      ok?: boolean;
      error?: string;
      /** Valeurs saisies, pour pré-remplir après une erreur (React réinitialise le formulaire). */
      values?: Record<string, string>;
    }
  | undefined;

export function formValues(formData: FormData) {
  const values: Record<string, string> = {};
  formData.forEach((v, k) => {
    if (typeof v === "string" && !k.startsWith("$")) values[k] = v;
  });
  return values;
}
