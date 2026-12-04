"use client";

import type { ReactNode } from "react";
import type { DashboardUser } from "@/types/dashboard";
import DashboardSidebar from "./DashboardSidebar";
import { SidebarProvider } from "./SidebarContext";
import type { SidebarActive } from "./SidebarNav";

interface DashboardShellProps {
  user: DashboardUser;
  active?: SidebarActive;
  children: ReactNode;
}

export default function DashboardShell({
  user,
  active,
  children,
}: DashboardShellProps) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-[#0A0A0A] font-sans text-[#e5e2e1] antialiased">
        <DashboardSidebar user={user} active={active} />
        <div className="flex min-w-0 flex-1 flex-col bg-[#0A0A0A]">
          {children}
        </div>
      </div>
    </SidebarProvider>
  );
}
