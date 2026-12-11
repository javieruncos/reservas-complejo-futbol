"use client";

import Link from "next/link";
import {
  Calendar,
  Contact,
  History,
  LayoutDashboard,
  Users,
  type LucideIcon,
} from "lucide-react";

export type SidebarActive = "dashboard" | "history" | "courts" | "users" | "customers";

interface NavItem {
  key: SidebarActive;
  href: string;
  label: string;
  title: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  {
    key: "dashboard",
    href: "/",
    label: "Dashboard / Agenda",
    title: "Dashboard / Agenda",
    icon: LayoutDashboard,
  },
  {
    key: "history",
    href: "/historial",
    label: "Historial de reservas",
    title: "Historial de reservas",
    icon: History,
  },
  {
    key: "courts",
    href: "/admin/courts",
    label: "Canchas",
    title: "Canchas",
    icon: Calendar,
  },
  {
    key: "users",
    href: "/admin/users",
    label: "Usuarios",
    title: "Usuarios",
    icon: Users,
  },
  {
    key: "customers",
    href: "/admin/customers",
    label: "Clientes",
    title: "Clientes",
    icon: Contact,
  },
];

interface SidebarNavProps {
  active: SidebarActive;
  expanded?: boolean;
  onNavigate?: () => void;
}

export default function SidebarNav({
  active,
  expanded = false,
  onNavigate,
}: SidebarNavProps) {
  return (
    <nav
      aria-label="Navegación principal"
      className={expanded ? "flex flex-col gap-1" : "flex flex-col gap-2"}
    >
      {NAV_ITEMS.map(({ key, href, label, title, icon: Icon }) => {
        const isActive = active === key;

        return (
          <Link
            key={key}
            href={href}
            title={expanded ? undefined : title}
            aria-current={isActive ? "page" : undefined}
            onClick={onNavigate}
            className={
              expanded
                ? `flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60 ${
                    isActive
                      ? "border-[#333333] bg-[#1C1C1C] text-[#06B6D4] shadow-sm"
                      : "border-transparent text-[#9CA3AF] hover:bg-[#141414] hover:text-white"
                  }`
                : `flex size-10 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60 ${
                    isActive
                      ? "border border-[#333333] bg-[#1C1C1C] text-[#06B6D4] shadow-sm"
                      : "text-[#9CA3AF] hover:bg-[#141414] hover:text-white"
                  }`
            }
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            {expanded && <span>{label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
