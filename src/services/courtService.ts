import connectDB from '@/lib/db';
import { Court, ICourt } from '@/models/Court';
import { CourtInput } from '@/schemas/court.schema';

export const getActiveCourts = async (): Promise<ICourt[]> => {
  await connectDB();
  
  const courts = await Court.find({ isActive: true }).sort({ name: 1 });
  
  return courts; // Si hay un error de conexión, Mongoose lanza la excepción automáticamente hacia arriba
};


export const  createCourt = async (data: CourtInput): Promise<ICourt> => {
  await connectDB();
  const court = new Court(data);
  return court.save();
}


export const updateCourt = async (data: CourtInput, id: string): Promise<ICourt> => {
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


export const desactivateCourt = async (id: string): Promise<ICourt> => {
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