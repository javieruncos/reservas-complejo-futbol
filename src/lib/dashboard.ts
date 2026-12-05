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

export function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function isValidStartTime(timeStr: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(timeStr)) return false;
  const [h, m] = timeStr.split(":").map(Number);
  return h >= 0 && h <= 23 && m === 0;
}

export function calculateEndTime(startTime: string, durationMinutes: number): string {
  const startMin = timeToMinutes(startTime);
  return minutesToTime(startMin + durationMinutes);
}

export function isOverlapping(
  existingStart: string,
  existingEnd: string,
  newStart: string,
  newEnd: string
): boolean {
  return existingStart < newEnd && existingEnd > newStart;
}

export function getOccupiedSlots(startTime: string, endTime: string): string[] {
  if (!isValidStartTime(startTime)) {
    throw new Error('El horario de inicio debe ser una hora exacta (HH:00).');
  }

  const isEndFormatValid =
    /^([01]\d|2[0-3]):([0-5]\d)$/.test(endTime) || endTime === '24:00';
  if (!isEndFormatValid) {
    throw new Error('El horario de fin tiene un formato inválido (HH:MM).');
  }

  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);

  if (endMinutes > 1440) {
    throw new Error('El horario de fin no puede superar las 24:00.');
  }

  if (endMinutes <= startMinutes) {
    throw new Error('El horario de fin debe ser posterior al horario de inicio.');
  }

  const slots: string[] = [];
  for (let minute = Math.floor(startMinutes / 60) * 60; minute < endMinutes; minute += 60) {
    slots.push(minutesToTime(minute));
  }

  return slots;
}
