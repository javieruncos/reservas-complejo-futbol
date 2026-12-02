import { useTransition } from "react";
import {
  createBookingAction,
  updateBookingAction,
  updateBookingStatusAction,
  cancelBookingAction,
  reactivateBookingAction,
} from "@/actions/bookingActions";
import { showSuccessToast, showErrorDialog, showConfirmDialog } from "@/lib/alerts";
import type { BookingInput } from "@/schemas/booking.schema";
import type { BookingStatus, PaymentStatus } from "@/types/dashboard";

interface UseBookingActionsOptions {
  onBookingSaved: () => void;
  onBookingError: (message: string) => void;
}

export default function useBookingActions({
  onBookingSaved,
  onBookingError,
}: UseBookingActionsOptions) {
  const [isPending, startTransition] = useTransition();

  async function save(payload: BookingInput, editingBookingId: string | null) {
    startTransition(async () => {
      let res;
      if (editingBookingId) {
        res = await updateBookingAction(editingBookingId, payload);
      } else {
        res = await createBookingAction(payload);
      }

      if (res.success && res.data) {
        onBookingSaved();
        await showSuccessToast(editingBookingId ? "Reserva actualizada correctamente" : "Reserva creada correctamente");
        window.location.reload();
      } else if (!res.success) {
        const err = res.error;
        onBookingError(typeof err === "string" ? err : "Error de validación al guardar la reserva.");
      }
    });
  }

  async function updateStatus(bookingId: string, status: BookingStatus, paymentStatus?: PaymentStatus) {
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

  async function cancel(bookingId: string) {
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

  async function reactivate(bookingId: string) {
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

  return { isPending, save, updateStatus, cancel, reactivate };
}
