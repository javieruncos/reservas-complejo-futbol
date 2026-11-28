import connectDB from '@/lib/db';
import { Booking, IBooking } from '@/models/Booking';
import { BookingInput } from '@/schemas/booking.schema';

export async function getBookingsByDate(date: string, demoSessionId?: string): Promise<IBooking[]> {
  await connectDB();
  const filter: any = { date }

  if (demoSessionId) {
    // Si es preview: muestra los turnos de semilla (ejemplos) + los creados por esta sesión
    filter.$or = [
      { isDemoSeed: true },
      { demoSessionId }
    ];
  } else {
    // Si es admin/staff real: solo ve los turnos reales del complejo (excluye demos)
    filter.demoSessionId = { $exists: false };
    filter.isDemoSeed = { $ne: true };
  }

  return Booking.find(filter)
    .populate('court', 'name type pricePerHour')
    .sort({ startTime: 1 })
    .lean();
}

export async function createBooking(data: BookingInput, demoSessionId?: string): Promise<IBooking> {
  await connectDB();

  // Validación de solapamiento aislada por contexto (demo vs real)
  const queryFilter: any = {
    court: data.courtId,
    date: data.date,
    status: { $ne: 'cancelled' },
    $or: [
      { startTime: { $lt: data.endTime }, endTime: { $gt: data.startTime } }
    ]
  };

  if (demoSessionId) {
    queryFilter.demoSessionId = demoSessionId;
  } else {
    queryFilter.demoSessionId = { $exists: false };
    queryFilter.isDemoSeed = { $ne: true };
  }

  const existingBooking = await Booking.findOne(queryFilter);

  if (existingBooking) {
    throw new Error('Ya existe una reserva confirmada o activa en ese horario para esta cancha.');
  }

  const bookingData: any = {
    court: data.courtId,
    date: data.date,
    startTime: data.startTime,
    endTime: data.endTime,
    clientName: data.clientName,
    clientPhone: data.clientPhone,
    totalPrice: data.totalPrice,
    depositAmount: data.depositAmount ?? 0,
    paymentStatus: data.paymentStatus ?? 'pending',
    status: data.status ?? 'confirmed',
    notes: data.notes,
  };

  // Si la petición viene de una sesión preview, asignamos los campos de prueba y TTL
  if (demoSessionId) {
    bookingData.demoSessionId = demoSessionId;
    bookingData.expiresAt = new Date(Date.now() + 30 * 60 * 1000); // Expira exactamente en 30 minutos
  }

  const booking = new Booking(bookingData);
  return booking.save();
}

export async function updateBookingStatus(
  id: string,
  status: 'confirmed' | 'cancelled' | 'completed',
  paymentStatus?: 'pending' | 'deposit_paid' | 'fully_paid',
  demoSessionId?: string
): Promise<IBooking> {
  await connectDB();

  const filter: any = { _id: id };

  if (demoSessionId) {
    filter.demoSessionId = demoSessionId;
  } else {
    filter.demoSessionId = { $exists: false };
    filter.isDemoSeed = { $ne: true };
  }

  const updateData: any = { status };
  if (paymentStatus) updateData.paymentStatus = paymentStatus;

  const updatedBooking = await Booking.findOneAndUpdate(
    filter,
    { $set: updateData },
    { new: true, runValidators: true }
  ).populate('court', 'name type pricePerHour');

  if (!updatedBooking) {
    throw new Error('No se encontró la reserva o no tenés permisos para modificarla.');
  }

  return updatedBooking;
}

export async function cancelBooking(id: string, demoSessionId?: string): Promise<IBooking> {
  await connectDB();

  const filter: any = { _id: id };

  if (demoSessionId) {
    filter.demoSessionId = demoSessionId;
  } else {
    filter.demoSessionId = { $exists: false };
    filter.isDemoSeed = { $ne: true };
  }

  const cancelledBooking = await Booking.findOneAndUpdate(
    filter,
    { $set: { status: 'cancelled' } },
    { new: true }
  ).populate('court', 'name type pricePerHour');

  if (!cancelledBooking) {
    throw new Error('No se encontró la reserva o no tenés permisos para cancelarla.');
  }

  return cancelledBooking;
}

export async function reactivateBooking(id: string, demoSessionId?: string): Promise<IBooking> {
  await connectDB();

  // 1. Armamos el filtro para buscar la reserva asegurando el aislamiento
  const lookupFilter: any = { _id: id };
  if (demoSessionId) {
    lookupFilter.demoSessionId = demoSessionId;
  } else {
    lookupFilter.demoSessionId = { $exists: false };
    lookupFilter.isDemoSeed = { $ne: true };
  }

  const bookingToReactivate = await Booking.findOne(lookupFilter);
  if (!bookingToReactivate) {
    throw new Error('No se encontró la reserva o no tenés permisos para reactivarla.');
  }

  // 2. Validamos solapamientos dentro del mismo contexto (demo vs real)
  const conflictFilter: any = {
    court: bookingToReactivate.court,
    date: bookingToReactivate.date,
    _id: { $ne: id },
    status: { $ne: 'cancelled' },
    $or: [
      { startTime: { $lt: bookingToReactivate.endTime }, endTime: { $gt: bookingToReactivate.startTime } }
    ]
  };

  if (demoSessionId) {
    conflictFilter.demoSessionId = demoSessionId;
  } else {
    conflictFilter.demoSessionId = { $exists: false };
    conflictFilter.isDemoSeed = { $ne: true };
  }

  const existingBooking = await Booking.findOne(conflictFilter);

  if (existingBooking) {
    throw new Error('Ese horario ya fue ocupado por otra reserva activa en este entorno.');
  }

  const reactivated = await Booking.findOneAndUpdate(
    lookupFilter,
    { $set: { status: 'confirmed' } },
    { new: true }
  ).populate('court', 'name type pricePerHour');

  return reactivated!;
}