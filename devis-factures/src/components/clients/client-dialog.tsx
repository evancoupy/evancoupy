"use client";

import { useActionState, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { saveClient } from "@/app/actions/clients";
import type { FormState } from "@/app/actions/types";
import { Field } from "@/components/field";
import { FormSelect } from "@/components/form-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { COUNTRIES } from "@/lib/swiss";

export type ClientValues = {
  id: string;
  name: string;
  address: string;
  buildingNumber: string | null;
  zip: string;
  city: string;
  country: string;
  email: string | null;
};

/** `label` : affiche un bouton texte (crayon + libellé) au lieu de l'icône seule. */
export function ClientDialog({ client, label }: { client?: ClientValues; label?: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const res = await saveClient(prev, fd);
    if (res?.ok) setOpen(false);
    return res;
  }, undefined);
  const v = (k: keyof ClientValues) => state?.values?.[k] ?? client?.[k] ?? "";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          client && label ? (
            <Button variant="outline" />
          ) : client ? (
            <Button variant="ghost" size="icon-sm" aria-label="Modifier" />
          ) : (
            <Button />
          )
        }
      >
        {client ? <><Pencil />{label}</> : <><Plus /> Nouveau client</>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{client ? "Modifier le client" : "Nouveau client"}</DialogTitle>
          <DialogDescription>Adresse utilisée comme débiteur sur la QR-facture.</DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-4 sm:grid-cols-6">
          {client && <input type="hidden" name="id" value={client.id} />}
          <Field className="sm:col-span-6" label="Nom / Raison sociale *" name="name" defaultValue={v("name")} required />
          <Field className="sm:col-span-4" label="Rue *" name="address" defaultValue={v("address")} required />
          <Field className="sm:col-span-2" label="N°" name="buildingNumber" defaultValue={v("buildingNumber")} />
          <Field className="sm:col-span-2" label="NPA *" name="zip" defaultValue={v("zip")} required />
          <Field className="sm:col-span-2" label="Localité *" name="city" defaultValue={v("city")} required />
          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor="client-country">Pays</Label>
            <FormSelect id="client-country" name="country" items={COUNTRIES} defaultValue={v("country") || "CH"} />
          </div>
          <Field className="sm:col-span-6" label="Email" name="email" type="email" defaultValue={v("email")} />
          {state?.error && <p className="text-sm text-destructive sm:col-span-6">{state.error}</p>}
          <DialogFooter className="sm:col-span-6">
            <Button type="submit" disabled={pending}>
              {pending ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
