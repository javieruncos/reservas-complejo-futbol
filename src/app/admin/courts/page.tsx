import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getAllCourts } from "@/services/courtService";
import CourtsClient from "./courts-client";

export default async function CourtsAdminPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const courts = await getAllCourts();

  const serializedCourts = courts.map((c) => ({
    _id: c._id.toString(),
    name: c.name,
    type: c.type,
    surface: c.surface,
    isCovered: c.isCovered,
    pricePerHour: c.pricePerHour,
    isActive: c.isActive,
  }));

  return (
    <CourtsClient
      initialCourts={serializedCourts}
      user={{
        userId: user.userId,
        email: user.email,
        role: user.role,
      }}
    />
  );
}
