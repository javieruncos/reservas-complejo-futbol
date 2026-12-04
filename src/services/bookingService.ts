import connectDB from '@/lib/db';
import { Booking, IBooking } from '@/models/Booking';
import { Court } from '@/models/Court';
import { BookingInput } from '@/schemas/booking.schema';
import { calculateEndTime, timeToMinutes, isValidStartTime } from '@/lib/dashboard';

type BookingFilter = {
  date?: string;
  court?: string | IBooking['court'];
  _id?: string | { $ne: string };
  status?: IBooking['status'] | { $ne: IBooking['status'] };
  demoSessionId?: string | { $exists: boolean };
  isDemoSeed?: boolean | { $ne: boolean };
  startTime?: string | { $lt: string } | { $gt: string };
  endTime?: string | { $lt: string } | { $gt: string };
  $or?: BookingFilter[];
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
  paymentStatus: IBooking['paymentStatus'];
  status: IBooking['status'];
  notes?: string;
  demoSessionId?: string;
  expiresAt?: Date;
};

export async function getBookingsByDate(date: string, demoSessionId?: string): Promise<IBooking[]> {
  await connectDB();
  const filter: BookingFilter = { date };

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

export async function getBookingHistory(demoSessionId?: string): Promise<IBooking[]> {
  await connectDB();

  const filter: BookingFilter = {};

  if (demoSessionId) {
    filter.$or = [{ isDemoSeed: true }, { demoSessionId }];
  } else {
    filter.demoSessionId = { $exists: false };
    filter.isDemoSeed = { $ne: true };
  }

  return Booking.find(filter)
    .populate('court', 'name type pricePerHour')
    .sort({ date: -1, startTime: -1 })
    .lean();
}

export async function createBooking(data: BookingInput, demoSessionId?: string): Promise<IBooking> {
  await connectDB();

  const court = await Court.findById(data.courtId);
  if (!court || !court.isActive) {
    throw new Error('La cancha seleccionada no existe o no está activa.');
  }

  const allowed = court.allowedDurations || [60];
  const duration = data.durationMinutes ?? 60;
  if (!allowed.includes(duration)) {
    throw new Error(`Esta cancha no permite reservas de ${duration} minutos.`);
  }

  if (!isValidStartTime(data.startTime)) {
    throw new Error('El horario de inicio debe ser una hora exacta (HH:00).');
  }

  const endTime = calculateEndTime(data.startTime, duration);
  if (timeToMinutes(endTime) > 1440) {
    throw new Error('La reserva supera el horario de cierre del complejo.');
  }

  const totalPrice = court.pricePerHour * (duration / 60);
  const depositAmount = data.depositAmount ?? 0;
  if (depositAmount < 0 || depositAmount > totalPrice) {
    throw new Error('La seña no puede ser negativa ni mayor que el precio total.');
  }

  // Validación temporal: prohibir fechas u horarios pasados (Zona horaria: America/Argentina/Buenos_Aires)
  if (process.env.NODE_ENV !== 'test') {
    const now = new Date();
    const currentDateStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Argentina/Buenos_Aires',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);

    const currentTimeStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Argentina/Buenos_Aires',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now);

    if (data.date < currentDateStr) {
      throw new Error('No se pueden crear reservas en fechas pasadas.');
    }

    if (data.date === currentDateStr && data.startTime <= currentTimeStr) {
      throw new Error('No se pueden crear reservas en horarios que ya pasaron.');
    }
  }

  // Validación de solapamiento aislada por contexto (demo vs real)
  const queryFilter: BookingFilter = {
    court: data.courtId,
    date: data.date,
    status: { $ne: 'cancelled' },
    $or: [
      { startTime: { $lt: endTime }, endTime: { $gt: data.startTime } }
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

  const filter: BookingFilter = { _id: id };

  if (demoSessionId) {
    filter.demoSessionId = demoSessionId;
  } else {
    filter.demoSessionId = { $exists: false };
    filter.isDemoSeed = { $ne: true };
  }

  const updateData: {
    status: IBooking['status'];
    paymentStatus?: IBooking['paymentStatus'];
  } = { status };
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

  const filter: BookingFilter = { _id: id };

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
  const lookupFilter: BookingFilter = { _id: id };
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

  const court = await Court.findById(bookingToReactivate.court);
  if (court) {
    const allowed = court.allowedDurations || [60];
    const duration = bookingToReactivate.durationMinutes || 60;
    if (!allowed.includes(duration)) {
      throw new Error('La duración de esta reserva ya no está permitida en la cancha.');
    }
  }

  // 2. Validamos solapamientos dentro del mismo contexto (demo vs real)
  const conflictFilter: BookingFilter = {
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

  if (!reactivated) {
    throw new Error('No se pudo reactivar la reserva.');
  }

  return reactivated;
}

export async function updateBooking(id: string, data: BookingInput, demoSessionId?: string): Promise<IBooking> {
  await connectDB();

  const lookupFilter: BookingFilter = { _id: id };
  if (demoSessionId) {
    lookupFilter.demoSessionId = demoSessionId;
  } else {
    lookupFilter.demoSessionId = { $exists: false };
    lookupFilter.isDemoSeed = { $ne: true };
  }

  const existingBooking = await Booking.findOne(lookupFilter);
  if (!existingBooking) {
    throw new Error('No se encontró la reserva o no tenés permisos para modificarla.');
  }

  const court = await Court.findById(data.courtId);
  if (!court || !court.isActive) {
    throw new Error('La cancha seleccionada no existe o no está activa.');
  }

  const allowed = court.allowedDurations || [60];
  const duration = data.durationMinutes ?? existingBooking.durationMinutes ?? 60;
  if (!allowed.includes(duration)) {
    throw new Error(`Esta cancha no permite reservas de ${duration} minutos.`);
  }

  if (!isValidStartTime(data.startTime)) {
    throw new Error('El horario de inicio debe ser una hora exacta (HH:00).');
  }

  const endTime = calculateEndTime(data.startTime, duration);
  if (timeToMinutes(endTime) > 1440) {
    throw new Error('La reserva supera el horario de cierre del complejo.');
  }

  const totalPrice = court.pricePerHour * (duration / 60);
  const depositAmount = data.depositAmount ?? 0;
  if (depositAmount < 0 || depositAmount > totalPrice) {
    throw new Error('La seña no puede ser negativa ni mayor que el precio total.');
  }

  const conflictFilter: BookingFilter = {
    court: data.courtId,
    date: data.date,
    _id: { $ne: id },
    status: { $ne: 'cancelled' },
    $or: [
      { startTime: { $lt: endTime }, endTime: { $gt: data.startTime } }
    ]
  };

  if (demoSessionId) {
    conflictFilter.demoSessionId = demoSessionId;
  } else {
    conflictFilter.demoSessionId = { $exists: false };
    conflictFilter.isDemoSeed = { $ne: true };
  }

  const conflictingBooking = await Booking.findOne(conflictFilter);
  if (conflictingBooking) {
    throw new Error('Ya existe otra reserva confirmada o activa en ese horario para esta cancha.');
  }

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
  };

  const updatedBooking = await Booking.findOneAndUpdate(
    lookupFilter,
    { $set: updateData },
    { new: true, runValidators: true }
  ).populate('court', 'name type pricePerHour');

  if (!updatedBooking) {
    throw new Error('No se pudo actualizar la reserva.');
  }

  return updatedBooking;
}
