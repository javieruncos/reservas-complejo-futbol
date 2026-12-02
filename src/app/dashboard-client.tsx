"use client";

import { useState } from "react";
import {
  AlertTriangle,
} from "lucide-react";
import type {
  Booking,
  Court,
  DashboardClientProps,
} from "@/types/dashboard";
import { HOURS_SLOTS } from "@/lib/dashboard";
import useBookingActions from "@/hooks/useBookingActions";
import useBookingForm from "@/hooks/useBookingForm";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import DashboardStatusLegend from "@/components/dashboard/DashboardStatusLegend";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import ScheduleGrid from "@/components/dashboard/schedule/ScheduleGrid";
import BookingHistoryModal from "@/components/dashboard/bookings/BookingHistoryModal";
import BookingDetailModal from "@/components/dashboard/bookings/BookingDetailModal";
import BookingDrawer from "@/components/dashboard/bookings/BookingDrawer";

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

  const form = useBookingForm({ initialCourtId: courts[0]?._id || "" });

  const { isPending, save, updateStatus, cancel, reactivate } = useBookingActions({
    onBookingSaved: () => {
      setIsModalOpen(false);
      form.resetAfterSave();
    },
    onBookingError: (message) => form.setFormError(message),
  });

  const cancelledBookings = bookings.filter((b) => b.status === "cancelled");

  function openNewBookingModal(courtId?: string, startTime?: string, endTime?: string, price?: number) {
    form.openNew(courtId, startTime, endTime, price);
    setIsModalOpen(true);
  }

  function openEditBookingModal(booking: Booking) {
    form.openEdit(booking);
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
    form.setFormError(null);

    const payload = form.buildPayload(selectedDate);
    save(payload, form.editingBookingId);
  }

  return (
    <div className="flex min-h-screen bg-[#0A0A0A] text-[#e5e2e1] font-sans antialiased">
      {/* 1. SIDEBAR (Left Navigation) */}
      <DashboardSidebar user={user} />

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#0A0A0A]">
        {/* 2. TOP HEADER BAR */}
        <DashboardHeader
          selectedDate={selectedDate}
          occupancyRate={occupancyRate}
          totalRevenue={totalRevenue}
          cancelledCount={cancelledBookings.length}
          searchQuery={searchQuery}
          filterType={filterType}
          onPrevDay={() => handleDateChange(-1)}
          onNextDay={() => handleDateChange(1)}
          onToday={() => {
            const today = new Date().toISOString().split("T")[0];
            setSelectedDate(today);
            window.location.href = `/?date=${today}`;
          }}
          onFilterChange={setFilterType}
          onSearchChange={setSearchQuery}
          onOpenHistory={() => setIsHistoryModalOpen(true)}
          onNewBooking={() => openNewBookingModal()}
        />

        {/* 3. STATUS LEGEND SUB-HEADER */}
        <DashboardStatusLegend />

        {/* Preview Banner if preview session */}
        {user.role === "preview" && (
          <div className="bg-[#F59E0B]/10 border-b border-[#F59E0B]/30 px-6 py-2 text-center text-xs text-[#FBBF24] flex items-center justify-center gap-2">
            <AlertTriangle className="size-4" />
            <span>Modo Preview activo (30 minutos de sesión). Podés crear y gestionar turnos de prueba libremente.</span>
          </div>
        )}

        {/* 4. TIMELINE MATRIX GRID */}
        <ScheduleGrid
          courts={filteredCourts}
          activeBookings={activeBookings}
          searchQuery={searchQuery}
          onOpenCreate={openNewBookingModal}
          onSelectBooking={setSelectedBookingDetail}
        />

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
        <BookingHistoryModal
          bookings={cancelledBookings}
          onClose={() => setIsHistoryModalOpen(false)}
          onReactivate={reactivate}
        />
      )}

      {/* NEW / EDIT BOOKING DRAWER MODAL */}
      {isModalOpen && (
        <BookingDrawer
          form={form}
          courts={courts}
          selectedDate={selectedDate}
          isPending={isPending}
          onSubmit={handleCreateOrUpdateBooking}
          onClose={() => setIsModalOpen(false)}
        />
      )}

      {/* BOOKING DETAIL & MANAGEMENT MODAL */}
      {selectedBookingDetail && (
        <BookingDetailModal
          booking={selectedBookingDetail}
          onClose={() => setSelectedBookingDetail(null)}
          onEdit={openEditBookingModal}
          onUpdateStatus={updateStatus}
          onCancel={cancel}
        />
      )}
    </div>
  );
}
