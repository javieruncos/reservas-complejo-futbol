import { Schema, model, models, Document, Types } from 'mongoose';

export interface IBooking extends Document {
  court: Types.ObjectId;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  clientName: string;
  clientPhone: string;
  totalPrice: number;
  depositAmount: number;
  paymentStatus: 'pending' | 'deposit_paid' | 'fully_paid';
  status: 'confirmed' | 'cancelled' | 'completed';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  demoSessionId?: string;
  isDemoSeed?: boolean;
  expiresAt?: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
    court: { type: Schema.Types.ObjectId, ref: 'Court', required: true },
    date: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    durationMinutes: { type: Number, required: true, default: 60, enum: [60, 90, 120] },
    clientName: { type: String, required: true, trim: true },
    clientPhone: { type: String, required: true, trim: true },
    totalPrice: { type: Number, required: true, min: 0 },
    depositAmount: { type: Number, required: true, default: 0, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['pending', 'deposit_paid', 'fully_paid'],
      default: 'pending',
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled', 'completed'],
      default: 'confirmed',
    },
    notes: { type: String, trim: true },
    demoSessionId: { type: String, index: true },
    isDemoSeed: { type: Boolean, default: false },
    expiresAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

// TTL: MongoDB elimina únicamente los documentos con `expiresAt` definido (reservas demo).
BookingSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Booking = models.Booking || model<IBooking>('Booking', BookingSchema);