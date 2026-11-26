import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IBooking extends Document {
  court: mongoose.Types.ObjectId;
  date: string;
  startTime: string;
  endTime: string;
  clientName: string;
  clientPhone: string;
  totalPrice: number;
  status: 'confirmed' | 'cancelled' | 'completed';
  paymentStatus: 'pending' | 'deposit_paid' | 'fully_paid';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
    court: { type: Schema.Types.ObjectId, ref: 'Court', required: true },
    date: { type: String, required: true, index: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    clientName: { type: String, required: true, trim: true },
    clientPhone: { type: String, required: true, trim: true },
    totalPrice: { type: Number, required: true },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled', 'completed'],
      default: 'confirmed',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'deposit_paid', 'fully_paid'],
      default: 'pending',
    },
    notes: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

// Índice compuesto para evitar duplicar turnos en la misma cancha, fecha y horario de inicio
BookingSchema.index({ court: 1, date: 1, startTime: 1 }, { unique: true });

export const Booking: Model<IBooking> =
  mongoose.models.Booking || mongoose.model<IBooking>('Booking', BookingSchema);