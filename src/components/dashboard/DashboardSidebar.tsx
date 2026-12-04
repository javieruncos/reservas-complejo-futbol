"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { LogOut, X } from "lucide-react";
import { logoutAction } from "@/actions/authActions";
import { useSidebar } from "./SidebarContext";
import SidebarNav, { type SidebarActive } from "./SidebarNav";
import type { DashboardUser } from "@/types/dashboard";

interface DashboardSidebarProps {
  user: DashboardUser;
  active?: SidebarActive;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export default function DashboardSidebar({
  user,
  active = "dashboard",
}: DashboardSidebarProps) {
  const { isOpen, close } = useSidebar();
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => closeButtonRef.current?.focus());

    return () => {
      cancelAnimationFrame(frame);
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen]);

  function handleDrawerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || !drawerRef.current) return;

    const focusable =
      drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);

    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <>
      {/* Desktop: fixed 64px sidebar. Sin cambios de diseño. */}
      <aside className="sticky top-0 z-20 hidden h-screen h-dvh w-16 shrink-0 select-none flex-col items-center justify-between overflow-y-auto border-r border-[#262626] bg-[#0A0A0A] py-4 lg:flex">
        <div className="flex flex-col items-center gap-6">
          <div className="flex size-10 items-center justify-center rounded-xl border border-[#262626] bg-[#141414] text-[#10B981] shadow-sm">
            <div className="size-3 animate-pulse rounded-full bg-[#10B981]" />
          </div>
          <SidebarNav active={active} />
        </div>

        <div className="flex flex-col items-center gap-4">
          <span className="rounded border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-1 font-mono text-[10px] font-bold text-[#10B981]">
            {user.role === "preview" ? "DEMO" : user.role.toUpperCase()}
          </span>
          <div
            className="flex size-9 items-center justify-center rounded-full border border-[#333333] bg-[#1C1C1C] text-xs font-bold text-[#06B6D4]"
            title={user.email}
          >
            {user.email.substring(0, 2).toUpperCase()}
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Cerrar sesión"
              className="flex size-9 items-center justify-center rounded-lg text-[#F43F5E] transition-colors hover:bg-[#F43F5E]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E]/60"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </aside>

      {/* Tablet / móvil: overlay + drawer off-canvas */}
      {isOpen && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Cerrar menú"
          onClick={close}
          className="fixed inset-0 z-40 cursor-default bg-black/70 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        id="mobile-sidebar"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
        aria-hidden={!isOpen}
        inert={!isOpen}
        onKeyDown={handleDrawerKeyDown}
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-64 max-w-[85vw] flex-col border-r border-[#262626] bg-[#0A0A0A] p-4 shadow-2xl transition-transform duration-200 ease-out motion-reduce:transition-none lg:hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#262626] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-[#262626] bg-[#141414] text-[#10B981] shadow-sm">
              <div className="size-3 animate-pulse rounded-full bg-[#10B981]" />
            </div>
            <span className="text-sm font-semibold text-[#F9FAFB]">Menú</span>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={close}
            aria-label="Cerrar menú"
            className="flex size-9 items-center justify-center rounded-lg border border-[#262626] bg-[#141414] text-[#9CA3AF] transition-colors hover:bg-[#1C1C1C] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto overscroll-contain">
          <SidebarNav active={active} expanded onNavigate={close} />
        </div>

        <div className="mt-4 flex flex-col gap-4 border-t border-[#262626] pt-4">
          <span className="w-fit rounded border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-1 font-mono text-[10px] font-bold text-[#10B981]">
            {user.role === "preview" ? "DEMO" : user.role.toUpperCase()}
          </span>
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#333333] bg-[#1C1C1C] text-xs font-bold text-[#06B6D4]">
              {user.email.substring(0, 2).toUpperCase()}
            </div>
            <span
              className="min-w-0 flex-1 truncate text-xs text-[#9CA3AF]"
              title={user.email}
            >
              {user.email}
            </span>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs font-medium text-[#F43F5E] transition-colors hover:bg-[#F43F5E]/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E]/60"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
