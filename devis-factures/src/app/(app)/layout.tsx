import { Suspense } from "react";
import Link from "next/link";
import { FileText, LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { AppNav, NavLinks } from "@/components/app-nav";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";

async function CurrentUser() {
  const user = await requireUser();
  return <span className="hidden text-sm text-muted-foreground sm:inline">{user.name ?? user.email}</span>;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-3">
        <div className="flex flex-wrap items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
            <FileText className="size-5" /> Devis &amp; QR-factures
          </Link>
          <Suspense fallback={<NavLinks />}>
            <AppNav />
          </Suspense>
        </div>
        <div className="flex items-center gap-3">
          <Suspense fallback={null}>
            <CurrentUser />
          </Suspense>
          <form action={logout}>
            <Button type="submit" variant="ghost" size="icon-sm" aria-label="Déconnexion" title="Déconnexion">
              <LogOut />
            </Button>
          </form>
        </div>
      </header>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
