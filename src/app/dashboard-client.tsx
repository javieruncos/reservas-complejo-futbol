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
import { HOURS_SLOTS, getBookingCourtId } from "@/lib/dashboard";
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

  const query = searchQuery.trim().toLowerCase();
  const matchingBookings = activeBookings.filter((b) => {
    const courtId = getBookingCourtId(b);
    const court = courts.find((c) => c._id === courtId);
    if (
      filterType !== "Todas" &&
      court &&
      !court.type.toLowerCase().includes(filterType.toLowerCase())
    ) {
      return false;
    }
    if (!query) return true;
    const name = (b.clientName || "").toLowerCase();
    const phone = (b.clientPhone || "").toLowerCase();
    return name.includes(query) || phone.includes(query);
  });
  const matchingCount = matchingBookings.length;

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
          matchingCount={matchingCount}
          onPrevDay={() => handleDateChange(-1)}
          onNextDay={() => handleDateChange(1)}
          onToday={() => {
            const today = new Date().toISOString().split("T")[0];
            setSelectedDate(today);
            window.location.href = `/?date=${today}`;
          }}
          onFilterChange={setFilterType}
          onSearchChange={setSearchQuery}
          onClearSearch={() => setSearchQuery("")}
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
          matchingCount={matchingCount}
          onOpenCreate={openNewBookingModal}
          onSelectBooking={setSelectedBookingDetail}
        />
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
