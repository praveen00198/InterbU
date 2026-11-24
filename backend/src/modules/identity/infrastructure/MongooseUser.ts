import mongoose, { Schema } from 'mongoose';

export interface IUserDocument {
  _id: string;
  email: string;
  emailNormalized: string;
  passwordHash: string;
  fullName: string;
  role: 'candidate' | 'admin';
  accountStatus: 'active' | 'suspended' | 'pending';
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

const UserSchema = new Schema<IUserDocument>(
  {
    _id: { type: String, required: true },
    email: { type: String, required: true, trim: true },
    emailNormalized: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    fullName: { type: String, required: true, trim: true },
    role: { type: String, enum: ['candidate', 'admin'], default: 'candidate' },
    accountStatus: { type: String, enum: ['active', 'suspended', 'pending'], default: 'active' },
    version: { type: Number, default: 1 },
  },
  {
    timestamps: true,
    _id: false,
    versionKey: 'version',
  }
);

UserSchema.index({ createdAt: -1 });

export const UserModel = mongoose.models.User || mongoose.model<IUserDocument>('User', UserSchema);
