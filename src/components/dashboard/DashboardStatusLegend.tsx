export default function DashboardStatusLegend() {
  return (
    <div className="bg-[#131313] border-b border-[#262626] px-4 py-2.5 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#9CA3AF]">
      <div className="flex flex-wrap items-center gap-6">
        <span className="font-semibold text-[#F9FAFB] uppercase tracking-wider text-[11px]">Estados de Cancha:</span>
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-[#10B981]" aria-hidden="true" />
          <span>Confirmado / Pagado</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-[#F59E0B]" aria-hidden="true" />
          <span>Seña Pendiente / Saldo</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-[#F43F5E]" aria-hidden="true" />
          <span>Cancelado (Ver en Historial)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full border border-[#4B5563]" aria-hidden="true" />
          <span>Disponible</span>
        </div>
      </div>
      <div className="hidden xl:flex items-center gap-6 font-mono text-[11px]">
        <span>TURNO: TARDE/NOCHE</span>
        <span>LUCES LED: AUTO (100%)</span>
      </div>
    </div>
  );
}
