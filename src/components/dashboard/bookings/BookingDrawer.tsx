import { useState, useEffect, useRef, type FormEvent } from "react";
import { Calendar, Check, Loader2, Search, UserCheck, X } from "lucide-react";
import { HOURS_SLOTS, getNextHour } from "@/lib/dashboard";
import { bookingSchema } from "@/schemas/booking.schema";
import { findCustomersAction } from "@/actions/customerActions";
import type { BookingFormController } from "@/hooks/useBookingForm";
import type { Court, PaymentStatus } from "@/types/dashboard";

interface CustomerResult {
  _id: string;
  name: string;
  phone: string;
}

interface BookingDrawerProps {
  form: BookingFormController;
  courts: Court[];
  selectedDate: string;
  isPending: boolean;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

export default function BookingDrawer({
  form,
  courts,
  selectedDate,
  isPending,
  onSubmit,
  onClose,
}: BookingDrawerProps) {
  const [currentDateTime, setCurrentDateTime] = useState(() => {
    const now = new Date();
    const currentDateStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Argentina/Buenos_Aires',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
    const currentTimeStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Argentina/Buenos_Aires',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now);
    return { currentDateStr, currentTimeStr };
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [customerSearchResults, setCustomerSearchResults] = useState<CustomerResult[]>([]);
  const [isSearchingCustomers, setIsSearchingCustomers] = useState(false);
  const [customerSearchError, setCustomerSearchError] = useState<string | null>(null);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const searchRequestIdRef = useRef(0);
  const drawerContainerRef = useRef<HTMLDivElement>(null);
  const courtSectionRef = useRef<HTMLDivElement>(null);
  const timeSectionRef = useRef<HTMLDivElement>(null);
  const clientNameRef = useRef<HTMLInputElement>(null);
  const clientPhoneRef = useRef<HTMLInputElement>(null);
  const totalPriceRef = useRef<HTMLInputElement>(null);
  const depositAmountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const currentDateStr = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Argentina/Buenos_Aires',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(now);
      const currentTimeStr = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'America/Argentina/Buenos_Aires',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(now);
      setCurrentDateTime({ currentDateStr, currentTimeStr });
    };

    const timer = setInterval(updateTime, 30000);
    return () => clearInterval(timer);
  }, []);

  const isPastDate = selectedDate < currentDateTime.currentDateStr;
  const isToday = selectedDate === currentDateTime.currentDateStr;

  const availableSlots = HOURS_SLOTS.filter((h) => {
    if (isPastDate) return false;
    if (isToday) {
      return h > currentDateTime.currentTimeStr;
    }
    return true;
  });

  useEffect(() => {
    if (availableSlots.length > 0 && !availableSlots.includes(form.newStartTime)) {
      form.setNewStartTime(availableSlots[0]);
      form.setNewEndTime(getNextHour(availableSlots[0]));
    }
  }, [availableSlots, form]);

  // Reinicia el buscador al abrir una reserva nueva o cambiar de reserva.
  useEffect(() => {
    const timer = setTimeout(() => {
      searchRequestIdRef.current += 1;
      setCustomerSearchQuery("");
      setCustomerSearchResults([]);
      setIsSearchingCustomers(false);
      setCustomerSearchError(null);
      setShowCustomerDropdown(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [form.editingBookingId]);

  // Búsqueda de clientes con debounce de 300 ms y protección contra respuestas obsoletas.
  useEffect(() => {
    const query = customerSearchQuery.trim();
    if (!query) return;

    const requestId = searchRequestIdRef.current + 1;
    searchRequestIdRef.current = requestId;

    const timer = setTimeout(async () => {
      setIsSearchingCustomers(true);
      setShowCustomerDropdown(true);
      setCustomerSearchError(null);
      try {
        const res = await findCustomersAction(query);
        if (searchRequestIdRef.current !== requestId) return;
        if (res.success) {
          setCustomerSearchResults((res.data as CustomerResult[]) ?? []);
          setCustomerSearchError(null);
        } else {
          setCustomerSearchResults([]);
          setCustomerSearchError(
            typeof res.error === "string" ? res.error : "No se pudo buscar clientes.",
          );
        }
      } catch {
        if (searchRequestIdRef.current !== requestId) return;
        setCustomerSearchResults([]);
        setCustomerSearchError("No se pudo buscar clientes.");
      } finally {
        if (searchRequestIdRef.current === requestId) {
          setIsSearchingCustomers(false);
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [customerSearchQuery]);

  const handleCustomerSearchChange = (value: string) => {
    setCustomerSearchQuery(value);
    if (!value.trim()) {
      searchRequestIdRef.current += 1;
      setCustomerSearchResults([]);
      setIsSearchingCustomers(false);
      setCustomerSearchError(null);
      setShowCustomerDropdown(false);
    }
  };

  const handleSelectCustomer = (customer: CustomerResult) => {
    form.setNewCustomerId(customer._id);
    form.setNewClientName(customer.name);
    form.setNewClientPhone(customer.phone);
    searchRequestIdRef.current += 1;
    setCustomerSearchQuery("");
    setCustomerSearchResults([]);
    setIsSearchingCustomers(false);
    setCustomerSearchError(null);
    setShowCustomerDropdown(false);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.clientName;
      delete next.clientPhone;
      return next;
    });
  };

  const handleUnlinkCustomer = () => {
    form.setNewCustomerId(null);
    searchRequestIdRef.current += 1;
    setCustomerSearchQuery("");
    setCustomerSearchResults([]);
    setIsSearchingCustomers(false);
    setCustomerSearchError(null);
    setShowCustomerDropdown(false);
  };

  const handleFieldChange = (fieldName: string, updater: (val: string) => void, val: string) => {
    // Si se editó manualmente nombre o teléfono, se desvincula el cliente del CRM.
    if (
      (fieldName === "clientName" || fieldName === "clientPhone") &&
      form.newCustomerId !== null
    ) {
      const currentValue =
        fieldName === "clientName" ? form.newClientName : form.newClientPhone;
      if (val !== currentValue) {
        form.setNewCustomerId(null);
      }
    }
    updater(val);
    const currentPayload = {
      courtId: fieldName === 'courtId' ? val : form.newCourtId,
      date: selectedDate,
      startTime: fieldName === 'startTime' ? val : form.newStartTime,
      endTime: form.newEndTime,
      clientName: fieldName === 'clientName' ? val : form.newClientName,
      clientPhone: fieldName === 'clientPhone' ? val : form.newClientPhone,
      totalPrice: fieldName === 'totalPrice' ? Number(val) : Number(form.newTotalPrice),
      depositAmount: fieldName === 'depositAmount' ? Number(val) : Number(form.newDepositAmount),
      paymentStatus: form.newPaymentStatus,
      status: 'confirmed' as const,
      notes: form.newNotes,
    };
    const result = bookingSchema.safeParse(currentPayload);
    const nextErrors = { ...fieldErrors };
    if (!result.success) {
      const issue = result.error.issues.find((i) => String(i.path[0]) === fieldName);
      if (issue) {
        nextErrors[fieldName] = issue.message;
      } else {
        delete nextErrors[fieldName];
      }
    } else {
      delete nextErrors[fieldName];
    }
    setFieldErrors(nextErrors);
    const count = Object.keys(nextErrors).length;
    if (count === 0) {
      form.setFormError(null);
    } else {
      form.setFormError(`Hay ${count} campo${count > 1 ? 's' : ''} que necesitan corrección. Revisá los datos del formulario.`);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (
      selectedDate < currentDateTime.currentDateStr ||
      (selectedDate === currentDateTime.currentDateStr && form.newStartTime <= currentDateTime.currentTimeStr)
    ) {
      form.setFormError("No se pueden crear reservas en horarios que ya pasaron.");
      return;
    }

    const payload = form.buildPayload(selectedDate);
    const result = bookingSchema.safeParse(payload);

    if (!result.success) {
      const errors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const path = String(issue.path[0]);
        if (path && !errors[path]) {
          errors[path] = issue.message;
        }
      }

      setFieldErrors(errors);
      const invalidFieldsCount = Object.keys(errors).length;
      form.setFormError(`Hay ${invalidFieldsCount} campo${invalidFieldsCount > 1 ? 's' : ''} que necesitan corrección. Revisá los datos del formulario.`);

      const visualOrder = ['courtId', 'startTime', 'clientName', 'clientPhone', 'totalPrice', 'depositAmount'];
      const firstInvalidKey = visualOrder.find((k) => errors[k] || (k === 'startTime' && (errors['startTime'] || errors['endTime'])));

      setTimeout(() => {
        let targetElement: HTMLElement | null = null;
        if (firstInvalidKey === 'courtId') targetElement = courtSectionRef.current;
        else if (firstInvalidKey === 'startTime') targetElement = timeSectionRef.current;
        else if (firstInvalidKey === 'clientName') targetElement = clientNameRef.current;
        else if (firstInvalidKey === 'clientPhone') targetElement = clientPhoneRef.current;
        else if (firstInvalidKey === 'totalPrice') targetElement = totalPriceRef.current;
        else if (firstInvalidKey === 'depositAmount') targetElement = depositAmountRef.current;

        if (targetElement && drawerContainerRef.current) {
          targetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if ('focus' in targetElement && typeof (targetElement as HTMLInputElement).focus === 'function') {
            (targetElement as HTMLInputElement).focus();
          }
        }
      }, 50);

      return;
    }

    setFieldErrors({});
    form.setFormError(null);
    onSubmit(e);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex justify-end">
      <div
        ref={drawerContainerRef}
        className="w-full max-w-[460px] h-full bg-[#141414] border-l border-[#262626] shadow-2xl flex flex-col overflow-y-auto p-6 space-y-6 text-[#E5E2E1] animate-in slide-in-from-right duration-200"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#262626] pb-4">
          <div className="flex items-center gap-3">
            <h3 className="text-base font-semibold text-[#F9FAFB]">
              {form.editingBookingId ? "Editar Reserva" : "Nueva Reserva"}
            </h3>
            <span className="text-[10px] font-mono font-bold bg-[#10B981]/15 text-[#34D399] px-2 py-0.5 rounded border border-[#10B981]/30">
              {form.editingBookingId ? "MODO EDICIÓN" : "SLOT RÁPIDO"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-[#6B7280] bg-[#1C1C1C] px-1.5 py-0.5 rounded border border-[#262626]">ESC</span>
            <button
              onClick={onClose}
              className="size-8 rounded-lg bg-[#1C1C1C] border border-[#262626] text-[#9CA3AF] hover:text-white hover:bg-[#2A2A2A] flex items-center justify-center transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
        <p className="text-xs text-[#9CA3AF] -mt-4">
          {form.editingBookingId ? "Modificá los datos de la reserva existente" : "Crea un turno puntual o recurrente para el complejo"}
        </p>

        <form onSubmit={handleFormSubmit} className="space-y-6 flex-1 flex flex-col justify-between" noValidate>
          <div className="space-y-5">
            {form.formError && (
              <div role="alert" aria-live="polite" className="p-3 rounded-md bg-[#F43F5E]/10 border border-[#F43F5E]/30 text-xs text-[#FDA4AF]">
                {form.formError}
              </div>
            )}

            {/* 1. FECHA Y MODALIDAD */}
            <div className="space-y-2">
              <label className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                Fecha y Modalidad
              </label>
              <div className="flex items-center justify-between rounded-md border border-[#262626] bg-[#0E0E0E] px-3 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-[#F9FAFB]">
                  <Calendar className="size-4 text-[#10B981]" />
                  <span>{selectedDate}</span>
                </div>
                <span className="text-[11px] text-[#06B6D4] font-medium cursor-pointer">Cambiar</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => form.setBookingMode("simple")}
                  className={`h-9 rounded-md text-xs font-medium border transition-colors ${
                    form.bookingMode === "simple"
                      ? "bg-[#10B981] text-[#052E16] border-[#10B981] font-semibold"
                      : "bg-[#0E0E0E] text-[#9CA3AF] border-[#262626] hover:bg-[#1C1C1C]"
                  }`}
                >
                  Turno Simple
                </button>
                <button
                  type="button"
                  onClick={() => form.setBookingMode("mensual")}
                  className={`h-9 rounded-md text-xs font-medium border transition-colors ${
                    form.bookingMode === "mensual"
                      ? "bg-[#10B981] text-[#052E16] border-[#10B981] font-semibold"
                      : "bg-[#0E0E0E] text-[#9CA3AF] border-[#262626] hover:bg-[#1C1C1C]"
                  }`}
                >
                  Turno Fijo Mensual
                </button>
              </div>
            </div>

            {/* 2. SELECCIÓN DE CANCHA */}
            <div className="space-y-2" ref={courtSectionRef}>
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                  Selección de Cancha
                </label>
                <span className="text-[11px] text-[#9CA3AF]">{courts.length} canchas disponibles</span>
              </div>
              <div className="space-y-2">
                {courts.map((court) => {
                  const isSelected = form.newCourtId === court._id;
                  return (
                    <div
                      key={court._id}
                      onClick={() => {
                        handleFieldChange("courtId", form.setNewCourtId, court._id);
                        form.setNewTotalPrice(String(court.pricePerHour));
                      }}
                      aria-invalid={Boolean(fieldErrors.courtId)}
                      className={`rounded-lg border p-3.5 flex items-center justify-between cursor-pointer transition-all ${
                        isSelected
                          ? "border-[#10B981] bg-[#1C1C1C] shadow-[0_0_12px_rgba(16,185,129,0.15)]"
                          : fieldErrors.courtId
                          ? "border-[#F43F5E] bg-[#0E0E0E]"
                          : "border-[#262626] bg-[#0E0E0E] hover:bg-[#1A1A1A]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`size-8 rounded-md flex items-center justify-center ${isSelected ? "bg-[#10B981]/20 text-[#34D399]" : "bg-[#141414] text-[#6B7280]"}`}>
                          <Check className={`size-4 ${isSelected ? "opacity-100" : "opacity-0"}`} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-semibold text-[#F9FAFB]">{court.name}</h4>
                            {isSelected && (
                              <span className="text-[9px] font-mono font-bold bg-[#10B981]/20 text-[#34D399] px-1.5 py-0.5 rounded">
                                SELECCIONADA
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#9CA3AF] capitalize">{court.type} • {court.surface}</p>
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <span className="text-xs font-bold text-[#F9FAFB]">${court.pricePerHour.toLocaleString("es-AR")}</span>
                        <span className="text-[10px] text-[#6B7280] block">/ hora</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              {fieldErrors.courtId && (
                <p className="text-xs text-[#FDA4AF] mt-1">{fieldErrors.courtId}</p>
              )}
            </div>

            {/* 3. HORARIO Y DURACIÓN */}
            <div className="space-y-2" ref={timeSectionRef}>
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                  Horario y Duración
                </label>
                <div className="flex items-center gap-1 bg-[#0E0E0E] p-0.5 rounded border border-[#262626]">
                  <button
                    type="button"
                    onClick={() => form.setDurationMode("60")}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono ${form.durationMode === "60" ? "bg-[#1C1C1C] text-[#22D3EE]" : "text-[#6B7280]"}`}
                  >
                    60 min
                  </button>
                  <button
                    type="button"
                    onClick={() => form.setDurationMode("90")}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono ${form.durationMode === "90" ? "bg-[#1C1C1C] text-[#22D3EE]" : "text-[#6B7280]"}`}
                  >
                    90 min
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-[#6B7280]">Hora Inicio</label>
                  <select
                    value={form.newStartTime}
                    onChange={(e) => {
                      handleFieldChange("startTime", form.setNewStartTime, e.target.value);
                      const nextH = getNextHour(e.target.value);
                      form.setNewEndTime(nextH);
                    }}
                    disabled={isPastDate || availableSlots.length === 0}
                    aria-invalid={Boolean(fieldErrors.startTime || fieldErrors.endTime)}
                    className={`w-full h-9 rounded-md border bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] font-mono focus:border-[#06B6D4] focus:outline-none disabled:opacity-50 ${
                      fieldErrors.startTime || fieldErrors.endTime ? "border-[#F43F5E]" : "border-[#262626]"
                    }`}
                  >
                    {isPastDate ? (
                      <option value="">Fecha pasada</option>
                    ) : availableSlots.length === 0 ? (
                      <option value="">Sin horarios disponibles</option>
                    ) : (
                      availableSlots.map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))
                    )}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#6B7280]">Hora Fin</label>
                  <input
                    type="text"
                    value={form.newEndTime}
                    disabled
                    className="w-full h-9 rounded-md border border-[#262626] bg-[#0E0E0E] px-3 text-xs text-[#6B7280] font-mono cursor-not-allowed"
                  />
                </div>
              </div>
              {(fieldErrors.startTime || fieldErrors.endTime) && (
                <p className="text-xs text-[#FDA4AF] mt-1">{fieldErrors.startTime || fieldErrors.endTime}</p>
              )}
            </div>

            {/* 4. CLIENTE / CAPITÁN */}
            <div className="space-y-2">
              <label className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                Cliente / Capitán
              </label>

              {form.newCustomerId ? (
                <div className="rounded-md border border-[#10B981]/30 bg-[#10B981]/5 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <UserCheck className="size-4 text-[#34D399] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F9FAFB] truncate">{form.newClientName}</p>
                        <p className="text-[11px] text-[#9CA3AF] font-mono truncate">{form.newClientPhone}</p>
                      </div>
                    </div>
                    <span className="text-[9px] font-mono font-bold bg-[#10B981]/20 text-[#34D399] px-1.5 py-0.5 rounded shrink-0">
                      CRM
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleUnlinkCustomer}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#FDA4AF] hover:text-[#F43F5E] transition-colors"
                  >
                    <X className="size-3" />
                    Desvincular
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-[#6B7280]" />
                    <input
                      type="text"
                      value={customerSearchQuery}
                      onChange={(e) => handleCustomerSearchChange(e.target.value)}
                      placeholder="Buscar cliente por nombre o teléfono..."
                      aria-label="Buscar cliente en el CRM"
                      className="w-full h-9 rounded-md border border-[#262626] bg-[#0E0E0E] pl-8 pr-8 text-xs text-[#F9FAFB] placeholder-[#4B5563] focus:border-[#06B6D4] focus:outline-none"
                    />
                    {isSearchingCustomers && (
                      <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-[#06B6D4] animate-spin" />
                    )}
                  </div>

                  {showCustomerDropdown && (
                    <div className="absolute z-20 mt-1 w-full rounded-md border border-[#262626] bg-[#141414] shadow-2xl max-h-48 overflow-y-auto">
                      {isSearchingCustomers && customerSearchResults.length === 0 ? (
                        <p className="px-3 py-2.5 text-[11px] text-[#9CA3AF]">Buscando clientes...</p>
                      ) : customerSearchError ? (
                        <p className="px-3 py-2.5 text-[11px] text-[#FDA4AF]">{customerSearchError}</p>
                      ) : customerSearchResults.length === 0 ? (
                        <p className="px-3 py-2.5 text-[11px] text-[#9CA3AF]">Sin resultados</p>
                      ) : (
                        <ul className="divide-y divide-[#262626]">
                          {customerSearchResults.map((customer) => (
                            <li key={customer._id}>
                              <button
                                type="button"
                                onClick={() => handleSelectCustomer(customer)}
                                className="w-full px-3 py-2 text-left hover:bg-[#1C1C1C] transition-colors"
                              >
                                <span className="block text-xs font-medium text-[#F9FAFB] truncate">
                                  {customer.name}
                                </span>
                                <span className="block text-[11px] text-[#9CA3AF] font-mono truncate">
                                  {customer.phone}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <input
                    ref={clientNameRef}
                    type="text"
                    required
                    aria-invalid={Boolean(fieldErrors.clientName)}
                    aria-describedby={fieldErrors.clientName ? "clientName-error" : undefined}
                    placeholder="Nombre del cliente"
                    value={form.newClientName}
                    onChange={(e) => handleFieldChange("clientName", form.setNewClientName, e.target.value)}
                    className={`w-full h-9 rounded-md border bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] placeholder-[#4B5563] focus:border-[#06B6D4] focus:outline-none ${
                      fieldErrors.clientName ? "border-[#F43F5E]" : "border-[#262626]"
                    }`}
                  />
                  {fieldErrors.clientName && (
                    <p id="clientName-error" className="text-xs text-[#FDA4AF] mt-1">{fieldErrors.clientName}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <input
                    ref={clientPhoneRef}
                    type="tel"
                    inputMode="tel"
                    required
                    aria-invalid={Boolean(fieldErrors.clientPhone)}
                    aria-describedby={fieldErrors.clientPhone ? "clientPhone-error" : undefined}
                    placeholder="+54 9 11 2233 4455"
                    value={form.newClientPhone}
                    onChange={(e) => handleFieldChange("clientPhone", form.setNewClientPhone, e.target.value)}
                    className={`w-full h-9 rounded-md border bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] placeholder-[#4B5563] focus:border-[#06B6D4] focus:outline-none font-mono ${
                      fieldErrors.clientPhone ? "border-[#F43F5E]" : "border-[#262626]"
                    }`}
                  />
                  {fieldErrors.clientPhone && (
                    <p id="clientPhone-error" className="text-xs text-[#FDA4AF] mt-1">{fieldErrors.clientPhone}</p>
                  )}
                </div>
              </div>
            </div>

            {/* 5. PRECIOS Y PAGOS */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] text-[#6B7280]">Total ($)</label>
                <input
                  ref={totalPriceRef}
                  type="number"
                  required
                  aria-invalid={Boolean(fieldErrors.totalPrice)}
                  aria-describedby={fieldErrors.totalPrice ? "totalPrice-error" : undefined}
                  value={form.newTotalPrice}
                  onChange={(e) => handleFieldChange("totalPrice", form.setNewTotalPrice, e.target.value)}
                  className={`w-full h-9 rounded-md border bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] font-mono focus:border-[#06B6D4] focus:outline-none ${
                    fieldErrors.totalPrice ? "border-[#F43F5E]" : "border-[#262626]"
                  }`}
                />
                {fieldErrors.totalPrice && (
                  <p id="totalPrice-error" className="text-xs text-[#FDA4AF] mt-1">{fieldErrors.totalPrice}</p>
                )}
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-[#6B7280]">Seña ($)</label>
                <input
                  ref={depositAmountRef}
                  type="number"
                  aria-invalid={Boolean(fieldErrors.depositAmount)}
                  aria-describedby={fieldErrors.depositAmount ? "depositAmount-error" : undefined}
                  value={form.newDepositAmount}
                  onChange={(e) => handleFieldChange("depositAmount", form.setNewDepositAmount, e.target.value)}
                  className={`w-full h-9 rounded-md border bg-[#0E0E0E] px-3 text-xs text-[#F9FAFB] font-mono focus:border-[#06B6D4] focus:outline-none ${
                    fieldErrors.depositAmount ? "border-[#F43F5E]" : "border-[#262626]"
                  }`}
                />
                {fieldErrors.depositAmount && (
                  <p id="depositAmount-error" className="text-xs text-[#FDA4AF] mt-1">{fieldErrors.depositAmount}</p>
                )}
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-[#6B7280]">Pago</label>
                <select
                  value={form.newPaymentStatus}
                  onChange={(e) => handleFieldChange("paymentStatus", (v) => form.setNewPaymentStatus(v as PaymentStatus), e.target.value)}
                  className="w-full h-9 rounded-md border border-[#262626] bg-[#0E0E0E] px-2 text-xs text-[#F9FAFB] focus:border-[#06B6D4] focus:outline-none"
                >
                  <option value="pending">Pendiente</option>
                  <option value="deposit_paid">Seña</option>
                  <option value="fully_paid">Pagado</option>
                </select>
              </div>
            </div>
            {fieldErrors.paymentStatus && (
              <p className="text-xs text-[#FDA4AF] mt-1">{fieldErrors.paymentStatus}</p>
            )}
          </div>

          {/* Drawer Footer Actions */}
          <div className="flex items-center gap-3 pt-6 border-t border-[#262626] mt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-10 rounded-md border border-[#262626] bg-[#0E0E0E] text-xs font-medium text-[#9CA3AF] hover:bg-[#1C1C1C] hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 h-10 rounded-md bg-[#10B981] text-xs font-semibold text-[#052E16] hover:bg-[#34D399] transition-all flex items-center justify-center gap-2 shadow-[0_0_12px_rgba(16,185,129,0.3)] disabled:opacity-50"
            >
              <Check className="size-4" />
              <span>{isPending ? "Guardando..." : form.editingBookingId ? "Guardar Cambios" : "Confirmar Turno"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
