import { History } from "lucide-react";
import type { Booking } from "@/types/dashboard";

interface BookingHistoryModalProps {
  bookings: Booking[];
  onClose: () => void;
  onReactivate: (bookingId: string) => void;
}

export default function BookingHistoryModal({
  bookings,
  onClose,
  onReactivate,
}: BookingHistoryModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-xl border border-[#383838] bg-[#1A1A1A] p-6 shadow-2xl space-y-6 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-[#262626] pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <History className="size-5 text-[#F43F5E]" />
            <h3 className="text-lg font-semibold text-[#F9FAFB]">Historial de Reservas Canceladas</h3>
          </div>
          <button
            onClick={onClose}
            className="text-[#9CA3AF] hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3">
          {bookings.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#9CA3AF]">
              No hay reservas canceladas registradas en el historial.
            </div>
          ) : (
            bookings.map((b) => {
              const courtName = typeof b.court === "object" && b.court !== null ? b.court.name : "Cancha";
              return (
                <div
                  key={b._id}
                  className="rounded-lg border border-[#262626] bg-[#141414] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-semibold text-[#F9FAFB]">{b.clientName}</h4>
                      <span className="text-[10px] font-mono font-bold bg-[#F43F5E]/10 text-[#FDA4AF] px-2 py-0.5 rounded border border-[#F43F5E]/30 uppercase">
                        Cancelado
                      </span>
                    </div>
                    <p className="text-xs text-[#9CA3AF]">
                      {courtName} • Fecha: {b.date} • {b.startTime} - {b.endTime}
                    </p>
                    <p className="text-[11px] font-mono text-[#6B7280]">
                      Tel: {b.clientPhone} • Total: ${b.totalPrice.toLocaleString("es-AR")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        onClose();
                        onReactivate(b._id);
                      }}
                      className="px-3 py-1.5 rounded bg-[#06B6D4]/10 border border-[#06B6D4]/30 text-xs font-medium text-[#22D3EE] hover:bg-[#06B6D4]/20 transition-colors"
                      title="Intentar reactivar si el horario está libre"
                    >
                      Reactivar Turno
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pt-4 border-t border-[#262626] flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded border border-[#262626] text-xs text-[#9CA3AF] hover:bg-[#141414]"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
