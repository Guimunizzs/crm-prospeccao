"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Search, KanbanSquare, Settings, LogOut, Target, Plus, Send, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Painel", icon: LayoutDashboard },
  { href: "/abordar", label: "Modo abordagem", icon: Send },
  { href: "/prospectar", label: "Prospectar", icon: Search },
  { href: "/leads", label: "Funil de leads", icon: KanbanSquare },
  { href: "/leads/novo", label: "Novo lead", icon: Plus },
  { href: "/faturamento", label: "Faturamento", icon: Wallet },
  { href: "/config", label: "Configurações", icon: Settings },
];

function NavLinks({ pathname }: { pathname: string | null }) {
  const ativo = (href: string) =>
    !pathname
      ? false
      : href === "/"
        ? pathname === "/"
        : href === "/leads"
          ? pathname === "/leads" || /^\/leads\/(?!novo)/.test(pathname)
          : pathname.startsWith(href);

  return (
    <nav className="flex flex-1 flex-row gap-1 overflow-x-auto md:flex-col">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm",
            ativo(href) ? "bg-brand-50 font-medium text-brand-700" : "text-slate-600 hover:bg-slate-100",
          )}
        >
          <Icon size={16} />
          <span className="hidden sm:inline">{label}</span>
        </Link>
      ))}
    </nav>
  );
}

function ActiveNav() {
  return <NavLinks pathname={usePathname()} />;
}

export function Sidebar() {
  const router = useRouter();

  async function sair() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <aside className="flex shrink-0 flex-row items-center gap-1 border-b border-slate-200 bg-white px-3 py-2 md:h-screen md:w-56 md:flex-col md:items-stretch md:border-b-0 md:border-r md:px-3 md:py-4 md:sticky md:top-0">
      <div className="mr-2 flex items-center gap-2 md:mb-6 md:mr-0 md:px-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
          <Target size={16} />
        </div>
        <span className="hidden font-semibold md:inline">Prospecta</span>
      </div>
      <Suspense fallback={<NavLinks pathname={null} />}>
        <ActiveNav />
      </Suspense>
      <button onClick={sair} className="btn-ghost justify-start" title="Sair">
        <LogOut size={16} />
        <span className="hidden md:inline">Sair</span>
      </button>
    </aside>
  );
}
