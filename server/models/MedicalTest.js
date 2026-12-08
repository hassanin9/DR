import mongoose from 'mongoose';

const medicalTestSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
  visit: { type: mongoose.Schema.Types.ObjectId, ref: 'Visit' },
  pregnancy: { type: mongoose.Schema.Types.ObjectId, ref: 'Pregnancy' },
  testName: { type: String, required: true, trim: true },
  category: { type: String, trim: true, default: 'تحاليل عامة' },
  testDate: { type: Date, default: Date.now },
  resultValue: { type: String, required: true, trim: true },
  numericValue: { type: Number },
  unit: { type: String, trim: true, default: '' },
  referenceRange: { type: String, trim: true, default: '' },
  isAbnormal: { type: Boolean, default: false },
  reviewed: { type: Boolean, default: false },
  reviewedAt: { type: Date },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  notes: { type: String, trim: true, default: '' },
  attachmentUrl: { type: String, trim: true, default: '' },
  attachmentName: { type: String, trim: true, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
}, { timestamps: true });

medicalTestSchema.index({ patient: 1, testDate: -1 });

export default mongoose.models.MedicalTest || mongoose.model('MedicalTest', medicalTestSchema);
