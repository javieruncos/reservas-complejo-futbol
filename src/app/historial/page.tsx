import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getBookingHistory } from "@/services/bookingService";
import type {
  HistoryBooking,
  HistoryCourt,
} from "@/components/dashboard/history/BookingHistoryTable";
import HistorialClient from "./historial-client";

export const metadata: Metadata = {
  title: "Historial de reservas | Sintético Pro",
};

function serializeCourt(value: unknown): HistoryCourt | string {
  if (value && typeof value === "object") {
    const court = value as {
      _id?: unknown;
      name?: unknown;
      type?: unknown;
      pricePerHour?: unknown;
    };

    if (court._id !== undefined && typeof court.name === "string") {
      return {
        _id: String(court._id),
        name: court.name,
        type: typeof court.type === "string" ? court.type : "",
        pricePerHour:
          typeof court.pricePerHour === "number" ? court.pricePerHour : 0,
      };
    }

    return String(value);
  }

  return typeof value === "string" ? value : "";
}

export default async function HistoryPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const demoSessionId = user.role === "preview" ? user.demoSessionId : undefined;
  const bookings = await getBookingHistory(demoSessionId);

  const serializedBookings: HistoryBooking[] = bookings.map((booking) => ({
    _id: String(booking._id),
    date: booking.date,
    startTime: booking.startTime,
    endTime: booking.endTime,
    clientName: booking.clientName,
    clientPhone: booking.clientPhone,
    totalPrice: booking.totalPrice,
    depositAmount: booking.depositAmount,
    paymentStatus: booking.paymentStatus,
    status: booking.status,
    notes: booking.notes,
    court: serializeCourt(booking.court),
    createdAt: booking.createdAt ? booking.createdAt.toISOString() : undefined,
    updatedAt: booking.updatedAt ? booking.updatedAt.toISOString() : undefined,
  }));

  return (
    <HistorialClient
      initialBookings={serializedBookings}
      user={{
        userId: user.userId,
        email: user.email,
        role: user.role,
        demoSessionId: user.demoSessionId,
      }}
    />
  );
}
