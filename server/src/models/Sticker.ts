import { Schema, model, Document, Model } from 'mongoose';

export interface IStickerDocument extends Document {
  familyId: string;
  emoji: string;
  name: string;
  createdAt: Date;
}

const stickerSchema = new Schema<IStickerDocument>(
  {
    familyId: {
      type: String,
      required: true,
      index: true
    },
    emoji: {
      type: String,
      required: true,
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 24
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
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Prevent duplicate sticker entries in the same family with the same emoji and name
stickerSchema.index({ familyId: 1, emoji: 1, name: 1 }, { unique: true });

export const Sticker: Model<IStickerDocument> =
  model<IStickerDocument>('Sticker', stickerSchema);
