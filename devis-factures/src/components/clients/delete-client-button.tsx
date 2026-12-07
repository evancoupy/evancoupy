"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteClient } from "@/app/actions/clients";
import { Button } from "@/components/ui/button";

export function DeleteClientButton({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Supprimer"
      disabled={pending}
      onClick={() => {
        if (!confirm(`Supprimer le client « ${name} » ?`)) return;
        start(async () => {
          const res = await deleteClient(id);
          if (res.error) alert(res.error);
        });
      }}
    >
      <Trash2 />
    </Button>
  );
}
