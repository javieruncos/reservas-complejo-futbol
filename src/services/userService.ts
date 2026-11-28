import connectDB from '@/lib/db';
import { User, IUser } from '@/models/User';
import { UserInput } from '@/schemas/user.schema';
import bcrypt from 'bcryptjs';

// Guardia de negocio: solo un administrador real puede gestionar personal
function assertCanManageUsers(role?: string) {
  if (role === 'preview') {
    throw new Error('Modo Preview: No tenés permisos para crear o modificar usuarios.');
  }
  if (role !== 'admin') {
    throw new Error('Acceso denegado: Solo los administradores pueden gestionar el personal.');
  }
}

export async function getUsers(userRole?: string): Promise<IUser[]> {
  assertCanManageUsers(userRole);
  await connectDB();
  return User.find({}).select('-password').sort({ createdAt: -1 }).lean();
}

export async function createUser(data: UserInput, userRole?: string): Promise<IUser> {
  assertCanManageUsers(userRole);
  await connectDB();

  const normalizedEmail = data.email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new Error('Ya existe un usuario registrado con este correo electrónico.');
  }

  const hashedPassword = await bcrypt.hash(data.password, 10);

  const user = new User({
    ...data,
    email: normalizedEmail,
    password: hashedPassword,
  });

  const savedUser = await user.save();
  const userObj = savedUser.toObject();
  delete (userObj as { password?: string }).password;
  return userObj;
}

export async function desactivateUser(
  id: string,
  userRole?: string,
  currentUserId?: string
): Promise<IUser> {
  assertCanManageUsers(userRole);

  if (currentUserId && id === currentUserId) {
    throw new Error('No podés desactivar tu propia cuenta de administrador.');
  }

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