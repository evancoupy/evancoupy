"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, FileMinus, FileSignature, FileText, LayoutDashboard, Percent, Search, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", label: "Accueil", icon: LayoutDashboard },
  { href: "/recherche", label: "Recherche", icon: Search },
  { href: "/devis", label: "Devis", icon: FileSignature },
  { href: "/factures", label: "Factures", icon: FileText },
  { href: "/notes-de-credit", label: "Notes de crédit", icon: FileMinus },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/tva", label: "TVA", icon: Percent },
  { href: "/profil", label: "Entreprise", icon: Building2 },
];

export function NavLinks({ active }: { active?: string }) {
  return (
    <nav className="flex flex-wrap items-center gap-1">
      {LINKS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
            active?.startsWith(href) && "bg-muted font-medium text-foreground",
          )}
        >
          <Icon className="size-4" /> {label}
        </Link>
      ))}
    </nav>
  );
}

export function AppNav() {
  return <NavLinks active={usePathname()} />;
}
