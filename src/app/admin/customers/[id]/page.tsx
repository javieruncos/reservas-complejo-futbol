import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Types } from "mongoose";
import { ArrowLeft, CalendarClock, CalendarX, Phone } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import MobileMenuButton from "@/components/dashboard/MobileMenuButton";
import { getCurrentUser } from "@/lib/auth";
import { getCustomerById } from "@/services/customerService";
import { getBookingsByCustomerId } from "@/services/bookingService";
import type { BookingStatus, PaymentStatus } from "@/types/dashboard";

interface BookingListItem {
  id: string;
  date: string;
  timeRange: string;
  courtName: string;
  courtType: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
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
  pending: "Pago pendiente",
  deposit_paid: "Seña pagada",
  fully_paid: "Pagado 100%",
};

const paymentStyles: Record<PaymentStatus, string> = {
  pending: "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#FBBF24]",
  deposit_paid: "border-[#06B6D4]/30 bg-[#06B6D4]/10 text-[#22D3EE]",
  fully_paid: "border-[#10B981]/30 bg-[#10B981]/10 text-[#34D399]",
};

function formatDate(value: string): string {
  const parts = value.split("-");

  if (parts.length !== 3) return value;

  const [year, month, day] = parts;

  if (!/^\d{4}$/.test(year) || !/^\d{2}$/.test(month) || !/^\d{2}$/.test(day)) {
    return value;
  }

  return `${day}/${month}/${year}`;
}

function resolveCourt(court: unknown): { name: string; type: string } {
  if (court && typeof court === "object") {
    const populated = court as { name?: unknown; type?: unknown };

    const name =
      typeof populated.name === "string" && populated.name.trim()
        ? populated.name
        : "—";
    const type = typeof populated.type === "string" ? populated.type : "";

    return { name, type };
  }

  return { name: "—", type: "" };
}

interface CustomerDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function CustomerDetailPage({
  params,
}: CustomerDetailPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { id } = await params;

  if (!Types.ObjectId.isValid(id)) {
    notFound();
  }

  const customer = await getCustomerById(id);

  if (!customer) {
    notFound();
  }

  const bookings = await getBookingsByCustomerId(id);

  const now = new Date();

  const currentDateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  const currentTimeStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Argentina/Buenos_Aires",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);

  const nowDateTime = `${currentDateStr}T${currentTimeStr}`;

  const upcomingBookings = bookings
    .filter(
      (booking) =>
        `${booking.date}T${booking.startTime}` >= nowDateTime &&
        booking.status !== "cancelled",
    )
    .sort((a, b) =>
      `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`),
    );

  const historyBookings = bookings
    .filter(
      (booking) =>
        `${booking.date}T${booking.startTime}` < nowDateTime ||
        booking.status === "cancelled",
    )
    .sort((a, b) =>
      `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`),
    );

  const upcomingItems: BookingListItem[] = upcomingBookings.map((booking) => {
    const court = resolveCourt(booking.court);

    return {
      id: String(booking._id),
      date: formatDate(booking.date),
      timeRange: `${booking.startTime} – ${booking.endTime}`,
      courtName: court.name,
      courtType: court.type,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
    };
  });

  const historyItems: BookingListItem[] = historyBookings.map((booking) => {
    const court = resolveCourt(booking.court);

    return {
      id: String(booking._id),
      date: formatDate(booking.date),
      timeRange: `${booking.startTime} – ${booking.endTime}`,
      courtName: court.name,
      courtType: court.type,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
    };
  });

  const registrationDate = customer.createdAt
    ? new Date(customer.createdAt).toLocaleDateString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "N/D";

  const initials = customer.name
    ? customer.name.trim().substring(0, 2).toUpperCase()
    : "CL";

  return (
    <DashboardShell
      user={{
        userId: user.userId,
        email: user.email,
        role: user.role,
        demoSessionId: user.demoSessionId,
      }}
      active="customers"
    >
      <header className="flex h-16 shrink-0 items-center border-b border-[#262626] bg-[#0E0E0E] px-4 sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3">
          <MobileMenuButton />
          <Link
            href="/admin/customers"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#262626] bg-[#141414] px-3 py-2 text-xs font-medium text-[#9CA3AF] transition-colors hover:bg-[#1C1C1C] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Clientes
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-[#F9FAFB]">
              Ficha del cliente
            </h1>
            <p className="hidden truncate text-xs text-[#9CA3AF] sm:block">
              Datos de contacto del CRM
            </p>
          </div>
        </div>
      </header>

      <main className="min-w-0 flex-1 overflow-auto p-4 sm:p-6">
        <div className="mx-auto w-full max-w-6xl">
          <section
            aria-labelledby="customer-profile-heading"
            className="border-b border-[#262626] pb-6"
          >
            <div className="flex flex-col gap-5 sm:gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
              <div className="flex min-w-0 items-start gap-4 sm:items-center">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-full border border-[#333333] bg-[#1C1C1C] text-base font-bold text-[#06B6D4]">
                  {initials}
                </div>

                <div className="min-w-0">
                  <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-[#10B981]">
                    Módulo CRM
                  </span>
                  <h2
                    id="customer-profile-heading"
                    className="text-xl font-semibold leading-snug wrap-break-words text-[#F9FAFB]"
                  >
                    {customer.name}
                  </h2>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-y-3 sm:grid-cols-2 sm:gap-x-10 lg:flex lg:items-center lg:gap-10">
                <div className="min-w-0">
                  <dt className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                    Teléfono
                  </dt>
                  <dd className="mt-1 flex items-start gap-1.5 font-mono text-[13px] text-[#F9FAFB]">
                    <Phone
                      className="mt-0.5 size-3.5 shrink-0 text-[#6B7280]"
                      aria-hidden="true"
                    />
                    <span className="break-all">{customer.phone}</span>
                  </dd>
                </div>

                <div className="min-w-0">
                  <dt className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                    Cliente desde
                  </dt>
                  <dd className="mt-1 font-mono text-[13px] text-[#9CA3AF]">
                    {registrationDate}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <div className="mt-6 space-y-6">
            <section
              aria-labelledby="upcoming-bookings-heading"
              className="w-full overflow-hidden rounded-xl border border-[#262626] bg-[#141414]"
            >
              <div className="border-b border-[#262626] px-5 py-3">
                <h2
                  id="upcoming-bookings-heading"
                  className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-[#9CA3AF] uppercase"
                >
                  <CalendarClock
                    className="size-3.5 shrink-0 text-[#10B981]"
                    aria-hidden="true"
                  />
                  Próximas reservas
                </h2>
              </div>

              {upcomingItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-5 py-8 text-center sm:px-6">
                  <CalendarX
                    className="size-7 text-[#4B5563]"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-xs text-[#9CA3AF]">
                    No hay próximas reservas
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[#262626]">
                  {upcomingItems.map((item) => (
                    <li
                      key={item.id}
                      className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-4 gap-y-2 px-5 py-3 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] sm:items-center sm:gap-x-6 sm:py-3.5"
                    >
                      <div>
                        <p className="font-mono text-[13px] text-[#F9FAFB]">
                          {item.date}
                        </p>
                        <p className="font-mono text-[11px] text-[#9CA3AF]">
                          {item.timeRange}
                        </p>
                      </div>

                      <div className="min-w-0 justify-self-end sm:justify-self-auto">
                        <p className="text-xs font-medium wrap-break-words text-[#F9FAFB]">
                          {item.courtName}
                        </p>
                        {item.courtType && (
                          <p className="text-[11px] capitalize wrap-break-words text-[#9CA3AF]">
                            {item.courtType}
                          </p>
                        )}
                      </div>

                      <div className="col-span-2 flex flex-wrap items-center gap-1.5 sm:col-span-1 sm:justify-end">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-mono font-semibold ${statusStyles[item.status]}`}
                        >
                          {statusLabels[item.status]}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-mono font-semibold ${paymentStyles[item.paymentStatus]}`}
                        >
                          {paymentLabels[item.paymentStatus]}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section
              aria-labelledby="booking-history-heading"
              className="w-full overflow-hidden rounded-xl border border-[#262626] bg-[#0E0E0E]"
            >
              <div className="border-b border-[#262626] px-5 py-3">
                <h2
                  id="booking-history-heading"
                  className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase"
                >
                  Historial de reservas
                </h2>
              </div>

              {historyItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-5 py-8 text-center sm:px-6">
                  <CalendarX
                    className="size-7 text-[#4B5563]"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-xs text-[#9CA3AF]">
                    Sin reservas en el historial
                  </p>
                </div>
              ) : (
                <>
                  <div
                    aria-hidden="true"
                    className="hidden grid-cols-[7rem_6.5rem_minmax(0,1fr)_auto] gap-x-4 border-b border-[#262626] px-5 py-2 text-[10px] font-semibold tracking-wider uppercase text-[#6B7280] lg:grid"
                  >
                    <span>Fecha</span>
                    <span>Horario</span>
                    <span>Cancha</span>
                    <span className="text-right">Estado / Pago</span>
                  </div>

                  <ul className="divide-y divide-[#262626]">
                    {historyItems.map((item) => (
                      <li
                        key={item.id}
                        className="grid grid-cols-1 gap-y-2 px-5 py-3 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] sm:items-center sm:gap-x-6 lg:grid-cols-[7rem_6.5rem_minmax(0,1fr)_auto] lg:gap-x-4 lg:py-2.5"
                      >
                        <div>
                          <p className="font-mono text-[13px] text-[#F9FAFB]">
                            {item.date}
                          </p>
                          <p className="font-mono text-[11px] text-[#9CA3AF] lg:hidden">
                            {item.timeRange}
                          </p>
                        </div>

                        <p className="hidden font-mono text-[13px] text-[#9CA3AF] lg:block">
                          {item.timeRange}
                        </p>

                        <div className="min-w-0">
                          <p className="text-xs font-medium wrap-break-words text-[#F9FAFB]">
                            {item.courtName}
                          </p>
                          {item.courtType && (
                            <p className="text-[11px] capitalize wrap-break-words text-[#9CA3AF]">
                              {item.courtType}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 sm:col-span-1 sm:justify-end">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-mono font-semibold ${statusStyles[item.status]}`}
                          >
                            {statusLabels[item.status]}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-mono font-semibold ${paymentStyles[item.paymentStatus]}`}
                          >
                            {paymentLabels[item.paymentStatus]}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </div>
        </div>
      </main>
    </DashboardShell>
  );
}