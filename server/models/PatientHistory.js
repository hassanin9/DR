import mongoose from 'mongoose';

/**
 * Dental Chart — Individual Tooth Record
 * Each tooth identified by FDI number (11-48)
 */
const toothRecordSchema = new mongoose.Schema({
  toothNumber: { type: Number, required: true }, // FDI: 11-18, 21-28, 31-38, 41-48
  status: {
    type: String,
    enum: ['healthy', 'planned', 'active', 'completed', 'extracted'],
    // healthy: سليم | planned: لم نصل (في الخطة) | active: نعمل عليه | completed: تم | extracted: مخلوع
    default: 'healthy'
  },
  diagnosis: { type: String, default: '' },     // التشخيص السريري (نوع التسوس، عمق القناة...)
  notes: { type: String, default: '' },          // ملاحظات السن على الخريطة (ثابتة مع السن)
  notesSpi: { type: String, default: '' },       // ملاحظات تخصصية إضافية خاصة بالسن (notesSpi)
  procedures: [{ type: String }],               // الإجراءات المرتبطة بهذا السن
  lastUpdated: { type: Date, default: Date.now }
}, { _id: false });

/**
 * Treatment Plan Item
 * Each plan targets one or more teeth
 */
const treatmentPlanItemSchema = new mongoose.Schema({
  title: { type: String, trim: true, default: '' },
  procedureName: { type: String, trim: true, default: '' },
  targetTeeth: [{ type: Number }], // FDI tooth numbers e.g. [16, 21, 26]
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed'],
    // pending: "لم نصل" | in-progress: "نعمل عليه" | completed: "تم"
    default: 'pending'
  },
  cost: { type: Number, default: 0 },
  notes: { type: String, default: '' }, // ملاحظة خاصة بهذا الإجراء في الخطة
  notesSpi: { type: String, default: '' }, // ملاحظة أو توصيات خاصة بهذا الإجراء (مستقلة لكل إجراء للسن)
  createdAt: { type: Date, default: Date.now },
  completedAt: { type: Date }
});

/**
 * PatientHistory — The Single Source of Truth
 * One document per patient. Replaces dentalChart & treatmentPlans in Patient model.
 */
const patientHistorySchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    unique: true,
    index: true
  },

  // ─── Dental Chart ───────────────────────────────────────────────
  // Map<toothNumber (string), toothRecord>
  dentalChart: {
    type: Map,
    of: toothRecordSchema,
    default: {}
  },

  // ─── Treatment Plans ─────────────────────────────────────────────
  treatmentPlans: [treatmentPlanItemSchema],

  // ─── General Notes ───────────────────────────────────────────────
  // generalNotes: ملاحظات عامة للمريض (الحالة الطبية العامة، الحساسية، ...)
  generalNotes: { type: String, default: '' },

  // notes: ملاحظات سريرية معممة (للخطة الكاملة / الملف ككل)
  notes: { type: String, default: '' },

  // notesSpi: ملاحظات تخصصية إضافية (للطبيب المتخصص أو تعليقات خاصة)
  notesSpi: { type: String, default: '' },

  updatedBy: { type: String, default: 'docpoint' }
}, { timestamps: true });

export default mongoose.models.PatientHistory || mongoose.model('PatientHistory', patientHistorySchema);
