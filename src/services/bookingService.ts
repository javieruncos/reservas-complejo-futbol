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
  paymentStatus?: 'pending' | 'deposit_paid' | 'fully_paid'
): Promise<IBooking> {
  await connectDB();

  const updateData: any = { status };
  if (paymentStatus) updateData.paymentStatus = paymentStatus;

  const updatedBooking = await Booking.findByIdAndUpdate(
    id,
    { $set: updateData },
    { new: true, runValidators: true }
  ).populate('court', 'name type pricePerHour');

  if (!updatedBooking) {
    throw new Error('No se encontró la reserva especificada.');
  }

  return updatedBooking;
}

export async function cancelBooking(id: string): Promise<IBooking> {
  await connectDB();

  const cancelledBooking = await Booking.findByIdAndUpdate(
    id,
    { $set: { status: 'cancelled' } },
    { new: true }
  ).populate('court', 'name type pricePerHour');

  if (!cancelledBooking) {
    throw new Error('No se encontró la reserva especificada para cancelar.');
  }

  return cancelledBooking;
}

export async function reactivateBooking(id: string): Promise<IBooking> {
  await connectDB();

  // Primero validamos que no se haya ocupado ese horario con otro turno nuevo mientras estaba cancelada
  const bookingToReactivate = await Booking.findById(id);
  if (!bookingToReactivate) {
    throw new Error('No se encontró la reserva.');
  }

  const existingBooking = await Booking.findOne({
    court: bookingToReactivate.court,
    date: bookingToReactivate.date,
    _id: { $ne: id }, // Excluimos a esta misma reserva
    status: { $ne: 'cancelled' },
    $or: [
      { startTime: { $lt: bookingToReactivate.endTime }, endTime: { $gt: bookingToReactivate.startTime } }
    ]
  });

  if (existingBooking) {
    throw new Error('Ese horario ya fue ocupado por otra reserva activa.');
  }

  const reactivated = await Booking.findByIdAndUpdate(
    id,
    { $set: { status: 'confirmed' } },
    { new: true }
  ).populate('court', 'name type pricePerHour');

  return reactivated!;
}