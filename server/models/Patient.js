import mongoose from 'mongoose';

const patientSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  age: { type: Number, required: true, min: 0, max: 150 },
  gender: { type: String, enum: ['ذكر', 'أنثى'], required: true },
  nationality: { type: String, required: true, trim: true, default: 'مصري' },
  nationalId: { type: String, trim: true, unique: true, sparse: true },
  birthDate: Date,
  phone: { type: String, required: true, trim: true },
  clinic: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: false },
  medicalNotes: { type: String, trim: true, default: '' },
}, { timestamps: true });

// Optimize query & sorting indexes for high-scale pagination
patientSchema.index({ createdAt: -1 });
patientSchema.index({ fullName: 1 });
patientSchema.index({ phone: 1 });
patientSchema.index({ gender: 1, createdAt: -1 });
patientSchema.index({ clinic: 1, createdAt: -1 });

export default mongoose.models.Patient || mongoose.model('Patient', patientSchema);
