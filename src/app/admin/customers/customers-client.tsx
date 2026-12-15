"use client";

import { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Contact,
  Plus,
  Edit,
  Eye,
  ArrowLeft,
  Search,
  X,
  Phone,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import MobileMenuButton from "@/components/dashboard/MobileMenuButton";
import {
  createCustomerAction,
  updateCustomerAction,
  findCustomersAction,
} from "@/actions/customerActions";
import {
  customerSchema,
  updateCustomerSchema,
  type CustomerInput,
  type UpdateCustomerInput,
} from "@/schemas/customer.schema";
import { showSuccessToast } from "@/lib/alerts";

interface CustomerItem {
  _id: string;
  name: string;
  phone: string;
  normalizedPhone: string;
  demoSessionId?: string;
  createdAt?: string;
}

interface CustomersClientProps {
  initialCustomers: CustomerItem[];
  user: {
    userId: string;
    email: string;
    role: "admin" | "staff" | "preview";
    demoSessionId?: string;
  };
}

export default function CustomersClient({
  initialCustomers,
  user,
}: CustomersClientProps) {
  const [customers, setCustomers] = useState<CustomerItem[]>(initialCustomers);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Two independent useForm instances
  const createForm = useForm<CustomerInput>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: "",
      phone: "",
    },
  });

  const editForm = useForm<UpdateCustomerInput>({
    resolver: zodResolver(updateCustomerSchema),
    defaultValues: {
      id: "",
      name: "",
      phone: "",
    },
  });

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(async () => {
      setIsSearching(true);
      const res = await findCustomersAction(searchQuery);
      if (res.success && Array.isArray(res.data)) {
        setCustomers(
          (res.data as Array<Record<string, unknown>>).map((c) => ({
            _id: String(c._id),
            name: String(c.name || ""),
            phone: String(c.phone || ""),
            normalizedPhone: String(c.normalizedPhone || ""),
            demoSessionId: c.demoSessionId ? String(c.demoSessionId) : undefined,
            createdAt: c.createdAt ? String(c.createdAt) : undefined,
          }))
        );
      }
      setIsSearching(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  function openCreateModal() {
    setEditingCustomerId(null);
    setFormError(null);
    createForm.reset({ name: "", phone: "" });
    setIsModalOpen(true);
  }

  function openEditModal(customer: CustomerItem) {
    setEditingCustomerId(customer._id);
    setFormError(null);
    editForm.reset({
      id: customer._id,
      name: customer.name,
      phone: customer.phone,
    });
    setIsModalOpen(true);
  }

  const handleCreateSubmit = createForm.handleSubmit(async (data) => {
    setFormError(null);

    startTransition(async () => {
      const res = await createCustomerAction(data);

      if (res.success) {
        setIsModalOpen(false);
        await showSuccessToast("Cliente registrado correctamente");
        const fresh = await findCustomersAction(searchQuery);
        if (fresh.success && Array.isArray(fresh.data)) {
          setCustomers(
            (fresh.data as Array<Record<string, unknown>>).map((c) => ({
              _id: String(c._id),
              name: String(c.name || ""),
              phone: String(c.phone || ""),
              normalizedPhone: String(c.normalizedPhone || ""),
              demoSessionId: c.demoSessionId ? String(c.demoSessionId) : undefined,
              createdAt: c.createdAt ? String(c.createdAt) : undefined,
            }))
          );
        }
      } else {
        const err = res.error;
        if (typeof err === "object" && err !== null) {
          const firstKey = Object.keys(err)[0];
          const firstMsg = (err as Record<string, string[]>)[firstKey]?.[0];
          setFormError(firstMsg || "Error de validación al registrar el cliente.");
        } else {
          setFormError(
            typeof err === "string" ? err : "Error al registrar el cliente."
          );
        }
      }
    });
  });

  const handleEditSubmit = editForm.handleSubmit(async (data) => {
    setFormError(null);

    startTransition(async () => {
      const res = await updateCustomerAction({
        id: editingCustomerId,
        name: data.name,
        phone: data.phone,
      });

      if (res.success) {
        setIsModalOpen(false);
        await showSuccessToast("Cliente actualizado correctamente");
        const fresh = await findCustomersAction(searchQuery);
        if (fresh.success && Array.isArray(fresh.data)) {
          setCustomers(
            (fresh.data as Array<Record<string, unknown>>).map((c) => ({
              _id: String(c._id),
              name: String(c.name || ""),
              phone: String(c.phone || ""),
              normalizedPhone: String(c.normalizedPhone || ""),
              demoSessionId: c.demoSessionId ? String(c.demoSessionId) : undefined,
              createdAt: c.createdAt ? String(c.createdAt) : undefined,
            }))
          );
        }
      } else {
        const err = res.error;
        if (typeof err === "object" && err !== null) {
          const firstKey = Object.keys(err)[0];
          const firstMsg = (err as Record<string, string[]>)[firstKey]?.[0];
          setFormError(firstMsg || "Error de validación al actualizar el cliente.");
        } else {
          setFormError(
            typeof err === "string" ? err : "Error al actualizar el cliente."
          );
        }
      }
    });
  });

  return (
    <DashboardShell user={user} active="customers">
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
            <h1 className="truncate text-sm font-semibold text-[#F9FAFB]">
              Gestión de Clientes (CRM)
            </h1>
            <p className="hidden truncate text-xs text-[#9CA3AF] sm:block">
              Administra la base de datos de clientes y sus datos de contacto
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-md bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#052E16] hover:bg-[#34D399] transition-all shadow-[0_0_12px_rgba(16,185,129,0.25)]"
          >
            <Plus className="size-4" />
            <span>Nuevo cliente</span>
          </button>
        </div>
      </header>

      {/* SEARCH & FILTERS BAR */}
      <div className="bg-[#131313] border-b border-[#262626] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Search input */}
          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute left-3 top-3 size-4 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder="Buscar por nombre o teléfono..."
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

          {isSearching && (
            <span className="text-xs text-[#06B6D4] animate-pulse">
              Buscando...
            </span>
          )}
        </div>

        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="text-xs text-[#06B6D4] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60 rounded"
          >
            Restablecer búsqueda
          </button>
        )}
      </div>

      {/* CUSTOMERS TABLE / CONTENT */}
      <div className="flex-1 p-4 sm:p-6 overflow-auto">
        {customers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Contact className="size-12 text-[#4B5563] mb-3" />
            <p className="text-sm text-[#9CA3AF]">
              {searchQuery
                ? "No se encontraron clientes que coincidan con la búsqueda."
                : "No hay clientes registrados en el sistema."}
            </p>
            {searchQuery ? (
              <button
                onClick={() => setSearchQuery("")}
                className="mt-3 text-xs text-[#06B6D4] hover:underline"
              >
                Limpiar búsqueda
              </button>
            ) : (
              <button
                onClick={openCreateModal}
                className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-[#10B981]/10 px-3 py-1.5 text-xs font-medium text-[#34D399] border border-[#10B981]/30 hover:bg-[#10B981]/20"
              >
                <Plus className="size-3.5" />
                Registrar primer cliente
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-[#262626] bg-[#141414] overflow-hidden shadow-sm">
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-160 text-left text-xs">
                <thead className="bg-[#0E0E0E] text-[#6B7280] font-mono uppercase tracking-wider border-b border-[#262626]">
                  <tr>
                    <th className="px-4 sm:px-6 py-3 font-semibold">Cliente</th>
                    <th className="px-4 sm:px-6 py-3 font-semibold">Teléfono</th>
                    <th className="px-4 sm:px-6 py-3 font-semibold">Fecha de registro</th>
                    <th className="px-4 sm:px-6 py-3 font-semibold text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262626]">
                  {customers.map((customer) => (
                    <tr
                      key={customer._id}
                      className="hover:bg-[#1A1A1A] transition-colors"
                    >
                      <td className="px-4 sm:px-6 py-3.5 sm:py-4 font-medium text-[#F9FAFB] whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="size-8 rounded-full bg-[#1C1C1C] border border-[#333333] flex items-center justify-center text-xs font-bold text-[#06B6D4] shrink-0">
                            {customer.name ? customer.name.substring(0, 2).toUpperCase() : "CL"}
                          </div>
                          <span className="font-semibold text-[#F9FAFB]">
                            {customer.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 sm:py-4 font-mono text-[#9CA3AF] whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Phone className="size-3.5 text-[#6B7280] shrink-0" />
                          <span>{customer.phone}</span>
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 sm:py-4 font-mono text-[#6B7280] whitespace-nowrap">
                        {customer.createdAt
                          ? new Date(customer.createdAt).toLocaleDateString("es-AR", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                            })
                          : "N/D"}
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 sm:py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/customers/${customer._id}`}
                            aria-label={`Ver ficha de ${customer.name}`}
                            className="px-3 py-1.5 rounded-md border border-[#262626] bg-[#0E0E0E] text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-[#1C1C1C] transition-colors inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60"
                          >
                            <Eye className="size-3.5" />
                            Ver ficha
                          </Link>
                          <button
                            onClick={() => openEditModal(customer)}
                            className="px-3 py-1.5 rounded-md border border-[#262626] bg-[#0E0E0E] text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-[#1C1C1C] transition-colors inline-flex items-center gap-1.5"
                          >
                            <Edit className="size-3.5" />
                            Editar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* CREATE / EDIT CUSTOMER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl border border-[#383838] bg-[#1A1A1A] p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-[#262626] pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#10B981] font-bold">
                  Módulo CRM
                </span>
                <h3 className="text-lg font-semibold text-[#F9FAFB] mt-0.5">
                  {editingCustomerId ? "Editar Cliente" : "Nuevo Cliente"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#9CA3AF] hover:text-white"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={editingCustomerId ? handleEditSubmit : handleCreateSubmit}
              className="space-y-4"
            >
              {formError && (
                <div className="p-3 rounded bg-[#F43F5E]/10 border border-[#F43F5E]/30 text-xs text-[#FDA4AF]">
                  {formError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#9CA3AF]">
                  Nombre completo
                </label>
                <input
                  type="text"
                  placeholder="Ej. Juan Pérez"
                  {...(editingCustomerId
                    ? editForm.register("name")
                    : createForm.register("name"))}
                  className="w-full h-10 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] focus:border-[#06B6D4] focus:outline-none"
                />
                {editingCustomerId
                  ? editForm.formState.errors.name && (
                      <p className="text-[10px] text-[#FDA4AF]">
                        {editForm.formState.errors.name.message}
                      </p>
                    )
                  : createForm.formState.errors.name && (
                      <p className="text-[10px] text-[#FDA4AF]">
                        {createForm.formState.errors.name.message}
                      </p>
                    )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#9CA3AF]">
                  Teléfono (mín. 7 dígitos)
                </label>
                <input
                  type="text"
                  placeholder="Ej. 1155443322"
                  {...(editingCustomerId
                    ? editForm.register("phone")
                    : createForm.register("phone"))}
                  className="w-full h-10 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] font-mono focus:border-[#06B6D4] focus:outline-none"
                />
                {editingCustomerId
                  ? editForm.formState.errors.phone && (
                      <p className="text-[10px] text-[#FDA4AF]">
                        {editForm.formState.errors.phone.message}
                      </p>
                    )
                  : createForm.formState.errors.phone && (
                      <p className="text-[10px] text-[#FDA4AF]">
                        {createForm.formState.errors.phone.message}
                      </p>
                    )}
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
                  disabled={
                    isPending ||
                    (editingCustomerId
                      ? editForm.formState.isSubmitting
                      : createForm.formState.isSubmitting)
                  }
                  className="px-4 py-2 rounded-md bg-[#10B981] text-xs font-semibold text-[#052E16] hover:bg-[#34D399] disabled:opacity-50"
                >
                  {isPending
                    ? "Guardando..."
                    : editingCustomerId
                    ? "Guardar Cambios"
                    : "Registrar Cliente"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
