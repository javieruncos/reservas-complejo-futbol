import { useState } from "react";
import { getBookingCourtId } from "@/lib/dashboard";
import type { BookingInput } from "@/schemas/booking.schema";
import type {
  Booking,
  BookingMode,
  DurationMode,
  PaymentStatus,
} from "@/types/dashboard";

interface UseBookingFormOptions {
  initialCourtId: string;
}

export default function useBookingForm({ initialCourtId }: UseBookingFormOptions) {
  const [formError, setFormError] = useState<string | null>(null);
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null);
  const [newCourtId, setNewCourtId] = useState(initialCourtId);
  const [newStartTime, setNewStartTime] = useState("18:00");
  const [newEndTime, setNewEndTime] = useState("19:00");
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newCustomerId, setNewCustomerId] = useState<string | null>(null);
  const [newTotalPrice, setNewTotalPrice] = useState("38000");
  const [newDepositAmount, setNewDepositAmount] = useState("0");
  const [newPaymentStatus, setNewPaymentStatus] = useState<PaymentStatus>("pending");
  const [newNotes, setNewNotes] = useState("");
  const [bookingMode, setBookingMode] = useState<BookingMode>("simple");
  const [durationMode, setDurationMode] = useState<DurationMode>("60");

  function openNew(courtId?: string, startTime?: string, endTime?: string, price?: number) {
    setEditingBookingId(null);
    if (courtId) setNewCourtId(courtId);
    if (startTime) setNewStartTime(startTime);
    if (endTime) setNewEndTime(endTime);
    if (price) setNewTotalPrice(String(price));
    setNewClientName("");
    setNewClientPhone("");
    setNewCustomerId(null);
    setNewDepositAmount("0");
    setNewPaymentStatus("pending");
    setNewNotes("");
    setFormError(null);
  }

  function openEdit(booking: Booking) {
    const cId = getBookingCourtId(booking);
    setEditingBookingId(booking._id);
    setNewCourtId(cId);
    setNewStartTime(booking.startTime);
    setNewEndTime(booking.endTime);
    setNewClientName(booking.clientName);
    setNewClientPhone(booking.clientPhone);
    setNewCustomerId(booking.customerId || null);
    setNewTotalPrice(String(booking.totalPrice));
    setNewDepositAmount(String(booking.depositAmount || 0));
    setNewPaymentStatus(booking.paymentStatus || "pending");
    setNewNotes(booking.notes || "");
    setFormError(null);
  }

  function resetAfterSave() {
    setEditingBookingId(null);
    setNewClientName("");
    setNewClientPhone("");
    setNewCustomerId(null);
  }

  function buildPayload(date: string): BookingInput {
    return {
      courtId: newCourtId,
      date,
      startTime: newStartTime,
      endTime: newEndTime,
      durationMinutes: Number(durationMode),
      clientName: newClientName,
      clientPhone: newClientPhone,
      ...(editingBookingId !== null
        ? { customerId: newCustomerId }
        : newCustomerId
        ? { customerId: newCustomerId }
        : {}),
      totalPrice: Number(newTotalPrice),
      depositAmount: Number(newDepositAmount),
      paymentStatus: newPaymentStatus,
      status: "confirmed" as const,
      notes: newNotes,
    };
  }

  return {
    editingBookingId,
    setEditingBookingId,
    formError,
    setFormError,
    newCourtId,
    setNewCourtId,
    newStartTime,
    setNewStartTime,
    newEndTime,
    setNewEndTime,
    newClientName,
    setNewClientName,
    newClientPhone,
    setNewClientPhone,
    newCustomerId,
    setNewCustomerId,
    newTotalPrice,
    setNewTotalPrice,
    newDepositAmount,
    setNewDepositAmount,
    newPaymentStatus,
    setNewPaymentStatus,
    newNotes,
    setNewNotes,
    bookingMode,
    setBookingMode,
    durationMode,
    setDurationMode,
    openNew,
    openEdit,
    resetAfterSave,
    buildPayload,
  };
}

export type BookingFormController = ReturnType<typeof useBookingForm>;
