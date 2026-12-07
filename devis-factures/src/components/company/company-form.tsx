"use client";

import { useActionState } from "react";
import { saveCompany } from "@/app/actions/company";
import { Field } from "@/components/field";
import { FormSelect } from "@/components/form-select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { COUNTRIES } from "@/lib/swiss";

type Defaults = Partial<Record<string, string | null>>;

export function CompanyForm({ defaults }: { defaults: Defaults }) {
  const [state, action, pending] = useActionState(saveCompany, undefined);
  const v = (k: string) => state?.values?.[k] ?? defaults[k] ?? "";

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-6">
      <Field className="sm:col-span-6" label="Raison sociale *" name="name" defaultValue={v("name")} required />
      <Field className="sm:col-span-4" label="Rue *" name="address" defaultValue={v("address")} required />
      <Field className="sm:col-span-2" label="N°" name="buildingNumber" defaultValue={v("buildingNumber")} />
      <Field className="sm:col-span-2" label="NPA *" name="zip" defaultValue={v("zip")} required />
      <Field className="sm:col-span-2" label="Localité *" name="city" defaultValue={v("city")} required />
      <div className="flex flex-col gap-2 sm:col-span-2">
        <Label htmlFor="country">Pays</Label>
        <FormSelect id="country" name="country" items={COUNTRIES} defaultValue={v("country") || "CH"} />
      </div>
      <Field
        className="sm:col-span-6"
        label="IBAN ou QR-IBAN (CH / LI) *"
        name="iban"
        placeholder="CH93 0076 2011 6238 5295 7"
        defaultValue={v("iban")}
        required
      />
      <Field className="sm:col-span-2" label="N° TVA" name="vatNumber" placeholder="CHE-123.456.789 TVA" defaultValue={v("vatNumber")} />
      <Field className="sm:col-span-2" label="Email" name="email" type="email" defaultValue={v("email")} />
      <Field className="sm:col-span-2" label="Téléphone" name="phone" defaultValue={v("phone")} />
      <div className="flex items-center gap-3 sm:col-span-6">
        <Button type="submit" disabled={pending}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
        {state?.ok && <p className="text-sm text-green-600">Profil enregistré.</p>}
      </div>
    </form>
  );
}
