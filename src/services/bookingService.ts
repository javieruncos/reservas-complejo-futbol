import connectDB from '@/lib/db';
import { Booking, IBooking } from '@/models/Booking';
import { BookingInput } from '@/schemas/booking.schema';

export async function getBookingsByDate(date: string): Promise<IBooking[]> {
    await connectDB();
    return Booking.find({ date })
        .populate('court', 'name type pricePerHour')
        .sort({ startTime: 1 })
        .lean();
}

export async function createBooking(data: BookingInput): Promise<IBooking> {
    await connectDB();

    // Validación de solapamiento: verifica si ya existe un turno activo en ese rango horario para la misma cancha
    const existingBooking = await Booking.findOne({
        court: data.courtId,
        date: data.date,
        status: { $ne: 'cancelled' },
        $or: [
            { startTime: { $lt: data.endTime }, endTime: { $gt: data.startTime } }
        ]
    });

    if (existingBooking) {
        throw new Error('Ya existe una reserva confirmada o activa en ese horario para esta cancha.');
    }

    const booking = new Booking({
        court: data.courtId,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        clientName: data.clientName,
        clientPhone: data.clientPhone,
        totalPrice: data.totalPrice,
        status: data.status,
        paymentStatus: data.paymentStatus,
        notes: data.notes,
    });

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