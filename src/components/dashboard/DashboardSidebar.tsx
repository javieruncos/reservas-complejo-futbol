import Link from "next/link";
import { Calendar, History, LayoutDashboard, LogOut, ShieldAlert, Users } from "lucide-react";
import { logoutAction } from "@/actions/authActions";
import type { DashboardUser } from "@/types/dashboard";

interface DashboardSidebarProps {
  user: DashboardUser;
  active?: "dashboard" | "history" | "courts" | "users";
}

export default function DashboardSidebar({ user, active = "dashboard" }: DashboardSidebarProps) {
  return (
    <aside className="sticky top-0 h-screen h-dvh overflow-y-auto w-16 flex flex-col items-center justify-between border-r border-[#262626] bg-[#0A0A0A] py-4 shrink-0 select-none z-20">
      <div className="flex flex-col items-center gap-6">
        {/* Brand Logo / Dot */}
        <div className="size-10 rounded-xl bg-[#141414] border border-[#262626] flex items-center justify-center text-[#10B981] shadow-sm">
          <div className="size-3 rounded-full bg-[#10B981] animate-pulse" />
        </div>

        {/* Navigation Icon Stack */}
        <nav className="flex flex-col gap-2">
          <Link
            href="/"
            title="Dashboard / Agenda"
            aria-current={active === "dashboard" ? "page" : undefined}
            className={`size-10 rounded-lg flex items-center justify-center transition-colors ${
              active === "dashboard"
                ? "bg-[#1C1C1C] text-[#06B6D4] border border-[#333333] shadow-sm"
                : "text-[#9CA3AF] hover:text-white hover:bg-[#141414]"
            }`}
          >
            <LayoutDashboard className="size-5" />
          </Link>
          <Link
            href="/historial"
            title="Historial de reservas"
            aria-current={active === "history" ? "page" : undefined}
            className={`size-10 rounded-lg flex items-center justify-center transition-colors ${
              active === "history"
                ? "bg-[#1C1C1C] text-[#06B6D4] border border-[#333333] shadow-sm"
                : "text-[#9CA3AF] hover:text-white hover:bg-[#141414]"
            }`}
          >
            <History className="size-5" />
          </Link>
          <button
            title="Canchas"
            onClick={() => window.location.href = "/admin/courts"}
            aria-current={active === "courts" ? "page" : undefined}
            className={`size-10 rounded-lg flex items-center justify-center transition-colors ${
              active === "courts"
                ? "bg-[#1C1C1C] text-[#06B6D4] border border-[#333333] shadow-sm"
                : "text-[#9CA3AF] hover:text-white hover:bg-[#141414]"
            }`}
          >
            <Calendar className="size-5" />
          </button>
          <button
            title="Usuarios"
            onClick={() => window.location.href = "/admin/users"}
            aria-current={active === "users" ? "page" : undefined}
            className={`size-10 rounded-lg flex items-center justify-center transition-colors ${
              active === "users"
                ? "bg-[#1C1C1C] text-[#06B6D4] border border-[#333333] shadow-sm"
                : "text-[#9CA3AF] hover:text-white hover:bg-[#141414]"
            }`}
          >
            <Users className="size-5" />
          </button>
        </nav>
      </div>

      <div className="flex flex-col items-center gap-4">
        <span className="text-[10px] font-mono font-bold text-[#10B981] bg-[#10B981]/10 px-2 py-1 rounded border border-[#10B981]/30">
          {user.role === "preview" ? "DEMO" : user.role.toUpperCase()}
        </span>
        <div className="size-9 rounded-full bg-[#1C1C1C] border border-[#333333] flex items-center justify-center text-xs font-bold text-[#06B6D4]" title={user.email}>
          {user.email.substring(0, 2).toUpperCase()}
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            title="Cerrar sesión"
            className="size-9 rounded-lg text-[#F43F5E] hover:bg-[#F43F5E]/10 flex items-center justify-center transition-colors"
          >
            <LogOut className="size-4" />
          </button>
        </form>
      </div>
    </aside>
  );
}
