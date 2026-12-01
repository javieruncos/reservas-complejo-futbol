import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUsers } from "@/services/userService";
import UsersClient from "./users-client";

export default async function UsersAdminPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  let users: any[] = [];
  try {
    users = await getUsers(user.role);
  } catch {
    users = [];
  }

  const serializedUsers = users.map((u) => ({
    _id: u._id.toString(),
    name: u.name,
    email: u.email,
    role: u.role,
    isActive: u.isActive,
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : undefined,
  }));

  return (
    <UsersClient
      initialUsers={serializedUsers}
      user={{
        userId: user.userId,
        email: user.email,
        role: user.role,
      }}
    />
  );
}
