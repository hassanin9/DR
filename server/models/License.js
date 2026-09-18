import mongoose from 'mongoose';

const licenseSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, uppercase: true, trim: true },
  keyHash: { type: String, required: true },
  durationMonths: { type: Number, required: true, enum: [1, 3, 6, 12], default: 1 },
  durationDays: { type: Number, default: 30 },
  tier: {
    type: String,
    enum: ['monthly', 'quarterly', 'semi-annual', 'annual'],
    default: 'monthly',
  },
  expiresAt: { type: Date, required: true },
  status: { type: String, enum: ['active', 'used', 'revoked'], default: 'active' },
  assignedClinic: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic' },
  usedAt: { type: Date },
  usedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  notes: { type: String, default: '' },
}, { timestamps: true });

licenseSchema.index({ key: 1 });
licenseSchema.index({ status: 1, createdAt: -1 });
licenseSchema.index({ expiresAt: 1 });

export default mongoose.models.License || mongoose.model('License', licenseSchema);
