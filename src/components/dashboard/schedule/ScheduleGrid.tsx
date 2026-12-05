"use client";

import { useState, useEffect } from "react";
import type { Booking, Court } from "@/types/dashboard";
import { HOURS_SLOTS, getBookingCourtId, getNextHour } from "@/lib/dashboard";
import CourtHeaderCard from "./CourtHeaderCard";
import TimeSlotLabel from "./TimeSlotLabel";
import ScheduleSlot from "./ScheduleSlot";
import CourtTabs from "./CourtTabs";
import DashboardStatusLegend from "../DashboardStatusLegend";

interface ScheduleGridProps {
  courts: Court[];
  activeBookings: Booking[];
  searchQuery: string;
  matchingCount: number;
  onOpenCreate: (courtId: string, startTime: string, endTime: string, price: number) => void;
  onSelectBooking: (booking: Booking) => void;
}

export default function ScheduleGrid({
  courts,
  activeBookings,
  searchQuery,
  matchingCount,
  onOpenCreate,
  onSelectBooking,
}: ScheduleGridProps) {
  const [selectedCourtId, setSelectedCourtId] = useState<string>(courts[0]?._id || "");

  useEffect(() => {
    if (courts.length > 0 && !courts.some((c) => c._id === selectedCourtId)) {
      setSelectedCourtId(courts[0]._id);
    }
  }, [courts, selectedCourtId]);

  const query = searchQuery.trim().toLowerCase();

  // Compute search match counts per court
  const matchCounts = courts.reduce<Record<string, number>>((acc, court) => {
    const count = activeBookings.filter((b) => {
      const cId = getBookingCourtId(b);
      if (cId !== court._id) return false;
      if (!query) return true;
      const name = (b.clientName || "").toLowerCase();
      const phone = (b.clientPhone || "").toLowerCase();
      return name.includes(query) || phone.includes(query);
    }).length;
    acc[court._id] = count;
    return acc;
  }, {});

  const totalMatches = Object.values(matchCounts).reduce((a, b) => a + b, 0);

  const filteredHoursSlots = HOURS_SLOTS.filter((timeSlot) => {
    if (!query) return true;
    return courts.some((court) => {
      const booking = activeBookings.find((b) => {
        const cId = getBookingCourtId(b);
        return cId === court._id && b.startTime === timeSlot;
      });
      if (!booking) return false;
      const name = (booking.clientName || "").toLowerCase();
      const phone = (booking.clientPhone || "").toLowerCase();
      return name.includes(query) || phone.includes(query);
    });
  });

  return (
    <div className="flex-1 overflow-auto p-4 sm:p-6">
      {courts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-sm text-[#9CA3AF]">No hay canchas registradas o activas en este momento.</p>
          <a
            href="/admin"
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#141414] border border-[#262626] px-4 py-2 text-xs font-medium text-[#06B6D4] hover:bg-[#1C1C1C]"
          >
            Gestionar Canchas en Administración
          </a>
        </div>
      ) : query !== "" && matchingCount === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-sm font-semibold text-[#F9FAFB]">No se encontraron reservas</p>
          <p className="text-xs text-[#9CA3AF] mt-1">Intentá con otro nombre o teléfono</p>
        </div>
      ) : (
        <>
          {/* MOBILE / TABLET VIEW (< 1280px) */}
          <div className="flex flex-col gap-4 xl:hidden">
            <CourtTabs
              courts={courts}
              selectedCourtId={selectedCourtId}
              onSelectCourt={setSelectedCourtId}
              matchCounts={matchCounts}
              searchQuery={searchQuery}
            />

            <div className="rounded-lg overflow-hidden border border-[#262626]">
              <DashboardStatusLegend />
            </div>

            {query !== "" && totalMatches > 0 && matchCounts[selectedCourtId] === 0 && (
              <div className="rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3 text-xs text-[#FBBF24]">
                No hay resultados en esta cancha, pero hay {totalMatches} coincidencia(s) en otras canchas. Probá seleccionando otra pestaña.
              </div>
            )}

            {(() => {
              const selectedCourt = courts.find((c) => c._id === selectedCourtId) || courts[0];
              if (!selectedCourt) return null;

              const courtBookings = activeBookings.filter(
                (b) => getBookingCourtId(b) === selectedCourt._id
              );

              return (
                <div className="space-y-4">
                  {/* Selected Court Header Card */}
                  <CourtHeaderCard court={selectedCourt} activeCount={courtBookings.length} />

                  {/* Time Slots Vertical Stack */}
                  <div className="space-y-3">
                    {filteredHoursSlots.map((timeSlot) => {
                      const nextHour = getNextHour(timeSlot);
                      const activeBooking = activeBookings.find((b) => {
                        const cId = getBookingCourtId(b);
                        return cId === selectedCourt._id && b.startTime === timeSlot;
                      });

                      return (
                        <div key={timeSlot} className="flex flex-col gap-1.5 rounded-lg border border-[#262626] bg-[#0E0E0E] p-3">
                          <div className="flex items-center justify-between text-xs font-mono text-[#9CA3AF]">
                            <span>{timeSlot} - {nextHour}</span>
                            <span className="text-[#F9FAFB] font-semibold">{selectedCourt.name}</span>
                          </div>
                          <ScheduleSlot
                            booking={activeBooking}
                            court={selectedCourt}
                            timeSlot={timeSlot}
                            nextHour={nextHour}
                            searchQuery={searchQuery}
                            onOpenCreate={onOpenCreate}
                            onSelectBooking={onSelectBooking}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* DESKTOP VIEW (>= 1280px) */}
          <div className="hidden xl:block min-w-[900px]">
            {/* Courts Header Row */}
            <div className="grid grid-cols-[100px_repeat(auto-fit,minmax(260px,1fr))] gap-4 mb-4">
              <div className="flex items-center justify-center text-xs font-mono uppercase text-[#4B5563] font-bold">
                Hora
              </div>
              {courts.map((court) => {
                const courtBookings = activeBookings.filter(
                  (b) => getBookingCourtId(b) === court._id
                );
                const activeCount = courtBookings.length;
                return (
                  <CourtHeaderCard key={court._id} court={court} activeCount={activeCount} />
                );
              })}
            </div>

            {/* Time Slots Rows (Compact during search) */}
            <div className="space-y-3">
              {filteredHoursSlots.map((timeSlot) => {
                const nextHour = getNextHour(timeSlot);
                return (
                  <div key={timeSlot} className="grid grid-cols-[100px_repeat(auto-fit,minmax(260px,1fr))] gap-4 items-stretch">
                    {/* Time Label */}
                    <TimeSlotLabel timeSlot={timeSlot} nextHour={nextHour} />

                    {/* Court Slots */}
                    {courts.map((court) => {
                      const activeBooking = activeBookings.find((b) => {
                        const cId = getBookingCourtId(b);
                        return cId === court._id && b.startTime === timeSlot;
                      });

                      return (
                        <ScheduleSlot
                          key={court._id}
                          booking={activeBooking}
                          court={court}
                          timeSlot={timeSlot}
                          nextHour={nextHour}
                          searchQuery={searchQuery}
                          onOpenCreate={onOpenCreate}
                          onSelectBooking={onSelectBooking}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
