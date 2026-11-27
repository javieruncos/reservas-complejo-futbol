import { Schema, model, models, Document, Types } from 'mongoose';

export interface IBooking extends Document {
  court: Types.ObjectId;
  date: string;
  startTime: string;
  endTime: string;
  clientName: string;
  clientPhone: string;
  totalPrice: number;
  depositAmount: number;
  paymentStatus: 'pending' | 'deposit_paid' | 'fully_paid';
  status: 'confirmed' | 'cancelled' | 'completed';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
    court: { type: Schema.Types.ObjectId, ref: 'Court', required: true },
    date: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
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
  },
  {
    timestamps: true,
  }
);

// Índice compuesto para optimizar búsquedas de agenda y evitar solapamientos rápidamente
BookingSchema.index({ court: 1, date: 1, startTime: 1 });

export const Booking = models.Booking || model<IBooking>('Booking', BookingSchema);