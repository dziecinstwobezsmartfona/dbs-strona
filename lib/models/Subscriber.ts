import mongoose, { Schema, Document, type Model } from 'mongoose';

export interface ISubscriber extends Document {
  fullName: string;
  email: string;
  createdAt: Date;
}

const SubscriberSchema: Schema = new Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 250 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254, unique: true },
}, {
  timestamps: true,
});

// reuse the model on hot reload; after editing the schema in `next dev`, restart the server
export default (mongoose.models.Subscriber as Model<ISubscriber> | undefined)
  ?? mongoose.model<ISubscriber>('Subscriber', SubscriberSchema);
