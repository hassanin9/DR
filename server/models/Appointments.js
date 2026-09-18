import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  appointmentAt: { type: Date, required: true, index: true },
  notes: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['محجوز', 'ملغي'], default: 'محجوز' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true },
}, { timestamps: true });

// MongoDB TTL Index: Automatically delete/purge appointments from MongoDB Atlas 24 hours (86400 seconds) after the appointment time
appointmentSchema.index({ appointmentAt: 1 }, { expireAfterSeconds: 86400 });

// Compound & Query Optimization Indexes
appointmentSchema.index({ status: 1, appointmentAt: 1 });
appointmentSchema.index({ patient: 1, appointmentAt: 1 });

export default mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema);
