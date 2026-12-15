export type PaymentStatus = "pending" | "deposit_paid" | "fully_paid";

export type BookingStatus = "confirmed" | "cancelled" | "completed";

export type BookingMode = "simple" | "mensual";

export type DurationMode = "60" | "90";

export interface Court {
  _id: string;
  name: string;
  type: string;
  surface: string;
  isCovered: boolean;
  pricePerHour: number;
}

export interface Booking {
  _id: string;
  court: {
    _id: string;
    name: string;
    type: string;
    pricePerHour: number;
  } | string;
  date: string;
  startTime: string;
  endTime: string;
  clientName: string;
  clientPhone: string;
  totalPrice: number;
  depositAmount: number;
  paymentStatus: PaymentStatus;
  status: BookingStatus;
  notes?: string;
  customerId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DashboardUser {
  userId: string;
  email: string;
  role: "admin" | "staff" | "preview";
  demoSessionId?: string;
}

export interface DashboardClientProps {
  initialCourts: Court[];
  initialBookings: Booking[];
  initialDate: string;
  user: DashboardUser;
}
