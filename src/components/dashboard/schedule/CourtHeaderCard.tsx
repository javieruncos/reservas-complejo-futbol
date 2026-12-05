import type { Court } from "@/types/dashboard";

interface CourtHeaderCardProps {
  court: Court;
  activeCount: number;
}

export default function CourtHeaderCard({ court, activeCount }: CourtHeaderCardProps) {
  return (
    <div className="rounded-lg border border-[#262626] bg-[#141414] p-4 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#F9FAFB]">{court.name}</h3>
          <p className="text-xs text-[#9CA3AF] capitalize">{court.type} • {court.surface}</p>
        </div>
        <span className="font-mono text-xs font-bold text-[#10B981] bg-[#10B981]/10 px-2 py-0.5 rounded border border-[#10B981]/20">
          ${court.pricePerHour.toLocaleString("es-AR")} / h
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between text-xs font-mono text-[#9CA3AF] pt-2 border-t border-[#262626]">
        <span>{court.isCovered ? "Techada" : "Descubierta"}</span>
        <span className="text-[#F9FAFB]">{activeCount} reservas hoy</span>
      </div>
    </div>
  );
}
