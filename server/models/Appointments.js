import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  clinic: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic' },
  appointmentAt: { type: Date, required: true, index: true },
  notes: { type: String, trim: true, default: '' },
  appointmentType: { type: String, default: 'كشف جديد' },
  fee: { type: Number, default: 0 },
  status: { type: String, enum: ['محجوز', 'مؤكد', 'قيد الانتظار', 'مكتمل', 'ملغي'], default: 'مؤكد' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true },
}, { timestamps: true });

// MongoDB TTL Index: Automatically delete/purge appointments from MongoDB Atlas 24 hours (86400 seconds) after the appointment time
appointmentSchema.index({ appointmentAt: 1 }, { expireAfterSeconds: 86400 });

// Compound & Query Optimization Indexes
appointmentSchema.index({ status: 1, appointmentAt: 1 });
appointmentSchema.index({ patient: 1, appointmentAt: 1 });
appointmentSchema.index({ clinic: 1, appointmentAt: 1 });

export default mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema);
