import { customer } from "./../models/Customer";
import connectDB from "@/lib/db";
import { Booking, IBooking } from "@/models/Booking";
import { Court } from "@/models/Court";
import { BookingInput } from "@/schemas/booking.schema";
import { Customer } from "@/models/Customer";
import { getCurrentUser } from "@/lib/auth";
import {
  calculateEndTime,
  timeToMinutes,
  isValidStartTime,
  getOccupiedSlots,
} from "@/lib/dashboard";
import { Types } from "mongoose";

type BookingFilter = {
  date?: string;
  court?: string | IBooking["court"];
  _id?: string | { $ne: string };
  status?: IBooking["status"] | { $ne: IBooking["status"] };
  demoSessionId?: string | { $exists: boolean };
  isDemoSeed?: boolean | { $ne: boolean };
  startTime?: string | { $lt: string } | { $gt: string };
  endTime?: string | { $lt: string } | { $gt: string };
  $or?: BookingFilter[];
  customerId?: Types.ObjectId;
};

type BookingDocInput = {
  court: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  clientName: string;
  clientPhone: string;
  totalPrice: number;
  depositAmount: number;
  paymentStatus: IBooking["paymentStatus"];
  status: IBooking["status"];
  notes?: string;
  demoSessionId?: string;
  expiresAt?: Date;
  occupiedSlots: string[];
  bookingScope?: string;
  customerId?: Types.ObjectId;
};

const OCCUPANCY_INDEX_FIELDS = [
  "court",
  "date",
  "bookingScope",
  "occupiedSlots",
];

const OCCUPANCY_INDEX_NAME = "court_1_date_1_bookingScope_1_occupiedSlots_1";
const OCCUPANCY_CONFLICT_MESSAGE =
  "El horario seleccionado ya está ocupado. Actualizá la agenda e intentá nuevamente.";
const REACTIVATION_CONFLICT_MESSAGE =
  "Ese horario ya fue ocupado por otra reserva activa en este entorno.";

function getBookingScope(demoSessionId?: string): string {
  return demoSessionId ? `demo:${demoSessionId}` : "production";
}

function applyScopeToFilter(
  filter: BookingFilter,
  demoSessionId?: string,
): void {
  if (demoSessionId) {
    filter.demoSessionId = demoSessionId;
  } else {
    filter.demoSessionId = { $exists: false };
    filter.isDemoSeed = { $ne: true };
  }
}

function isOccupancyDuplicateKeyError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;

  const err = error as {
    code?: number;
    keyPattern?: Record<string, unknown>;
    message?: string;
    errmsg?: string;
  };

  if (err.code !== 11000) return false;

  if (err.keyPattern && typeof err.keyPattern === "object") {
    return OCCUPANCY_INDEX_FIELDS.every((field) => field in err.keyPattern!);
  }

  const text = `${err.message ?? ""} ${err.errmsg ?? ""}`;
  return text.includes(OCCUPANCY_INDEX_NAME);
}

async function translateOccupancyError<T>(
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (isOccupancyDuplicateKeyError(error)) {
      throw new Error(OCCUPANCY_CONFLICT_MESSAGE);
    }
    throw error;
  }
}

async function assertNoOccupancyConflict(
  court: IBooking["court"],
  date: string,
  startTime: string,
  endTime: string,
  excludeId: string,
  demoSessionId?: string,
): Promise<void> {
  const conflictFilter: BookingFilter = {
    court,
    date,
    _id: { $ne: excludeId },
    status: { $ne: "cancelled" },
    $or: [{ startTime: { $lt: endTime }, endTime: { $gt: startTime } }],
  };
  applyScopeToFilter(conflictFilter, demoSessionId);

  const conflict = await Booking.findOne(conflictFilter);
  if (conflict) {
    throw new Error(REACTIVATION_CONFLICT_MESSAGE);
  }
}

export async function getBookingsByDate(
  date: string,
  demoSessionId?: string,
): Promise<IBooking[]> {
  await connectDB();
  const filter: BookingFilter = { date };

  if (demoSessionId) {
    // Si es preview: muestra los turnos de semilla (ejemplos) + los creados por esta sesión
    filter.$or = [{ isDemoSeed: true }, { demoSessionId }];
  } else {
    // Si es admin/staff real: solo ve los turnos reales del complejo (excluye demos)
    filter.demoSessionId = { $exists: false };
    filter.isDemoSeed = { $ne: true };
  }

  return Booking.find(filter)
    .populate("court", "name type pricePerHour")
    .sort({ startTime: 1 })
    .lean();
}

export async function getBookingHistory(
  demoSessionId?: string,
): Promise<IBooking[]> {
  await connectDB();

  const filter: BookingFilter = {};

  if (demoSessionId) {
    filter.$or = [{ isDemoSeed: true }, { demoSessionId }];
  } else {
    filter.demoSessionId = { $exists: false };
    filter.isDemoSeed = { $ne: true };
  }

  return Booking.find(filter)
    .populate("court", "name type pricePerHour")
    .sort({ date: -1, startTime: -1 })
    .lean();
}

export async function createBooking(data: BookingInput): Promise<IBooking> {
  await connectDB();

  const user = await getCurrentUser();

  if (!user) {
    throw new Error("No estás autenticado.");
  }

  if (user.role === "preview" && !user.demoSessionId) {
    throw new Error("La sesión de demostración no es válida.");
  }

  // El contexto de sesión se obtiene del usuario autenticado,
  // nunca de un valor enviado desde el navegador.
  const effectiveDemoSessionId =
    user.role === "preview" ? user.demoSessionId : undefined;

  // Validar que el cliente pertenezca al entorno del usuario.
  if (data.customerId) {
    const customerFilter =
      user.role === "preview"
        ? {
            _id: data.customerId,
            demoSessionId: effectiveDemoSessionId,
          }
        : {
            _id: data.customerId,
            demoSessionId: { $exists: false },
          };

    const customer = await Customer.findOne(customerFilter);

    if (!customer) {
      throw new Error(
        "El cliente seleccionado no existe o no pertenece a tu entorno.",
      );
    }
  }

  const court = await Court.findById(data.courtId);

  if (!court || !court.isActive) {
    throw new Error("La cancha seleccionada no existe o no está activa.");
  }

  const allowed = court.allowedDurations || [60];
  const duration = data.durationMinutes ?? 60;

  if (!allowed.includes(duration)) {
    throw new Error(`Esta cancha no permite reservas de ${duration} minutos.`);
  }

  if (!isValidStartTime(data.startTime)) {
    throw new Error("El horario de inicio debe ser una hora exacta (HH:00).");
  }

  const endTime = calculateEndTime(data.startTime, duration);

  if (timeToMinutes(endTime) > 1440) {
    throw new Error("La reserva supera el horario de cierre del complejo.");
  }

  const totalPrice = court.pricePerHour * (duration / 60);
  const depositAmount = data.depositAmount ?? 0;

  if (depositAmount < 0 || depositAmount > totalPrice) {
    throw new Error(
      "La seña no puede ser negativa ni mayor que el precio total.",
    );
  }

  // Validación temporal: zona horaria Argentina.
  if (process.env.NODE_ENV !== "test") {
    const now = new Date();

    const currentDateStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Argentina/Buenos_Aires",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);

    const currentTimeStr = new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Argentina/Buenos_Aires",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(now);

    if (data.date < currentDateStr) {
      throw new Error("No se pueden crear reservas en fechas pasadas.");
    }

    if (data.date === currentDateStr && data.startTime <= currentTimeStr) {
      throw new Error(
        "No se pueden crear reservas en horarios que ya pasaron.",
      );
    }
  }

  // Validación de solapamiento aislada por sesión.
  const queryFilter: BookingFilter = {
    court: data.courtId,
    date: data.date,
    status: { $ne: "cancelled" },
    $or: [{ startTime: { $lt: endTime }, endTime: { $gt: data.startTime } }],
  };

  if (effectiveDemoSessionId) {
    queryFilter.demoSessionId = effectiveDemoSessionId;
  } else {
    queryFilter.demoSessionId = { $exists: false };
    queryFilter.isDemoSeed = { $ne: true };
  }

  const existingBooking = await Booking.findOne(queryFilter);

  if (existingBooking) {
    throw new Error(
      "Ya existe una reserva confirmada o activa en ese horario para esta cancha.",
    );
  }

  const bookingData: BookingDocInput = {
    court: data.courtId,
    date: data.date,
    startTime: data.startTime,
    endTime,
    durationMinutes: duration,
    clientName: data.clientName,
    clientPhone: data.clientPhone,
    totalPrice,
    depositAmount,
    paymentStatus: data.paymentStatus ?? "pending",
    status: data.status ?? "confirmed",
    notes: data.notes,
    occupiedSlots: getOccupiedSlots(data.startTime, endTime),
    bookingScope: getBookingScope(effectiveDemoSessionId),
    customerId: data.customerId
      ? new Types.ObjectId(data.customerId)
      : undefined,
  };

  // Configuración de reservas Preview.
  if (effectiveDemoSessionId) {
    bookingData.demoSessionId = effectiveDemoSessionId;
    bookingData.expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  }

  const booking = new Booking(bookingData);

  return translateOccupancyError(() => booking.save());
}

export async function updateBookingStatus(
  id: string,
  status: "confirmed" | "cancelled" | "completed",
  paymentStatus?: "pending" | "deposit_paid" | "fully_paid",
  demoSessionId?: string,
): Promise<IBooking> {
  await connectDB();

  const filter: BookingFilter = { _id: id };
  applyScopeToFilter(filter, demoSessionId);

  const updateData: {
    status: IBooking["status"];
    paymentStatus?: IBooking["paymentStatus"];
    occupiedSlots?: string[];
    bookingScope?: string;
  } = { status };
  if (paymentStatus) updateData.paymentStatus = paymentStatus;

  if (status === "cancelled") {
    // Las reservas canceladas no ocupan disponibilidad.
    updateData.occupiedSlots = [];
  } else {
    const existingBooking = await Booking.findOne(filter);
    if (!existingBooking) {
      throw new Error(
        "No se encontró la reserva o no tenés permisos para modificarla.",
      );
    }

    const occupiedSlots = getOccupiedSlots(
      existingBooking.startTime,
      existingBooking.endTime,
    );
    const bookingScope =
      existingBooking.bookingScope ?? getBookingScope(demoSessionId);

    if (existingBooking.status === "cancelled") {
      // Reactivación vía cambio de estado: no puede ocupar un horario ya tomado.
      await assertNoOccupancyConflict(
        existingBooking.court,
        existingBooking.date,
        existingBooking.startTime,
        existingBooking.endTime,
        id,
        demoSessionId,
      );
    }

    updateData.occupiedSlots = occupiedSlots;
    updateData.bookingScope = bookingScope;
  }

  const updatedBooking = await translateOccupancyError(() =>
    Booking.findOneAndUpdate(
      filter,
      { $set: updateData },
      { new: true, runValidators: true },
    ).populate("court", "name type pricePerHour"),
  );

  if (!updatedBooking) {
    throw new Error(
      "No se encontró la reserva o no tenés permisos para modificarla.",
    );
  }

  return updatedBooking;
}

export async function cancelBooking(
  id: string,
  demoSessionId?: string,
): Promise<IBooking> {
  await connectDB();

  const filter: BookingFilter = { _id: id };

  if (demoSessionId) {
    filter.demoSessionId = demoSessionId;
  } else {
    filter.demoSessionId = { $exists: false };
    filter.isDemoSeed = { $ne: true };
  }

  const cancelledBooking = await Booking.findOneAndUpdate(
    filter,
    { $set: { status: "cancelled", occupiedSlots: [] } },
    { new: true },
  ).populate("court", "name type pricePerHour");

  if (!cancelledBooking) {
    throw new Error(
      "No se encontró la reserva o no tenés permisos para cancelarla.",
    );
  }

  return cancelledBooking;
}

export async function reactivateBooking(
  id: string,
  demoSessionId?: string,
): Promise<IBooking> {
  await connectDB();

  // 1. Armamos el filtro para buscar la reserva asegurando el aislamiento
  const lookupFilter: BookingFilter = { _id: id };
  if (demoSessionId) {
    lookupFilter.demoSessionId = demoSessionId;
  } else {
    lookupFilter.demoSessionId = { $exists: false };
    lookupFilter.isDemoSeed = { $ne: true };
  }

  const bookingToReactivate = await Booking.findOne(lookupFilter);
  if (!bookingToReactivate) {
    throw new Error(
      "No se encontró la reserva o no tenés permisos para reactivarla.",
    );
  }

  const court = await Court.findById(bookingToReactivate.court);
  if (court) {
    const allowed = court.allowedDurations || [60];
    const duration = bookingToReactivate.durationMinutes || 60;
    if (!allowed.includes(duration)) {
      throw new Error(
        "La duración de esta reserva ya no está permitida en la cancha.",
      );
    }
  }

  // 2. Validamos solapamientos dentro del mismo contexto (demo vs real)
  const conflictFilter: BookingFilter = {
    court: bookingToReactivate.court,
    date: bookingToReactivate.date,
    _id: { $ne: id },
    status: { $ne: "cancelled" },
    $or: [
      {
        startTime: { $lt: bookingToReactivate.endTime },
        endTime: { $gt: bookingToReactivate.startTime },
      },
    ],
  };

  if (demoSessionId) {
    conflictFilter.demoSessionId = demoSessionId;
  } else {
    conflictFilter.demoSessionId = { $exists: false };
    conflictFilter.isDemoSeed = { $ne: true };
  }

  const existingBooking = await Booking.findOne(conflictFilter);

  if (existingBooking) {
    throw new Error(
      "Ese horario ya fue ocupado por otra reserva activa en este entorno.",
    );
  }

  const occupiedSlots = getOccupiedSlots(
    bookingToReactivate.startTime,
    bookingToReactivate.endTime,
  );
  const bookingScope =
    bookingToReactivate.bookingScope ?? getBookingScope(demoSessionId);

  const reactivated = await translateOccupancyError(() =>
    Booking.findOneAndUpdate(
      lookupFilter,
      { $set: { status: "confirmed", occupiedSlots, bookingScope } },
      { new: true },
    ).populate("court", "name type pricePerHour"),
  );

  if (!reactivated) {
    throw new Error("No se pudo reactivar la reserva.");
  }

  return reactivated;
}

export async function updateBooking(
  id: string,
  data: BookingInput,
  demoSessionId?: string,
): Promise<IBooking> {
  await connectDB();

  const user = await getCurrentUser();

  if (!user) {
    throw new Error("No estas autenticado");
  }

  if (user.role === "preview" && !user.demoSessionId) {
    throw new Error("La sesion de demostracion no es valida");
  }

  const effectiveDemoSessionId =
    user.role === "preview" ? user.demoSessionId : undefined;

  const lookupFilter: BookingFilter = { _id: id };
  if (effectiveDemoSessionId) {
    lookupFilter.demoSessionId = effectiveDemoSessionId;
  } else {
    lookupFilter.demoSessionId = { $exists: false };
    lookupFilter.isDemoSeed = { $ne: true };
  }

  const existingBooking = await Booking.findOne(lookupFilter);
  if (!existingBooking) {
    throw new Error(
      "No se encontró la reserva o no tenés permisos para modificarla.",
    );
  }

  if (data.customerId) {
    const customerFilter =
      user.role === "preview"
        ? {
            _id: data.customerId,
            demoSessionId: effectiveDemoSessionId,
          }
        : {
            _id: data.customerId,
            demoSessionId: { $exists: false },
          };

    const customer = await Customer.findOne(customerFilter);

    if (!customer) {
      throw new Error(
        "El cliente seleccionado no existe o no pertenece a tu entorno.",
      );
    }
  }

  const court = await Court.findById(data.courtId);
  if (!court || !court.isActive) {
    throw new Error("La cancha seleccionada no existe o no está activa.");
  }

  const allowed = court.allowedDurations || [60];
  const duration =
    data.durationMinutes ?? existingBooking.durationMinutes ?? 60;
  if (!allowed.includes(duration)) {
    throw new Error(`Esta cancha no permite reservas de ${duration} minutos.`);
  }

  if (!isValidStartTime(data.startTime)) {
    throw new Error("El horario de inicio debe ser una hora exacta (HH:00).");
  }

  const endTime = calculateEndTime(data.startTime, duration);
  if (timeToMinutes(endTime) > 1440) {
    throw new Error("La reserva supera el horario de cierre del complejo.");
  }

  const totalPrice = court.pricePerHour * (duration / 60);
  const depositAmount = data.depositAmount ?? 0;
  if (depositAmount < 0 || depositAmount > totalPrice) {
    throw new Error(
      "La seña no puede ser negativa ni mayor que el precio total.",
    );
  }

  const conflictFilter: BookingFilter = {
    court: data.courtId,
    date: data.date,
    _id: { $ne: id },
    status: { $ne: "cancelled" },
    $or: [{ startTime: { $lt: endTime }, endTime: { $gt: data.startTime } }],
  };

  if (effectiveDemoSessionId) {
    conflictFilter.demoSessionId = effectiveDemoSessionId;
  } else {
    conflictFilter.demoSessionId = { $exists: false };
    conflictFilter.isDemoSeed = { $ne: true };
  }

  const conflictingBooking = await Booking.findOne(conflictFilter);
  if (conflictingBooking) {
    throw new Error(
      "Ya existe otra reserva confirmada o activa en ese horario para esta cancha.",
    );
  }

  const occupiedSlots = getOccupiedSlots(data.startTime, endTime);
  const bookingScope =
    existingBooking.bookingScope ?? getBookingScope(effectiveDemoSessionId);

  const updateData = {
    court: data.courtId,
    date: data.date,
    startTime: data.startTime,
    endTime,
    durationMinutes: duration,
    clientName: data.clientName,
    clientPhone: data.clientPhone,
    totalPrice,
    depositAmount,
    paymentStatus: data.paymentStatus ?? existingBooking.paymentStatus,
    notes: data.notes,
    occupiedSlots,
    bookingScope,
  };

  const updateOps: {
    $set: Record<string, unknown>;
    $unset?: Record<string, string>;
  } = {
    $set: updateData,
  };

  if (data.customerId !== undefined) {
    if (data.customerId === null) {
      updateOps.$unset = { customerId: "" };
    } else {
      updateOps.$set.customerId = new Types.ObjectId(data.customerId);
    }
  }

  const updatedBooking = await translateOccupancyError(() =>
    Booking.findOneAndUpdate(
      lookupFilter,
      updateOps,
      { new: true, runValidators: true },
    ).populate("court", "name type pricePerHour"),
  );

  if (!updatedBooking) {
    throw new Error("No se pudo actualizar la reserva.");
  }

  return updatedBooking;
}

export async function getBookingsByCustomerId(
  customerId: string,
): Promise<IBooking[]> {
  await connectDB();

  const user = await getCurrentUser();

  if (!user) {
    throw new Error("No estás autenticado.");
  }

  if (user.role === "preview" && !user.demoSessionId) {
    throw new Error("La sesión de demostración no es válida.");
  }

  if (!Types.ObjectId.isValid(customerId)) {
    throw new Error("ID de cliente inválido.");
  }

  const filter: BookingFilter = {
    customerId: new Types.ObjectId(customerId),
  };

  const effectiveDemoSessionId =
    user.role === "preview" ? user.demoSessionId : undefined;

  applyScopeToFilter(filter, effectiveDemoSessionId);

  return Booking.find(filter)
    .populate("court", "name type pricePerHour")
    .sort({ date: -1, startTime: -1 })
    .lean();
}