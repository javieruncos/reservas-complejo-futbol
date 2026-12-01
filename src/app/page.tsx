import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { logoutAction } from '@/actions/authActions';

export default async function Home() {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-[#131313] font-sans text-[#e5e2e1]">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-16 px-8 bg-[#1c1b1b] border border-[#3c4a42] rounded-lg my-8 sm:items-start">
        <div className="w-full flex items-center justify-between border-b border-[#3c4a42] pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4edea3]">Panel Principal</p>
            <h1 className="text-2xl font-bold tracking-tight text-[#e5e2e1] mt-1">RESERVA TU CANCHA</h1>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#bbcabf]">Conectado como:</p>
            <p className="text-sm font-medium text-[#e5e2e1]">{user.email}</p>
            <span className="inline-block mt-1 px-2 py-0.5 text-xs rounded bg-[#4edea3]/10 text-[#4edea3] border border-[#4edea3]/30 uppercase">
              {user.role}
            </span>
          </div>
        </div>

        <div className="w-full py-8 space-y-4">
          <p className="text-sm text-[#bbcabf]">
            Bienvenido al sistema de gestión y reservas de canchas. Selecciona una acción o accede a la administración.
          </p>
          <div className="flex gap-4">
            <a
              href="/admin"
              className="inline-flex items-center justify-center rounded-md bg-[#4edea3] px-4 py-2.5 text-sm font-semibold text-[#003824] hover:bg-[#6ffbbe] transition-colors"
            >
              Ir a Administración / Agenda
            </a>
          </div>
        </div>

        <div className="w-full flex items-center justify-between border-t border-[#3c4a42] pt-6">
          <p className="text-xs text-[#bbcabf]">Sesión segura activa</p>
          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-md border border-[#ffb4ab]/40 bg-[#ffb4ab]/10 px-4 py-2 text-xs font-medium text-[#ffb4ab] hover:bg-[#ffb4ab]/20 transition-colors"
            >
              Cerrar sesión
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
