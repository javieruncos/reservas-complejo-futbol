import connectDB from '@/lib/db';
import { User ,IUser,} from '@/models/User';
import { UserInput } from '@/schemas/user.schema';
import bcrypt from 'bcryptjs';

export async function getUsers(): Promise<IUser[]> {
  await connectDB();
  return User.find({}).select('-password').sort({ createdAt: -1 }).lean();
}

export async function createUser(data: UserInput): Promise<IUser> {
  await connectDB();

  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) {
    throw new Error('Ya existe un usuario registrado con este correo electrónico.');
  }

  // Hasheamos la contraseña de forma segura
  const hashedPassword = await bcrypt.hash(data.password, 10);

  const user = new User({
    ...data,
    password: hashedPassword,
  });

  const savedUser = await user.save();
  const userObj = savedUser.toObject();
  delete (userObj as any).password; // Nunca devolvemos la contraseña
  return userObj;
}

export async function desactivateUser(id: string): Promise<IUser> {
  await connectDB();

  const updatedUser = await User.findByIdAndUpdate(
    id,
    { $set: { isActive: false } },
    { new: true }
  ).select('-password');

  if (!updatedUser) {
    throw new Error('No se encontró el usuario especificado.');
  }

  return updatedUser;
}