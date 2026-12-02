import type { Booking } from "@/types/dashboard";

export const HOURS_SLOTS = [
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

export function getNextHour(time: string): string {
  return `${String(Number(time.split(":")[0]) + 1).padStart(2, "0")}:00`;
}

export function getBookingCourtId(booking: Booking): string {
  return typeof booking.court === "object" ? booking.court?._id : booking.court;
}
