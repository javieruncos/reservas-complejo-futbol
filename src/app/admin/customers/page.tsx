import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { findCustomers } from "@/services/customerService";
import CustomersClient from "./customers-client";

export default async function CustomersAdminPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  let customers: Array<{
    _id: { toString(): string };
    name: string;
    phone: string;
    normalizedPhone: string;
    demoSessionId?: string;
    createdAt?: Date;
    updatedAt?: Date;
  }> = [];

  try {
    customers = await findCustomers("");
  } catch {
    customers = [];
  }

  const serializedCustomers = customers.map((c) => ({
    _id: c._id.toString(),
    name: c.name,
    phone: c.phone,
    normalizedPhone: c.normalizedPhone,
    demoSessionId: c.demoSessionId,
    createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : undefined,
    updatedAt: c.updatedAt ? new Date(c.updatedAt).toISOString() : undefined,
  }));

  return (
    <CustomersClient
      initialCustomers={serializedCustomers}
      user={{
        userId: user.userId,
        email: user.email,
        role: user.role,
        demoSessionId: user.demoSessionId,
      }}
    />
  );
}
