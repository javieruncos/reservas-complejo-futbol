import connectDB from '@/lib/db';
import { Court, ICourt } from '@/models/Court';
import { CourtInput } from '@/schemas/court.schema';

// Función de guardia para bloquear operaciones de escritura en modo preview
function assertCanModify(role?: string) {
  if (role === 'preview') {
    throw new Error('Modo Preview: Las cuentas de tipo preview no tienen permisos para modificar o crear canchas.');
  }
}

export const getActiveCourts = async (): Promise<ICourt[]> => {
  await connectDB();
  const courts = await Court.find({ isActive: true }).sort({ name: 1 });
  return courts;
};

export const createCourt = async (data: CourtInput, userRole?: string): Promise<ICourt> => {
  assertCanModify(userRole);
  await connectDB();
  
  const court = new Court(data);
  return court.save();
};

export const updateCourt = async (data: CourtInput, id: string, userRole?: string): Promise<ICourt> => {
  assertCanModify(userRole);
  await connectDB();

  const updatedCourt = await Court.findByIdAndUpdate(
    id,
    { $set: data },
    { new: true, runValidators: true }
  );

  if (!updatedCourt) {
    throw new Error('No se encontró la cancha especificada para actualizar.');
  }

  return updatedCourt;
};

export const desactivateCourt = async (id: string, userRole?: string): Promise<ICourt> => {
  assertCanModify(userRole);
  await connectDB();

  const court = await Court.findByIdAndUpdate(
    id,
    { $set: { isActive: false } },
    { new: true }
  );

  if (!court) {
    throw new Error('No se encontró la cancha especificada.');
  }

  return court;
};