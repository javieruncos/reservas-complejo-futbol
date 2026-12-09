import { Customer } from "./../models/Customer";
import connectDB from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type { CustomerInput } from "@/schemas/customer.schema";

export async function createCustomer(data: CustomerInput) {
  await connectDB();

  const user = await getCurrentUser();

  if (!user) {
    throw new Error("No estás autenticado.");
  }

  const normalizedPhone = data.phone.replace(/\D/g, "");

  if (!normalizedPhone) {
    throw new Error("El teléfono debe contener números.");
  }

  const demoSessionId =
    user.role === "preview" ? user.demoSessionId : undefined;

  if (user.role === "preview" && !demoSessionId) {
    throw new Error("La sesión de demostración no es válida.");
  }

  const customerData = {
    name: data.name,
    phone: data.phone,
    normalizedPhone,
    ...(demoSessionId && { demoSessionId }),
  };

  const customerDataSave = new Customer(customerData);

  return customerDataSave.save();
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const findCustomers = async (search: string) => {
  search = search.trim();
  await connectDB();

  const user = await getCurrentUser();

  if (!user) {
    throw new Error("No estás autenticado.");
  }

  if (user.role === "preview" && !user.demoSessionId) {
    throw new Error("La sesión de demostración no es válida.");
  }

  const filter =
    user.role === "preview"
      ? { demoSessionId: user.demoSessionId }
      : { demoSessionId: { $exists: false } };

  const normalizedSearch = search.replace(/\D/g, "");

  const searchConditions = {
    $or: [
      { name: { $regex: escapeRegex(search), $options: "i" } },
      ...(normalizedSearch
        ? [{ normalizedPhone: { $regex: normalizedSearch } }]
        : []),
    ],
  };

  return Customer.find({
    $and: [filter, searchConditions],
  });
};
