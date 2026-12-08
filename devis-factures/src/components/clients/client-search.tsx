"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

type ClientItem = { id: string; name: string; city: string; email: string | null; docs: number };

/** Minuscules sans accents, pour comparer "Évolène" et "evo". */
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function ClientSearch({ clients }: { clients: ClientItem[] }) {
  const [q, setQ] = useState("");
  const query = norm(q);

  // Les noms qui commencent par la saisie d'abord, puis ceux qui la contiennent
  const results = query
    ? clients
        .map((c) => ({ c, n: norm(c.name) }))
        .filter(({ c, n }) => n.includes(query) || norm(c.city).startsWith(query))
        .sort((a, b) => Number(!a.n.startsWith(query)) - Number(!b.n.startsWith(query)) || a.n.localeCompare(b.n))
        .map(({ c }) => c)
    : clients;

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tapez le nom d'un client…"
          aria-label="Rechercher un client"
          className="h-11 pl-9 text-base"
        />
      </div>
      <p className="text-sm text-muted-foreground">
        {results.length} client{results.length > 1 ? "s" : ""}
      </p>
      <ul className="divide-y rounded-xl border">
        {results.map((c) => (
          <li key={c.id}>
            <Link href={`/clients/${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted">
              <div>
                <p className="font-medium">{c.name}</p>
                <p className="text-sm text-muted-foreground">
                  {c.city}
                  {c.email && ` · ${c.email}`} · {c.docs} document{c.docs > 1 ? "s" : ""}
                </p>
              </div>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
        {results.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">Aucun client trouvé.</li>}
      </ul>
    </div>
  );
}
