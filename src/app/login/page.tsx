import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión | Reserva Canchas",
  description: "Accede a la plataforma de reservas de canchas.",
};

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/");
  }

  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-[#131313] p-4 text-[#e5e2e1] sm:p-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-lg border border-[#3c4a42] bg-[#1c1b1b] lg:grid-cols-[0.9fr_1.1fr]">
        <section className="flex flex-col justify-between gap-10 border-b border-[#3c4a42] bg-[#0e0e0e] p-6 sm:p-10 lg:border-b-0 lg:border-r lg:p-12">
          <p className="text-sm font-semibold tracking-tight text-[#4edea3]">
            Reserva Canchas
          </p>
          <div className="max-w-sm space-y-3">
            <h2 className="text-2xl font-semibold tracking-tight text-[#e5e2e1] sm:text-3xl">
              Acceso para el equipo
            </h2>
            <p className="text-sm leading-6 text-[#bbcabf]">
              Acceso exclusivo para administración y personal.
            </p>
          </div>
        </section>

        <LoginForm />
      </div>
    </main>
  );
}