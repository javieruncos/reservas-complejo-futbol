import { Customer } from "./../models/Customer";
import connectDB from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  customerSchema,
  UpdateCustomerInput,
  type CustomerInput,
} from "@/schemas/customer.schema";
import { string, success } from "zod";
import { flightRouterStateSchema } from "next/dist/server/app-render/types";
import { NormalizeError } from "next/dist/shared/lib/utils";
import { get } from "http";
import { Types } from "mongoose";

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

export const updateCustomer = async (id: string, data: UpdateCustomerInput) => {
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

  const customer = await Customer.findOne({
    _id: id,
    ...filter,
  });

  if (!customer) {
    throw new Error("Cliente no encontrado.");
  }

  customer.name = data.name;
  customer.phone = data.phone;
  customer.normalizedPhone = data.phone.replace(/\D/g, "");

  return customer.save();
};

export const getCustomerById = async (id: string) => {
  await connectDB();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("No estas autenticado");
  }

  if (user.role === "preview" && !user.demoSessionId) {
    throw new Error("La sesión de demostración no es válida.");
  }

  if (!Types.ObjectId.isValid(id)) {
  throw new Error("ID de cliente inválido.");
}

  const filter =
    user.role === "preview"
      ? { demoSessionId: user.demoSessionId }
      : { demoSessionId: { $exists: false } };

  const customer = await Customer.findOne({
    _id: id,
    ...filter,
  });

  return customer


};
