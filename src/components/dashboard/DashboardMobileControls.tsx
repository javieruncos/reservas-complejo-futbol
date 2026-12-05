import { Calendar, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { FILTER_OPTIONS } from "./dashboard-filters";

interface DashboardMobileControlsProps {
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
  onClearSearch: () => void;
}

export default function DashboardMobileControls({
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
}: DashboardMobileControlsProps) {
  return (
    <section
      aria-label="Controles del día"
      className="flex flex-col gap-3 bg-[#0A0A0A] px-4 py-3 xl:hidden"
    >
      <div className="flex items-center gap-2">
        <div className="flex min-h-11 min-w-0 flex-1 items-center justify-between rounded-md border border-[#262626] bg-[#141414] p-1">
          <button
            type="button"
            onClick={onPrevDay}
            aria-label="Día anterior"
            title="Día anterior"
            className="flex size-9 shrink-0 items-center justify-center rounded text-[#9CA3AF] transition-colors hover:bg-[#1C1C1C] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>

          <div className="flex min-w-0 items-center gap-2 px-2">
            <Calendar className="size-4 shrink-0 text-[#10B981]" aria-hidden="true" />
            <span className="truncate font-mono text-sm font-semibold tabular-nums text-[#F9FAFB]">
              {selectedDate}
            </span>
          </div>

          <button
            type="button"
            onClick={onNextDay}
            aria-label="Día siguiente"
            title="Día siguiente"
            className="flex size-9 shrink-0 items-center justify-center rounded text-[#9CA3AF] transition-colors hover:bg-[#1C1C1C] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToday}
          className="min-h-11 shrink-0 whitespace-nowrap rounded-md border border-[#262626] bg-[#141414] px-3 text-sm font-medium text-[#9CA3AF] transition-colors hover:bg-[#1C1C1C] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60"
        >
          Hoy
        </button>
      </div>

      <div
        role="group"
        aria-label="Métricas del día"
        className="grid grid-cols-2 divide-x divide-[#262626] rounded-md border border-[#262626] bg-[#141414]"
      >
        <div className="flex min-w-0 items-center justify-between gap-2 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="size-2 shrink-0 rounded-full bg-[#10B981]" aria-hidden="true" />
            <span className="text-[13px] text-[#9CA3AF]">Ocupación</span>
          </div>
          <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-[#F9FAFB]">
            {occupancyRate}%
          </span>
        </div>

        <div className="flex min-w-0 items-center justify-between gap-2 px-3 py-2.5">
          <span className="text-[13px] text-[#9CA3AF]">Total</span>
          <span className="truncate font-mono text-sm font-semibold tabular-nums text-[#10B981]">
            ${totalRevenue.toLocaleString("es-AR")}
          </span>
        </div>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-3.5 size-4 text-[#4B5563]"
          aria-hidden="true"
        />
        <input
          type="text"
          aria-label="Buscar cliente o teléfono"
          placeholder="Buscar cliente o tel..."
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          className="h-11 w-full rounded-md border border-[#262626] bg-[#141414] pl-9 pr-11 text-base text-[#F9FAFB] placeholder-[#4B5563] focus:border-[#06B6D4] focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={onClearSearch}
            aria-label="Limpiar búsqueda"
            title="Limpiar búsqueda"
            className="absolute right-0 top-0 flex size-11 items-center justify-center rounded-md text-[#9CA3AF] transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label="Filtrar por tipo de cancha"
        className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {FILTER_OPTIONS.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => onFilterChange(filter)}
            aria-pressed={filterType === filter}
            className={`min-h-9 shrink-0 whitespace-nowrap rounded border px-3 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60 ${
              filterType === filter
                ? "border-[#06B6D4]/30 bg-[#06B6D4]/15 text-[#22D3EE]"
                : "border-[#262626] bg-[#141414] text-[#9CA3AF] hover:bg-[#1C1C1C] hover:text-white"
            }`}
          >
            {filter}
          </button>
        ))}
      </div>
    </section>
  );
}
