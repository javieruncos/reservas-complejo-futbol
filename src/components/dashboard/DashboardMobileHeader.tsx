import { Plus } from "lucide-react";
import MobileMenuButton from "./MobileMenuButton";

interface DashboardMobileHeaderProps {
  onNewBooking: () => void;
}

export default function DashboardMobileHeader({
  onNewBooking,
}: DashboardMobileHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex shrink-0 items-center gap-3 border-b border-[#262626] bg-[#0E0E0E] px-4 py-3 xl:hidden">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <MobileMenuButton />
        <h1 className="min-w-0 truncate text-[22px] font-semibold leading-7 text-[#F9FAFB]">
          Agenda
        </h1>
      </div>

      <button
        type="button"
        onClick={onNewBooking}
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#10B981] px-3 py-2 text-sm font-semibold text-[#052E16] shadow-[0_0_12px_rgba(16,185,129,0.25)] transition-colors hover:bg-[#34D399] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60"
      >
        <Plus className="size-4" aria-hidden="true" />
        <span>Nueva reserva</span>
      </button>
    </header>
  );
}
