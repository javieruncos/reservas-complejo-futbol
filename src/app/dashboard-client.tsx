"use client";

import { useState, useTransition } from "react";
import {
  Calendar,
  Clock,
  Search,
  Bell,
  Plus,
  ChevronLeft,
  ChevronRight,
  User,
  LogOut,
  LayoutDashboard,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  DollarSign,
  Check,
  Edit,
  History,
  Users,
} from "lucide-react";
import {
  createBookingAction,
  updateBookingAction,
  updateBookingStatusAction,
  cancelBookingAction,
  reactivateBookingAction,
} from "@/actions/bookingActions";
import { logoutAction } from "@/actions/authActions";
import { showSuccessToast, showErrorDialog, showConfirmDialog } from "@/lib/alerts";

interface Court {
  _id: string;
  name: string;
  type: string;
  surface: string;
  isCovered: boolean;
  pricePerHour: number;
}

interface Booking {
  _id: string;
  court: {
    _id: string;
    name: string;
    type: string;
    pricePerHour: number;
  } | string;
  date: string;
  startTime: string;
  endTime: string;
  clientName: string;
  clientPhone: string;
  totalPrice: number;
  depositAmount: number;
  paymentStatus: "pending" | "deposit_paid" | "fully_paid";
  status: "confirmed" | "cancelled" | "completed";
  notes?: string;
}

interface DashboardClientProps {
  initialCourts: Court[];
  initialBookings: Booking[];
  initialDate: string;
  user: {
    userId: string;
    email: string;
    role: "admin" | "staff" | "preview";
    demoSessionId?: string;
  };
}

const HOURS_SLOTS = [
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
  "22:00",
  "23:00",
];

export default function DashboardClient({
  initialCourts,
  initialBookings,
  initialDate,
  user,
}: DashboardClientProps) {
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [bookings] = useState<Booking[]>(initialBookings);
  const [courts] = useState<Court[]>(initialCourts);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("Todas");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedBookingDetail, setSelectedBookingDetail] = useState<Booking | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Form state for new / edit booking
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null);
  const [newCourtId, setNewCourtId] = useState(courts[0]?._id || "");
  const [newStartTime, setNewStartTime] = useState("18:00");
  const [newEndTime, setNewEndTime] = useState("19:00");
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newTotalPrice, setNewTotalPrice] = useState("38000");
  const [newDepositAmount, setNewDepositAmount] = useState("0");
  const [newPaymentStatus, setNewPaymentStatus] = useState<"pending" | "deposit_paid" | "fully_paid">("pending");
  const [newNotes, setNewNotes] = useState("");
  const [bookingMode, setBookingMode] = useState<"simple" | "mensual">("simple");
  const [durationMode, setDurationMode] = useState<"60" | "90">("60");

  const cancelledBookings = bookings.filter((b) => b.status === "cancelled");

  function openNewBookingModal(courtId?: string, startTime?: string, endTime?: string, price?: number) {
    setEditingBookingId(null);
    if (courtId) setNewCourtId(courtId);
    if (startTime) setNewStartTime(startTime);
    if (endTime) setNewEndTime(endTime);
    if (price) setNewTotalPrice(String(price));
    setNewClientName("");
    setNewClientPhone("");
    setNewDepositAmount("0");
    setNewPaymentStatus("pending");
    setNewNotes("");
    setFormError(null);
    setIsModalOpen(true);
  }

  function openEditBookingModal(booking: Booking) {
    const cId = typeof booking.court === "object" ? booking.court?._id : booking.court;
    setEditingBookingId(booking._id);
    setNewCourtId(cId);
    setNewStartTime(booking.startTime);
    setNewEndTime(booking.endTime);
    setNewClientName(booking.clientName);
    setNewClientPhone(booking.clientPhone);
    setNewTotalPrice(String(booking.totalPrice));
    setNewDepositAmount(String(booking.depositAmount || 0));
    setNewPaymentStatus(booking.paymentStatus || "pending");
    setNewNotes(booking.notes || "");
    setFormError(null);
    setSelectedBookingDetail(null);
    setIsModalOpen(true);
  }

  // Date change helper
  function handleDateChange(days: number) {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    const nextDateStr = d.toISOString().split("T")[0];
    setSelectedDate(nextDateStr);
    window.location.href = `/?date=${nextDateStr}`;
  }

  // Filter courts by type
  const filteredCourts = courts.filter((court) => {
    if (filterType === "Todas") return true;
    return court.type.toLowerCase().includes(filterType.toLowerCase());
  });

  // Calculate stats (only active bookings)
  const activeBookings = bookings.filter((b) => b.status !== "cancelled");
  const totalSlots = filteredCourts.length * HOURS_SLOTS.length;
  const occupiedSlots = activeBookings.length;
  const occupancyRate = totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0;
  const totalRevenue = activeBookings.reduce((acc, b) => acc + (b.totalPrice || 0), 0);

  // Handle create or update booking
  async function handleCreateOrUpdateBooking(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    startTransition(async () => {
      const payload = {
        courtId: newCourtId,
        date: selectedDate,
        startTime: newStartTime,
        endTime: newEndTime,
        clientName: newClientName,
        clientPhone: newClientPhone,
        totalPrice: Number(newTotalPrice),
        depositAmount: Number(newDepositAmount),
        paymentStatus: newPaymentStatus,
        status: "confirmed" as const,
        notes: newNotes,
      };

      let res;
      if (editingBookingId) {
        res = await updateBookingAction(editingBookingId, payload);
      } else {
        res = await createBookingAction(payload);
      }

      if (res.success && res.data) {
        setIsModalOpen(false);
        setEditingBookingId(null);
        setNewClientName("");
        setNewClientPhone("");
        await showSuccessToast(editingBookingId ? "Reserva actualizada correctamente" : "Reserva creada correctamente");
        window.location.reload();
      } else if (!res.success) {
        const err = res.error;
        setFormError(typeof err === "string" ? err : "Error de validación al guardar la reserva.");
      }
    });
  }

  // Handle status update
  async function handleUpdateStatus(bookingId: string, status: "confirmed" | "cancelled" | "completed", paymentStatus?: "pending" | "deposit_paid" | "fully_paid") {
    startTransition(async () => {
      const res = await updateBookingStatusAction(bookingId, status, paymentStatus);
      if (res.success) {
        await showSuccessToast("Estado actualizado correctamente");
        window.location.reload();
      } else if (!res.success) {
        const err = res.error;
        await showErrorDialog("Atención", typeof err === "string" ? err : "No se pudo actualizar el estado.");
      }
    });
  }

  // Handle cancel
  async function handleCancel(bookingId: string) {
    const confirmed = await showConfirmDialog({
      title: "¿Cancelar reserva?",
      text: "Esta acción cancelará el turno y el horario quedará libre inmediatamente.",
      confirmButtonText: "Sí, cancelar",
      isDestructive: true,
    });
    if (!confirmed) return;

    startTransition(async () => {
      const res = await cancelBookingAction(bookingId);
      if (res.success) {
        await showSuccessToast("Reserva cancelada correctamente");
        window.location.reload();
      } else if (!res.success) {
        const err = res.error;
        await showErrorDialog("Atención", typeof err === "string" ? err : "No se pudo cancelar la reserva.");
      }
    });
  }

  // Handle reactivate
  async function handleReactivate(bookingId: string) {
    startTransition(async () => {
      const res = await reactivateBookingAction(bookingId);
      if (res.success) {
        await showSuccessToast("Reserva reactivada correctamente");
        window.location.reload();
      } else if (!res.success) {
        const err = res.error;
        await showErrorDialog("Atención", typeof err === "string" ? err : "No se pudo reactivar la reserva (el horario puede estar ocupado).");
      }
    });
  }

  return (
    <div className="flex min-h-screen bg-[#0A0A0A] text-[#e5e2e1] font-sans antialiased">
      {/* 1. SIDEBAR (Left Navigation) */}
      <aside className="w-16 flex flex-col items-center justify-between border-r border-[#262626] bg-[#0A0A0A] py-4 shrink-0 select-none z-20">
        <div className="flex flex-col items-center gap-6">
          {/* Brand Logo / Dot */}
          <div className="size-10 rounded-xl bg-[#141414] border border-[#262626] flex items-center justify-center text-[#10B981] shadow-sm">
            <div className="size-3 rounded-full bg-[#10B981] animate-pulse" />
          </div>

          {/* Navigation Icon Stack */}
          <nav className="flex flex-col gap-2">
            <button
              title="Dashboard / Agenda"
              className="size-10 rounded-lg bg-[#1C1C1C] text-[#06B6D4] border border-[#333333] flex items-center justify-center transition-colors shadow-sm"
            >
              <LayoutDashboard className="size-5" />
            </button>
            <button
              title="Canchas"
              onClick={() => window.location.href = "/admin/courts"}
              className="size-10 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#141414] flex items-center justify-center transition-colors"
            >
              <Calendar className="size-5" />
            </button>
            <button
              title="Usuarios"
              onClick={() => window.location.href = "/admin/users"}
              className="size-10 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#141414] flex items-center justify-center transition-colors"
            >
              <Users className="size-5" />
            </button>
            <button
              title="Administración"
              onClick={() => window.location.href = "/admin"}
              className="size-10 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#141414] flex items-center justify-center transition-colors"
            >
              <ShieldAlert className="size-5" />
            </button>
          </nav>
        </div>

        <div className="flex flex-col items-center gap-4">
          <span className="text-[10px] font-mono font-bold text-[#10B981] bg-[#10B981]/10 px-2 py-1 rounded border border-[#10B981]/30">
            {user.role === "preview" ? "DEMO" : user.role.toUpperCase()}
          </span>
          <div className="size-9 rounded-full bg-[#1C1C1C] border border-[#333333] flex items-center justify-center text-xs font-bold text-[#06B6D4]" title={user.email}>
            {user.email.substring(0, 2).toUpperCase()}
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Cerrar sesión"
              className="size-9 rounded-lg text-[#F43F5E] hover:bg-[#F43F5E]/10 flex items-center justify-center transition-colors"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#0A0A0A]">
        {/* 2. TOP HEADER BAR */}
        <header className="h-16 border-b border-[#262626] bg-[#0E0E0E] px-6 flex items-center justify-between gap-4 shrink-0">
          {/* Date Selector */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center rounded-md border border-[#262626] bg-[#141414] p-0.5">
              <button
                onClick={() => handleDateChange(-1)}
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
                onClick={() => handleDateChange(1)}
                className="p-1.5 rounded text-[#9CA3AF] hover:text-white hover:bg-[#1C1C1C] transition-colors"
                title="Día siguiente"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
            <button
              onClick={() => {
                const today = new Date().toISOString().split("T")[0];
                setSelectedDate(today);
                window.location.href = `/?date=${today}`;
              }}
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
                  onClick={() => setFilterType(filter)}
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
                placeholder="Buscar reserva o cliente..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 rounded-md border border-[#262626] bg-[#141414] pl-9 pr-4 text-xs text-[#F9FAFB] placeholder-[#4B5563] focus:border-[#06B6D4] focus:outline-none"
              />
            </div>

            <button
              onClick={() => setIsHistoryModalOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-md border border-[#262626] bg-[#141414] px-3 py-2 text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-[#1C1C1C] transition-colors"
              title="Historial de cancelados"
            >
              <History className="size-4 text-[#F43F5E]" />
              <span className="hidden sm:inline">Historial</span>
              {cancelledBookings.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 size-5 rounded-full bg-[#F43F5E] text-[10px] font-bold text-white flex items-center justify-center">
                  {cancelledBookings.length}
                </span>
              )}
            </button>

            <button
              onClick={() => openNewBookingModal()}
              className="inline-flex items-center gap-2 rounded-md bg-[#10B981] px-2 py-2 text-xs font-semibold text-[#052E16] hover:bg-[#34D399] transition-all shadow-[0_0_12px_rgba(16,185,129,0.25)]"
            >
              <span>Nueva Reserva</span>
            </button>
          </div>
        </header>

        {/* 3. STATUS LEGEND SUB-HEADER */}
        <div className="bg-[#131313] border-b border-[#262626] px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#9CA3AF]">
          <div className="flex flex-wrap items-center gap-6">
            <span className="font-semibold text-[#F9FAFB] uppercase tracking-wider text-[11px]">Estados de Cancha:</span>
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[#10B981]" />
              <span>Confirmado / Pagado</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[#F59E0B]" />
              <span>Seña Pendiente / Saldo</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[#F43F5E]" />
              <span>Cancelado (Ver en Historial)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full border border-[#4B5563]" />
              <span>Disponible</span>
            </div>
          </div>
          <div className="hidden xl:flex items-center gap-6 font-mono text-[11px]">
            <span>TURNO: TARDE/NOCHE</span>
            <span>LUCES LED: AUTO (100%)</span>
          </div>
        </div>

        {/* Preview Banner if preview session */}
        {user.role === "preview" && (
          <div className="bg-[#F59E0B]/10 border-b border-[#F59E0B]/30 px-6 py-2 text-center text-xs text-[#FBBF24] flex items-center justify-center gap-2">
            <AlertTriangle className="size-4" />
            <span>Modo Preview activo (30 minutos de sesión). Podés crear y gestionar turnos de prueba libremente.</span>
          </div>
        )}

        {/* 4. TIMELINE MATRIX GRID */}
        <div className="flex-1 overflow-auto p-6">
          {filteredCourts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-sm text-[#9CA3AF]">No hay canchas registradas o activas en este momento.</p>
              <a
                href="/admin"
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#141414] border border-[#262626] px-4 py-2 text-xs font-medium text-[#06B6D4] hover:bg-[#1C1C1C]"
              >
                Gestionar Canchas en Administración
              </a>
            </div>
          ) : (
            <div className="min-w-[900px]">
              {/* Courts Header Row */}
              <div className="grid grid-cols-[100px_repeat(auto-fit,minmax(260px,1fr))] gap-4 mb-4">
                <div className="flex items-center justify-center text-xs font-mono uppercase text-[#4B5563] font-bold">
                  Hora
                </div>
                {filteredCourts.map((court) => {
                  const courtBookings = activeBookings.filter(
                    (b) =>
                      (typeof b.court === "object" && b.court?._id === court._id) ||
                      b.court === court._id
                  );
                  const activeCount = courtBookings.length;
                  return (
                    <div
                      key={court._id}
                      className="rounded-lg border border-[#262626] bg-[#141414] p-4 flex flex-col justify-between"
                    >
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
                })}
              </div>

              {/* Time Slots Rows */}
              <div className="space-y-3">
                {HOURS_SLOTS.map((timeSlot) => {
                  const nextHour = `${String(Number(timeSlot.split(":")[0]) + 1).padStart(2, "0")}:00`;
                  return (
                    <div key={timeSlot} className="grid grid-cols-[100px_repeat(auto-fit,minmax(260px,1fr))] gap-4 items-stretch">
                      {/* Time Label */}
                      <div className="flex flex-col items-center justify-center rounded-lg border border-[#262626] bg-[#0E0E0E] py-3 text-xs font-mono text-[#9CA3AF]">
                        <span className="font-bold text-[#F9FAFB]">{timeSlot}</span>
                        <span className="text-[10px] text-[#4B5563]">{nextHour}</span>
                      </div>

                      {/* Court Slots (ONLY ACTIVE BOOKINGS) */}
                      {filteredCourts.map((court) => {
                        const activeBooking = activeBookings.find((b) => {
                          const cId = typeof b.court === "object" ? b.court?._id : b.court;
                          return cId === court._id && b.startTime === timeSlot;
                        });

                        const matchesSearch =
                          !searchQuery ||
                          (activeBooking &&
                            activeBooking.clientName.toLowerCase().includes(searchQuery.toLowerCase()));

                        if (activeBooking && !matchesSearch) {
                          return (
                            <div key={court._id} className="rounded-lg border border-[#262626] bg-[#141414]/50 p-4 opacity-30 flex items-center justify-center">
                              <span className="text-xs text-[#9CA3AF]">Oculto por búsqueda</span>
                            </div>
                          );
                        }

                        if (activeBooking) {
                          const isPaid = activeBooking.paymentStatus === "fully_paid";
                          const borderColor = isPaid ? "border-l-[#10B981]" : "border-l-[#F59E0B]";

                          return (
                            <div
                              key={court._id}
                              onClick={() => setSelectedBookingDetail(activeBooking)}
                              className={`rounded-lg border border-[#262626] bg-[#141414] p-4 border-l-4 ${borderColor} hover:bg-[#1C1C1C] transition-colors cursor-pointer flex flex-col justify-between shadow-sm`}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2 mb-1.5">
                                  <h4 className="text-sm font-semibold text-[#F9FAFB] truncate">
                                    {activeBooking.clientName}
                                  </h4>
                                  <span
                                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                                      isPaid
                                        ? "bg-[#10B981]/10 text-[#34D399] border-[#10B981]/30"
                                        : "bg-[#F59E0B]/10 text-[#FBBF24] border-[#F59E0B]/30"
                                    }`}
                                  >
                                    {isPaid ? "Pagado 100%" : "Seña Pendiente"}
                                  </span>
                                </div>
                                <p className="text-xs text-[#9CA3AF] flex items-center gap-1.5">
                                  <User className="size-3 text-[#4B5563]" />
                                  <span>Tel: {activeBooking.clientPhone}</span>
                                </p>
                                {activeBooking.notes && (
                                  <p className="text-[11px] text-[#9CA3AF] mt-1 italic truncate">
                                    {activeBooking.notes}
                                  </p>
                                )}
                              </div>

                              <div className="mt-4 pt-3 border-t border-[#262626] flex items-center justify-between text-xs font-mono">
                                <span className="text-[#9CA3AF]">
                                  {activeBooking.startTime} - {activeBooking.endTime}
                                </span>
                                <span className="font-bold text-[#F9FAFB]">
                                  ${activeBooking.totalPrice.toLocaleString("es-AR")}
                                </span>
                              </div>
                            </div>
                          );
                        }

                        // Empty slot - Available (cancelled bookings do not block or show here)
                        return (
                          <div
                            key={court._id}
                            onClick={() => openNewBookingModal(court._id, timeSlot, nextHour, court.pricePerHour)}
                            className="rounded-lg border border-dashed border-[#262626] bg-[#0E0E0E] p-4 flex items-center justify-center text-xs text-[#4B5563] hover:border-[#06B6D4] hover:text-[#06B6D4] hover:bg-[#141414] transition-all cursor-pointer group"
                          >
                            <span className="group-hover:scale-105 transition-transform">Disponible (+ Reservar)</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 5. CLUSTER OPERATIONAL FOOTER */}
        <footer className="h-10 border-t border-[#262626] bg-[#0E0E0E] px-6 flex items-center justify-between text-[11px] font-mono text-[#9CA3AF] shrink-0">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-[#10B981]">
              <span className="size-2 rounded-full bg-[#10B981] animate-pulse" />
              CLUSTER SUR OPERACIONAL
            </span>
            <span className="text-[#4B5563]">|</span>
            <span>LATENCIA: 14ms</span>
          </div>
          <div className="hidden md:flex items-center gap-4">
            <span>TECLADO: [N] NUEVA • [T] HOY</span>
            <span className="text-[#4B5563]">|</span>
            <span>Sintético Pro v3.2.0-prod</span>
          </div>
        </footer>
      </div>

      {/* HISTORY MODAL (CANCELLED BOOKINGS) */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-xl border border-[#383838] bg-[#1A1A1A] p-6 shadow-2xl space-y-6 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[#262626] pb-4 shrink-0">
              <div className="flex items-center gap-3">
                <History className="size-5 text-[#F43F5E]" />
                <h3 className="text-lg font-semibold text-[#F9FAFB]">Historial de Reservas Canceladas</h3>
              </div>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="text-[#9CA3AF] hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3">
              {cancelledBookings.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#9CA3AF]">
                  No hay reservas canceladas registradas en el historial.
                </div>
              ) : (
                cancelledBookings.map((b) => {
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
                            setIsHistoryModalOpen(false);
                            handleReactivate(b._id);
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
                onClick={() => setIsHistoryModalOpen(false)}
                className="px-4 py-2 rounded border border-[#262626] text-xs text-[#9CA3AF] hover:bg-[#141414]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW / EDIT BOOKING DRAWER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-[460px] h-full bg-[#141414] border-l border-[#262626] shadow-2xl flex flex-col overflow-y-auto p-6 space-y-6 text-[#E5E2E1] animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-[#262626] pb-4">
              <div className="flex items-center gap-3">
                <h3 className="text-base font-semibold text-[#F9FAFB]">
                  {editingBookingId ? "Editar Reserva" : "Nueva Reserva"}
                </h3>
                <span className="text-[10px] font-mono font-bold bg-[#10B981]/15 text-[#34D399] px-2 py-0.5 rounded border border-[#10B981]/30">
                  {editingBookingId ? "MODO EDICIÓN" : "SLOT RÁPIDO"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-[#6B7280] bg-[#1C1C1C] px-1.5 py-0.5 rounded border border-[#262626]">ESC</span>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="size-8 rounded-lg bg-[#1C1C1C] border border-[#262626] text-[#9CA3AF] hover:text-white hover:bg-[#2A2A2A] flex items-center justify-center transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>
            <p className="text-xs text-[#9CA3AF] -mt-4">
              {editingBookingId ? "Modificá los datos de la reserva existente" : "Crea un turno puntual o recurrente para el complejo"}
            </p>

            <form onSubmit={handleCreateOrUpdateBooking} className="space-y-6 flex-1 flex flex-col justify-between">
              <div className="space-y-5">
                {formError && (
                  <div className="p-3 rounded-md bg-[#F43F5E]/10 border border-[#F43F5E]/30 text-xs text-[#FDA4AF]">
                    {formError}
                  </div>
                )}

                {/* 1. FECHA Y MODALIDAD */}
                <div className="space-y-2">
                  <label className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                    Fecha y Modalidad
                  </label>
                  <div className="flex items-center justify-between rounded-md border border-[#262626] bg-[#0E0E0E] px-3 py-2.5 text-xs">
                    <div className="flex items-center gap-2 text-[#F9FAFB]">
                      <Calendar className="size-4 text-[#10B981]" />
                      <span>{selectedDate}</span>
                    </div>
                    <span className="text-[11px] text-[#06B6D4] font-medium cursor-pointer">Cambiar</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setBookingMode("simple")}
                      className={`h-9 rounded-md text-xs font-medium border transition-colors ${
                        bookingMode === "simple"
                          ? "bg-[#10B981] text-[#052E16] border-[#10B981] font-semibold"
                          : "bg-[#0E0E0E] text-[#9CA3AF] border-[#262626] hover:bg-[#1C1C1C]"
                      }`}
                    >
                      Turno Simple
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookingMode("mensual")}
                      className={`h-9 rounded-md text-xs font-medium border transition-colors ${
                        bookingMode === "mensual"
                          ? "bg-[#10B981] text-[#052E16] border-[#10B981] font-semibold"
                          : "bg-[#0E0E0E] text-[#9CA3AF] border-[#262626] hover:bg-[#1C1C1C]"
                      }`}
                    >
                      Turno Fijo Mensual
                    </button>
                  </div>
                </div>

                {/* 2. SELECCIÓN DE CANCHA */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                      Selección de Cancha
                    </label>
                    <span className="text-[11px] text-[#9CA3AF]">{courts.length} canchas disponibles</span>
                  </div>
                  <div className="space-y-2">
                    {courts.map((court) => {
                      const isSelected = newCourtId === court._id;
                      return (
                        <div
                          key={court._id}
                          onClick={() => {
                            setNewCourtId(court._id);
                            setNewTotalPrice(String(court.pricePerHour));
                          }}
                          className={`rounded-lg border p-3.5 flex items-center justify-between cursor-pointer transition-all ${
                            isSelected
                              ? "border-[#10B981] bg-[#1C1C1C] shadow-[0_0_12px_rgba(16,185,129,0.15)]"
                              : "border-[#262626] bg-[#0E0E0E] hover:bg-[#1A1A1A]"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`size-8 rounded-md flex items-center justify-center ${isSelected ? "bg-[#10B981]/20 text-[#34D399]" : "bg-[#141414] text-[#6B7280]"}`}>
                              <Check className={`size-4 ${isSelected ? "opacity-100" : "opacity-0"}`} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-xs font-semibold text-[#F9FAFB]">{court.name}</h4>
                                {isSelected && (
                                  <span className="text-[9px] font-mono font-bold bg-[#10B981]/20 text-[#34D399] px-1.5 py-0.5 rounded">
                                    SELECCIONADA
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#9CA3AF] capitalize">{court.type} • {court.surface}</p>
                            </div>
                          </div>
                          <div className="text-right font-mono">
                            <span className="text-xs font-bold text-[#F9FAFB]">${court.pricePerHour.toLocaleString("es-AR")}</span>
                            <span className="text-[10px] text-[#6B7280] block">/ hora</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. HORARIO Y DURACIÓN */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                      Horario y Duración
                    </label>
                    <div className="flex items-center gap-1 bg-[#0E0E0E] p-0.5 rounded border border-[#262626]">
                      <button
                        type="button"
                        onClick={() => setDurationMode("60")}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono ${durationMode === "60" ? "bg-[#1C1C1C] text-[#22D3EE]" : "text-[#6B7280]"}`}
                      >
                        60 min
                      </button>
                      <button
                        type="button"
                        onClick={() => setDurationMode("90")}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono ${durationMode === "90" ? "bg-[#1C1C1C] text-[#22D3EE]" : "text-[#6B7280]"}`}
                      >
                        90 min
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] text-[#6B7280]">Hora Inicio</label>
                      <select
                        value={newStartTime}
                        onChange={(e) => {
                          setNewStartTime(e.target.value);
                          const nextH = `${String(Number(e.target.value.split(":")[0]) + 1).padStart(2, "0")}:00`;
                          setNewEndTime(nextH);
                        }}
                        className="w-full h-9 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] font-mono focus:border-[#06B6D4] focus:outline-none"
                      >
                        {HOURS_SLOTS.map((h) => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-[#6B7280]">Hora Fin</label>
                      <input
                        type="text"
                        value={newEndTime}
                        disabled
                        className="w-full h-9 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#6B7280] font-mono cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. CLIENTE / CAPITÁN */}
                <div className="space-y-2">
                  <label className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                    Cliente / Capitán
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Nombre del cliente"
                      value={newClientName}
                      onChange={(e) => setNewClientName(e.target.value)}
                      className="w-full h-9 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] placeholder-[#4B5563] focus:border-[#06B6D4] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Teléfono (ej. 1122334455)"
                      value={newClientPhone}
                      onChange={(e) => setNewClientPhone(e.target.value)}
                      className="w-full h-9 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] placeholder-[#4B5563] focus:border-[#06B6D4] focus:outline-none font-mono"
                    />
                  </div>
                </div>

                {/* 5. PRECIOS Y PAGOS */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#6B7280]">Total ($)</label>
                    <input
                      type="number"
                      required
                      value={newTotalPrice}
                      onChange={(e) => setNewTotalPrice(e.target.value)}
                      className="w-full h-9 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] font-mono focus:border-[#06B6D4] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#6B7280]">Seña ($)</label>
                    <input
                      type="number"
                      value={newDepositAmount}
                      onChange={(e) => setNewDepositAmount(e.target.value)}
                      className="w-full h-9 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] font-mono focus:border-[#06B6D4] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#6B7280]">Pago</label>
                    <select
                      value={newPaymentStatus}
                      onChange={(e) => setNewPaymentStatus(e.target.value as any)}
                      className="w-full h-9 rounded-md border border-[#262626] bg-[#0E0E0E] px-2 text-xs text-[#F9FAFB] focus:border-[#06B6D4] focus:outline-none"
                    >
                      <option value="pending">Pendiente</option>
                      <option value="deposit_paid">Seña</option>
                      <option value="fully_paid">Pagado</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Drawer Footer Actions */}
              <div className="flex items-center gap-3 pt-6 border-t border-[#262626] mt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 h-10 rounded-md border border-[#262626] bg-[#0E0E0E] text-xs font-medium text-[#9CA3AF] hover:bg-[#1C1C1C] hover:text-white transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 h-10 rounded-md bg-[#10B981] text-xs font-semibold text-[#052E16] hover:bg-[#34D399] transition-all flex items-center justify-center gap-2 shadow-[0_0_12px_rgba(16,185,129,0.3)] disabled:opacity-50"
                >
                  <Check className="size-4" />
                  <span>{isPending ? "Guardando..." : editingBookingId ? "Guardar Cambios" : "Confirmar Turno"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BOOKING DETAIL & MANAGEMENT MODAL */}
      {selectedBookingDetail && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl border border-[#383838] bg-[#1A1A1A] p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-[#262626] pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#10B981] font-bold">Detalle de Reserva</span>
                <h3 className="text-lg font-semibold text-[#F9FAFB] mt-0.5">{selectedBookingDetail.clientName}</h3>
              </div>
              <button
                onClick={() => setSelectedBookingDetail(null)}
                className="text-[#9CA3AF] hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4 bg-[#141414] p-3 rounded-lg border border-[#262626]">
                <div>
                  <span className="text-[#9CA3AF] block">Teléfono</span>
                  <span className="font-mono text-[#F9FAFB]">{selectedBookingDetail.clientPhone}</span>
                </div>
                <div>
                  <span className="text-[#9CA3AF] block">Horario</span>
                  <span className="font-mono text-[#F9FAFB]">{selectedBookingDetail.startTime} - {selectedBookingDetail.endTime}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-[#141414] p-3 rounded-lg border border-[#262626]">
                <div>
                  <span className="text-[#9CA3AF] block">Total / Precio</span>
                  <span className="font-mono text-[#10B981] font-bold">${selectedBookingDetail.totalPrice.toLocaleString("es-AR")}</span>
                </div>
                <div>
                  <span className="text-[#9CA3AF] block">Estado de Pago</span>
                  <span className="font-mono text-[#F9FAFB] capitalize">{selectedBookingDetail.paymentStatus.replace("_", " ")}</span>
                </div>
              </div>

              {selectedBookingDetail.notes && (
                <div className="bg-[#141414] p-3 rounded-lg border border-[#262626]">
                  <span className="text-[#9CA3AF] block mb-1">Notas</span>
                  <span className="text-[#F9FAFB] italic">{selectedBookingDetail.notes}</span>
                </div>
              )}
            </div>

            <div className="space-y-2 pt-4 border-t border-[#262626]">
              <span className="text-xs font-semibold text-[#9CA3AF] block mb-2">Acciones Rápidas</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => openEditBookingModal(selectedBookingDetail)}
                  className="px-3 py-2 rounded bg-[#06B6D4]/10 border border-[#06B6D4]/30 text-xs font-medium text-[#22D3EE] hover:bg-[#06B6D4]/20 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Edit className="size-3.5" />
                  Editar Reserva
                </button>
                <button
                  onClick={() => {
                    handleUpdateStatus(selectedBookingDetail._id, "confirmed", "fully_paid");
                    setSelectedBookingDetail(null);
                  }}
                  className="px-3 py-2 rounded bg-[#10B981]/10 border border-[#10B981]/30 text-xs font-medium text-[#34D399] hover:bg-[#10B981]/20 transition-colors"
                >
                  Marcar Pagado 100%
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => {
                    handleUpdateStatus(selectedBookingDetail._id, "confirmed", "deposit_paid");
                    setSelectedBookingDetail(null);
                  }}
                  className="px-3 py-2 rounded bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-xs font-medium text-[#FBBF24] hover:bg-[#F59E0B]/20 transition-colors"
                >
                  Marcar Seña
                </button>
                <button
                  onClick={() => {
                    handleCancel(selectedBookingDetail._id);
                    setSelectedBookingDetail(null);
                  }}
                  className="px-3 py-2 rounded bg-[#F43F5E]/10 border border-[#F43F5E]/30 text-xs font-medium text-[#FDA4AF] hover:bg-[#F43F5E]/20 transition-colors"
                >
                  Cancelar Turno
                </button>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setSelectedBookingDetail(null)}
                  className="w-full px-4 py-2 rounded border border-[#262626] text-xs text-[#9CA3AF] hover:bg-[#141414]"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
