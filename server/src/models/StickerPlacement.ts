import { Schema, model, Document, Model, Types } from 'mongoose';

export interface IStickerPlacementDocument extends Document {
  familyId: string;
  stickerId: Types.ObjectId;
  date: string; // YYYY-MM-DD
  name: string;
  emoji: string;
  x: number; // 0 - 100
  y: number; // 0 - 100
  size: number; // 28 - 96, default 48
  createdAt: Date;
}

const stickerPlacementSchema = new Schema<IStickerPlacementDocument>(
  {
    familyId: {
      type: String,
      required: true,
      index: true
    },
    stickerId: {
      type: Schema.Types.ObjectId,
      ref: 'Sticker',
      required: true,
      index: true
    },
    date: {
      type: String,
      required: true,
      validate: {
        validator: (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v),
        message: (props: { value: string }) => `${props.value} is not a valid YYYY-MM-DD date format`
      }
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    emoji: {
      type: String,
      required: true,
      trim: true
    },
    x: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 50
    },
    y: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 50
    },
    size: {
      type: Number,
      required: true,
      min: 28,
      max: 96,
      default: 48
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    toJSON: {
      transform: (_doc, ret: Record<string, any>) => {
        ret.id = ret._id ? ret._id.toString() : '';
        ret.stickerId = ret.stickerId ? ret.stickerId.toString() : '';
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

stickerPlacementSchema.index({ familyId: 1, date: 1 });

export const StickerPlacement: Model<IStickerPlacementDocument> =
  model<IStickerPlacementDocument>('StickerPlacement', stickerPlacementSchema);
