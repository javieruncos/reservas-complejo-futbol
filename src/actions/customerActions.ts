"use server";

import {
  formatZodErrors,
  getErrorMessage,
  type ActionResponse,
} from "@/lib/action-utils";
import { getCurrentUser } from "@/lib/auth";
import {
  customerSchema,
  customerSearchSchema,
} from "@/schemas/customer.schema";
import { createCustomer, findCustomers } from "@/services/customerService";

export const createCustomerAction = async (
  formData: unknown,
): Promise<ActionResponse<unknown>> => {
  const user = await getCurrentUser();

  if (!user) {
    return { success: false, error: "No autorizado" };
  }

  const result = customerSchema.safeParse(formData);

  if (!result.success) {
    return {
      success: false,
      error: formatZodErrors(result.error.issues),
    };
  }

  try {
    const newCustomer = await createCustomer(result.data);

    return {
      success: true,
      data: JSON.parse(JSON.stringify(newCustomer)),
    };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error, "Error al registrar el cliente."),
    };
  }
};

export const findCustomersAction = async (search: string): Promise<ActionResponse<unknown>> => {
  const user = await getCurrentUser();

  if (!user) {
    return { success: false, error: "No autorizado" };
  }

  const result = customerSearchSchema.safeParse(search);

  if (!result.success) {
    return {
      success: false,
      error: formatZodErrors(result.error.issues),
    };
  }

  try {
    const customers = await findCustomers(result.data);

    return {
      success: true,
      data: JSON.parse(JSON.stringify(customers)),
    };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error, "Error al buscar clientes."),
    };
  }
};
