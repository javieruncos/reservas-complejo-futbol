"use client";

import { loginAction } from "@/actions/authActions";
import { loginSchema } from "@/schemas/login.schema";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

type LoginField = "email" | "password";
type PendingAction = "credentials" | "preview" | null;

const genericError =
  "No se pudo iniciar sesión. Comprueba tus datos e inténtalo de nuevo.";

export function LoginForm() {
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const pendingRef = useRef(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<LoginField, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [showPassword, setShowPassword] = useState(false);

  async function authenticate(
    credentials: { email?: string; password?: string; isPreview?: boolean },
    action: Exclude<PendingAction, null>
  ) {
    if (pendingRef.current) return;

    pendingRef.current = true;
    setPendingAction(action);
    setFormError(null);

    try {
      const result = await loginAction(credentials);

      if (result.success) {
        router.replace("/");
      } else {
        setFormError(genericError);
      }
    } catch {
      setFormError(genericError);
    } finally {
      pendingRef.current = false;
      setPendingAction(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (pendingRef.current) return;

    const formData = new FormData(event.currentTarget);
    const result = loginSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!result.success) {
      const nextErrors: Partial<Record<LoginField, string>> = {};

      for (const issue of result.error.issues) {
        const field = issue.path[0];

        if (
          (field === "email" || field === "password") &&
          !nextErrors[field]
        ) {
          nextErrors[field] = issue.message;
        }
      }

      setFieldErrors(nextErrors);
      setFormError(null);

      if (nextErrors.email) {
        emailRef.current?.focus();
      } else if (nextErrors.password) {
        passwordRef.current?.focus();
      }

      return;
    }

    setFieldErrors({});
    await authenticate(result.data, "credentials");
  }

  function handleFieldChange(field: LoginField) {
    setFieldErrors((currentErrors) => {
      if (!currentErrors[field]) return currentErrors;

      const nextErrors = { ...currentErrors };
      delete nextErrors[field];
      return nextErrors;
    });
    setFormError(null);
  }

  const statusMessage =
    pendingAction === "credentials"
      ? "Iniciando sesión."
      : pendingAction === "preview"
        ? "Iniciando vista previa."
        : "";

  return (
    <section aria-labelledby="login-heading" className="p-6 sm:p-10 lg:p-12">
      <div className="mb-8 space-y-2">
        <h1
          id="login-heading"
          className="text-2xl font-semibold tracking-tight text-[#e5e2e1]"
        >
          Iniciar sesión
        </h1>
        <p className="text-sm leading-6 text-[#bbcabf]">
          Introduce el correo y la contraseña de tu cuenta.
        </p>
        <p className="text-xs leading-5 text-[#bbcabf]">
          Todos los campos son obligatorios.
        </p>
      </div>

      <form
        noValidate
        aria-busy={pendingAction !== null}
        onSubmit={handleSubmit}
      >
        <fieldset
          disabled={pendingAction !== null}
          className="m-0 min-w-0 space-y-5 border-0 p-0"
        >
          <legend className="sr-only">Datos de acceso</legend>
          <div className="space-y-2">
            <label
              htmlFor="email"
              className="block text-sm font-medium text-[#e5e2e1]"
            >
              Correo electrónico
            </label>
            <input
              ref={emailRef}
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              required
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              onChange={() => handleFieldChange("email")}
              className={`min-h-12 w-full rounded-md border bg-[#0e0e0e] px-4 text-sm text-[#e5e2e1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4edea3] disabled:cursor-not-allowed ${
                fieldErrors.email
                  ? "border-[#ffb4ab]"
                  : "border-[#3c4a42]"
              }`}
            />
            {fieldErrors.email && (
              <p id="email-error" className="text-sm text-[#ffb4ab]">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="password"
              className="block text-sm font-medium text-[#e5e2e1]"
            >
              Contraseña
            </label>
            <div
              className={`flex min-h-12 rounded-md border bg-[#0e0e0e] focus-within:border-[#4edea3] ${
                fieldErrors.password
                  ? "border-[#ffb4ab]"
                  : "border-[#3c4a42]"
              }`}
            >
              <input
                ref={passwordRef}
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? "password-error" : undefined
                }
                onChange={() => handleFieldChange("password")}
                className="min-w-0 flex-1 rounded-l-md bg-transparent px-4 text-sm text-[#e5e2e1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4edea3] disabled:cursor-not-allowed"
              />
              <button
                type="button"
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                aria-pressed={showPassword}
                disabled={pendingAction !== null}
                onClick={() => setShowPassword((isVisible) => !isVisible)}
                className="min-h-11 min-w-20 rounded-r-md px-3 text-sm font-medium text-[#bbcabf] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4edea3] disabled:cursor-not-allowed"
              >
                {showPassword ? "Ocultar" : "Mostrar"}
              </button>
            </div>
            {fieldErrors.password && (
              <p id="password-error" className="text-sm text-[#ffb4ab]">
                {fieldErrors.password}
              </p>
            )}
          </div>
        </fieldset>

        <p
          role="alert"
          aria-atomic="true"
          className={
            formError
              ? "mt-5 text-sm leading-5 text-[#ffb4ab]"
              : "sr-only"
          }
        >
          {formError}
        </p>

        <button
          type="submit"
          disabled={pendingAction !== null}
          aria-busy={pendingAction === "credentials"}
          className="mt-7 flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-[#4edea3] px-4 text-sm font-semibold text-[#003824] hover:bg-[#6ffbbe] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4edea3] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pendingAction === "credentials" && (
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-[#003824] border-r-transparent motion-reduce:animate-none"
            />
          )}
          Iniciar sesión
        </button>
      </form>

      <div className="my-6 border-t border-[#3c4a42]" />

      <button
        type="button"
        disabled={pendingAction !== null}
        aria-busy={pendingAction === "preview"}
        onClick={() => authenticate({ isPreview: true }, "preview")}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-[#3c4a42] bg-[#201f1f] px-4 text-sm font-medium text-[#e5e2e1] hover:bg-[#2a2a2a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4edea3] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {pendingAction === "preview" && (
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-[#e5e2e1] border-r-transparent motion-reduce:animate-none"
          />
        )}
        Continuar en vista previa
      </button>

      <p role="status" aria-atomic="true" className="sr-only">
        {statusMessage}
      </p>
    </section>
  );
}