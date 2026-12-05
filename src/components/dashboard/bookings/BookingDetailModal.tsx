import { Edit } from "lucide-react";
import type { Booking, BookingStatus, PaymentStatus } from "@/types/dashboard";

interface BookingDetailModalProps {
  booking: Booking;
  onClose: () => void;
  onEdit: (booking: Booking) => void;
  onUpdateStatus: (bookingId: string, status: BookingStatus, paymentStatus?: PaymentStatus) => void;
  onCancel: (bookingId: string) => void;
}

export default function BookingDetailModal({
  booking,
  onClose,
  onEdit,
  onUpdateStatus,
  onCancel,
}: BookingDetailModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl border border-[#383838] bg-[#1A1A1A] p-6 shadow-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-[#262626] pb-4">
          <div>
            <span className="text-[10px] font-mono uppercase text-[#10B981] font-bold">Detalle de Reserva</span>
            <h3 className="text-lg font-semibold text-[#F9FAFB] mt-0.5">{booking.clientName}</h3>
          </div>
          <button
            onClick={onClose}
            className="text-[#9CA3AF] hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4 bg-[#141414] p-3 rounded-lg border border-[#262626]">
            <div>
              <span className="text-[#9CA3AF] block">Teléfono</span>
              <span className="font-mono text-[#F9FAFB]">{booking.clientPhone}</span>
            </div>
            <div>
              <span className="text-[#9CA3AF] block">Horario</span>
              <span className="font-mono text-[#F9FAFB]">{booking.startTime} - {booking.endTime}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 bg-[#141414] p-3 rounded-lg border border-[#262626]">
            <div>
              <span className="text-[#9CA3AF] block">Total / Precio</span>
              <span className="font-mono text-[#10B981] font-bold">${booking.totalPrice.toLocaleString("es-AR")}</span>
            </div>
            <div>
              <span className="text-[#9CA3AF] block">Estado de Pago</span>
              <span className="font-mono text-[#F9FAFB] capitalize">{booking.paymentStatus.replace("_", " ")}</span>
            </div>
          </div>

          {booking.notes && (
            <div className="bg-[#141414] p-3 rounded-lg border border-[#262626]">
              <span className="text-[#9CA3AF] block mb-1">Notas</span>
              <span className="text-[#F9FAFB] italic">{booking.notes}</span>
            </div>
          )}
        </div>

        <div className="space-y-2 pt-4 border-t border-[#262626]">
          <span className="text-xs font-semibold text-[#9CA3AF] block mb-2">Acciones Rápidas</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onEdit(booking)}
              className="px-3 py-2 rounded bg-[#06B6D4]/10 border border-[#06B6D4]/30 text-xs font-medium text-[#22D3EE] hover:bg-[#06B6D4]/20 transition-colors flex items-center justify-center gap-1.5"
            >
              <Edit className="size-3.5" />
              Editar Reserva
            </button>
            <button
              onClick={() => {
                onUpdateStatus(booking._id, "confirmed", "fully_paid");
                onClose();
              }}
              className="px-3 py-2 rounded bg-[#10B981]/10 border border-[#10B981]/30 text-xs font-medium text-[#34D399] hover:bg-[#10B981]/20 transition-colors"
            >
              Marcar Pagado 100%
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => {
                onUpdateStatus(booking._id, "confirmed", "deposit_paid");
                onClose();
              }}
              className="px-3 py-2 rounded bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-xs font-medium text-[#FBBF24] hover:bg-[#F59E0B]/20 transition-colors"
            >
              Marcar Seña
            </button>
            <button
              onClick={() => {
                onCancel(booking._id);
                onClose();
              }}
              className="px-3 py-2 rounded bg-[#F43F5E]/10 border border-[#F43F5E]/30 text-xs font-medium text-[#FDA4AF] hover:bg-[#F43F5E]/20 transition-colors"
            >
              Cancelar Turno
            </button>
          </div>

          <div className="pt-2">
            <button
              onClick={onClose}
              className="w-full px-4 py-2 rounded border border-[#262626] text-xs text-[#9CA3AF] hover:bg-[#141414]"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
