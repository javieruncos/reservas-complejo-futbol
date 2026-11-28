import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICourt extends Document {
  name: string;
  type: 'Fútbol 5' | 'Fútbol 7' | 'Fútbol 9';
  surface: string;
  isCovered: boolean;
  pricePerHour: number;
  isActive: boolean;
}

const CourtSchema = new Schema<ICourt>(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ['Fútbol 5', 'Fútbol 7', 'Fútbol 9'], required: true },
    surface: { type: String, required: true },
    isCovered: { type: Boolean, default: false },
    pricePerHour: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
  }
);

export const Court: Model<ICourt> =
  mongoose.models.Court || mongoose.model<ICourt>('Court', CourtSchema);