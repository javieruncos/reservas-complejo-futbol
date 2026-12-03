import { Calendar, ChevronLeft, ChevronRight, History, Search } from "lucide-react";

interface DashboardHeaderProps {
  selectedDate: string;
  occupancyRate: number;
  totalRevenue: number;
  cancelledCount: number;
  searchQuery: string;
  filterType: string;
  matchingCount?: number;
  onPrevDay: () => void;
  onNextDay: () => void;
  onToday: () => void;
  onFilterChange: (filter: string) => void;
  onSearchChange: (value: string) => void;
  onClearSearch?: () => void;
  onOpenHistory: () => void;
  onNewBooking: () => void;
}

export default function DashboardHeader({
  selectedDate,
  occupancyRate,
  totalRevenue,
  cancelledCount,
  searchQuery,
  filterType,
  matchingCount = 0,
  onPrevDay,
  onNextDay,
  onToday,
  onFilterChange,
  onSearchChange,
  onClearSearch,
  onOpenHistory,
  onNewBooking,
}: DashboardHeaderProps) {
  return (
    <header className="h-16 border-b border-[#262626] bg-[#0E0E0E] px-6 flex items-center justify-between gap-4 shrink-0">
      {/* Date Selector */}
      <div className="flex items-center gap-3 shrink-0">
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
          className="px-3 py-1.5 rounded-md border border-[#262626] bg-[#141414] text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-[#1C1C1C] transition-colors"
        >
          Hoy
        </button>
      </div>

      {/* Filter Pills & Metrics */}
      <div className="hidden lg:flex items-center gap-4">
        <div className="flex items-center gap-1 bg-[#141414] p-1 rounded-md border border-[#262626]">
          {["Todas", "Fútbol 5", "Fútbol 7", "Fútbol 9"].map((filter) => (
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

        <div className="flex items-center gap-3 bg-[#141414] px-3 py-1.5 rounded-md border border-[#262626] text-xs">
          <div className="flex items-center gap-1.5">
            <div className="size-2 rounded-full bg-[#10B981] animate-pulse" />
            <span className="text-[#9CA3AF]">Ocupación:</span>
            <span className="font-mono font-semibold text-[#F9FAFB]">{occupancyRate}%</span>
          </div>
          <div className="h-3 w-[1px] bg-[#262626]" />
          <div className="flex items-center gap-1.5">
            <span className="text-[#9CA3AF]">Total:</span>
            <span className="font-mono font-semibold text-[#10B981]">${totalRevenue.toLocaleString("es-AR")}</span>
          </div>
        </div>
      </div>

      {/* Search, History, Notifications & New Booking CTA */}
      <div className="flex items-center gap-3">
        <div className="relative hidden md:block w-52">
          <Search className="absolute left-3 top-2.5 size-4 text-[#4B5563]" />
          <input
            type="text"
            placeholder="Buscar cliente o tel..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-9 rounded-md border border-[#262626] bg-[#141414] pl-9 pr-8 text-xs text-[#F9FAFB] placeholder-[#4B5563] focus:border-[#06B6D4] focus:outline-none"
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
        {searchQuery.trim() !== "" && (
          <span className="hidden xl:inline-block text-xs font-mono text-[#06B6D4] bg-[#06B6D4]/10 px-2 py-1 rounded border border-[#06B6D4]/20 whitespace-nowrap">
            {matchingCount} res.
          </span>
        )}

        <button
          onClick={onOpenHistory}
          className="relative inline-flex items-center gap-1.5 rounded-md border border-[#262626] bg-[#141414] px-3 py-2 text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-[#1C1C1C] transition-colors"
          title="Historial de cancelados"
        >
          <History className="size-4 text-[#F43F5E]" />
          <span className="hidden sm:inline">Historial</span>
          {cancelledCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 size-5 rounded-full bg-[#F43F5E] text-[10px] font-bold text-white flex items-center justify-center">
              {cancelledCount}
            </span>
          )}
        </button>

        <button
          onClick={onNewBooking}
          className="inline-flex items-center gap-2 rounded-md bg-[#10B981] px-2 py-2 text-xs font-semibold text-[#052E16] hover:bg-[#34D399] transition-all shadow-[0_0_12px_rgba(16,185,129,0.25)]"
        >
          <span>Nueva Reserva</span>
        </button>
      </div>
    </header>
  );
}
