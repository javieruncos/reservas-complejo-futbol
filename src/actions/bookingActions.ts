"use server";

import {
  getBookingsByDate,
  createBooking,
  cancelBooking,
  updateBookingStatus,
  reactivateBooking,
  updateBooking,
} from "@/services/bookingService";
import { bookingSchema, BookingInput } from "@/schemas/booking.schema";
import { getCurrentUser } from "@/lib/auth";
import {
  formatZodErrors,
  getErrorMessage,
  type ActionResponse,
} from "@/lib/action-utils";
import { revalidatePath } from "next/cache";

export async function getBookingsByDateAction(
  date: string,
): Promise<ActionResponse<unknown>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "No autorizado" };
  }

  const demoSessionId =
    user.role === "preview" ? user.demoSessionId : undefined;

  try {
    const bookings = await getBookingsByDate(date, demoSessionId);
    return { success: true, data: JSON.parse(JSON.stringify(bookings)) };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error, "Error al obtener la agenda."),
    };
  }
}

export async function createBookingAction(
  formData: BookingInput,
): Promise<ActionResponse<unknown>> {
  const user = await getCurrentUser();

  if (!user) {
    return { success: false, error: "No autorizado" };
  }

  const result = bookingSchema.safeParse(formData);

  if (!result.success) {
    return {
      success: false,
      error: formatZodErrors(result.error.issues),
    };
  }

  try {
    const newBooking = await createBooking(result.data);

    revalidatePath("/admin/agenda");

    return {
      success: true,
      data: JSON.parse(JSON.stringify(newBooking)),
    };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error, "Error al registrar la reserva."),
    };
  }
}

export async function cancelBookingAction(
  id: string,
): Promise<ActionResponse<unknown>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "No autorizado" };
  }

  const demoSessionId =
    user.role === "preview" ? user.demoSessionId : undefined;

  try {
    const cancelled = await cancelBooking(id, demoSessionId);
    revalidatePath("/admin/agenda");
    return { success: true, data: JSON.parse(JSON.stringify(cancelled)) };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error, "Error al cancelar la reserva."),
    };
  }
}

export async function updateBookingStatusAction(
  id: string,
  status: "confirmed" | "cancelled" | "completed",
  paymentStatus?: "pending" | "deposit_paid" | "fully_paid",
): Promise<ActionResponse<unknown>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "No autorizado" };
  }

  const demoSessionId =
    user.role === "preview" ? user.demoSessionId : undefined;

  try {
    const updated = await updateBookingStatus(
      id,
      status,
      paymentStatus,
      demoSessionId,
    );
    revalidatePath("/admin/agenda");
    return { success: true, data: JSON.parse(JSON.stringify(updated)) };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(
        error,
        "Error al actualizar el estado de la reserva.",
      ),
    };
  }
}

export async function reactivateBookingAction(
  id: string,
): Promise<ActionResponse<unknown>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "No autorizado" };
  }

  const demoSessionId =
    user.role === "preview" ? user.demoSessionId : undefined;

  try {
    const reactivated = await reactivateBooking(id, demoSessionId);
    revalidatePath("/admin/agenda");
    return { success: true, data: JSON.parse(JSON.stringify(reactivated)) };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error, "Error al reactivar la reserva."),
    };
  }
}

export async function updateBookingAction(
  id: string,
  formData: BookingInput,
): Promise<ActionResponse<unknown>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "No autorizado" };
  }

  const demoSessionId =
    user.role === "preview" ? user.demoSessionId : undefined;

  const result = bookingSchema.safeParse(formData);

  if (!result.success) {
    return { success: false, error: formatZodErrors(result.error.issues) };
  }

  try {
    const updated = await updateBooking(id, result.data, demoSessionId);
    revalidatePath("/admin/agenda");
    return { success: true, data: JSON.parse(JSON.stringify(updated)) };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error, "Error al actualizar la reserva."),
    };
  }
}
