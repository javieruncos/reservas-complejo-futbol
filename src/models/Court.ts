import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICourt extends Document {
  name: string;
  type: 'Fútbol 5' | 'Fútbol 7' | 'Fútbol 9';
  surface: string;
  isCovered: boolean;
  pricePerHour: number;
  isActive: boolean;
  allowedDurations: number[];
}

const CourtSchema = new Schema<ICourt>(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ['Fútbol 5', 'Fútbol 7', 'Fútbol 9'], required: true },
    surface: { type: String, required: true },
    isCovered: { type: Boolean, default: false },
    pricePerHour: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
    allowedDurations: {
      type: [Number],
      default: [60],
      required: true,
      validate: {
        validator: function (v: number[]) {
          return v && v.length > 0 && v.every((d) => [60, 90, 120].includes(d)) && new Set(v).size === v.length;
        },
        message: 'Las duraciones permitidas deben ser valores únicos entre 60, 90 y 120.',
      },
    },
  },
  {
    timestamps: true,
  }
);

export const Court: Model<ICourt> =
  mongoose.models.Court || mongoose.model<ICourt>('Court', CourtSchema);