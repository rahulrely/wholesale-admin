"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  Bell,
  Boxes,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Route,
  Truck,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import type { MerchantUser } from "@/lib/auth";

const sections: {
  title: string;
  items: { href: string; label: string; icon: LucideIcon; gap?: boolean }[];
}[] = [
  {
    title: "WORKSPACE",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/orders", label: "Orders", icon: ClipboardList },
      { href: "/customers", label: "Customers", icon: Users },
      { href: "/products", label: "Products & stock", icon: Boxes },
    ],
  },
  {
    title: "FINANCE & LOGISTICS",
    items: [
      { href: "/invoices", label: "Invoices", icon: FileText },
      { href: "/payments", label: "Payments", icon: CreditCard },
      { href: "/ledger", label: "Khata / ledger", icon: CircleDollarSign },
      { href: "/deliveries", label: "Deliveries", icon: Truck },
      { href: "/routes", label: "Routes", icon: Route },
    ],
  },
  {
    title: "ENGAGEMENT",
    items: [
      { href: "/notifications", label: "Notifications", icon: Bell },
      {
        href: "/returns",
        label: "Returns & damage",
        icon: PackageCheck,
        gap: true,
      },
      { href: "/promotions", label: "Promotions", icon: Activity, gap: true },
    ],
  },
];
const titles: Record<string, string> = {
  "/dashboard": "Overview",
  "/orders": "Orders",
  "/customers": "Customers",
  "/products": "Products & stock",
  "/invoices": "Invoices",
  "/payments": "Payments",
  "/ledger": "Khata / ledger",
  "/deliveries": "Deliveries",
  "/routes": "Routes",
  "/notifications": "Notifications",
  "/returns": "Returns & damage",
  "/promotions": "Promotions",
};
function Nav({ close }: { close?: () => void }) {
  const path = usePathname();
  return (
    <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-6">
      {sections.map((s) => (
        <div key={s.title}>
          <p className="mb-2 px-3 text-[10px] font-semibold tracking-[.16em] text-slate-500">
            {s.title}
          </p>
          <div className="space-y-1">
            {s.items.map((i) => {
              const active = path === i.href || path.startsWith(i.href + "/");
              return (
                <Link
                  onClick={close}
                  key={i.href}
                  href={i.href}
                  className={`flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] transition ${active ? "bg-indigo-500/20 font-medium text-white" : "text-slate-300 hover:bg-white/6 hover:text-white"}`}
                >
                  <i.icon
                    className={`size-4.25 ${active ? "text-indigo-300" : "text-slate-400"}`}
                  />
                  {i.label}
                  {i.gap && (
                    <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-slate-400">
                      API GAP
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function DashboardShell({
  user,
  children,
}: {
  user: MerchantUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [unread, setUnread] = useState(0);
  const currentTitle =
    Object.entries(titles).find(
      ([prefix]) => pathname === prefix || pathname.startsWith(prefix + "/"),
    )?.[1] ?? "Details";
  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const response = await fetch("/api/backend/notifications/unread-count");
        if (!response.ok) return;
        const data = (await response.json()) as {
          count?: number;
          unreadCount?: number;
        };
        if (live) setUnread(Number(data.count ?? data.unreadCount ?? 0));
      } catch {
        /* Keep the last known count when notifications are unavailable. */
      }
    };
    const changed = () => void load();
    void load();
    window.addEventListener("merchant-notifications-changed", changed);
    return () => {
      live = false;
      window.removeEventListener("merchant-notifications-changed", changed);
    };
  }, [pathname]);
  async function logout() {
    if (busy) return;
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/login");
    router.refresh();
  }
  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-800">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-62.5 flex-col bg-[#202c45] text-white lg:flex">
        <Link
          href="/dashboard"
          className="flex h-19 items-center gap-3 border-b border-white/8 px-6"
        >
          <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-white">
            <Image
              src="/octen-mark.png"
              alt=""
              fill
              sizes="36px"
              className="object-contain"
            />
          </span>
          <span className="text-[17px] font-semibold tracking-tight">
            octen
            <span className="ml-1.5 text-[11px] font-medium text-slate-400">
              MERCHANT
            </span>
          </span>
        </Link>
        <Nav />
        <div className="border-t border-white/8 p-3">
          <button
            onClick={logout}
            disabled={busy}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-[13px] text-slate-300 hover:bg-white/[.06] hover:text-white"
          >
            <LogOut className="size-4 text-slate-400" />
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-slate-950/40"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
          />
          <aside className="relative flex h-full w-68.75 flex-col bg-[#202c45] text-white">
            <div className="flex h-17.5 items-center justify-between border-b border-white/10 px-5">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 font-semibold"
              >
                <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-white">
                  <Image
                    src="/octen-mark.png"
                    alt=""
                    fill
                    sizes="36px"
                    className="object-contain"
                  />
                </span>
                octen <span className="text-slate-400">merchant</span>
              </Link>
              <button onClick={() => setOpen(false)} aria-label="Close">
                <X className="size-5" />
              </button>
            </div>
            <Nav close={() => setOpen(false)} />
            <button
              onClick={logout}
              className="border-t border-white/10 p-5 text-left text-sm text-slate-200"
            >
              Sign out
            </button>
          </aside>
        </div>
      )}
      <div className="lg:pl-[250px]">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setOpen(true)}
              className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-5" />
            </button>
            <div>
              <div className="text-[11px] text-slate-400">
                Merchant workspace <span className="mx-1.5">/</span>
                <span className="text-slate-600">{currentTitle}</span>
              </div>
              <h1 className="mt-0.5 text-[17px] font-semibold tracking-tight text-slate-900">
                {currentTitle}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link
              href="/notifications"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
              className="relative grid size-10 place-items-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <Bell className="size-[18px]" />
              {unread > 0 && (
                <span className="absolute right-1 top-1 grid min-h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-semibold text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
            <span className="hidden h-8 w-px bg-slate-200 sm:block" />
            <button
              onClick={() => void logout()}
              className="flex items-center gap-2 rounded-full p-1 pr-2 text-left hover:bg-slate-50"
            >
              <span className="grid size-9 place-items-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                {(user.name ?? "M")
                  .split(" ")
                  .map((s) => s[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </span>
              <span className="hidden min-w-0 sm:block">
                <span className="block max-w-36 truncate text-xs font-medium text-slate-700">
                  {user.name ?? "Merchant"}
                </span>
                <span className="block text-[10px] text-slate-400">Owner</span>
              </span>
              <ChevronDown className="hidden size-3.5 text-slate-400 sm:block" />
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
