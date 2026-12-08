import mongoose from 'mongoose';

const diagnosisTemplateSchema = new mongoose.Schema({
  type: { type: String, enum: ['diagnosis', 'visit_template'], default: 'diagnosis' },
  nameAr: { type: String, required: true, trim: true },
  nameEn: { type: String, trim: true, default: '' },
  category: { type: String, required: true, trim: true, default: 'عام' },
  defaultNotes: { type: String, trim: true, default: '' },
  templateFields: {
    chiefComplaint: { type: String, trim: true, default: '' },
    symptoms: { type: [String], default: [] },
    symptomDuration: { type: String, trim: true, default: '' },
    clinicalExamination: { type: String, trim: true, default: '' },
    preliminaryDiagnosis: { type: String, trim: true, default: '' },
    finalDiagnosis: { type: String, trim: true, default: '' },
    treatmentPlan: { type: String, trim: true, default: '' },
    instructions: { type: String, trim: true, default: '' },
  },
  isFavorite: { type: Boolean, default: false },
  usageCount: { type: Number, default: 0 },
  lastUsedAt: { type: Date },
  isSystemDefault: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
}, { timestamps: true });

diagnosisTemplateSchema.index({ type: 1, category: 1 });
diagnosisTemplateSchema.index({ nameAr: 1, nameEn: 1 });

export default mongoose.models.DiagnosisTemplate || mongoose.model('DiagnosisTemplate', diagnosisTemplateSchema);
