"use client";

import { useState, useTransition } from "react";
import {
  Calendar,
  Plus,
  Edit,
  Power,
  PowerOff,
  ShieldAlert,
  Check,
  ArrowLeft,
  DollarSign,
  Layers,
  LayoutDashboard,
  LogOut,
  Users,
} from "lucide-react";
import {
  createCourtAction,
  updateCourtAction,
  deactivateCourtAction,
  activateCourtAction,
} from "@/actions/courtActions";
import { logoutAction } from "@/actions/authActions";
import { showSuccessToast, showErrorDialog, showConfirmDialog } from "@/lib/alerts";

interface Court {
  _id: string;
  name: string;
  type: "Fútbol 5" | "Fútbol 7" | "Fútbol 9";
  surface: string;
  isCovered: boolean;
  pricePerHour: number;
  isActive: boolean;
}

interface CourtsClientProps {
  initialCourts: Court[];
  user: {
    userId: string;
    email: string;
    role: "admin" | "staff" | "preview";
  };
}

export default function CourtsClient({ initialCourts, user }: CourtsClientProps) {
  const [courts, setCourts] = useState<Court[]>(initialCourts);
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "Fútbol 5" | "Fútbol 7" | "Fútbol 9">("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourtId, setEditingCourtId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Form state
  const [name, setName] = useState("");
  const [type, setType] = useState<"Fútbol 5" | "Fútbol 7" | "Fútbol 9">("Fútbol 5");
  const [surface, setSurface] = useState("Césped sintético");
  const [isCovered, setIsCovered] = useState(false);
  const [pricePerHour, setPricePerHour] = useState("38000");

  const isAdmin = user.role === "admin";

  function openCreateModal() {
    if (!isAdmin) {
      showErrorDialog("Acceso denegado", "Solo los administradores pueden gestionar las canchas.");
      return;
    }
    setEditingCourtId(null);
    setName("");
    setType("Fútbol 5");
    setSurface("Césped sintético");
    setIsCovered(false);
    setPricePerHour("38000");
    setFormError(null);
    setIsModalOpen(true);
  }

  function openEditModal(court: Court) {
    if (!isAdmin) {
      showErrorDialog("Acceso denegado", "Solo los administradores pueden gestionar las canchas.");
      return;
    }
    setEditingCourtId(court._id);
    setName(court.name);
    setType(court.type);
    setSurface(court.surface);
    setIsCovered(court.isCovered);
    setPricePerHour(String(court.pricePerHour));
    setFormError(null);
    setIsModalOpen(true);
  }

  async function handleSaveCourt(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const payload = {
      name,
      type,
      surface,
      isCovered,
      pricePerHour: Number(pricePerHour),
      isActive: true,
    };

    startTransition(async () => {
      let res;
      if (editingCourtId) {
        res = await updateCourtAction(editingCourtId, payload);
      } else {
        res = await createCourtAction(payload);
      }

      if (res.success) {
        setIsModalOpen(false);
        await showSuccessToast(editingCourtId ? "Cancha actualizada correctamente" : "Cancha creada correctamente");
        window.location.reload();
      } else if (!res.success) {
        const err = res.error;
        setFormError(typeof err === "string" ? err : "Error de validación al guardar la cancha.");
      }
    });
  }

  async function handleToggleStatus(court: Court) {
    if (!isAdmin) {
      showErrorDialog("Acceso denegado", "Solo los administradores pueden gestionar las canchas.");
      return;
    }

    const actionText = court.isActive ? "desactivar" : "activar";
    const confirmed = await showConfirmDialog({
      title: `¿${court.isActive ? "Desactivar" : "Activar"} cancha?`,
      text: `¿Estás seguro de ${actionText} la cancha "${court.name}"?`,
      confirmButtonText: court.isActive ? "Sí, desactivar" : "Sí, activar",
      isDestructive: court.isActive,
    });
    if (!confirmed) return;

    startTransition(async () => {
      let res;
      if (court.isActive) {
        res = await deactivateCourtAction(court._id);
      } else {
        res = await activateCourtAction(court._id);
      }

      if (res.success) {
        await showSuccessToast(court.isActive ? "Cancha desactivada correctamente" : "Cancha activada correctamente");
        window.location.reload();
      } else if (!res.success) {
        const err = res.error;
        await showErrorDialog("Atención", typeof err === "string" ? err : "No se pudo cambiar el estado de la cancha.");
      }
    });
  }

  const filteredCourts = courts.filter((court) => {
    const matchesStatus =
      filter === "all" ? true : filter === "active" ? court.isActive : !court.isActive;
    const matchesType = typeFilter === "all" ? true : court.type === typeFilter;
    return matchesStatus && matchesType;
  });

  return (
    <div className="flex min-h-screen bg-[#0A0A0A] text-[#e5e2e1] font-sans antialiased">
      {/* SIDEBAR */}
      <aside className="w-16 flex flex-col items-center justify-between border-r border-[#262626] bg-[#0A0A0A] py-4 shrink-0 select-none z-20">
        <div className="flex flex-col items-center gap-6">
          <div className="size-10 rounded-xl bg-[#141414] border border-[#262626] flex items-center justify-center text-[#10B981] shadow-sm">
            <div className="size-3 rounded-full bg-[#10B981] animate-pulse" />
          </div>

          <nav className="flex flex-col gap-2">
            <button
              title="Dashboard / Agenda"
              onClick={() => window.location.href = "/"}
              className="size-10 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#141414] flex items-center justify-center transition-colors"
            >
              <LayoutDashboard className="size-5" />
            </button>
            <button
              title="Canchas"
              className="size-10 rounded-lg bg-[#1C1C1C] text-[#06B6D4] border border-[#333333] flex items-center justify-center transition-colors shadow-sm"
            >
              <Calendar className="size-5" />
            </button>
            <button
              title="Usuarios"
              onClick={() => window.location.href = "/admin/users"}
              className="size-10 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#141414] flex items-center justify-center transition-colors"
            >
              <Users className="size-5" />
            </button>
            <button
              title="Administración"
              onClick={() => window.location.href = "/admin"}
              className="size-10 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#141414] flex items-center justify-center transition-colors"
            >
              <ShieldAlert className="size-5" />
            </button>
          </nav>
        </div>

        <div className="flex flex-col items-center gap-4">
          <span className="text-[10px] font-mono font-bold text-[#10B981] bg-[#10B981]/10 px-2 py-1 rounded border border-[#10B981]/30">
            {user.role === "preview" ? "DEMO" : user.role.toUpperCase()}
          </span>
          <div className="size-9 rounded-full bg-[#1C1C1C] border border-[#333333] flex items-center justify-center text-xs font-bold text-[#06B6D4]" title={user.email}>
            {user.email.substring(0, 2).toUpperCase()}
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Cerrar sesión"
              className="size-9 rounded-lg text-[#F43F5E] hover:bg-[#F43F5E]/10 flex items-center justify-center transition-colors"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#0A0A0A]">
        {/* HEADER */}
        <header className="h-16 border-b border-[#262626] bg-[#0E0E0E] px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4">
            <a
              href="/"
              className="p-2 rounded-lg border border-[#262626] bg-[#141414] text-[#9CA3AF] hover:text-white hover:bg-[#1C1C1C] transition-colors"
              title="Volver al Dashboard"
            >
              <ArrowLeft className="size-4" />
            </a>
            <div>
              <h1 className="text-sm font-semibold text-[#F9FAFB]">Gestión de Canchas</h1>
              <p className="text-xs text-[#9CA3AF]">Administra los espacios deportivos y sus tarifas</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin ? (
              <button
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-md bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#052E16] hover:bg-[#34D399] transition-all shadow-[0_0_12px_rgba(16,185,129,0.25)]"
              >
                <Plus className="size-4" />
                <span>Nueva cancha</span>
              </button>
            ) : (
              <span className="text-xs text-[#F59E0B] bg-[#F59E0B]/10 px-3 py-1.5 rounded border border-[#F59E0B]/30">
                Modo lectura (Requiere rol Admin)
              </span>
            )}
          </div>
        </header>

        {/* FILTERS BAR */}
        <div className="bg-[#131313] border-b border-[#262626] px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Status filters */}
            <div className="flex items-center gap-1 bg-[#141414] p-1 rounded-md border border-[#262626]">
              <button
                onClick={() => setFilter("all")}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  filter === "all" ? "bg-[#06B6D4]/15 text-[#22D3EE] border border-[#06B6D4]/30" : "text-[#9CA3AF] hover:text-white"
                }`}
              >
                Todas ({courts.length})
              </button>
              <button
                onClick={() => setFilter("active")}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  filter === "active" ? "bg-[#06B6D4]/15 text-[#22D3EE] border border-[#06B6D4]/30" : "text-[#9CA3AF] hover:text-white"
                }`}
              >
                Activas ({courts.filter(c => c.isActive).length})
              </button>
              <button
                onClick={() => setFilter("inactive")}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  filter === "inactive" ? "bg-[#06B6D4]/15 text-[#22D3EE] border border-[#06B6D4]/30" : "text-[#9CA3AF] hover:text-white"
                }`}
              >
                Inactivas ({courts.filter(c => !c.isActive).length})
              </button>
            </div>

            {/* Type filters */}
            <div className="flex items-center gap-1 bg-[#141414] p-1 rounded-md border border-[#262626]">
              {(["all", "Fútbol 5", "Fútbol 7", "Fútbol 9"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                    typeFilter === t ? "bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/30" : "text-[#9CA3AF] hover:text-white"
                  }`}
                >
                  {t === "all" ? "Todos los tipos" : t}
                </button>
              ))}
            </div>
          </div>

          {(filter !== "all" || typeFilter !== "all") && (
            <button
              onClick={() => {
                setFilter("all");
                setTypeFilter("all");
              }}
              className="text-xs text-[#06B6D4] hover:underline"
            >
              Reiniciar filtros
            </button>
          )}
        </div>

        {/* COURTS GRID */}
        <div className="flex-1 p-6 overflow-auto">
          {filteredCourts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <Layers className="size-12 text-[#4B5563] mb-3" />
              <p className="text-sm text-[#9CA3AF]">No se encontraron canchas con los filtros seleccionados.</p>
              <button
                onClick={() => {
                  setFilter("all");
                  setTypeFilter("all");
                }}
                className="mt-3 text-xs text-[#06B6D4] hover:underline"
              >
                Reiniciar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredCourts.map((court) => (
                <div
                  key={court._id}
                  className={`rounded-xl border bg-[#141414] p-6 flex flex-col justify-between shadow-sm transition-all ${
                    court.isActive ? "border-[#262626] hover:border-[#383838]" : "border-[#262626]/50 opacity-60 bg-[#141414]/80"
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#06B6D4]">
                          {court.type}
                        </span>
                        <h3 className="text-base font-semibold text-[#F9FAFB] mt-0.5">{court.name}</h3>
                      </div>
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                          court.isActive
                            ? "bg-[#10B981]/10 text-[#34D399] border-[#10B981]/30"
                            : "bg-[#F43F5E]/10 text-[#FDA4AF] border-[#F43F5E]/30"
                        }`}
                      >
                        {court.isActive ? "Activa" : "Inactiva"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs bg-[#0E0E0E] p-3 rounded-lg border border-[#262626]">
                      <div>
                        <span className="text-[#6B7280] block text-[10px]">Superficie</span>
                        <span className="font-medium text-[#F9FAFB]">{court.surface}</span>
                      </div>
                      <div>
                        <span className="text-[#6B7280] block text-[10px]">Modalidad</span>
                        <span className="font-medium text-[#F9FAFB]">{court.isCovered ? "Techada" : "Descubierta"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#262626] flex items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] text-[#6B7280] block uppercase tracking-wider">Tarifa por hora</span>
                      <span className="text-lg font-mono font-bold text-[#10B981]">
                        ${court.pricePerHour.toLocaleString("es-AR")}
                      </span>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(court)}
                          className="px-3 py-1.5 rounded-md border border-[#262626] bg-[#0E0E0E] text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-[#1C1C1C] transition-colors flex items-center gap-1.5"
                        >
                          <Edit className="size-3.5" />
                          Editar
                        </button>
                        <button
                          onClick={() => handleToggleStatus(court)}
                          className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors flex items-center gap-1.5 ${
                            court.isActive
                              ? "border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#FDA4AF] hover:bg-[#F43F5E]/20"
                              : "border-[#10B981]/30 bg-[#10B981]/10 text-[#34D399] hover:bg-[#10B981]/20"
                          }`}
                        >
                          {court.isActive ? <PowerOff className="size-3.5" /> : <Power className="size-3.5" />}
                          {court.isActive ? "Desactivar" : "Activar"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CREATE / EDIT COURT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl border border-[#383838] bg-[#1A1A1A] p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-[#262626] pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#10B981] font-bold">Gestión de Canchas</span>
                <h3 className="text-lg font-semibold text-[#F9FAFB] mt-0.5">
                  {editingCourtId ? "Editar Cancha" : "Nueva Cancha"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#9CA3AF] hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCourt} className="space-y-4">
              {formError && (
                <div className="p-3 rounded bg-[#F43F5E]/10 border border-[#F43F5E]/30 text-xs text-[#FDA4AF]">
                  {formError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#9CA3AF]">Nombre de la cancha</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Cancha 1 - Principal"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] focus:border-[#06B6D4] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#9CA3AF]">Tipo</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full h-10 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] focus:border-[#06B6D4] focus:outline-none"
                  >
                    <option value="Fútbol 5">Fútbol 5</option>
                    <option value="Fútbol 7">Fútbol 7</option>
                    <option value="Fútbol 9">Fútbol 9</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#9CA3AF]">Precio por hora ($)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={pricePerHour}
                    onChange={(e) => setPricePerHour(e.target.value)}
                    className="w-full h-10 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] font-mono focus:border-[#06B6D4] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#9CA3AF]">Superficie</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Césped sintético 60mm"
                  value={surface}
                  onChange={(e) => setSurface(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] focus:border-[#06B6D4] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="isCovered"
                  checked={isCovered}
                  onChange={(e) => setIsCovered(e.target.checked)}
                  className="size-4 rounded border-[#262626] bg-[#0E0E0E] text-[#10B981] focus:ring-0"
                />
                <label htmlFor="isCovered" className="text-xs font-medium text-[#F9FAFB] cursor-pointer">
                  Cancha techada
                </label>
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
                  {isPending ? "Guardando..." : "Guardar Cancha"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
