import Link from "next/link";
import { Calendar, ChevronLeft, ChevronRight, History, Search } from "lucide-react";
import MobileMenuButton from "./MobileMenuButton";
import { FILTER_OPTIONS } from "./dashboard-filters";

interface DashboardHeaderProps {
  selectedDate: string;
  occupancyRate: number;
  totalRevenue: number;
  searchQuery: string;
  filterType: string;
  onPrevDay: () => void;
  onNextDay: () => void;
  onToday: () => void;
  onFilterChange: (filter: string) => void;
  onSearchChange: (value: string) => void;
  onClearSearch?: () => void;
  onNewBooking: () => void;
}

export default function DashboardHeader({
  selectedDate,
  occupancyRate,
  totalRevenue,
  searchQuery,
  filterType,
  onPrevDay,
  onNextDay,
  onToday,
  onFilterChange,
  onSearchChange,
  onClearSearch,
  onNewBooking,
}: DashboardHeaderProps) {
  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-3 border-b border-[#262626] bg-[#0E0E0E] px-4 py-3 lg:h-16 lg:flex-nowrap lg:px-6 lg:py-0">
      <MobileMenuButton />

      {/* View identification (mobile only) */}
      <span className="order-2 min-w-0 flex-1 truncate text-sm font-semibold text-[#F9FAFB] md:hidden">
        Agenda
      </span>

      {/* Date Selector */}
      <div className="order-4 flex items-center gap-3 shrink-0 md:order-2 md:w-auto md:basis-auto lg:order-1">
        <div className="flex items-center rounded-md border border-[#262626] bg-[#141414] p-0.5">
          <button
            onClick={onPrevDay}
            className="p-1.5 rounded text-[#9CA3AF] hover:text-white hover:bg-[#1C1C1C] transition-colors"
            title="Día anterior"
          >
            <ChevronLeft className="size-4" />
          </button>
          <div className="px-3 py-1 flex items-center gap-2 text-sm font-medium text-[#F9FAFB]">
            <Calendar className="size-4 text-[#10B981]" />
            <span className="whitespace-nowrap">{selectedDate}</span>
          </div>
          <button
            onClick={onNextDay}
            className="p-1.5 rounded text-[#9CA3AF] hover:text-white hover:bg-[#1C1C1C] transition-colors"
            title="Día siguiente"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <button
          onClick={onToday}
          className="hidden shrink-0 whitespace-nowrap rounded-md border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] transition-colors hover:bg-[#1C1C1C] hover:text-white md:inline-flex"
        >
          Hoy
        </button>
      </div>

      {/* Metrics + Search: shared row on tablet, inline on mobile/desktop */}
      <div className="contents md:order-5 md:flex md:basis-full md:items-center md:gap-3 lg:contents">
        {/* Filter Pills & Metrics */}
        <div className="order-5 flex min-w-0 flex-1 items-center gap-4 md:flex-none lg:order-2 lg:flex-1 lg:justify-center">
          <div className="hidden shrink-0 items-center gap-1 rounded-md border border-[#262626] bg-[#141414] p-1 xl:flex">
            {FILTER_OPTIONS.map((filter) => (
              <button
                key={filter}
                onClick={() => onFilterChange(filter)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  filterType === filter
                    ? "bg-[#06B6D4]/15 text-[#22D3EE] border border-[#06B6D4]/30"
                    : "text-[#9CA3AF] hover:text-white"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs md:flex-nowrap">
            <div className="flex items-center gap-1.5">
              <div className="size-2 rounded-full bg-[#10B981] animate-pulse" />
              <span className="whitespace-nowrap text-[#9CA3AF]">Ocupación:</span>
              <span className="whitespace-nowrap font-mono font-semibold text-[#F9FAFB]">
                {occupancyRate}%
              </span>
            </div>
            <div className="h-3 w-[1px] bg-[#262626]" />
            <div className="flex items-center gap-1.5">
              <span className="whitespace-nowrap text-[#9CA3AF]">Total:</span>
              <span className="whitespace-nowrap font-mono font-semibold text-[#10B981]">
                ${totalRevenue.toLocaleString("es-AR")}
              </span>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="relative order-7 w-full min-w-0 basis-full md:w-auto md:basis-auto md:flex-1 lg:order-3 lg:w-52 lg:flex-none">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 size-4 text-[#4B5563]"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Buscar cliente o teléfono"
            placeholder="Buscar cliente o tel..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-9 w-full rounded-md border border-[#262626] bg-[#141414] pl-9 pr-8 text-xs text-[#F9FAFB] placeholder-[#4B5563] focus:border-[#06B6D4] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              className="absolute right-2.5 top-2.5 text-[#9CA3AF] hover:text-white text-xs font-mono"
              title="Limpiar búsqueda"
              aria-label="Limpiar búsqueda"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <Link
        href="/historial"
        className="relative order-6 hidden shrink-0 items-center gap-1.5 rounded-md border border-[#262626] bg-[#141414] px-3 py-2 text-xs font-medium text-[#9CA3AF] transition-colors hover:bg-[#1C1C1C] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60 md:order-3 md:ml-auto md:inline-flex lg:order-4 lg:ml-0"
        title="Historial de reservas"
      >
        <History className="size-4 text-[#F43F5E]" />
        <span className="hidden sm:inline">Historial</span>
      </Link>

      <button
        onClick={onNewBooking}
        className="order-3 inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-[#10B981] px-2 py-2 text-xs font-semibold text-[#052E16] shadow-[0_0_12px_rgba(16,185,129,0.25)] transition-colors hover:bg-[#34D399] md:order-4 lg:order-5"
      >
        <span>Nueva Reserva</span>
      </button>
    </header>
  );
}
