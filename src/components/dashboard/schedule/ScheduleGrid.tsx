import type { Booking, Court } from "@/types/dashboard";
import { HOURS_SLOTS, getBookingCourtId, getNextHour } from "@/lib/dashboard";
import CourtHeaderCard from "./CourtHeaderCard";
import TimeSlotLabel from "./TimeSlotLabel";
import ScheduleSlot from "./ScheduleSlot";

interface ScheduleGridProps {
  courts: Court[];
  activeBookings: Booking[];
  searchQuery: string;
  onOpenCreate: (courtId: string, startTime: string, endTime: string, price: number) => void;
  onSelectBooking: (booking: Booking) => void;
}

export default function ScheduleGrid({
  courts,
  activeBookings,
  searchQuery,
  onOpenCreate,
  onSelectBooking,
}: ScheduleGridProps) {
  return (
    <div className="flex-1 overflow-auto p-6">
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
      ) : (
        <div className="min-w-[900px]">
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

          {/* Time Slots Rows */}
          <div className="space-y-3">
            {HOURS_SLOTS.map((timeSlot) => {
              const nextHour = getNextHour(timeSlot);
              return (
                <div key={timeSlot} className="grid grid-cols-[100px_repeat(auto-fit,minmax(260px,1fr))] gap-4 items-stretch">
                  {/* Time Label */}
                  <TimeSlotLabel timeSlot={timeSlot} nextHour={nextHour} />

                  {/* Court Slots (ONLY ACTIVE BOOKINGS) */}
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
      )}
    </div>
  );
}
