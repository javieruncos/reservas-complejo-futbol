import { User } from "lucide-react";
import type { Booking, Court } from "@/types/dashboard";

interface ScheduleSlotProps {
  booking: Booking | undefined;
  court: Court;
  timeSlot: string;
  nextHour: string;
  searchQuery: string;
  onOpenCreate: (courtId: string, startTime: string, endTime: string, price: number) => void;
  onSelectBooking: (booking: Booking) => void;
}

export default function ScheduleSlot({
  booking,
  court,
  timeSlot,
  nextHour,
  searchQuery,
  onOpenCreate,
  onSelectBooking,
}: ScheduleSlotProps) {
  const query = searchQuery.trim().toLowerCase();
  const matchesSearch =
    !query ||
    (booking &&
      ((booking.clientName || "").toLowerCase().includes(query) ||
       (booking.clientPhone || "").toLowerCase().includes(query)));

  if (booking && query && !matchesSearch) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-[#262626] bg-[#0E0E0E] p-4 cursor-not-allowed select-none"
        aria-hidden="true"
      >
        <span className="text-[10px] font-mono text-[#262626] select-none">·</span>
      </div>
    );
  }

  if (booking) {
    const paymentStatus = booking.paymentStatus || "pending";
    const borderColor =
      paymentStatus === "fully_paid"
        ? "border-l-[#10B981]"
        : paymentStatus === "deposit_paid"
        ? "border-l-[#06B6D4]"
        : "border-l-[#F59E0B]";

    const badgeStyle =
      paymentStatus === "fully_paid"
        ? "bg-[#10B981]/10 text-[#34D399] border-[#10B981]/30"
        : paymentStatus === "deposit_paid"
        ? "bg-[#06B6D4]/10 text-[#22D3EE] border-[#06B6D4]/30"
        : "bg-[#F59E0B]/10 text-[#FBBF24] border-[#F59E0B]/30";

    const paymentLabel =
      paymentStatus === "fully_paid"
        ? "Pagado 100%"
        : paymentStatus === "deposit_paid"
        ? "Seña abonada"
        : "Seña pendiente";

    const ariaPaymentText =
      paymentStatus === "fully_paid"
        ? "pagado 100%"
        : paymentStatus === "deposit_paid"
        ? "seña abonada"
        : "seña pendiente";

    return (
      <button
        type="button"
        onClick={() => onSelectBooking(booking)}
        className={`w-full text-left rounded-lg border border-[#262626] bg-[#141414] p-4 border-l-4 ${borderColor} hover:bg-[#1C1C1C] transition-colors cursor-pointer flex flex-col justify-between shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60`}
        aria-label={`Reserva de ${booking.clientName}, ${ariaPaymentText}, por $${booking.totalPrice.toLocaleString("es-AR")}`}
      >
        <div>
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <h4 className="text-sm font-semibold text-[#F9FAFB] truncate">
              {booking.clientName}
            </h4>
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${badgeStyle}`}
            >
              {paymentLabel}
            </span>
          </div>
          <p className="text-xs text-[#9CA3AF] flex items-center gap-1.5">
            <User className="size-3 text-[#4B5563]" aria-hidden="true" />
            <span>Tel: {booking.clientPhone}</span>
          </p>
          {booking.notes && (
            <p className="text-[11px] text-[#9CA3AF] mt-1 italic truncate">
              {booking.notes}
            </p>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-[#262626] flex items-center justify-between text-xs font-mono">
          <span className="text-[#9CA3AF]">
            {booking.startTime} - {booking.endTime}
          </span>
          <span className="font-bold text-[#F9FAFB]">
            ${booking.totalPrice.toLocaleString("es-AR")}
          </span>
        </div>
      </button>
    );
  }

  // If search query is active, do not show available slots in matching/filtered rows
  if (query !== "") {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-[#262626] bg-[#0E0E0E] p-4 cursor-not-allowed select-none"
        aria-hidden="true"
      >
        <span className="text-[10px] font-mono text-[#262626] select-none">·</span>
      </div>
    );
  }

  // Empty slot - Available (cancelled bookings do not block or show here)
  return (
    <button
      type="button"
      onClick={() => onOpenCreate(court._id, timeSlot, nextHour, court.pricePerHour)}
      className="w-full rounded-lg border border-dashed border-[#262626] bg-[#0E0E0E] p-4 flex items-center justify-center text-xs text-[#4B5563] hover:border-[#06B6D4] hover:text-[#06B6D4] hover:bg-[#141414] transition-all cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60"
      aria-label={`Disponible en ${court.name} de ${timeSlot} a ${nextHour}`}
    >
      <span className="group-hover:scale-105 transition-transform">Disponible (+ Reservar)</span>
    </button>
  );
}
