import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {user.role === 'preview' && (
        <div className="bg-[#FFB800]/10 border-b border-[#FFB800]/30 px-4 py-2 text-center text-xs text-[#FFB800]">
          Modo Preview activo — Podés crear y probar reservas libremente. Los datos de prueba expiran a los 30 minutos.
        </div>
      )}
      {children}
    </div>
  );
}