"use client";

import { Menu } from "lucide-react";
import { useSidebar } from "./SidebarContext";

export default function MobileMenuButton() {
  const { isOpen, open } = useSidebar();

  return (
    <button
      type="button"
      onClick={open}
      aria-label="Abrir menú de navegación"
      aria-expanded={isOpen}
      aria-controls="mobile-sidebar"
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-[#262626] bg-[#141414] text-[#9CA3AF] transition-colors hover:bg-[#1C1C1C] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60 lg:hidden"
    >
      <Menu className="size-5" aria-hidden="true" />
    </button>
  );
}
