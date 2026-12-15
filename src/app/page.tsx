import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getActiveCourts } from "@/services/courtService";
import { getBookingsByDate } from "@/services/bookingService";
import DashboardClient from "./dashboard-client";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const todayStr = new Date().toISOString().split("T")[0];
  const date = params.date || todayStr;

  const courts = await getActiveCourts();
  const bookings = await getBookingsByDate(date, user.demoSessionId);

  const serializedCourts = courts.map((c) => ({
    _id: c._id.toString(),
    name: c.name,
    type: c.type,
    surface: c.surface,
    isCovered: c.isCovered,
    pricePerHour: c.pricePerHour,
  }));

  const serializedBookings = bookings.map((b) => {
    const courtVal = b.court as any;
    let courtObjOrId: string | { _id: string; name: string; type: string; pricePerHour: number } = "";

    if (courtVal && typeof courtVal === "object" && "_id" in courtVal) {
      courtObjOrId = {
        _id: courtVal._id.toString(),
        name: courtVal.name,
        type: courtVal.type,
        pricePerHour: courtVal.pricePerHour,
      };
    } else if (courtVal) {
      courtObjOrId = courtVal.toString();
    }

    return {
      _id: b._id.toString(),
      court: courtObjOrId,
      date: b.date,
      startTime: b.startTime,
      endTime: b.endTime,
      clientName: b.clientName,
      clientPhone: b.clientPhone,
      totalPrice: b.totalPrice,
      depositAmount: b.depositAmount,
      paymentStatus: b.paymentStatus,
      status: b.status,
      notes: b.notes,
      customerId: b.customerId ? b.customerId.toString() : undefined,
    };
  });

  return (
    <DashboardClient
      initialCourts={serializedCourts}
      initialBookings={serializedBookings}
      initialDate={date}
      user={{
        userId: user.userId,
        email: user.email,
        role: user.role,
        demoSessionId: user.demoSessionId,
      }}
    />
  );
}
