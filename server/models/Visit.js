import mongoose from 'mongoose';

const selectedDiagnosisSchema = new mongoose.Schema({
  templateId: { type: mongoose.Schema.Types.ObjectId, ref: 'DiagnosisTemplate' },
  nameAr: { type: String, trim: true, required: true },
  nameEn: { type: String, trim: true, default: '' },
  category: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, default: '' },
  isCustom: { type: Boolean, default: false },
}, { _id: false });

const prescribedMedicationSchema = new mongoose.Schema({
  medicationId: { type: mongoose.Schema.Types.ObjectId, ref: 'MedicationTemplate' },
  name: { type: String, trim: true, required: true },
  scientificName: { type: String, trim: true, default: '' },
  instructions: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, default: '' },
}, { _id: false });

const visitSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true },
  clinic: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic', required: true },
  title: { type: String, required: true, trim: true },
  price: { type: Number, min: 0, default: 0 },
  // ملف طبي مستقل لكل كشف.
  diagnosis: { type: String, trim: true, default: '' },
  treatmentPlan: { type: String, trim: true, default: '' },
  clinicalNotes: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, default: '' }, // توافق مع الكشوف القديمة فقط
  // حقول المساعد الطبي للنساء والتوليد
  visitReason: { type: String, trim: true, default: '' },
  chiefComplaint: { type: String, trim: true, default: '' },
  symptoms: { type: [String], default: [] },
  symptomDuration: { type: String, trim: true, default: '' },
  clinicalExamination: { type: String, trim: true, default: '' },
  preliminaryDiagnosis: { type: String, trim: true, default: '' },
  selectedDiagnoses: { type: [selectedDiagnosisSchema], default: [] },
  prescribedMedications: { type: [prescribedMedicationSchema], default: [] },
  instructions: { type: String, trim: true, default: '' },
  nextFollowUpDate: { type: Date },
  pregnancy: { type: mongoose.Schema.Types.ObjectId, ref: 'Pregnancy' },
  isPregnancyFollowUp: { type: Boolean, default: false },
  status: { type: String, enum: ['مكتمل', 'انتظار', 'ملغى'], default: 'مكتمل' },
  visitDate: { type: Date, default: Date.now },
}, { timestamps: true });

visitSchema.index({ patient: 1, visitDate: -1 });

export default mongoose.models.Visit || mongoose.model('Visit', visitSchema);
