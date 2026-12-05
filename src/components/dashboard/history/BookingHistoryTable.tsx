import { RotateCcw } from "lucide-react";
import type { BookingStatus, PaymentStatus } from "@/types/dashboard";

export interface HistoryCourt {
  _id: string;
  name: string;
  type: string;
  pricePerHour: number;
}

export interface HistoryBooking {
  _id: string;
  date: string;
  startTime: string;
  endTime: string;
  clientName: string;
  clientPhone: string;
  totalPrice: number;
  depositAmount: number;
  paymentStatus: PaymentStatus;
  status: BookingStatus;
  notes?: string;
  court: HistoryCourt | string;
  createdAt?: string;
  updatedAt?: string;
}

interface BookingHistoryTableProps {
  bookings: HistoryBooking[];
  isPending: boolean;
  onReactivate: (bookingId: string) => void;
}

const statusLabels: Record<BookingStatus, string> = {
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled: "Cancelada",
};

const statusStyles: Record<BookingStatus, string> = {
  confirmed: "border-[#10B981]/30 bg-[#10B981]/10 text-[#34D399]",
  completed: "border-[#06B6D4]/30 bg-[#06B6D4]/10 text-[#22D3EE]",
  cancelled: "border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#FDA4AF]",
};

const paymentLabels: Record<PaymentStatus, string> = {
  pending: "Pendiente",
  deposit_paid: "Seña pagada",
  fully_paid: "Pagado 100%",
};

const paymentStyles: Record<PaymentStatus, string> = {
  pending: "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#FBBF24]",
  deposit_paid: "border-[#06B6D4]/30 bg-[#06B6D4]/10 text-[#22D3EE]",
  fully_paid: "border-[#10B981]/30 bg-[#10B981]/10 text-[#34D399]",
};

const createdAtFormatter = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Argentina/Buenos_Aires",
});

function formatDate(value: string) {
  const parts = value.split("-");

  if (parts.length !== 3) return "—";

  const [year, month, day] = parts;

  if (!/^\d{4}$/.test(year) || !/^\d{2}$/.test(month) || !/^\d{2}$/.test(day)) {
    return "—";
  }

  return `${day}/${month}/${year}`;
}

function formatCurrency(value: number) {
  return `$${value.toLocaleString("es-AR")}`;
}

function formatCreatedAt(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return createdAtFormatter.format(date);
}

function getCourtName(court: HistoryBooking["court"]) {
  if (typeof court === "object" && court !== null && court.name.trim()) {
    return court.name;
  }

  return "—";
}

export default function BookingHistoryTable({
  bookings,
  isPending,
  onReactivate,
}: BookingHistoryTableProps) {
  return (
    <div
      className="overflow-hidden rounded-lg border border-[#262626] bg-[#141414]"
      aria-busy={isPending}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-left text-xs">
          <caption className="sr-only">
            Historial completo de reservas con fecha, cancha, cliente, importes y estado.
          </caption>
          <thead className="bg-[#0E0E0E] text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            <tr className="border-b border-[#262626]">
              <th scope="col" className="px-4 py-3 font-semibold">
                Fecha
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Horario
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Cancha
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Cliente
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Teléfono
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Importe
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Seña
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Pago
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Estado
              </th>
              <th scope="col" className="hidden px-4 py-3 font-semibold lg:table-cell">
                Creada
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#262626]">
            {bookings.map((booking) => (
              <tr key={booking._id} className="transition-colors hover:bg-[#1A1A1A]">
                <td className="whitespace-nowrap px-4 py-3 font-mono text-[#D1D5DB]">
                  {formatDate(booking.date)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-[#D1D5DB]">
                  {booking.startTime} – {booking.endTime}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-[#F9FAFB]">
                  {getCourtName(booking.court)}
                </td>
                <td className="max-w-[190px] px-4 py-3">
                  <span
                    className="block truncate font-medium text-[#F9FAFB]"
                    title={booking.clientName}
                  >
                    {booking.clientName}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-[#9CA3AF]">
                  {booking.clientPhone}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-[#F9FAFB]">
                  {formatCurrency(booking.totalPrice)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[#9CA3AF]">
                  {formatCurrency(booking.depositAmount)}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-mono font-semibold ${paymentStyles[booking.paymentStatus]}`}
                  >
                    {paymentLabels[booking.paymentStatus]}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-mono font-semibold ${statusStyles[booking.status]}`}
                  >
                    {statusLabels[booking.status]}
                  </span>
                </td>
                <td className="hidden whitespace-nowrap px-4 py-3 font-mono text-[#9CA3AF] lg:table-cell">
                  {formatCreatedAt(booking.createdAt)}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  {booking.status === "cancelled" ? (
                    <button
                      type="button"
                      onClick={() => onReactivate(booking._id)}
                      disabled={isPending}
                      aria-label={`Reactivar reserva de ${booking.clientName} del ${formatDate(booking.date)}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#06B6D4]/30 bg-[#06B6D4]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#22D3EE] transition-colors hover:bg-[#06B6D4]/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCcw className="size-3" aria-hidden="true" />
                      Reactivar
                    </button>
                  ) : (
                    <span className="text-[#4B5563]" aria-hidden="true">
                      —
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
