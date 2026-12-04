"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Users,
  Plus,
  PowerOff,
  ShieldAlert,
  ArrowLeft,
  Search,
  Check,
  X,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import MobileMenuButton from "@/components/dashboard/MobileMenuButton";
import { createUserAction, deactivateUserAction } from "@/actions/userActions";
import { showSuccessToast, showErrorDialog, showConfirmDialog } from "@/lib/alerts";

interface UserItem {
  _id: string;
  name: string;
  email: string;
  role: "admin" | "staff" | "preview";
  isActive: boolean;
  createdAt?: string;
}

interface UsersClientProps {
  initialUsers: UserItem[];
  user: {
    userId: string;
    email: string;
    role: "admin" | "staff" | "preview";
  };
}

export default function UsersClient({ initialUsers, user }: UsersClientProps) {
  const [users, setUsers] = useState<UserItem[]>(initialUsers);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "staff" | "preview">("staff");

  const isAdmin = user.role === "admin";

  function openCreateModal() {
    if (!isAdmin) {
      showErrorDialog("Acceso denegado", "Solo los administradores pueden gestionar el personal.");
      return;
    }
    setName("");
    setEmail("");
    setPassword("");
    setRole("staff");
    setFormError(null);
    setIsModalOpen(true);
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const payload = {
      name,
      email,
      password,
      role,
      isActive: true,
    };

    startTransition(async () => {
      const res = await createUserAction(payload);

      if (res.success) {
        setIsModalOpen(false);
        await showSuccessToast("Usuario creado correctamente");
        window.location.reload();
      } else if (!res.success) {
        const err = res.error;
        if (typeof err === "object" && err !== null) {
          const firstKey = Object.keys(err)[0];
          const firstMsg = (err as Record<string, string[]>)[firstKey]?.[0];
          setFormError(firstMsg || "Error de validación al crear el usuario.");
        } else {
          setFormError(typeof err === "string" ? err : "Error al crear el usuario.");
        }
      }
    });
  }

  async function handleDeactivate(targetUser: UserItem) {
    if (!isAdmin) {
      showErrorDialog("Acceso denegado", "Solo los administradores pueden gestionar el personal.");
      return;
    }

    if (targetUser._id === user.userId) {
      showErrorDialog("Operación bloqueada", "No podés desactivar tu propia cuenta de administrador.");
      return;
    }

    const confirmed = await showConfirmDialog({
      title: "¿Desactivar usuario?",
      text: `¿Estás seguro de desactivar al usuario "${targetUser.name}"?`,
      confirmButtonText: "Sí, desactivar",
      isDestructive: true,
    });
    if (!confirmed) return;

    startTransition(async () => {
      const res = await deactivateUserAction(targetUser._id);
      if (res.success) {
        await showSuccessToast("Usuario desactivado correctamente");
        window.location.reload();
      } else {
        await showErrorDialog("Atención", typeof res.error === "string" ? res.error : "No se pudo dar de baja al usuario.");
      }
    });
  }

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      !searchQuery ||
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesRole = roleFilter === "all" ? true : u.role === roleFilter;
    const matchesStatus =
      statusFilter === "all" ? true : statusFilter === "active" ? u.isActive : !u.isActive;

    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <DashboardShell user={user} active="users">
      {/* HEADER */}
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#262626] bg-[#0E0E0E] px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <MobileMenuButton />
          <Link
            href="/"
            className="hidden shrink-0 rounded-lg border border-[#262626] bg-[#141414] p-2 text-[#9CA3AF] transition-colors hover:bg-[#1C1C1C] hover:text-white lg:inline-flex"
            title="Volver al Dashboard"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-[#F9FAFB]">Gestión de usuarios</h1>
            <p className="hidden truncate text-xs text-[#9CA3AF] sm:block">Administra los usuarios y el personal del complejo</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
            {isAdmin ? (
              <button
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-md bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#052E16] hover:bg-[#34D399] transition-all shadow-[0_0_12px_rgba(16,185,129,0.25)]"
              >
                <Plus className="size-4" />
                <span>Nuevo usuario</span>
              </button>
            ) : (
              <span className="text-xs text-[#F59E0B] bg-[#F59E0B]/10 px-3 py-1.5 rounded border border-[#F59E0B]/30">
                Modo lectura (Requiere rol Admin)
              </span>
            )}
          </div>
        </header>

        {/* FILTERS & SEARCH BAR */}
        <div className="bg-[#131313] border-b border-[#262626] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {/* Search input */}
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-3 size-4 text-[#6B7280]" aria-hidden="true" />
              <input
                type="text"
                placeholder="Buscar por nombre o email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 rounded-md border border-[#262626] bg-[#141414] pl-9 pr-10 text-xs text-[#F9FAFB] placeholder-[#6B7280] focus:border-[#06B6D4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Limpiar búsqueda"
                  title="Limpiar búsqueda"
                  className="absolute right-0 top-0 flex size-10 items-center justify-center text-[#9CA3AF] transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Role filters */}
            <div className="flex items-center gap-1 bg-[#141414] p-1 rounded-md border border-[#262626]">
              {[
                { label: "Todos", value: "all" },
                { label: "Admin", value: "admin" },
                { label: "Staff", value: "staff" },
                { label: "Preview", value: "preview" },
              ].map((r) => (
                <button
                  key={r.value}
                  onClick={() => setRoleFilter(r.value)}
                  className={`px-3 py-1.5 rounded text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60 ${
                    roleFilter === r.value ? "bg-[#06B6D4]/15 text-[#22D3EE] border border-[#06B6D4]/30" : "text-[#9CA3AF] hover:text-white"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            {/* Status filters */}
            <div className="flex items-center gap-1 bg-[#141414] p-1 rounded-md border border-[#262626]">
              {[
                { label: "Todos", value: "all" },
                { label: "Activos", value: "active" },
                { label: "Inactivos", value: "inactive" },
              ].map((s) => (
                <button
                  key={s.value}
                  onClick={() => setStatusFilter(s.value as any)}
                  className={`px-3 py-1.5 rounded text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60 ${
                    statusFilter === s.value ? "bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/30" : "text-[#9CA3AF] hover:text-white"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {(searchQuery || roleFilter !== "all" || statusFilter !== "all") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setRoleFilter("all");
                setStatusFilter("all");
              }}
              className="text-xs text-[#06B6D4] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60 rounded"
            >
              Restablecer filtros
            </button>
          )}
        </div>

        {/* USERS TABLE */}
        <div className="flex-1 p-6 overflow-auto">
          {filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <Users className="size-12 text-[#4B5563] mb-3" />
              <p className="text-sm text-[#9CA3AF]">No se encontraron usuarios con los filtros o búsqueda especificada.</p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setRoleFilter("all");
                  setStatusFilter("all");
                }}
                className="mt-3 text-xs text-[#06B6D4] hover:underline"
              >
                Restablecer filtros
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-[#262626] bg-[#141414] overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0E0E0E] text-[#6B7280] font-mono uppercase tracking-wider border-b border-[#262626]">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Usuario</th>
                    <th className="px-6 py-3 font-semibold">Email</th>
                    <th className="px-6 py-3 font-semibold">Rol</th>
                    <th className="px-6 py-3 font-semibold">Estado</th>
                    <th className="px-6 py-3 font-semibold text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262626]">
                  {filteredUsers.map((u) => {
                    const isSelf = u._id === user.userId;
                    return (
                      <tr key={u._id} className="hover:bg-[#1A1A1A] transition-colors">
                        <td className="px-6 py-4 font-medium text-[#F9FAFB] flex items-center gap-3">
                          <div className="size-8 rounded-full bg-[#1C1C1C] border border-[#333333] flex items-center justify-center text-xs font-bold text-[#06B6D4] shrink-0">
                            {u.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span>{u.name}</span>
                            {isSelf && <span className="ml-2 text-[10px] text-[#10B981] font-mono">(Vos)</span>}
                          </div>
                        </td>
                        <td className="px-6 py-4 font-mono text-[#9CA3AF]">{u.email}</td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                              u.role === "admin"
                                ? "bg-[#06B6D4]/10 text-[#22D3EE] border-[#06B6D4]/30"
                                : u.role === "staff"
                                ? "bg-[#10B981]/10 text-[#34D399] border-[#10B981]/30"
                                : "bg-[#F59E0B]/10 text-[#FBBF24] border-[#F59E0B]/30"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                              u.isActive
                                ? "bg-[#10B981]/10 text-[#34D399] border-[#10B981]/30"
                                : "bg-[#F43F5E]/10 text-[#FDA4AF] border-[#F43F5E]/30"
                            }`}
                          >
                            {u.isActive ? "Activo" : "Inactivo"}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {isAdmin && u.isActive && !isSelf && (
                            <button
                              onClick={() => handleDeactivate(u)}
                              className="px-3 py-1.5 rounded-md border border-[#F43F5E]/30 bg-[#F43F5E]/10 text-xs font-medium text-[#FDA4AF] hover:bg-[#F43F5E]/20 transition-colors inline-flex items-center gap-1.5"
                            >
                              <PowerOff className="size-3.5" />
                              Desactivar
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      {/* CREATE USER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl border border-[#383838] bg-[#1A1A1A] p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-[#262626] pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#10B981] font-bold">Gestión de Personal</span>
                <h3 className="text-lg font-semibold text-[#F9FAFB] mt-0.5">Nuevo usuario</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#9CA3AF] hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4">
              {formError && (
                <div className="p-3 rounded bg-[#F43F5E]/10 border border-[#F43F5E]/30 text-xs text-[#FDA4AF]">
                  {formError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#9CA3AF]">Nombre completo</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Ana Gómez"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] focus:border-[#06B6D4] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#9CA3AF]">Correo electrónico</label>
                <input
                  type="email"
                  required
                  placeholder="Ej. ana@reserva.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] focus:border-[#06B6D4] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#9CA3AF]">Contraseña (mín. 6 caracteres)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] focus:border-[#06B6D4] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#9CA3AF]">Rol</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full h-10 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] focus:border-[#06B6D4] focus:outline-none"
                >
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                  <option value="preview">Preview</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#262626]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-[#262626] text-xs font-medium text-[#9CA3AF] hover:bg-[#141414]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-md bg-[#10B981] text-xs font-semibold text-[#052E16] hover:bg-[#34D399] disabled:opacity-50"
                >
                  {isPending ? "Guardando..." : "Crear Usuario"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
