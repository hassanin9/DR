import mongoose from 'mongoose';

const clinicalAlertSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
  pregnancy: { type: mongoose.Schema.Types.ObjectId, ref: 'Pregnancy' },
  visit: { type: mongoose.Schema.Types.ObjectId, ref: 'Visit' },
  medicalTest: { type: mongoose.Schema.Types.ObjectId, ref: 'MedicalTest' },
  alertType: {
    type: String,
    enum: ['follow_up', 'overdue_follow_up', 'pregnancy_follow_up', 'unreviewed_test', 'abnormal_measurement', 'custom'],
    default: 'custom',
  },
  severity: { type: String, enum: ['info', 'warning', 'high'], default: 'warning' },
  title: { type: String, required: true, trim: true },
  message: { type: String, trim: true, default: '' },
  reason: { type: String, trim: true, default: '' },
  actionTaken: { type: String, trim: true, default: '' },
  dueDate: { type: Date },
  status: { type: String, enum: ['active', 'resolved', 'dismissed'], default: 'active' },
  resolvedAt: { type: Date },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
}, { timestamps: true });

clinicalAlertSchema.index({ patient: 1, status: 1, dueDate: 1 });

export default mongoose.models.ClinicalAlert || mongoose.model('ClinicalAlert', clinicalAlertSchema);
