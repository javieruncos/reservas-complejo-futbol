"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, History, Search, X } from "lucide-react";
import { reactivateBookingAction } from "@/actions/bookingActions";
import { showErrorDialog, showSuccessToast } from "@/lib/alerts";
import DashboardShell from "@/components/dashboard/DashboardShell";
import MobileMenuButton from "@/components/dashboard/MobileMenuButton";
import BookingHistoryTable, {
  type HistoryBooking,
} from "@/components/dashboard/history/BookingHistoryTable";
import type {
  BookingStatus,
  DashboardUser,
  PaymentStatus,
} from "@/types/dashboard";

interface HistorialClientProps {
  initialBookings: HistoryBooking[];
  user: DashboardUser;
}

function EmptyState({ filtered }: { filtered: boolean }) {
  const Icon = filtered ? Search : History;

  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-[#262626] bg-[#141414] px-6 py-16 text-center">
      <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-[#262626] bg-[#0E0E0E] text-[#6B7280]">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-[#F9FAFB]">
        {filtered
          ? "No se encontraron reservas"
          : "No hay reservas registradas en el historial"}
      </p>
      <p className="mt-1 text-xs text-[#6B7280]">
        {filtered
          ? "Probá con otro término de búsqueda o limpiá los filtros."
          : "Las reservas aparecerán acá cuando se registren."}
      </p>
    </div>
  );
}

export default function HistorialClient({
  initialBookings,
  user,
}: HistorialClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | BookingStatus>("all");
  const [paymentFilter, setPaymentFilter] = useState<"all" | PaymentStatus>("all");
  const [isPending, startTransition] = useTransition();

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredBookings = initialBookings.filter((booking) => {
    const matchesStatus =
      statusFilter === "all" || booking.status === statusFilter;
    const matchesPayment =
      paymentFilter === "all" || booking.paymentStatus === paymentFilter;

    if (!normalizedQuery) {
      return matchesStatus && matchesPayment;
    }

    const clientName = booking.clientName.trim().toLowerCase();
    const clientPhone = booking.clientPhone.trim().toLowerCase();
    const matchesQuery =
      clientName.includes(normalizedQuery) ||
      clientPhone.includes(normalizedQuery);

    return matchesStatus && matchesPayment && matchesQuery;
  });

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    paymentFilter !== "all";

  function clearFilters() {
    setSearchQuery("");
    setStatusFilter("all");
    setPaymentFilter("all");
  }

  function handleReactivate(bookingId: string) {
    startTransition(async () => {
      const response = await reactivateBookingAction(bookingId);

      if (response.success) {
        await showSuccessToast("Reserva reactivada correctamente");
        window.location.reload();
        return;
      }

      await showErrorDialog(
        "Atención",
        typeof response.error === "string"
          ? response.error
          : "No se pudo reactivar la reserva (el horario puede estar ocupado)."
      );
    });
  }

  return (
    <DashboardShell user={user} active="history">
      <main className="min-w-0 flex-1 bg-[#0A0A0A]">
        <header className="border-b border-[#262626] bg-[#0E0E0E] px-4 py-5 text-[#F9FAFB] sm:px-6">
          <div className="flex items-center gap-3">
            <MobileMenuButton />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-[#9CA3AF] transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Volver a la agenda
            </Link>
          </div>
          <div className="mt-3">
            <h1 className="text-xl font-semibold tracking-tight text-[#F9FAFB] sm:text-2xl">
              Historial de reservas
            </h1>
            <p className="mt-1 text-xs text-[#9CA3AF] sm:text-sm">
              Consulta y administra todas las reservas registradas
            </p>
          </div>
        </header>

        <section
          aria-label="Búsqueda y filtros"
          className="border-b border-[#262626] bg-[#0E0E0E] px-4 py-3 sm:px-6"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="w-full lg:max-w-sm">
              <label htmlFor="history-search" className="sr-only">
                Buscar por cliente o teléfono
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-2.5 size-4 text-[#4B5563]"
                  aria-hidden="true"
                />
                <input
                  id="history-search"
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Buscar cliente o teléfono..."
                  className="h-9 w-full rounded-md border border-[#262626] bg-[#141414] pl-9 pr-3 text-xs text-[#F9FAFB] placeholder-[#4B5563] transition-colors focus:border-[#06B6D4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/40"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <div>
                <label htmlFor="history-status-filter" className="sr-only">
                  Filtrar por estado de reserva
                </label>
                <select
                  id="history-status-filter"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as "all" | BookingStatus)
                  }
                  className="h-9 rounded-md border border-[#262626] bg-[#141414] px-3 text-xs text-[#F9FAFB] transition-colors focus:border-[#06B6D4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/40"
                >
                  <option value="all">Todos los estados</option>
                  <option value="confirmed">Confirmada</option>
                  <option value="completed">Completada</option>
                  <option value="cancelled">Cancelada</option>
                </select>
              </div>

              <div>
                <label htmlFor="history-payment-filter" className="sr-only">
                  Filtrar por estado de pago
                </label>
                <select
                  id="history-payment-filter"
                  value={paymentFilter}
                  onChange={(event) =>
                    setPaymentFilter(event.target.value as "all" | PaymentStatus)
                  }
                  className="h-9 rounded-md border border-[#262626] bg-[#141414] px-3 text-xs text-[#F9FAFB] transition-colors focus:border-[#06B6D4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/40"
                >
                  <option value="all">Todos los pagos</option>
                  <option value="pending">Pendiente</option>
                  <option value="deposit_paid">Seña pagada</option>
                  <option value="fully_paid">Pagado 100%</option>
                </select>
              </div>

              <button
                type="button"
                onClick={clearFilters}
                disabled={!hasActiveFilters}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#262626] bg-[#141414] px-3 text-xs font-medium text-[#9CA3AF] transition-colors hover:bg-[#1C1C1C] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <X className="size-3.5" aria-hidden="true" />
                Limpiar filtros
              </button>
            </div>
          </div>
        </section>

        <div className="px-4 py-4 sm:px-6">
          {initialBookings.length === 0 ? (
            <EmptyState filtered={false} />
          ) : filteredBookings.length === 0 ? (
            <EmptyState filtered />
          ) : (
            <BookingHistoryTable
              bookings={filteredBookings}
              isPending={isPending}
              onReactivate={handleReactivate}
            />
          )}
        </div>
      </main>
    </DashboardShell>
  );
}
