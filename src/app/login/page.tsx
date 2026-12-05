import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión | Sintético Pro",
  description: "Acceso al panel de gestión de canchas.",
};

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/");
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#0A0A0A] text-[#E5E2E1]">
      <div className="relative mx-auto flex w-full max-w-[1440px] flex-col lg:min-h-dvh lg:grid lg:grid-cols-[1.05fr_0.95fr] xl:grid-cols-[1.15fr_0.85fr]">
        <section className="relative isolate flex flex-col overflow-hidden px-5 pb-8 pt-6 sm:px-8 sm:pb-10 sm:pt-8 lg:px-12 lg:py-14 xl:px-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-1/2 hidden h-[640px] w-[420px] -translate-y-1/2 translate-x-1/4 opacity-30 lg:block"
          >
            <svg
              viewBox="0 0 420 640"
              fill="none"
              className="size-full text-[#10B981]"
            >
              <rect
                x="1"
                y="1"
                width="418"
                height="638"
                stroke="currentColor"
                strokeOpacity="0.3"
              />
              <path
                d="M1 320h418"
                stroke="currentColor"
                strokeOpacity="0.24"
              />
              <circle
                cx="210"
                cy="320"
                r="54"
                stroke="currentColor"
                strokeOpacity="0.24"
              />
              <rect
                x="1"
                y="1"
                width="84"
                height="196"
                stroke="currentColor"
                strokeOpacity="0.2"
              />
              <rect
                x="335"
                y="443"
                width="84"
                height="196"
                stroke="currentColor"
                strokeOpacity="0.2"
              />
            </svg>
          </div>

          <header className="relative z-10 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-md border border-[#262626] bg-[#141414] text-[#10B981]">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="1"
                  y="1"
                  width="18"
                  height="18"
                  rx="1"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <path
                  d="M10 1v18"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <circle
                  cx="10"
                  cy="10"
                  r="3.2"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
              </svg>
            </span>
            <span>
              <span className="block text-sm font-semibold tracking-tight text-[#F9FAFB]">
                Sintético Pro
              </span>
              <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9CA3AF]">
                Gestión de canchas
              </span>
            </span>
          </header>

          <div className="relative z-10 mt-10 max-w-xl lg:mt-0 lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:py-16">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#10B981]">
              Acceso al sistema
            </p>
            <h2 className="mt-5 text-balance text-3xl font-semibold leading-[1.05] tracking-[-0.03em] text-[#F9FAFB] sm:text-4xl lg:text-5xl xl:text-[3.5rem]">
              El complejo, bajo control.
            </h2>
            <p className="mt-5 max-w-md text-pretty text-sm leading-6 text-[#9CA3AF] sm:text-base sm:leading-7">
              Reservas, disponibilidad y cobros en un mismo panel para la
              operación diaria del complejo.
            </p>
            <div className="mt-7 flex items-center gap-3">
              <span className="h-px w-10 shrink-0 bg-[#10B981]" />
              <p className="text-sm leading-6 text-[#BBCABF]">
                Acceso para administración y personal autorizado.
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-10 hidden items-center justify-between border-t border-[#262626] pt-5 lg:flex">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9CA3AF]">
              Sistema de gestión de canchas
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9CA3AF]">
              Sintético Pro
            </p>
          </div>
        </section>

        <div className="relative flex items-center border-t border-[#262626] bg-[#141414] px-5 py-10 sm:px-8 sm:py-12 lg:border-l lg:border-t-0 lg:px-12 lg:py-14 xl:px-16">
          <div className="mx-auto w-full max-w-[420px]">
            <LoginForm />
          </div>
        </div>
      </div>
    </main>
  );
}
